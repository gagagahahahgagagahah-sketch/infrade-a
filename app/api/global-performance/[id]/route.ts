import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const updateGPSchema = z.object({
  segmento: z.string().min(1).optional(),
  contexto: z.string().optional(),
  estruturaVencedora: z.record(z.string(), z.unknown()).optional(),
  criativoVencedor: z.record(z.string(), z.unknown()).optional(),
  copyPadrao: z.record(z.string(), z.unknown()).optional(),
  fatoresSucesso: z.array(z.string()).optional(),
  benchmarkCPL: z.record(z.string(), z.unknown()).optional(),
  benchmarkCTR: z.record(z.string(), z.unknown()).optional(),
  fonteOrigem: z.string().optional(),
  scorePerformance: z.number().optional(),
  ativo: z.boolean().optional(),
})

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const ficha = await prisma.globalPerformance.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!ficha) {
      return NextResponse.json(
        { error: 'Ficha não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    return NextResponse.json(ficha, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('GlobalPerformance GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar ficha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = updateGPSchema.parse(body)

    const existing = await prisma.globalPerformance.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Ficha não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const ficha = await prisma.globalPerformance.update({
      where: { id },
      data: data as any,
    })

    return NextResponse.json(ficha, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('GlobalPerformance PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar ficha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
