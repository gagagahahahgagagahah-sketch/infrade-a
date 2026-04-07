import { NextRequest, NextResponse } from 'next/server'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { syncGPFromLeads } from '@/lib/gp-sync'

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    await syncGPFromLeads(auth.companyId)

    return NextResponse.json(
      { message: 'Global Performance sincronizado com sucesso' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('GP sync error:', error)
    return NextResponse.json(
      { error: 'Erro ao sincronizar Global Performance' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
