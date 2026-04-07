import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

const STAGE_PROBABILITY: Record<string, number> = {
  NOVO: 0.10,
  EM_CONTATO: 0.20,
  QUALIFICADO: 0.35,
  AGENDAMENTO: 0.50,
  PROPOSTA: 0.65,
  NEGOCIACAO: 0.80,
  GANHO: 1.00,
  PERDIDO: 0.00,
}

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    let targetCompanyId = auth.companyId
    if (auth.user.role === 'SERVICE' || auth.user.role === 'N8N_SERVICE' || auth.user.role === 'SUPER_ADMIN') {
      const queryCompany = req.nextUrl.searchParams.get('companyId')
      if (queryCompany) targetCompanyId = queryCompany
    }


    const leads = await prisma.lead.findMany({
      where: { companyId: targetCompanyId, archived: false },
      include: {
        user: { select: { name: true } },
        property: { select: { name: true } },
      },
      orderBy: { lastContactAt: 'desc' },
    })

    const stages: Record<string, {
      leads: typeof leads
      count: number
      vgvTotal: number
      vgvPonderado: number
    }> = {}

    const stageNames = ['NOVO', 'EM_CONTATO', 'QUALIFICADO', 'AGENDAMENTO', 'PROPOSTA', 'NEGOCIACAO', 'GANHO', 'PERDIDO']

    for (const stage of stageNames) {
      stages[stage] = { leads: [], count: 0, vgvTotal: 0, vgvPonderado: 0 }
    }

    let totalVgv = 0
    let totalVgvPonderado = 0

    for (const lead of leads) {
      const stage = lead.stage
      const vgv = Number(lead.vgvPotencial) || 0
      const prob = STAGE_PROBABILITY[stage] || 0

      stages[stage].leads.push(lead)
      stages[stage].count++
      stages[stage].vgvTotal += vgv
      stages[stage].vgvPonderado += vgv * prob

      totalVgv += vgv
      totalVgvPonderado += vgv * prob
    }

    return NextResponse.json(
      {
        stages,
        totals: {
          leads: leads.length,
          vgvTotal: totalVgv,
          vgvPonderado: totalVgvPonderado,
        },
      },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Pipeline GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar pipeline' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
