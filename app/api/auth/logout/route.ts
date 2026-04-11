import { NextRequest, NextResponse } from 'next/server'
import { corsHeaders } from '@/lib/cors'
import { authenticate } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'
import { log } from '@/lib/logger'

export async function POST(req: NextRequest) {
  const auth = await authenticate(req)

  // Log the logout even if token is already invalid
  if (!(auth instanceof NextResponse)) {
    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id !== 'service' ? auth.user.id : undefined,
        action: 'LOGOUT',
        resource: 'Auth',
      },
    }).catch(err => log('error', '[Auth] Failed to write logout audit log', { error: (err as Error).message }))
  }

  const res = NextResponse.json(
    { success: true },
    { headers: corsHeaders(req.headers.get('origin')) }
  )

  // Clear both cookies
  const isProd = process.env.NODE_ENV === 'production'
  res.cookies.set('solvex_token', '', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 0,
    path: '/',
  })
  res.cookies.set('solvex_refresh', '', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 0,
    path: '/',
  })

  return res
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
