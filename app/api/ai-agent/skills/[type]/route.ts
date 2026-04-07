import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { type } = await params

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

    return NextResponse.json(skill, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Skill GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar skill' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const updateSkillSchema = z.object({
  prompt: z.string().min(1).optional(),
  delaySeconds: z.number().int().min(0).max(120).optional(),
  enabled: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { type } = await params
    const body = await req.json()
    const data = updateSkillSchema.parse(body)

    const existing = await prisma.agentSkill.findUnique({
      where: {
        companyId_skillType: {
          companyId: auth.companyId,
          skillType: type as 'QUALIFICACAO' | 'AGENDAMENTO' | 'FOLLOW_UP',
        },
      },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Skill não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    let promptHistory = existing.promptHistory as Array<{ prompt: string; updatedAt: string }>
    if (data.prompt && data.prompt !== existing.prompt) {
      promptHistory = [
        { prompt: existing.prompt, updatedAt: existing.updatedAt.toISOString() },
        ...promptHistory,
      ].slice(0, 5)
    }

    const skill = await prisma.agentSkill.update({
      where: {
        companyId_skillType: {
          companyId: auth.companyId,
          skillType: type as 'QUALIFICACAO' | 'AGENDAMENTO' | 'FOLLOW_UP',
        },
      },
      data: {
        ...data,
        promptHistory,
      },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'UPDATE',
        resource: 'AgentSkill',
        resourceId: skill.id,
        changes: data,
      },
    })

    return NextResponse.json(skill, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Skill PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar skill' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
