import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    let targetCompanyId = auth.companyId
    if (auth.user.role === 'SERVICE' || auth.user.role === 'N8N_SERVICE' || auth.user.role === 'SUPER_ADMIN') {
      const queryCompany = req.nextUrl.searchParams.get('companyId')
      if (queryCompany) targetCompanyId = queryCompany
    }


    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)

    const leads = await prisma.lead.findMany({
      where: { companyId: targetCompanyId, archived: false },
      select: {
        id: true,
        stage: true,
        temperature: true,
        vgvPotencial: true,
        lastContactAt: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    const messages = await prisma.message.findMany({
      where: {
        lead: { companyId: targetCompanyId },
        createdAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) },
      },
      select: { leadId: true, sender: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    })

    const vgvPipeline = leads
      .filter(l => !['GANHO', 'PERDIDO'].includes(l.stage))
      .reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)

    const vgvRealizado = leads
      .filter(l => l.stage === 'GANHO' && l.updatedAt >= startOfMonth)
      .reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)

    const vgvMesAnterior = leads
      .filter(l => l.stage === 'GANHO' && l.updatedAt >= startOfLastMonth && l.updatedAt <= endOfLastMonth)
      .reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)

    const vgvTrend = vgvMesAnterior > 0
      ? ((vgvRealizado - vgvMesAnterior) / vgvMesAnterior) * 100
      : 0

    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000)
    const alertasAtivos = leads.filter(
      l => !['GANHO', 'PERDIDO'].includes(l.stage) &&
        (!l.lastContactAt || l.lastContactAt < fortyEightHoursAgo)
    ).length

    const totalLeads = leads.length
    const ticketMedio = totalLeads > 0
      ? leads.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0) / totalLeads
      : 0
    const impacto1Pct = totalLeads * 0.01 * ticketMedio

    const leadsByStage: Record<string, number> = {}
    const leadsByTemp: Record<string, number> = {}
    for (const lead of leads) {
      leadsByStage[lead.stage] = (leadsByStage[lead.stage] || 0) + 1
      leadsByTemp[lead.temperature] = (leadsByTemp[lead.temperature] || 0) + 1
    }

    const leadsGanhos = leads.filter(l => l.stage === 'GANHO').length
    const taxaConversao = totalLeads > 0 ? (leadsGanhos / totalLeads) * 100 : 0
    const benchmarkConversao = 15
    const ptConversao = Math.min(25, (taxaConversao / benchmarkConversao) * 25)

    const leadsAtivos = leads.filter(l => !['GANHO', 'PERDIDO'].includes(l.stage)).length
    const ptPipeline = Math.min(25, (leadsAtivos / Math.max(1, totalLeads * 0.8)) * 25)

    const leadsWithRecentMsg = new Set(
      messages.filter(m => {
        const daysSince = (now.getTime() - m.createdAt.getTime()) / (1000 * 60 * 60 * 24)
        return daysSince <= 7
      }).map(m => m.leadId)
    )
    const taxaFollowup = totalLeads > 0 ? (leadsWithRecentMsg.size / totalLeads) * 100 : 0
    const ptFollowup = (taxaFollowup / 100) * 25

    let tempoMedioResposta = 0
    let respostaCount = 0
    const leadMessages: Record<string, Array<{ sender: string; createdAt: Date }>> = {}
    for (const msg of messages) {
      if (!leadMessages[msg.leadId]) leadMessages[msg.leadId] = []
      leadMessages[msg.leadId].push({ sender: msg.sender, createdAt: msg.createdAt })
    }
    for (const msgs of Object.values(leadMessages)) {
      for (let i = 0; i < msgs.length - 1; i++) {
        if (msgs[i].sender === 'LEAD' && (msgs[i + 1].sender === 'SOLVEX' || msgs[i + 1].sender === 'HUMAN')) {
          const diff = (msgs[i + 1].createdAt.getTime() - msgs[i].createdAt.getTime()) / (1000 * 60)
          if (diff >= 0 && diff < 1440) {
            tempoMedioResposta += diff
            respostaCount++
          }
        }
      }
    }
    tempoMedioResposta = respostaCount > 0 ? tempoMedioResposta / respostaCount : 60

    const ptResposta =
      tempoMedioResposta <= 5 ? 25 :
      tempoMedioResposta <= 30 ? 15 :
      tempoMedioResposta <= 60 ? 8 : 0

    const ieciScore = Math.round(ptConversao + ptResposta + ptFollowup + ptPipeline)

    return NextResponse.json({
      vgvPipeline,
      vgvRealizado,
      vgvTrend: Math.round(vgvTrend * 100) / 100,
      alertasAtivos,
      impacto1Pct: Math.round(impacto1Pct),
      totalLeads,
      leadsByStage,
      leadsByTemp,
      ieciScore,
      ieciDimensions: {
        conversao: { score: Math.round(ptConversao * 100) / 100, taxa: Math.round(taxaConversao * 100) / 100 },
        resposta: { score: Math.round(ptResposta * 100) / 100, tempoMedio: Math.round(tempoMedioResposta) },
        followup: { score: Math.round(ptFollowup * 100) / 100, taxa: Math.round(taxaFollowup * 100) / 100 },
        pipeline: { score: Math.round(ptPipeline * 100) / 100, ativos: leadsAtivos },
      },
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Dashboard GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar dashboard' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
