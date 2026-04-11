import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { comparePassword, generateToken, generateRefreshToken } from '@/lib/auth'
import { setCookies } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { rateLimit } from '@/lib/rate-limiter'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
    const isServiceAuth = req.headers.get('x-service-auth') === 'n8n'
    // A7: Service accounts (n8n) get higher limits, normal users get 30/min
    const maxAttempts = isServiceAuth ? 120 : 30
    const rl = await Promise.resolve(rateLimit(`login:${ip}`, maxAttempts, 60000))
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Muitas tentativas. Tente novamente em alguns segundos.' },
        { status: 429, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const body = await req.json()
    const { email, password } = loginSchema.parse(body)

    const user = await prisma.user.findUnique({
      where: { email },
      include: { company: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Credenciais inválidas' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const valid = await comparePassword(password, user.passwordHash)
    if (!valid) {
      return NextResponse.json(
        { error: 'Credenciais inválidas' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    }

    const accessToken = generateToken(tokenPayload)
    const refreshToken = generateRefreshToken(tokenPayload)

    await prisma.auditLog.create({
      data: {
        companyId: user.companyId,
        userId: user.id,
        action: 'LOGIN',
        resource: 'Auth',
      },
    })

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          companyId: user.companyId,
          firstAccess: user.firstAccess,
        },
        // accessToken is set as HttpOnly cookie — NOT returned in body to prevent XSS theft
      },
      { headers: corsHeaders(req.headers.get('origin')) }
    )

    setCookies(res, accessToken, refreshToken)
    return res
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
