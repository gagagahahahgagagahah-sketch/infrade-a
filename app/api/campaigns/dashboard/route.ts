import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(req.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const groupBy = (searchParams.get('groupBy') || 'campaign') as
      | 'campaign'
      | 'source'
      | 'medium'
      | 'content'

    const dateFilter: Record<string, unknown> = {}
    if (startDate) dateFilter.gte = new Date(startDate)
    if (endDate) dateFilter.lte = new Date(endDate)

    const cid = auth.companyId

    // ── Fetch campaigns with spend ─────────────────────────────────────────
    const campaigns = await prisma.campaign.findMany({
      where: { companyId: cid },
      select: { utmCampaign: true, totalSpend: true, name: true },
    })
    const spendMap = new Map(
      campaigns.map(c => [c.utmCampaign, { spend: Number(c.totalSpend), name: c.name }])
    )

    // ── Group leads by the chosen UTM dimension ────────────────────────────
    const fieldMap: Record<string, string> = {
      campaign: 'utmCampaign',
      source: 'utmSource',
      medium: 'utmMedium',
      content: 'utmContent',
    }
    const groupField = fieldMap[groupBy]

    // Raw query to group by the chosen UTM field
    type GroupRow = {
      dimension: string | null
      total_leads: bigint
      won_leads: bigint
      vgv_pipeline: string | null
      vgv_realizado: string | null
    }

    const rows = await prisma.$queryRawUnsafe<GroupRow[]>(
      `SELECT
        "${groupField}" AS dimension,
        COUNT(*) AS total_leads,
        COUNT(*) FILTER (WHERE stage = 'GANHO') AS won_leads,
        SUM("vgvPotencial") FILTER (WHERE stage NOT IN ('GANHO','PERDIDO')) AS vgv_pipeline,
        SUM("vgvPotencial") FILTER (WHERE stage = 'GANHO') AS vgv_realizado
       FROM "Lead"
       WHERE "companyId" = $1
         AND "archived" = false
         ${startDate ? `AND "createdAt" >= $2` : ''}
         ${endDate ? `AND "createdAt" <= $${startDate ? 3 : 2}` : ''}
       GROUP BY "${groupField}"
       ORDER BY total_leads DESC`,
      cid,
      ...(startDate ? [new Date(startDate)] : []),
      ...(endDate ? [new Date(endDate)] : [])
    )

    const data = rows.map(row => {
      const dimension = row.dimension ?? '(sem UTM)'
      const totalLeads = Number(row.total_leads)
      const wonLeads = Number(row.won_leads)
      const vgvPipeline = Math.round(Number(row.vgv_pipeline ?? 0))
      const vgvRealizado = Math.round(Number(row.vgv_realizado ?? 0))
      const conversionRate = totalLeads > 0 ? (wonLeads / totalLeads) * 100 : 0

      // Spend lookup (only meaningful when grouping by campaign)
      const campaignInfo = groupBy === 'campaign' ? (spendMap.get(dimension) ?? null) : null
      const totalSpend = campaignInfo?.totalSpend ?? 0
      const campaignName = campaignInfo?.name ?? dimension

      // CPL = spend / leads
      const cpl = totalLeads > 0 && totalSpend > 0 ? totalSpend / totalLeads : null
      // CPA = spend / won leads
      const cpa = wonLeads > 0 && totalSpend > 0 ? totalSpend / wonLeads : null
      // ROAS = vgvRealizado / spend
      const roas = totalSpend > 0 ? vgvRealizado / totalSpend : null
      // ROI = (vgvRealizado - spend) / spend * 100
      const roi = totalSpend > 0 ? ((vgvRealizado - totalSpend) / totalSpend) * 100 : null

      return {
        dimension,
        campaignName,
        totalLeads,
        wonLeads,
        conversionRate: Math.round(conversionRate * 10) / 10,
        vgvPipeline,
        vgvRealizado,
        totalSpend,
        cpl: cpl !== null ? Math.round(cpl * 100) / 100 : null,
        cpa: cpa !== null ? Math.round(cpa * 100) / 100 : null,
        roas: roas !== null ? Math.round(roas * 100) / 100 : null,
        roi: roi !== null ? Math.round(roi * 10) / 10 : null,
      }
    })

    // ── Totals ─────────────────────────────────────────────────────────────
    const totals = data.reduce(
      (acc, row) => ({
        totalLeads: acc.totalLeads + row.totalLeads,
        wonLeads: acc.wonLeads + row.wonLeads,
        vgvPipeline: acc.vgvPipeline + row.vgvPipeline,
        vgvRealizado: acc.vgvRealizado + row.vgvRealizado,
        totalSpend: acc.totalSpend + row.totalSpend,
      }),
      { totalLeads: 0, wonLeads: 0, vgvPipeline: 0, vgvRealizado: 0, totalSpend: 0 }
    )

    return NextResponse.json(
      { groupBy, data, totals },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Campaigns dashboard error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar dashboard de campanhas' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
