import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateServiceToken as genSvcToken } from '@/lib/auth'
import { authenticate, requireRole } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const serviceTokenSchema = z.object({
  expiresIn: z.string().default('30d'),
  service: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (!requireRole('ADMIN')(auth.user.role)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const body = await req.json()
    const { expiresIn, service } = serviceTokenSchema.parse(body)

    const token = genSvcToken(
      {
        userId: 'service',
        email: `service@${service}`,
        role: 'SERVICE',
        companyId: auth.companyId,
        service,
      },
      expiresIn
    )

    const expiresAt = new Date()
    const match = expiresIn.match(/^(\d+)(d|h|m|s)$/)
    if (match) {
      const value = parseInt(match[1])
      const unit = match[2]
      if (unit === 'd') expiresAt.setDate(expiresAt.getDate() + value)
      else if (unit === 'h') expiresAt.setHours(expiresAt.getHours() + value)
      else if (unit === 'm') expiresAt.setMinutes(expiresAt.getMinutes() + value)
      else if (unit === 's') expiresAt.setSeconds(expiresAt.getSeconds() + value)
    }

    await prisma.serviceToken.create({
      data: {
        companyId: auth.companyId,
        token,
        service,
        role: 'SERVICE',
        expiresAt,
      },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'TOKEN_GENERATED',
        resource: 'ServiceToken',
        changes: { service, expiresIn },
      },
    })

    return NextResponse.json(
      { token, expiresAt: expiresAt.toISOString(), service },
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
