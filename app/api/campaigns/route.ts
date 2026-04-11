import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const createCampaignSchema = z.object({
  name: z.string().min(1).max(255),
  utmCampaign: z.string().min(1).max(255),
  totalSpend: z.number().min(0).optional().default(0),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(req.url)
    const active = searchParams.get('active')

    const where: Record<string, unknown> = { companyId: auth.companyId }
    if (active !== null) where.active = active === 'true'

    const campaigns = await prisma.campaign.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ campaigns }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    return NextResponse.json(
      { error: 'Erro ao buscar campanhas' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const data = createCampaignSchema.parse(body)

    const campaign = await prisma.campaign.create({
      data: {
        companyId: auth.companyId,
        name: data.name,
        utmCampaign: data.utmCampaign,
        totalSpend: data.totalSpend ?? 0,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      },
    })

    return NextResponse.json(campaign, {
      status: 201,
      headers: corsHeaders(req.headers.get('origin')),
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar campanha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
