import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function POST(req: NextRequest) {
  try {
    // Bloquear em produção
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Seed desabilitado em produção' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const demoLeads = [
      { name: 'Maria Silva', phone: '5511999990001', source: 'WHATSAPP' as const, stage: 'NOVO' as const, temperature: 'FRIO' as const },
      { name: 'João Santos', phone: '5511999990002', source: 'INSTAGRAM' as const, stage: 'EM_CONTATO' as const, temperature: 'MORNO' as const },
      { name: 'Ana Costa', phone: '5511999990003', source: 'FACEBOOK' as const, stage: 'QUALIFICADO' as const, temperature: 'QUENTE' as const, vgvPotencial: 450000 },
      { name: 'Pedro Oliveira', phone: '5511999990004', source: 'GOOGLE' as const, stage: 'AGENDAMENTO' as const, temperature: 'QUENTE' as const, vgvPotencial: 380000 },
      { name: 'Carla Mendes', phone: '5511999990005', source: 'PORTAL' as const, stage: 'PROPOSTA' as const, temperature: 'QUENTE' as const, vgvPotencial: 520000 },
      { name: 'Roberto Lima', phone: '5511999990006', source: 'INDICACAO' as const, stage: 'NEGOCIACAO' as const, temperature: 'QUENTE' as const, vgvPotencial: 890000 },
      { name: 'Fernanda Alves', phone: '5511999990007', source: 'MANUAL' as const, stage: 'NOVO' as const, temperature: 'FRIO' as const },
      { name: 'Lucas Pereira', phone: '5511999990008', source: 'WHATSAPP' as const, stage: 'EM_CONTATO' as const, temperature: 'MORNO' as const, vgvPotencial: 320000 },
      { name: 'Juliana Rocha', phone: '5511999990009', source: 'INSTAGRAM' as const, stage: 'QUALIFICADO' as const, temperature: 'MORNO' as const, vgvPotencial: 280000 },
      { name: 'Marcos Souza', phone: '5511999990010', source: 'FACEBOOK' as const, stage: 'GANHO' as const, temperature: 'QUENTE' as const, vgvPotencial: 450000 },
    ]

    for (const lead of demoLeads) {
      await prisma.lead.create({
        data: {
          companyId: auth.companyId,
          name: lead.name,
          phone: lead.phone,
          source: lead.source,
          stage: lead.stage,
          temperature: lead.temperature,
          vgvPotencial: lead.vgvPotencial,
          lastContactAt: new Date(),
        },
      })
    }

    return NextResponse.json(
      { message: `${demoLeads.length} leads demo criados` },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Demo leads error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar leads demo' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
