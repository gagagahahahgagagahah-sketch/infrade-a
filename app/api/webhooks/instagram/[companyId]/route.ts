import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { callLLMWithSystem } from '@/lib/llm'
import { corsHeaders } from '@/lib/cors'

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  try {
    const { companyId } = await params
    const body = await req.json()

    const senderId = body.sender?.id || body.senderId || ''
    const senderName = body.sender?.name || body.senderName || ''
    const message = body.message?.text || body.text || ''

    if (!senderId || !message) {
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
      where: { companyId, phone: senderId, archived: false },
    })

    if (!lead) {
      lead = await prisma.lead.create({
        data: {
          companyId,
          name: senderName || senderId,
          phone: senderId,
          source: 'INSTAGRAM',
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
        resource: 'Instagram',
        resourceId: lead.id,
      },
    })

    let solvexResponse = null

    if (company.iaEnabled) {
      const skillType = lead.stage === 'NOVO' ? 'QUALIFICACAO' as const : 'FOLLOW_UP' as const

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
    console.error('Instagram webhook error:', error)
    return NextResponse.json(
      { processed: false, error: 'Erro ao processar webhook' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
