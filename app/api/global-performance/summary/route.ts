import { NextRequest, NextResponse } from 'next/server'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { getGPSummary } from '@/lib/gp-sync'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const summary = await getGPSummary(auth.companyId)

    return NextResponse.json(summary, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('GP summary error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar resumo GP' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
