import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const ads = await prisma.generatedAd.findMany({
      where: { companyId: auth.companyId },
      orderBy: { createdAt: 'desc' },
      include: {
        property: { select: { name: true } },
      },
    })

    return NextResponse.json({ ads, total: ads.length }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Generated ads GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar anúncios' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
