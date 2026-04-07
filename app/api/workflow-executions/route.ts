import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const createExecutionSchema = z.object({
  workflow: z.string().min(1),
  status: z.string().default('INICIANDO'),
})

const updateExecutionSchema = z.object({
  status: z.string().min(1),
  progress: z.number().int().min(0).max(100).optional(),
  result: z.record(z.string(), z.unknown()).optional(),
  error: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(req.url)
    const workflow = searchParams.get('workflow')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = { companyId: auth.companyId }
    if (workflow) where.workflow = workflow

    const executions = await prisma.workflowExecution.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: limit,
    })

    return NextResponse.json(
      { executions, total: executions.length },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('WorkflowExecution GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar execuções' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const data = createExecutionSchema.parse(body)

    const execution = await prisma.workflowExecution.create({
      data: {
        companyId: auth.companyId,
        workflow: data.workflow,
        status: data.status,
      },
    })

    return NextResponse.json(execution, {
      status: 201,
      headers: corsHeaders(req.headers.get('origin')),
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('WorkflowExecution POST error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar execução' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const { id, ...updateFields } = body
    const data = updateExecutionSchema.parse(updateFields)

    if (!id) {
      return NextResponse.json(
        { error: 'ID da execução é obrigatório' },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    // Verify ownership before update
    const existing = await prisma.workflowExecution.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Execução não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const updateData: Record<string, unknown> = { ...data }
    if (data.status === 'CONCLUIDO' || data.status === 'ERRO') {
      updateData.completedAt = new Date()
    }

    const execution = await prisma.workflowExecution.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(execution, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('WorkflowExecution PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar execução' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
