import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { decrypt } from '@/lib/crypto'
import { corsHeaders } from '@/lib/cors'

function maskToken(token: string): string {
  if (token.length <= 8) return '****'
  return token.substring(0, 4) + '****' + token.substring(token.length - 4)
}

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const integrations = await prisma.integration.findMany({
      where: { companyId: auth.companyId },
    })

    const masked = integrations.map(i => ({
      ...i,
      tokenEnc: i.tokenEnc ? maskToken(i.tokenEnc) : null,
    }))

    return NextResponse.json(masked, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Integrations GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar integrações' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
