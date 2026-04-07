import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const execution = await prisma.workflowExecution.findFirst({
      where: { companyId: auth.companyId, workflow: 'SPY' },
      orderBy: { startedAt: 'desc' },
    })

    if (!execution) {
      return NextResponse.json(
        { status: 'NUNCA_EXECUTADO' },
        { headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const count = await prisma.adsConcorrencia.count({
      where: { companyId: auth.companyId },
    })

    return NextResponse.json({
      status: execution.status,
      progress: execution.progress,
      count,
      result: execution.result,
      error: execution.error,
      startedAt: execution.startedAt,
      completedAt: execution.completedAt,
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Spy status error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar status' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
