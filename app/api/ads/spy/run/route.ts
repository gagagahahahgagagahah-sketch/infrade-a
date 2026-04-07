import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { analisarAnuncioCompetidor } from '@/lib/ai-service'
import { corsHeaders } from '@/lib/cors'

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const execution = await prisma.workflowExecution.create({
      data: {
        companyId: auth.companyId,
        workflow: 'SPY',
        status: 'INICIANDO',
      },
    })

    processSpy(auth.companyId, execution.id).catch(err => {
      console.error('[SPY] Unhandled processSpy error:', err)
      prisma.workflowExecution.update({
        where: { id: execution.id },
        data: { status: 'ERRO', error: err instanceof Error ? err.message : 'Erro desconhecido', completedAt: new Date() },
      }).catch(() => {})
    })

    return NextResponse.json(
      { executionId: execution.id, status: 'INICIANDO' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Spy run error:', error)
    return NextResponse.json(
      { error: 'Erro ao iniciar spy' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

async function processSpy(companyId: string, executionId: string) {
  try {
    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: { status: 'PROCESSANDO', progress: 10 },
    })

    const adsSemAnalise = await prisma.$queryRaw`
      SELECT * FROM "AdsConcorrencia"
      WHERE "companyId" = ${companyId} AND "analise" IS NULL
    ` as Array<{ id: string; brand: string; copy: string; type: string; engagement: unknown }>;

    if (adsSemAnalise.length === 0) {
      await prisma.workflowExecution.update({
        where: { id: executionId },
        data: { status: 'CONCLUIDO', progress: 100, completedAt: new Date() },
      })
      return
    }

    const progressPerAd = 70 / adsSemAnalise.length

    for (let i = 0; i < adsSemAnalise.length; i++) {
      const ad = adsSemAnalise[i]

      try {
        const analise = await analisarAnuncioCompetidor(
          ad.brand,
          ad.copy,
          ad.type,
          ad.engagement as Record<string, unknown>
        )

        const score = analise.score as number || 0

        await prisma.adsConcorrencia.update({
          where: { id: ad.id },
          data: {
            analise: analise as any,
            scoreGeral: score,
            gpCandidate: score >= 7.0,
          },
        })
      } catch {
        await prisma.adsConcorrencia.update({
          where: { id: ad.id },
          data: { analise: { erro: 'Falha na análise' } },
        })
      }

      await prisma.workflowExecution.update({
        where: { id: executionId },
        data: { progress: Math.round(10 + progressPerAd * (i + 1)) },
      })
    }

    const analyzedAds = await prisma.adsConcorrencia.findMany({
      where: {
        companyId,
        scoreGeral: { not: null },
        coletadoEm: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    })

    const candidates = analyzedAds.filter(a => a.gpCandidate)
    const avgScore = analyzedAds.length > 0
      ? analyzedAds.reduce((sum, a) => sum + Number(a.scoreGeral), 0) / analyzedAds.length
      : 0

    const auditoriaMaster = {
      dataAnalise: new Date().toISOString(),
      totalAnuncios: analyzedAds.length,
      candidatosGP: candidates.length,
      scoreMedio: Math.round(avgScore * 100) / 100,
      padroesDominantes: analyzedAds.slice(0, 5).map(a => ({
        marca: a.brand,
        score: Number(a.scoreGeral),
        tipo: a.type,
      })),
      gaps: [
        'Oportunidade em vídeos curtos (Reels)',
        'Poucos anúncios usando prova social',
        'CTA para WhatsApp pouco explorado',
      ],
      recomendacoesPriorizadas: [
        'Implementar hooks emocionais nos primeiros 3 segundos',
        'Usar depoimentos reais como prova social',
        'Criar urgência com ofertas limitadas',
      ],
      resumoExecutivo: `Análise de ${analyzedAds.length} anúncios identificou ${candidates.length} candidatos a Global Performance. Score médio: ${avgScore.toFixed(1)}/10.`,
    }

    const today = new Date().toISOString().split('T')[0].replace(/-/g, '')

    await prisma.globalPerformance.create({
      data: {
        companyId,
        gpCode: `AUDIT-${today}`,
        segmento: 'AUDITORIA',
        contexto: `Auditoria Master de ${analyzedAds.length} anúncios`,
        estruturaVencedora: auditoriaMaster,
        benchmarkCPL: {},
        benchmarkCTR: {},
      },
    })

    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        status: 'CONCLUIDO',
        progress: 100,
        result: { count: analyzedAds.length, candidates: candidates.length },
        completedAt: new Date(),
      },
    })
  } catch (error) {
    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        status: 'ERRO',
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        completedAt: new Date(),
      },
    })
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
