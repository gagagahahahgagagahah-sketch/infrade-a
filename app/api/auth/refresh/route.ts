import { NextRequest, NextResponse } from 'next/server'
import { validateToken, generateToken, generateRefreshToken } from '@/lib/auth'
import { corsHeaders } from '@/lib/cors'

export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get('solvex_refresh')?.value

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token não fornecido' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const decoded = validateToken(refreshToken)
    if (!decoded) {
      return NextResponse.json(
        { error: 'Refresh token inválido ou expirado' },
        { status: 401, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const tokenPayload = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      companyId: decoded.companyId,
    }

    const newAccessToken = generateToken(tokenPayload)
    const newRefreshToken = generateRefreshToken(tokenPayload)

    const res = NextResponse.json(
      { accessToken: newAccessToken },
      { headers: corsHeaders(req.headers.get('origin')) }
    )

    res.cookies.set('solvex_token', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/',
    })

    // Token rotation: emit new refresh token
    res.cookies.set('solvex_refresh', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    })

    return res
  } catch {
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
