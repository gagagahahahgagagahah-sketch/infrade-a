import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { callLLMWithSystem } from '@/lib/llm'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const testSchema = z.object({
  testMessage: z.string().min(1),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { type } = await params
    const body = await req.json()
    const { testMessage } = testSchema.parse(body)

    const skill = await prisma.agentSkill.findUnique({
      where: {
        companyId_skillType: {
          companyId: auth.companyId,
          skillType: type as 'QUALIFICACAO' | 'AGENDAMENTO' | 'FOLLOW_UP',
        },
      },
    })

    if (!skill) {
      return NextResponse.json(
        { error: 'Skill não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const company = await prisma.company.findUnique({
      where: { id: auth.companyId },
      select: { name: true },
    })

    const prompt = skill.prompt.replace(/{nomeEmpresa}/g, company?.name || 'Nossa Empresa')

    const response = await callLLMWithSystem(prompt, testMessage)

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'AI_CALL',
        resource: 'AgentSkill',
        resourceId: skill.id,
        changes: { testMessage, response: response.substring(0, 200) },
      },
    })

    return NextResponse.json({
      response,
      skill: type,
      delaySeconds: skill.delaySeconds,
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Skill test error:', error)
    return NextResponse.json(
      { error: 'Erro ao testar skill' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
