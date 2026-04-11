import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const updateCampaignSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  totalSpend: z.number().min(0).optional(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  active: z.boolean().optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = updateCampaignSchema.parse(body)

    // Verify ownership before updating
    const existing = await prisma.campaign.findFirst({
      where: { id, companyId: auth.companyId },
    })
    if (!existing) {
      return NextResponse.json(
        { error: 'Campanha não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const updated = await prisma.campaign.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.totalSpend !== undefined && { totalSpend: data.totalSpend }),
        ...(data.active !== undefined && { active: data.active }),
        ...(data.startDate !== undefined && {
          startDate: data.startDate ? new Date(data.startDate) : null,
        }),
        ...(data.endDate !== undefined && {
          endDate: data.endDate ? new Date(data.endDate) : null,
        }),
      },
    })

    return NextResponse.json(updated, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao atualizar campanha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const existing = await prisma.campaign.findFirst({
      where: { id, companyId: auth.companyId },
    })
    if (!existing) {
      return NextResponse.json(
        { error: 'Campanha não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    await prisma.campaign.delete({ where: { id } })
    return new Response(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    return NextResponse.json(
      { error: 'Erro ao deletar campanha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
