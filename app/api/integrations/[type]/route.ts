import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { encrypt, decrypt } from '@/lib/crypto'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const updateIntegrationSchema = z.object({
  token: z.string().optional(),
  config: z.record(z.string(), z.unknown()).optional(),
  webhookUrl: z.string().optional(),
  connected: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { type } = await params
    const body = await req.json()
    const data = updateIntegrationSchema.parse(body)

    const updateData: Record<string, unknown> = {}
    if (data.token) updateData.tokenEnc = encrypt(data.token)
    if (data.config !== undefined) updateData.config = data.config
    if (data.webhookUrl !== undefined) updateData.webhookUrl = data.webhookUrl
    if (data.connected !== undefined) updateData.connected = data.connected

    const integration = await prisma.integration.upsert({
      where: {
        companyId_type: {
          companyId: auth.companyId,
          type: type as 'WHATSAPP' | 'INSTAGRAM' | 'META_ADS' | 'APIFY' | 'N8N' | 'GOOGLE',
        },
      },
      create: {
        companyId: auth.companyId,
        type: type as 'WHATSAPP' | 'INSTAGRAM' | 'META_ADS' | 'APIFY' | 'N8N' | 'GOOGLE',
        ...updateData,
      },
      update: updateData,
    })

    return NextResponse.json(integration, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Integration PATCH error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar integração' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { type } = await params

    await prisma.integration.updateMany({
      where: { companyId: auth.companyId, type: type as 'WHATSAPP' | 'INSTAGRAM' | 'META_ADS' | 'APIFY' | 'N8N' | 'GOOGLE' },
      data: { tokenEnc: null, config: {}, connected: false },
    })

    return NextResponse.json(
      { message: 'Integração removida' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Integration DELETE error:', error)
    return NextResponse.json(
      { error: 'Erro ao remover integração' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
