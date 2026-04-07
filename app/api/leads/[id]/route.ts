import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate, requireRole } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { updateGPAfterLeadChange } from '@/lib/gp-sync'
import { z } from 'zod'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const lead = await prisma.lead.findFirst({
      where: { id, companyId: auth.companyId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 10,
        },
        property: { select: { name: true } },
        user: { select: { name: true } },
      },
    })

    if (!lead) {
      return NextResponse.json(
        { error: 'Lead não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    return NextResponse.json(lead, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Lead GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar lead' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const updateLeadSchema = z.object({
  stage: z.enum(['NOVO', 'EM_CONTATO', 'QUALIFICADO', 'AGENDAMENTO', 'PROPOSTA', 'NEGOCIACAO', 'GANHO', 'PERDIDO']).optional(),
  temperature: z.enum(['FRIO', 'MORNO', 'QUENTE']).optional(),
  priority: z.enum(['BAIXA', 'MEDIA', 'ALTA']).optional(),
  vgvPotencial: z.number().nullable().optional(),
  propertyId: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  assignedTo: z.string().nullable().optional(),
  lastContactAt: z.string().nullable().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = updateLeadSchema.parse(body)

    const existing = await prisma.lead.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Lead não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const updateData: Record<string, unknown> = { ...data }
    if (data.lastContactAt) {
      updateData.lastContactAt = new Date(data.lastContactAt)
    } else if (data.stage && data.stage !== existing.stage) {
      updateData.lastContactAt = new Date()
    }

    const lead = await prisma.lead.update({
      where: { id },
      data: updateData,
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'UPDATE',
        resource: 'Lead',
        resourceId: id,
        changes: data,
      },
    })

    if (data.stage && data.stage !== existing.stage) {
      updateGPAfterLeadChange(auth.companyId, id, existing.stage, data.stage).catch(err =>
        console.error('GP sync error (non-blocking):', err)
      )
    }

    return NextResponse.json(lead, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Lead PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar lead' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    // Apenas ADMIN+ pode arquivar leads
    if (!requireRole('ADMIN')(auth.user.role)) {
      return NextResponse.json(
        { error: 'Permissão insuficiente. Apenas administradores podem arquivar leads.' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const { id } = await params

    const existing = await prisma.lead.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Lead não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    await prisma.lead.update({
      where: { id },
      data: { archived: true },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'DELETE',
        resource: 'Lead',
        resourceId: id,
      },
    })

    return NextResponse.json(
      { message: 'Lead arquivado' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Lead DELETE error:', error)
    return NextResponse.json(
      { error: 'Erro ao arquivar lead' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
