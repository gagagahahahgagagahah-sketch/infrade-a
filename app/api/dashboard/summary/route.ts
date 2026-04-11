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
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const cid = auth.companyId

    // ── All counts + aggregations via DB (no full table scan) ────────────────
    const [
      totalLeads,
      leadsHoje,
      leadsGanhos,
      vgvAgg,
      vgvRealizadoAgg,
      alertasCount,
      messagesHoje,
      messagesTotal,
      tendenciaRaw,
    ] = await Promise.all([
      // 1. Total leads activos
      prisma.lead.count({ where: { companyId: cid, archived: false } }),

      // 2. Leads criados hoje
      prisma.lead.count({ where: { companyId: cid, createdAt: { gte: startOfDay } } }),

      // 3. Leads ganhos
      prisma.lead.count({ where: { companyId: cid, archived: false, stage: 'GANHO' } }),

      // 4. VGV pipeline (não ganhos, não perdidos)
      prisma.lead.aggregate({
        _sum: { vgvPotencial: true },
        where: {
          companyId: cid,
          archived: false,
          stage: { notIn: ['GANHO', 'PERDIDO'] },
        },
      }),

      // 5. VGV realizado
      prisma.lead.aggregate({
        _sum: { vgvPotencial: true },
        where: { companyId: cid, archived: false, stage: 'GANHO' },
      }),

      // 6. Alertas: leads ativos sem contato há mais de 24h
      prisma.lead.count({
        where: {
          companyId: cid,
          archived: false,
          stage: { notIn: ['GANHO', 'PERDIDO'] },
          createdAt: { lt: oneDayAgo },
        },
      }),

      // 7. Mensagens hoje
      prisma.message.count({
        where: { lead: { companyId: cid }, createdAt: { gte: startOfDay } },
      }),

      // 8. Mensagens total
      prisma.message.count({ where: { lead: { companyId: cid } } }),

      // 9. Tendência 30d — agrupado por data via raw query
      prisma.$queryRaw<{ date: string; leads: bigint }[]>`
        SELECT DATE("createdAt")::text AS date, COUNT(*)::bigint AS leads
        FROM "Lead"
        WHERE "companyId" = ${cid}
          AND "archived" = false
          AND "createdAt" >= ${thirtyDaysAgo}
        GROUP BY DATE("createdAt")
        ORDER BY DATE("createdAt")
      `,
    ])

    // ── Build 30-day array with zeros for missing days ────────────────────────
    const tendenciaMap = new Map(tendenciaRaw.map(r => [r.date, Number(r.leads)]))
    const tendencia30d: { date: string; leads: number }[] = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = d.toISOString().split('T')[0]
      tendencia30d.push({ date: dateStr, leads: tendenciaMap.get(dateStr) ?? 0 })
    }

    // ── Derived metrics ───────────────────────────────────────────────────────
    const vgvPipeline = Math.round(Number(vgvAgg._sum.vgvPotencial ?? 0))
    const vgvRealizado = Math.round(Number(vgvRealizadoAgg._sum.vgvPotencial ?? 0))
    const taxaConversao = totalLeads > 0 ? (leadsGanhos / totalLeads) * 100 : 0
    const impactoIA = messagesTotal > 0
      ? Math.min(100, Math.round((messagesHoje / Math.max(1, totalLeads)) * 100))
      : 0

    const alertas: { id: string; message: string; urgency: string }[] = []
    if (alertasCount > 0) {
      alertas.push({
        id: 'alert-leads-sem-contato',
        message: `${alertasCount} lead(s) sem contato há mais de 24h`,
        urgency: alertasCount > 10 ? 'HIGH' : 'MEDIUM',
      })
    }
    if (taxaConversao < 5 && totalLeads > 5) {
      alertas.push({
        id: 'alert-conversao-baixa',
        message: `Taxa de conversão baixa (${taxaConversao.toFixed(1)}%)`,
        urgency: 'HIGH',
      })
    }

    return NextResponse.json(
      {
        totalLeads,
        leadsHoje,
        taxaConversao: Math.round(taxaConversao * 10) / 10,
        vgvPipeline,
        vgvRealizado,
        impactoIA,
        alertasAtivos: alertasCount,
        tendencia30d,
        alertas,
      },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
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
