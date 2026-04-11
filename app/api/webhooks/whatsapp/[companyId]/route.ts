import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { callLLMWithSystem } from '@/lib/llm'
import { corsHeaders } from '@/lib/cors'
import { createHmac, timingSafeEqual } from 'crypto'
import { decrypt } from '@/lib/crypto'
import { log } from '@/lib/logger'

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ── HMAC-SHA256 validation ────────────────────────────────────────────────────
function verifySignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.MEGAAPI_WEBHOOK_SECRET
  if (!secret) {
    log('error', '[WhatsApp] MEGAAPI_WEBHOOK_SECRET não configurado — webhook bloqueado')
    return false
  }
  if (!signatureHeader) return false

  const hmac = createHmac('sha256', secret).update(rawBody).digest('hex')
  const expected = `sha256=${hmac}`
  // Accept both bare hex and prefixed form
  const candidate = signatureHeader.startsWith('sha256=') ? signatureHeader : `sha256=${signatureHeader}`
  try {
    return timingSafeEqual(Buffer.from(candidate), Buffer.from(expected))
  } catch {
    return false
  }
}

// ── Extração de UTMs do externalAdReply (MegaAPI / WhatsApp Business) ─────────
function extractUTMs(body: Record<string, unknown>): {
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmTerm?: string
  utmContent?: string
  fbclid?: string
  landingPage?: string
} {
  const result: ReturnType<typeof extractUTMs> = {}

  // MegaAPI passa o contexto do anúncio em:
  // body.message.extendedTextMessage.contextInfo.externalAdReply
  const externalAdReply =
    (body as any).message?.extendedTextMessage?.contextInfo?.externalAdReply ??
    (body as any).contextInfo?.externalAdReply

  if (!externalAdReply) return result

  const sourceUrl: string = externalAdReply.sourceUrl ?? externalAdReply.source_url ?? ''
  const ctwaClid: string = externalAdReply.ctwaClid ?? externalAdReply.ctwa_clid ?? ''

  if (sourceUrl) {
    result.landingPage = sourceUrl
    try {
      const url = new URL(sourceUrl)
      result.utmSource   = url.searchParams.get('utm_source')   ?? undefined
      result.utmMedium   = url.searchParams.get('utm_medium')   ?? undefined
      result.utmCampaign = url.searchParams.get('utm_campaign') ?? undefined
      result.utmTerm     = url.searchParams.get('utm_term')     ?? undefined
      result.utmContent  = url.searchParams.get('utm_content')  ?? undefined
    } catch { /* URL inválida */ }
  }

  if (ctwaClid) {
    result.fbclid = ctwaClid
    if (!result.utmSource) result.utmSource = 'whatsapp'
    if (!result.utmMedium) result.utmMedium = 'social'
  }

  Object.keys(result).forEach(k => {
    if (result[k as keyof typeof result] === undefined) delete result[k as keyof typeof result]
  })

  return result
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  try {
    const { companyId } = await params

    const rawBody = await req.text()

    if (!verifySignature(rawBody, req.headers.get('x-hub-signature'))) {
      log('warn', '[WhatsApp] Assinatura inválida ou secret não configurado', { companyId })
      return NextResponse.json(
        { processed: false, error: 'Assinatura inválida' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    let body: Record<string, unknown>
    try {
      body = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
    }

    const phone    = String((body as any).phone || (body as any).from || (body as any).sender?.id || '')
    const message  = String((body as any).message || (body as any).text || (body as any).body || '')
    const pushName = String((body as any).pushName || (body as any).push_name || (body as any).sender?.name || '')

    if (!phone || !message) {
      return NextResponse.json(
        { processed: false, error: 'Dados incompletos' },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId, status: 'ATIVO' },
      select: { id: true, name: true, iaEnabled: true },
    })

    if (!company) {
      return NextResponse.json(
        { processed: false, error: 'Empresa não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const utmData = extractUTMs(body)

    let lead = await prisma.lead.findFirst({
      where: { companyId, phone, archived: false },
    })

    if (!lead) {
      lead = await prisma.lead.create({
        data: {
          companyId,
          name: pushName || phone,
          phone,
          source: 'WHATSAPP',
          stage: 'NOVO',
          temperature: 'FRIO',
          lastContactAt: new Date(),
          ...utmData,
        },
      })
    }

    await prisma.message.create({
      data: { leadId: lead.id, sender: 'LEAD', content: message },
    })

    await prisma.lead.update({
      where: { id: lead.id },
      data: { lastContactAt: new Date() },
    })

    await prisma.auditLog.create({
      data: {
        companyId,
        action: 'WEBHOOK_RECEIVED',
        resource: 'WhatsApp',
        resourceId: lead.id,
      },
    })

    let solvexResponse = null
    const n8nConfigured = !!process.env.N8N_BASE_URL

    if (company.iaEnabled && !n8nConfigured) {
      const now = new Date()
      const hoursSinceLastContact = lead.lastContactAt
        ? (now.getTime() - lead.lastContactAt.getTime()) / (1000 * 60 * 60)
        : 999

      let skillType: 'QUALIFICACAO' | 'AGENDAMENTO' | 'FOLLOW_UP'
      if (lead.stage === 'NOVO' || lead.temperature === 'FRIO') {
        skillType = 'QUALIFICACAO'
      } else if (lead.stage === 'QUALIFICADO' && lead.temperature === 'MORNO') {
        skillType = 'AGENDAMENTO'
      } else if (hoursSinceLastContact >= 2) {
        skillType = 'FOLLOW_UP'
      } else {
        skillType = 'QUALIFICACAO'
      }

      const skill = await prisma.agentSkill.findUnique({
        where: { companyId_skillType: { companyId, skillType } },
      })

      if (skill?.enabled) {
        const prompt = skill.prompt.replace(/{nomeEmpresa}/g, company.name)
        try {
          const response = await callLLMWithSystem(prompt, message)
          await sleep(skill.delaySeconds * 1000)
          await prisma.message.create({
            data: { leadId: lead.id, sender: 'SOLVEX', content: response, skill: skillType },
          })
          solvexResponse = response

          const integration = await prisma.integration.findUnique({
            where: { companyId_type: { companyId, type: 'WHATSAPP' } },
          })

          if (integration?.tokenEnc && integration.connected) {
            try {
              const megaBase = process.env.MEGAAPI_BASE_URL || 'https://api.megaapi.com.br'
              const token = decrypt(integration.tokenEnc)
              await fetch(`${megaBase}/rest/sendMessage/text`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ phone, message: response }),
              })
            } catch (sendErr) {
              log('error', '[WhatsApp] Erro ao enviar mensagem', { error: (sendErr as Error).message, leadId: lead.id })
            }
          }
        } catch (aiErr) {
          log('error', '[WhatsApp] AI error', { error: (aiErr as Error).message, leadId: lead.id })
        }
      }
    }

    return NextResponse.json(
      { processed: true, leadId: lead.id, solvexResponse },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    log('error', '[WhatsApp] Webhook error', { error: (error as Error).message })
    return NextResponse.json(
      { processed: false, error: 'Erro ao processar webhook' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
