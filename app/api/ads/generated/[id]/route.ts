import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const ad = await prisma.generatedAd.findFirst({
      where: { id, companyId: auth.companyId },
      include: {
        property: { select: { name: true } },
      },
    })

    if (!ad) {
      return NextResponse.json(
        { error: 'Anúncio não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    return NextResponse.json(ad, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Generated ad GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar anúncio' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const updateAdSchema = z.object({
  propostaValor: z.string().optional(),
  copies: z.record(z.string(), z.unknown()).optional(),
  hooks: z.array(z.string()).optional(),
  estruturaCampanha: z.record(z.string(), z.unknown()).optional(),
  briefCriativo: z.record(z.string(), z.unknown()).optional(),
  configTecnica: z.record(z.string(), z.unknown()).optional(),
  metricasAlvo: z.record(z.string(), z.unknown()).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = updateAdSchema.parse(body)

    const existing = await prisma.generatedAd.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Anúncio não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const updated = await prisma.generatedAd.update({
      where: { id },
      data: data as any,
    })

    return NextResponse.json(updated, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Generated ad PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar anúncio' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const existing = await prisma.generatedAd.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Anúncio não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    await prisma.generatedAd.delete({ where: { id } })

    return NextResponse.json(
      { message: 'Anúncio removido' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Generated ad DELETE error:', error)
    return NextResponse.json(
      { error: 'Erro ao remover anúncio' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
