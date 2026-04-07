import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate, requireRole } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const revokeSchema = z.object({
  tokenId: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (!requireRole('SUPER_ADMIN')(auth.user.role)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const body = await req.json()
    const { tokenId } = revokeSchema.parse(body)

    const serviceToken = await prisma.serviceToken.findFirst({
      where: { id: tokenId, companyId: auth.companyId },
    })

    if (!serviceToken) {
      return NextResponse.json(
        { error: 'Token não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    await prisma.serviceToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'TOKEN_REVOKED',
        resource: 'ServiceToken',
        resourceId: tokenId,
      },
    })

    return NextResponse.json(
      { message: 'Token revogado com sucesso' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
