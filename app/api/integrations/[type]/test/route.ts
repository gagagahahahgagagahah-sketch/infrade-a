import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { decrypt } from '@/lib/crypto'
import { corsHeaders } from '@/lib/cors'

export async function POST(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { type } = await params

    const integration = await prisma.integration.findUnique({
      where: {
        companyId_type: {
          companyId: auth.companyId,
          type: type as 'WHATSAPP' | 'INSTAGRAM' | 'META_ADS' | 'APIFY' | 'N8N' | 'GOOGLE',
        },
      },
    })

    if (!integration || !integration.tokenEnc) {
      return NextResponse.json(
        { connected: false, error: 'Token não configurado' },
        { headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const token = decrypt(integration.tokenEnc)
    let connected = false
    let details = ''

    try {
      if (type === 'WHATSAPP') {
        const megaBase = process.env.MEGAAPI_BASE_URL || 'https://api.megaapi.com.br'
        const config = integration.config as Record<string, string>
        const instanceId = config?.instanceId || ''
        if (instanceId) {
          const res = await fetch(`${megaBase}/rest/instance/status/${instanceId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          connected = res.ok
          details = res.ok ? 'Conectado' : 'Erro de conexão'
        }
      } else if (type === 'INSTAGRAM' || type === 'META_ADS') {
        const res = await fetch(`https://graph.facebook.com/me?access_token=${token}`)
        connected = res.ok
        details = res.ok ? 'Token válido' : 'Token inválido'
      }
    } catch {
      connected = false
      details = 'Erro ao conectar'
    }

    return NextResponse.json(
      { connected, details },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Integration test error:', error)
    return NextResponse.json(
      { connected: false, error: 'Erro ao testar integração' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
