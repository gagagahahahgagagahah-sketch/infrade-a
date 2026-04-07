import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const lead = await prisma.lead.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!lead) {
      return NextResponse.json(
        { error: 'Lead não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { leadId: id },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where: { leadId: id } }),
    ])

    return NextResponse.json(
      { messages, total },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Messages GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar mensagens' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const createMessageSchema = z.object({
  content: z.string().min(1),
  sender: z.enum(['LEAD', 'HUMAN', 'SOLVEX']),
  skill: z.enum(['QUALIFICACAO', 'AGENDAMENTO', 'FOLLOW_UP']).optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params
    const body = await req.json()
    const data = createMessageSchema.parse(body)

    const lead = await prisma.lead.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!lead) {
      return NextResponse.json(
        { error: 'Lead não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const message = await prisma.message.create({
      data: {
        leadId: id,
        sender: data.sender,
        content: data.content,
        skill: data.skill,
      },
    })

    if (data.sender === 'HUMAN') {
      await prisma.lead.update({
        where: { id },
        data: { lastContactAt: new Date() },
      })

      // === ENVIAR NO WHATSAPP via Evolution API ===
      const evolutionApiUrl = process.env.EVOLUTION_API_URL || 'http://3.12.166.63:8080'
      const evolutionApiKey = process.env.EVOLUTION_API_KEY || 'solvex_master_secret_2026'
      const evolutionInstance = process.env.EVOLUTION_INSTANCE || 'solvex_instance'
      if (evolutionApiKey && lead.phone) {
        try {
          const remoteJid = lead.phone.includes('@') ? lead.phone : `${lead.phone}@s.whatsapp.net`
          await fetch(`${evolutionApiUrl}/message/sendText/${evolutionInstance}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': evolutionApiKey,
            },
            body: JSON.stringify({
              number: remoteJid,
              textMessage: { text: data.content }
            }),
          })
        } catch (sendErr) {
          console.error('Evolution API send error (human reply):', sendErr)
        }
      }

      // === BLOQUEAR ALICE (IA) ===
      // Marca o lead com flag de intervenção humana no banco
      // O n8n Alice checa lastContactAt + sender=HUMAN para detectar bloqueio
      // Se N8N_BASE_URL estiver configurado, notifica via webhook
      const n8nUrl = process.env.N8N_BASE_URL
      if (n8nUrl) {
        try {
          await fetch(`${n8nUrl}/webhook/alice-human-block`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone: lead.phone,
              leadId: id,
              action: 'BLOCK_AI',
              ttlSeconds: 900,
            }),
          }).catch(() => {}) // fire-and-forget
        } catch {
          // não bloqueia o fluxo se n8n estiver offline
        }
      }
    }

    return NextResponse.json(message, {
      status: 201,
      headers: corsHeaders(req.headers.get('origin')),
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Messages POST error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar mensagem' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
