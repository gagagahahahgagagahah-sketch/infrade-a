import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { callLLMWithSystem } from '@/lib/llm'
import { corsHeaders } from '@/lib/cors'
import { createHmac } from 'crypto'
import { decrypt } from '@/lib/crypto'

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  try {
    const { companyId } = await params
    const rawBody = await req.text()
    const body = JSON.parse(rawBody)

    const secret = process.env.MEGAAPI_WEBHOOK_SECRET
    if (!secret) {
      console.error('[WEBHOOK] MEGAAPI_WEBHOOK_SECRET não configurado — webhook bloqueado')
      return NextResponse.json(
        { processed: false, error: 'Webhook não configurado' },
        { status: 503, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const signature = req.headers.get('x-hub-signature')
    if (!signature) {
      return NextResponse.json(
        { processed: false, error: 'Assinatura não fornecida' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    const expectedSig = createHmac('sha256', secret).update(rawBody).digest('hex')
    if (signature !== expectedSig && signature !== `sha256=${expectedSig}`) {
      console.warn('[WEBHOOK] Assinatura HMAC inválida — possível spoofing')
      return NextResponse.json(
        { processed: false, error: 'Assinatura inválida' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const phone = body.phone || body.from || body.sender?.id || ''
    const message = body.message || body.text || body.body || ''
    const pushName = body.pushName || body.push_name || body.sender?.name || ''

    if (!phone || !message) {
      return NextResponse.json(
        { processed: false, error: 'Dados incompletos' },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { id: true, name: true, iaEnabled: true },
    })

    if (!company) {
      return NextResponse.json(
        { processed: false, error: 'Empresa não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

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
        },
      })
    }

    await prisma.message.create({
      data: {
        leadId: lead.id,
        sender: 'LEAD',
        content: message,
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
        resource: 'WhatsApp',
        resourceId: lead.id,
      },
    })

    let solvexResponse = null

    // Quando n8n está configurado, o workflow 08 cuida da IA
    // O backend só salva a mensagem do lead e retorna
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
        where: {
          companyId_skillType: { companyId, skillType },
        },
      })

      if (skill && skill.enabled) {
        const prompt = skill.prompt.replace(/{nomeEmpresa}/g, company.name)

        try {
          const response = await callLLMWithSystem(prompt, message)

          await sleep(skill.delaySeconds * 1000)

          await prisma.message.create({
            data: {
              leadId: lead.id,
              sender: 'SOLVEX',
              content: response,
              skill: skillType,
            },
          })

          solvexResponse = response

          const integration = await prisma.integration.findUnique({
            where: {
              companyId_type: { companyId, type: 'WHATSAPP' },
            },
          })

          if (integration?.tokenEnc && integration.connected) {
            try {
              const megaBase = process.env.MEGAAPI_BASE_URL || 'https://api.megaapi.com.br'
              const token = decrypt(integration.tokenEnc)

              await fetch(`${megaBase}/rest/sendMessage/text`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  phone,
                  message: response,
                }),
              })
            } catch (sendError) {
              console.error('Error sending WhatsApp message:', sendError)
            }
          }
        } catch (aiError) {
          console.error('AI error:', aiError)
        }
      }
    }

    return NextResponse.json(
      { processed: true, leadId: lead.id, solvexResponse },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('WhatsApp webhook error:', error)
    return NextResponse.json(
      { processed: false, error: 'Erro ao processar webhook' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
