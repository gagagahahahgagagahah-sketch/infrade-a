import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

function calculateIECI(leads: Array<{ stage: string; updatedAt: Date }>, messages: Array<{ leadId: string; sender: string; createdAt: Date }>) {
  const now = new Date()
  const totalLeads = leads.length

  if (totalLeads === 0) {
    return {
      score: 0,
      dimensoes: {
        conversao: { score: 0, taxa: 0 },
        resposta: { score: 0, tempoMedio: 0 },
        followup: { score: 0, taxa: 0 },
        pipeline: { score: 0, ativos: 0 },
      },
      vazamento: 0,
      recomendacao: 'Cadastre leads para começar a calcular o I.E.C.I.',
    }
  }

  const leadsGanhos = leads.filter(l => l.stage === 'GANHO').length
  const taxaConversao = (leadsGanhos / totalLeads) * 100
  const benchmarkConversao = 15
  const ptConversao = Math.min(25, (taxaConversao / benchmarkConversao) * 25)

  const leadMessages: Record<string, Array<{ sender: string; createdAt: Date }>> = {}
  for (const msg of messages) {
    if (!leadMessages[msg.leadId]) leadMessages[msg.leadId] = []
    leadMessages[msg.leadId].push(msg)
  }

  let tempoMedioResposta = 0
  let respostaCount = 0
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

  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const leadsWithRecentMsg = new Set(
    messages.filter(m => m.createdAt >= sevenDaysAgo).map(m => m.leadId)
  )
  const taxaFollowup = (leadsWithRecentMsg.size / totalLeads) * 100
  const ptFollowup = (taxaFollowup / 100) * 25

  const leadsAtivos = leads.filter(l => !['GANHO', 'PERDIDO'].includes(l.stage)).length
  const ptPipeline = Math.min(25, (leadsAtivos / Math.max(1, totalLeads * 0.8)) * 25)

  const score = Math.round(ptConversao + ptResposta + ptFollowup + ptPipeline)

  const avgTicket = leads.length > 0 ? 400000 : 0
  const vazamento = (benchmarkConversao / 100 - taxaConversao / 100) * totalLeads * avgTicket

  const dimensoes = [
    { name: 'conversao', score: ptConversao },
    { name: 'resposta', score: ptResposta },
    { name: 'followup', score: ptFollowup },
    { name: 'pipeline', score: ptPipeline },
  ]
  const menorDimensao = dimensoes.reduce((min, d) => d.score < min.score ? d : min)

  const recomendacoes: Record<string, string> = {
    conversao: 'Foque em qualificar melhor os leads antes de tentar fechar. Melhore a segmentação.',
    resposta: 'Implemente respostas automáticas para leads novos. Cada minuto conta.',
    followup: 'Crie uma sequência de follow-up automatizada. Não deixe leads esfriarem.',
    pipeline: 'Distribua os leads nos estágios corretos. Pipeline desbalanceado perde vendas.',
  }

  return {
    score,
    dimensoes: {
      conversao: { score: Math.round(ptConversao * 100) / 100, taxa: Math.round(taxaConversao * 100) / 100 },
      resposta: { score: Math.round(ptResposta * 100) / 100, tempoMedio: Math.round(tempoMedioResposta) },
      followup: { score: Math.round(ptFollowup * 100) / 100, taxa: Math.round(taxaFollowup * 100) / 100 },
      pipeline: { score: Math.round(ptPipeline * 100) / 100, ativos: leadsAtivos },
    },
    vazamento: Math.round(vazamento),
    recomendacao: recomendacoes[menorDimensao.name] || 'Continue otimizando seu funil.',
  }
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
      select: { id: true, stage: true, updatedAt: true },
    })

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const messages = await prisma.message.findMany({
      where: {
        lead: { companyId: targetCompanyId },
        createdAt: { gte: thirtyDaysAgo },
      },
      select: { leadId: true, sender: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    })

    const historico30dias = []
    for (let i = 29; i >= 0; i--) {
      const dayStart = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayEnd.getDate() + 1)

      const dayLeads = leads.filter(l => l.updatedAt < dayEnd)
      const dayMessages = messages.filter(m => m.createdAt < dayEnd)

      if (dayLeads.length > 0) {
        const dayScore = calculateIECI(dayLeads, dayMessages)
        historico30dias.push({
          date: dayStart.toISOString().split('T')[0],
          score: dayScore.score,
        })
      }
    }

    const result = calculateIECI(leads, messages)

    return NextResponse.json({
      ...result,
      historico30dias,
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('IECI GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao calcular I.E.C.I.' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
