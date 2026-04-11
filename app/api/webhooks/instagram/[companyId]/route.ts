import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { callLLMWithSystem } from '@/lib/llm'
import { corsHeaders } from '@/lib/cors'
import { createHmac, timingSafeEqual } from 'crypto'
import { log } from '@/lib/logger'

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ── HMAC-SHA256 validation (Meta webhook signature) ──────────────────────────
function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.INSTAGRAM_APP_SECRET
  if (!secret) {
    log('error', '[Instagram] INSTAGRAM_APP_SECRET não configurado — webhook bloqueado')
    return false
  }
  if (!signatureHeader) return false

  const expected = 'sha256=' + createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
  try {
    return timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected))
  } catch {
    return false
  }
}

// ── Extração de UTMs da referral data do Meta ─────────────────────────────────
function extractUTMs(entry: Record<string, unknown>): {
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmTerm?: string
  utmContent?: string
  fbclid?: string
  landingPage?: string
} {
  const result: ReturnType<typeof extractUTMs> = {}

  // Referral data vem em messaging[].referral ou postback.referral
  const referral = (entry as any).messaging?.[0]?.referral
    ?? (entry as any).referral

  if (!referral) return result

  // ref contém parâmetros codificados, source é o tipo (ADS, SHORTLINK, etc.)
  const ref: string = referral.ref ?? ''
  const sourceUrl: string = referral.source_url ?? referral.source ?? ''

  if (ref) {
    // Tentar parsear ref como query string (ex: utm_source=facebook&utm_campaign=camp1)
    try {
      const params = new URLSearchParams(ref)
      if (params.get('utm_source'))   result.utmSource   = params.get('utm_source')!
      if (params.get('utm_medium'))   result.utmMedium   = params.get('utm_medium')!
      if (params.get('utm_campaign')) result.utmCampaign = params.get('utm_campaign')!
      if (params.get('utm_term'))     result.utmTerm     = params.get('utm_term')!
      if (params.get('utm_content'))  result.utmContent  = params.get('utm_content')!
    } catch { /* não é query string — ignorar */ }
  }

  if (sourceUrl) {
    result.landingPage = sourceUrl
    try {
      const url = new URL(sourceUrl)
      if (!result.utmSource)   result.utmSource   = url.searchParams.get('utm_source')   ?? undefined
      if (!result.utmMedium)   result.utmMedium   = url.searchParams.get('utm_medium')   ?? undefined
      if (!result.utmCampaign) result.utmCampaign = url.searchParams.get('utm_campaign') ?? undefined
      if (!result.utmTerm)     result.utmTerm     = url.searchParams.get('utm_term')     ?? undefined
      if (!result.utmContent)  result.utmContent  = url.searchParams.get('utm_content')  ?? undefined
    } catch { /* URL inválida */ }
  }

  // Se veio de anúncio e não tem utm_source, infere facebook
  if (referral.source === 'ADS' && !result.utmSource) {
    result.utmSource = 'instagram'
    result.utmMedium = result.utmMedium ?? 'social'
  }

  // Limpar undefined
  Object.keys(result).forEach(k => {
    if (result[k as keyof typeof result] === undefined) delete result[k as keyof typeof result]
  })

  return result
}

// ── GET — Meta webhook verification challenge ─────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const mode      = searchParams.get('hub.mode')
  const token     = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === process.env.INSTAGRAM_VERIFY_TOKEN && challenge) {
    return new Response(challenge, { status: 200 })
  }
  return new Response('Forbidden', { status: 403 })
}

// ── POST — Processar eventos ──────────────────────────────────────────────────
export async function POST(req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params

  // 1. Ler raw body ANTES de parsear (necessário para HMAC)
  let rawBody: string
  try {
    rawBody = await req.text()
  } catch {
    return NextResponse.json({ error: 'Corpo inválido' }, { status: 400 })
  }

  // 2. Verificar assinatura HMAC-SHA256 do Meta
  const signature = req.headers.get('x-hub-signature-256')
  if (!verifyMetaSignature(rawBody, signature)) {
    log('warn', '[Instagram] Assinatura inválida ou secret não configurado', { companyId })
    return NextResponse.json(
      { processed: false, error: 'Assinatura inválida' },
      { status: 401, headers: corsHeaders(req.headers.get('origin')) }
    )
  }

  // 3. Parsear body
  let body: Record<string, unknown>
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  try {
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

    // 4. Processar entries
    const entries: unknown[] = Array.isArray((body as any).entry) ? (body as any).entry : []

    for (const rawEntry of entries) {
      const entry = rawEntry as Record<string, unknown>
      const messaging: unknown[] = Array.isArray((entry as any).messaging) ? (entry as any).messaging : []

      for (const rawEvent of messaging) {
        const event = rawEvent as Record<string, unknown>

        const senderId   = String((event.sender as any)?.id ?? (body as any).senderId ?? '')
        const senderName = String((event.sender as any)?.name ?? (body as any).senderName ?? '')
        const messageText = (event.message as any)?.text
          ?? (event.postback as any)?.title
          ?? String((body as any).text ?? '')

        if (!senderId || !messageText) continue

        // 5. Extrair UTMs da referral/entry data
        const utmData = extractUTMs(entry)

        // 6. Upsert lead
        let lead = await prisma.lead.findFirst({
          where: { companyId, phone: senderId, archived: false },
        })

        if (!lead) {
          lead = await prisma.lead.create({
            data: {
              companyId,
              name: senderName || `Instagram ${senderId}`,
              phone: senderId,
              source: 'INSTAGRAM',
              stage: 'NOVO',
              temperature: 'FRIO',
              lastContactAt: new Date(),
              ...utmData,
            },
          })
        }

        // 7. Salvar mensagem
        await prisma.message.create({
          data: {
            leadId: lead.id,
            sender: 'LEAD',
            content: messageText,
          },
        })

        await prisma.lead.update({
          where: { id: lead.id },
          data: { lastContactAt: new Date() },
        })

        await prisma.auditLog.create({
          data: {
            companyId,
            action: 'WEBHOOK_RECEIVED',
            resource: 'Instagram',
            resourceId: lead.id,
          },
        })

        // 8. IA (se habilitada)
        if (company.iaEnabled) {
          const skillType = lead.stage === 'NOVO' ? 'QUALIFICACAO' as const : 'FOLLOW_UP' as const

          const skill = await prisma.agentSkill.findUnique({
            where: { companyId_skillType: { companyId, skillType } },
          })

          if (skill?.enabled) {
            const prompt = skill.prompt.replace(/{nomeEmpresa}/g, company.name)
            try {
              const response = await callLLMWithSystem(prompt, messageText)
              await sleep(skill.delaySeconds * 1000)
              await prisma.message.create({
                data: { leadId: lead.id, sender: 'SOLVEX', content: response, skill: skillType },
              })
            } catch (aiErr) {
              log('error', '[Instagram] AI error', { error: (aiErr as Error).message, leadId: lead.id })
            }
          }
        }
      }
    }

    return NextResponse.json(
      { processed: true },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    log('error', '[Instagram] Webhook error', { error: (error as Error).message, companyId })
    return NextResponse.json(
      { processed: false, error: 'Erro ao processar webhook' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
