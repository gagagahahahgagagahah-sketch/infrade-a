import { NextRequest, NextResponse } from 'next/server'
import { validateToken, TokenPayload } from './auth'
import { prisma } from './prisma'
import { corsHeaders } from './cors'

export interface AuthContext {
  user: { id: string; email: string; role: string; name: string }
  decoded: TokenPayload
  companyId: string
}

export async function authenticate(req: NextRequest): Promise<AuthContext | NextResponse> {
  const cookieToken = req.cookies.get('solvex_token')?.value
  const headerToken = req.headers.get('authorization')?.replace('Bearer ', '')
  const token = cookieToken || headerToken

  if (!token) {
    return NextResponse.json({ error: 'Token não fornecido' }, { status: 401, headers: corsHeaders(req.headers.get('origin')) })
  }

  const decoded = validateToken(token)
  if (!decoded) {
    return NextResponse.json({ error: 'Token inválido ou expirado' }, { status: 401, headers: corsHeaders(req.headers.get('origin')) })
  }

  if (decoded.role === 'SERVICE' || decoded.role === 'N8N_SERVICE') {
    const serviceToken = await prisma.serviceToken.findUnique({
      where: { token }
    })
    if (!serviceToken || serviceToken.revokedAt || serviceToken.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Token de serviço inválido ou revogado' }, { status: 401, headers: corsHeaders(req.headers.get('origin')) })
    }
    return {
      user: { id: 'service', email: 'service@solvex', role: decoded.role, name: 'Service' },
      decoded,
      companyId: decoded.companyId,
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: { id: true, email: true, role: true, name: true, companyId: true }
  })

  if (!user) {
    return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 401, headers: corsHeaders(req.headers.get('origin')) })
  }

  return {
    user: { id: user.id, email: user.email, role: user.role, name: user.name },
    decoded,
    companyId: user.companyId,
  }
}

export function requireRole(minRole: 'AGENT' | 'ADMIN' | 'SUPER_ADMIN') {
  const hierarchy: Record<string, number> = { AGENT: 1, ADMIN: 2, SUPER_ADMIN: 3, SERVICE: 2, N8N_SERVICE: 2 }
  return (role: string) => (hierarchy[role as keyof typeof hierarchy] || 0) >= hierarchy[minRole]
}

export function setCookies(res: NextResponse, token: string, refreshToken: string): NextResponse {
  const isProd = process.env.NODE_ENV === 'production'
  res.cookies.set('solvex_token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 60 * 60, // 1h — matches access token lifetime
    path: '/',
  })
  res.cookies.set('solvex_refresh', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  })
  return res
}
