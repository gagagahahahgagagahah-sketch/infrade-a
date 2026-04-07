import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const leads = await prisma.lead.findMany({
      where: { companyId: auth.companyId, archived: false },
      select: { id: true, stage: true, vgvPotencial: true, lastContactAt: true, createdAt: true },
    })

    const totalLeads = leads.length
    if (totalLeads === 0) {
      return NextResponse.json({
        score: 0,
        label: 'Sem dados',
        dimensions: [],
        vgvLost: 0,
        recommendations: ['Cadastre leads para começar a medir a eficiência comercial.'],
      }, { headers: corsHeaders(req.headers.get('origin')) })
    }

    // 1. Conversão (0-25 pts)
    const leadsGanhos = leads.filter(l => l.stage === 'GANHO').length
    const taxaConversao = (leadsGanhos / totalLeads) * 100
    const benchmarkConversao = 15
    const ptConversao = Math.min(25, (taxaConversao / benchmarkConversao) * 25)

    // 2. Tempo de Resposta (0-25 pts)
    const leadsComContato = leads.filter(l => l.lastContactAt)
    let ptResposta = 15 // default se não houver dados
    if (leadsComContato.length > 0) {
      const avgResponseMs = leadsComContato.reduce((sum, l) => {
        return sum + (l.lastContactAt!.getTime() - l.createdAt.getTime())
      }, 0) / leadsComContato.length
      const avgResponseMin = avgResponseMs / (1000 * 60)
      ptResposta = avgResponseMin <= 5 ? 25 : avgResponseMin <= 30 ? 15 : avgResponseMin <= 60 ? 8 : 0
    }

    // 3. Follow-up (0-25 pts)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const leadsComFollowUp = leads.filter(l => l.lastContactAt && l.lastContactAt > sevenDaysAgo).length
    const ptFollowUp = Math.min(25, (leadsComFollowUp / Math.max(1, totalLeads)) * 100 / 100 * 25)

    // 4. Pipeline (0-25 pts)
    const leadsAtivos = leads.filter(l => !['GANHO', 'PERDIDO'].includes(l.stage)).length
    const ptPipeline = Math.min(25, (leadsAtivos / Math.max(1, totalLeads * 0.8)) * 25)

    const score = Math.round(ptConversao + ptResposta + ptFollowUp + ptPipeline)

    // Label baseado no score
    const label = score >= 76 ? 'Elite' : score >= 51 ? 'Eficiente' : score >= 26 ? 'Em Desenvolvimento' : 'Crítico'

    // VGV perdido por lentidão
    const vgvTotal = leads.reduce((sum, l) => sum + (Number(l.vgvPotencial) || 0), 0)
    const vgvLost = ptResposta < 15 ? Math.round(vgvTotal * 0.15) : ptResposta < 25 ? Math.round(vgvTotal * 0.05) : 0

    // Recomendações
    const recommendations: string[] = []
    if (ptConversao < 15) recommendations.push('Melhore a qualificação dos leads para aumentar a taxa de conversão.')
    if (ptResposta < 15) recommendations.push('Reduza o tempo de resposta inicial para menos de 30 minutos.')
    if (ptFollowUp < 15) recommendations.push('Aumente a frequência de follow-up nos últimos 7 dias.')
    if (ptPipeline < 15) recommendations.push('Mantenha mais leads ativos no pipeline.')

    return NextResponse.json({
      score,
      label,
      dimensions: [
        { name: 'Conversão', value: Math.round(ptConversao) },
        { name: 'Tempo de Resposta', value: Math.round(ptResposta) },
        { name: 'Follow-up', value: Math.round(ptFollowUp) },
        { name: 'Pipeline', value: Math.round(ptPipeline) },
      ],
      vgvLost,
      recommendations,
    }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('IECI score error:', error)
    return NextResponse.json(
      { error: 'Erro ao calcular score' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
