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
      select: { stage: true, vgvPotencial: true, createdAt: true },
    })

    const company = await prisma.company.findUnique({
      where: { id: targetCompanyId },
      select: { createdAt: true },
    })

    const daysSinceCreation = company
      ? Math.floor((Date.now() - company.createdAt.getTime()) / (1000 * 60 * 60 * 24))
      : 0

    const confianca =
      daysSinceCreation < 30 ? 40 :
      daysSinceCreation < 90 ? 70 : 90

    const breakdown: Array<{
      stage: string
      vgvTotal: number
      vgvPonderado: number
      leads: number
      probabilidade: number
    }> = []

    let vgvProjetado = 0

    const stageNames = ['NOVO', 'EM_CONTATO', 'QUALIFICADO', 'AGENDAMENTO', 'PROPOSTA', 'NEGOCIACAO', 'GANHO', 'PERDIDO']

    for (const stage of stageNames) {
      const stageLeads = leads.filter(l => l.stage === stage)
      const vgvTotal = stageLeads.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)
      const prob = STAGE_PROBABILITY[stage] || 0
      const vgvPonderado = vgvTotal * prob

      vgvProjetado += vgvPonderado

      if (stageLeads.length > 0) {
        breakdown.push({
          stage,
          vgvTotal: Math.round(vgvTotal),
          vgvPonderado: Math.round(vgvPonderado),
          leads: stageLeads.length,
          probabilidade: prob,
        })
      }
    }

    return NextResponse.json({
      vgvProjetado: Math.round(vgvProjetado),
      confianca,
      breakdown,
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Forecast VGV error:', error)
    return NextResponse.json(
      { error: 'Erro ao calcular forecast' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
