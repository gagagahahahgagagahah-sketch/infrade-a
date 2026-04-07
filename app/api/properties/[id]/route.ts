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

    const property = await prisma.property.findFirst({
      where: { id, companyId: auth.companyId },
      include: {
        leads: {
          where: { archived: false },
          select: { id: true, name: true, stage: true, temperature: true },
        },
      },
    })

    if (!property) {
      return NextResponse.json(
        { error: 'Imóvel não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    return NextResponse.json(property, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Property GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar imóvel' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const updatePropertySchema = z.object({
  name: z.string().min(1).optional(),
  type: z.enum(['APARTAMENTO', 'CASA', 'COMERCIAL', 'TERRENO', 'COBERTURA']).optional(),
  status: z.enum(['LANCAMENTO', 'EM_OBRAS', 'PRONTO', 'ENCERRADO']).optional(),
  city: z.string().min(1).optional(),
  neighborhood: z.string().min(1).optional(),
  totalUnits: z.number().int().positive().optional(),
  availableUnits: z.number().int().min(0).optional(),
  averageTicket: z.number().positive().optional(),
  pricePerSqm: z.number().nullable().optional(),
  minArea: z.number().nullable().optional(),
  maxArea: z.number().nullable().optional(),
  minBedrooms: z.number().int().nullable().optional(),
  maxBedrooms: z.number().int().nullable().optional(),
  parkingSpots: z.number().int().nullable().optional(),
  features: z.array(z.string()).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = updatePropertySchema.parse(body)

    const existing = await prisma.property.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Imóvel não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const property = await prisma.property.update({
      where: { id },
      data,
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'UPDATE',
        resource: 'Property',
        resourceId: id,
        changes: data,
      },
    })

    return NextResponse.json(property, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Property PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar imóvel' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const existing = await prisma.property.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Imóvel não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    await prisma.property.update({
      where: { id },
      data: { archived: true },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'DELETE',
        resource: 'Property',
        resourceId: id,
      },
    })

    return NextResponse.json(
      { message: 'Imóvel arquivado' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Property DELETE error:', error)
    return NextResponse.json(
      { error: 'Erro ao arquivar imóvel' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
