import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(req.url)
    const segmento = searchParams.get('segmento')
    const ativo = searchParams.get('ativo')

    const where: Record<string, unknown> = { companyId: auth.companyId }
    if (segmento) where.segmento = segmento
    if (ativo !== null) where.ativo = ativo === 'true'

    const fichas = await prisma.globalPerformance.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(fichas, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('GlobalPerformance GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar fichas' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const createGPSchema = z.object({
  gpCode: z.string().min(1),
  segmento: z.string().min(1),
  contexto: z.string().default(''),
  estruturaVencedora: z.record(z.string(), z.unknown()).default({}),
  criativoVencedor: z.record(z.string(), z.unknown()).default({}),
  copyPadrao: z.record(z.string(), z.unknown()).default({}),
  fatoresSucesso: z.array(z.string()).default([]),
  benchmarkCPL: z.record(z.string(), z.unknown()).default({}),
  benchmarkCTR: z.record(z.string(), z.unknown()).default({}),
  fonteOrigem: z.string().default('MANUAL'),
  scorePerformance: z.number().default(0),
  ativo: z.boolean().default(true),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (!['ADMIN', 'SUPER_ADMIN'].includes(auth.user.role)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const body = await req.json()
    const data = createGPSchema.parse(body)

    const ficha = await prisma.globalPerformance.create({
      data: {
        companyId: auth.companyId,
        ...(data as any),
      },
    })

    return NextResponse.json(ficha, {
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
    console.error('GlobalPerformance POST error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar ficha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
