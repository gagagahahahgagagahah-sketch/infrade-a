import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (auth.user.role !== 'SUPER_ADMIN' && auth.user.role !== 'SERVICE' && auth.user.role !== 'N8N_SERVICE') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: corsHeaders(req.headers.get('origin')) })
    }

    const companies = await prisma.company.findMany({
      where: { status: 'ATIVO' },
      select: { id: true, name: true, plan: true }
    })

    return NextResponse.json({ companies }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('List Companies error:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders(req.headers.get('origin')) })
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
