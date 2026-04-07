import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate, requireRole } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (!requireRole('SUPER_ADMIN')(auth.user.role)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const { id } = await params

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true, leads: true, properties: true },
        },
      },
    })

    if (!company) {
      return NextResponse.json(
        { error: 'Empresa não encontrada' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    return NextResponse.json(company, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Admin company GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar empresa' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const updateCompanySchema = z.object({
  status: z.enum(['ATIVO', 'SUSPENSO', 'TRIAL']).optional(),
  plan: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).optional(),
  iaEnabled: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (!requireRole('SUPER_ADMIN')(auth.user.role)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const { id } = await params
    const body = await req.json()
    const data = updateCompanySchema.parse(body)

    const company = await prisma.company.update({
      where: { id },
      data,
    })

    return NextResponse.json(company, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Admin company PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar empresa' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (!requireRole('SUPER_ADMIN')(auth.user.role)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const { id } = await params

    await prisma.company.update({
      where: { id },
      data: { status: 'EXCLUIDO', deletedAt: new Date() },
    })

    return NextResponse.json(
      { message: 'Empresa removida' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Admin company DELETE error:', error)
    return NextResponse.json(
      { error: 'Erro ao remover empresa' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
