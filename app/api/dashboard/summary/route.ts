import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const [totalLeads, leadsHoje, leadsGanhos, allLeads, messagesHoje, messagesTotal] = await Promise.all([
      prisma.lead.count({ where: { companyId: auth.companyId, archived: false } }),
      prisma.lead.count({ where: { companyId: auth.companyId, createdAt: { gte: startOfDay } } }),
      prisma.lead.count({ where: { companyId: auth.companyId, archived: false, stage: 'GANHO' } }),
      prisma.lead.findMany({
        where: { companyId: auth.companyId, archived: false },
        select: { stage: true, vgvPotencial: true, createdAt: true },
      }),
      prisma.message.count({
        where: { lead: { companyId: auth.companyId }, createdAt: { gte: startOfDay } },
      }),
      prisma.message.count({
        where: { lead: { companyId: auth.companyId } },
      }),
    ])

    // VGV Pipeline (leads ativos)
    const vgvPipeline = allLeads
      .filter(l => !['GANHO', 'PERDIDO'].includes(l.stage))
      .reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)

    // VGV Realizado (leads ganhos)
    const vgvRealizado = allLeads
      .filter(l => l.stage === 'GANHO')
      .reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)

    // Taxa de conversão
    const taxaConversao = totalLeads > 0 ? (leadsGanhos / totalLeads) * 100 : 0

    // Impacto IA (% de leads que receberam resposta da IA)
    const impactoIA = messagesTotal > 0 ? Math.min(100, Math.round((messagesHoje / Math.max(1, totalLeads)) * 100)) : 0

    // Alertas ativos (leads sem contato há mais de 24h)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const alertasAtivos = allLeads.filter(l => {
      return !['GANHO', 'PERDIDO'].includes(l.stage) && l.createdAt < oneDayAgo
    }).length

    // Tendência 30 dias
    const tendencia30d: { date: string; leads: number }[] = []
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = date.toISOString().split('T')[0]
      const count = allLeads.filter(l => {
        const leadDate = l.createdAt.toISOString().split('T')[0]
        return leadDate === dateStr
      }).length
      tendencia30d.push({ date: dateStr, leads: count })
    }

    // Alertas
    const alertas: { id: string; message: string; urgency: string }[] = []
    if (alertasAtivos > 0) {
      alertas.push({
        id: 'alert-leads-sem-contato',
        message: `${alertasAtivos} lead(s) sem contato há mais de 24h`,
        urgency: alertasAtivos > 10 ? 'HIGH' : 'MEDIUM',
      })
    }
    if (taxaConversao < 5 && totalLeads > 5) {
      alertas.push({
        id: 'alert-conversao-baixa',
        message: `Taxa de conversão baixa (${taxaConversao.toFixed(1)}%)`,
        urgency: 'HIGH',
      })
    }

    return NextResponse.json({
      totalLeads,
      leadsHoje,
      taxaConversao: Math.round(taxaConversao * 10) / 10,
      vgvPipeline: Math.round(vgvPipeline),
      vgvRealizado: Math.round(vgvRealizado),
      impactoIA,
      alertasAtivos,
      tendencia30d,
      alertas,
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Dashboard summary error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar resumo' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
