import { prisma } from './prisma'

interface GPStats {
  totalLeads: number
  leadsGanhos: number
  taxaConversao: number
  vgvTotal: number
  vgvRealizado: number
  ticketMedio: number
  cplMedio: number
  diasMedioFechamento: number
  fontesTop: Array<{ source: string; count: number; conversao: number }>
}

export async function syncGPFromLeads(companyId: string): Promise<void> {
  const leads = await prisma.lead.findMany({
    where: { companyId, archived: false },
    select: {
      id: true,
      stage: true,
      source: true,
      vgvPotencial: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  if (leads.length === 0) return

  const totalLeads = leads.length
  const leadsGanhos = leads.filter(l => l.stage === 'GANHO')
  const taxaConversao = (leadsGanhos.length / totalLeads) * 100

  const vgvTotal = leads.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)
  const vgvRealizado = leadsGanhos.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)
  const ticketMedio = leadsGanhos.length > 0 ? vgvRealizado / leadsGanhos.length : 0

  let diasMedioFechamento = 0
  if (leadsGanhos.length > 0) {
    const totalDias = leadsGanhos.reduce((sum, l) => {
      const dias = Math.floor((l.updatedAt.getTime() - l.createdAt.getTime()) / (1000 * 60 * 60 * 24))
      return sum + dias
    }, 0)
    diasMedioFechamento = totalDias / leadsGanhos.length
  }

  const fontesMap: Record<string, { total: number; ganhos: number }> = {}
  for (const lead of leads) {
    if (!fontesMap[lead.source]) fontesMap[lead.source] = { total: 0, ganhos: 0 }
    fontesMap[lead.source].total++
    if (lead.stage === 'GANHO') fontesMap[lead.source].ganhos++
  }
  const fontesTop = Object.entries(fontesMap)
    .map(([source, data]) => ({
      source,
      count: data.total,
      conversao: data.total > 0 ? (data.ganhos / data.total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const stats: GPStats = {
    totalLeads,
    leadsGanhos: leadsGanhos.length,
    taxaConversao: Math.round(taxaConversao * 100) / 100,
    vgvTotal: Math.round(vgvTotal),
    vgvRealizado: Math.round(vgvRealizado),
    ticketMedio: Math.round(ticketMedio),
    cplMedio: 0,
    diasMedioFechamento: Math.round(diasMedioFechamento),
    fontesTop,
  }

  const segmentos = ['MCMV', 'MEDIO', 'ALTO_PADRAO', 'LOTEAMENTO']
  for (const segmento of segmentos) {
    const existing = await prisma.globalPerformance.findFirst({
      where: { companyId, segmento, gpCode: { startsWith: 'GP-' } },
    })

    if (existing) {
      const estruturaVencedora = existing.estruturaVencedora as Record<string, unknown> || {}
      await prisma.globalPerformance.update({
        where: { id: existing.id },
        data: {
          estruturaVencedora: {
            ...estruturaVencedora,
            ultimaAtualizacao: new Date().toISOString(),
            statsEmpresa: stats,
          } as any,
          scorePerformance: calculateScore(stats, segmento),
        },
      })
    }
  }
}

function calculateScore(stats: GPStats, segmento: string): number {
  const benchmarks: Record<string, { conversaoMeta: number; cplMax: number }> = {
    MCMV: { conversaoMeta: 15, cplMax: 80 },
    MEDIO: { conversaoMeta: 12, cplMax: 180 },
    ALTO_PADRAO: { conversaoMeta: 8, cplMax: 700 },
    LOTEAMENTO: { conversaoMeta: 10, cplMax: 150 },
  }

  const bench = benchmarks[segmento] || benchmarks.MEDIO

  const conversaoScore = Math.min(50, (stats.taxaConversao / bench.conversaoMeta) * 50)
  const velocidadeScore = stats.diasMedioFechamento > 0
    ? Math.min(30, (30 / stats.diasMedioFechamento) * 30)
    : 15
  const volumeScore = Math.min(20, (stats.totalLeads / 50) * 20)

  return Math.round(conversaoScore + velocidadeScore + volumeScore)
}

export async function updateGPAfterLeadChange(companyId: string, leadId: string, oldStage: string, newStage: string): Promise<void> {
  try {
    await syncGPFromLeads(companyId)

    if (newStage === 'GANHO') {
      const lead = await prisma.lead.findUnique({
        where: { id: leadId },
        select: { vgvPotencial: true, source: true },
      })

      if (lead && lead.vgvPotencial) {
        const allLeads = await prisma.lead.findMany({
          where: { companyId, archived: false },
          select: { stage: true, vgvPotencial: true },
        })

        const ganhos = allLeads.filter(l => l.stage === 'GANHO')
        const vgvRealizado = ganhos.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)
        const totalLeads = allLeads.length
        const taxaConversao = totalLeads > 0 ? (ganhos.length / totalLeads) * 100 : 0

        const segmento = detectSegmentoFromVGV(Number(lead.vgvPotencial))
        const gpCode = `GP-${segmento}-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`

        const existingSnapshot = await prisma.globalPerformance.findFirst({
          where: { companyId, gpCode },
        })

        if (!existingSnapshot) {
          await prisma.globalPerformance.create({
            data: {
              companyId,
              gpCode,
              segmento: 'SNAPSHOT',
              contexto: `Snapshot diário - ${ganhos.length} vendas, R$${vgvRealizado.toLocaleString('pt-BR')} realizado`,
              estruturaVencedora: {
                data: new Date().toISOString(),
                vgvRealizado,
                taxaConversao: Math.round(taxaConversao * 100) / 100,
                totalLeads,
                vendas: ganhos.length,
                fonte: lead.source,
              },
              benchmarkCPL: {},
              benchmarkCTR: {},
              fonteOrigem: 'AUTO_SYNC',
            },
          })
        }
      }
    }
  } catch (error) {
    console.error('GP sync error:', error)
  }
}

function detectSegmentoFromVGV(ticket: number): string {
  if (ticket < 250000) return 'MCMV'
  if (ticket < 600000) return 'MEDIO'
  if (ticket < 2000000) return 'ALTO'
  return 'LUXO'
}

export async function updateGPAfterAdApproved(companyId: string, adId: string): Promise<void> {
  try {
    const ad = await prisma.generatedAd.findUnique({
      where: { id: adId },
      select: { segmento: true, copies: true, hooks: true, metricasAlvo: true },
    })

    if (!ad) return

    const adsAprovados = await prisma.generatedAd.count({
      where: { companyId, status: { in: ['APROVADO', 'PUBLICADO'] } },
    })

    const existing = await prisma.globalPerformance.findFirst({
      where: { companyId, segmento: ad.segmento, gpCode: { startsWith: 'GP-' } },
    })

    if (existing) {
      const estrutura = existing.estruturaVencedora as Record<string, unknown> || {}
      const adsHistorico = (estrutura.adsAprovados as number) || 0

      await prisma.globalPerformance.update({
        where: { id: existing.id },
        data: {
          estruturaVencedora: {
            ...estrutura,
            adsAprovados: adsHistorico + 1,
            ultimoAdAprovado: {
              id: adId,
              data: new Date().toISOString(),
              copies: ad.copies,
              hooks: ad.hooks,
            },
          },
        },
      })
    } else {
      await prisma.globalPerformance.create({
        data: {
          companyId,
          gpCode: `GP-${ad.segmento}-${Date.now()}`,
          segmento: ad.segmento,
          contexto: `Ficha criada automaticamente após aprovação de anúncio`,
          estruturaVencedora: {
            adsAprovados: 1,
            ultimoAdAprovado: {
              id: adId,
              data: new Date().toISOString(),
            },
          },
          benchmarkCPL: {},
          benchmarkCTR: {},
          fonteOrigem: 'AUTO_SYNC',
        },
      })
    }
  } catch (error) {
    console.error('GP ad sync error:', error)
  }
}

export async function getGPSummary(companyId: string) {
  const fichas = await prisma.globalPerformance.findMany({
    where: { companyId, ativo: true },
    orderBy: { updatedAt: 'desc' },
  })

  const leads = await prisma.lead.findMany({
    where: { companyId, archived: false },
    select: { stage: true, vgvPotencial: true, source: true, createdAt: true, updatedAt: true },
  })

  const ganhos = leads.filter(l => l.stage === 'GANHO')
  const vgvRealizado = ganhos.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)
  const taxaConversao = leads.length > 0 ? (ganhos.length / leads.length) * 100 : 0

  const adsAprovados = await prisma.generatedAd.count({
    where: { companyId, status: { in: ['APROVADO', 'PUBLICADO'] } },
  })

  const concorrentesAnalisados = await prisma.adsConcorrencia.count({
    where: { companyId },
  })

  const spyExecutions = await prisma.workflowExecution.findMany({
    where: { companyId, workflow: 'SPY' },
    orderBy: { startedAt: 'desc' },
    take: 1,
  })

  return {
    fichas: fichas.map(f => ({
      id: f.id,
      gpCode: f.gpCode,
      segmento: f.segmento,
      score: Number(f.scorePerformance),
      ativo: f.ativo,
      fonteOrigem: f.fonteOrigem,
      updatedAt: f.updatedAt,
    })),
    metricas: {
      totalLeads: leads.length,
      vendas: ganhos.length,
      vgvRealizado: Math.round(vgvRealizado),
      taxaConversao: Math.round(taxaConversao * 100) / 100,
      adsAprovados,
      concorrentesAnalisados,
      ultimoSpy: spyExecutions[0] || null,
    },
    totalFichas: fichas.length,
  }
}
