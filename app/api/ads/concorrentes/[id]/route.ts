import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const updateConcorrenteSchema = z.object({
  brand: z.string().min(1).optional(),
  type: z.string().min(1).optional(),
  copy: z.string().min(1).optional(),
  mediaUrls: z.array(z.string()).optional(),
  engagement: z.record(z.string(), z.unknown()).optional(),
  daysActive: z.number().int().optional(),
  platform: z.string().min(1).optional(),
  publishedAt: z.string().optional(),
  analise: z.record(z.string(), z.unknown()).optional(),
  scoreGeral: z.number().optional(),
  gpCandidate: z.boolean().optional(),
  auditoriaMaster: z.record(z.string(), z.unknown()).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = updateConcorrenteSchema.parse(body)

    const existing = await prisma.adsConcorrencia.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Concorrente não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const updateData: Record<string, unknown> = { ...data }
    if (data.publishedAt) updateData.publishedAt = new Date(data.publishedAt)

    const updated = await prisma.adsConcorrencia.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(updated, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Concorrente PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar concorrente' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const existing = await prisma.adsConcorrencia.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Concorrente não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    await prisma.adsConcorrencia.delete({ where: { id } })

    return NextResponse.json(
      { message: 'Concorrente removido' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Concorrente DELETE error:', error)
    return NextResponse.json(
      { error: 'Erro ao remover concorrente' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
