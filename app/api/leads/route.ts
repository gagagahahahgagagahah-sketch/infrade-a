import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { syncGPFromLeads } from '@/lib/gp-sync'
import { z } from 'zod'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(req.url)
    const stage = searchParams.get('stage')
    const source = searchParams.get('source')
    const temperature = searchParams.get('temperature')
    const priority = searchParams.get('priority')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const archived = searchParams.get('archived') === 'true'

    const where: Record<string, unknown> = {
      companyId: auth.companyId,
      archived,
    }

    if (stage) where.stage = stage
    if (source) where.source = source
    if (temperature) where.temperature = temperature
    if (priority) where.priority = priority
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: [{ lastContactAt: { sort: 'desc', nulls: 'first' } }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          property: { select: { name: true } },
          user: { select: { name: true } },
        },
      }),
      prisma.lead.count({ where }),
    ])

    // lastContactAt null → leads novos sem contato aparecem primeiro
    return NextResponse.json(
      {
        leads,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Leads GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar leads' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const createLeadSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email().optional(),
  source: z.enum(['WHATSAPP', 'INSTAGRAM', 'FACEBOOK', 'GOOGLE', 'PORTAL', 'INDICACAO', 'MANUAL']),
  stage: z.enum(['NOVO', 'EM_CONTATO', 'QUALIFICADO', 'AGENDAMENTO', 'PROPOSTA', 'NEGOCIACAO', 'GANHO', 'PERDIDO']).optional(),
  temperature: z.enum(['FRIO', 'MORNO', 'QUENTE']).optional(),
  priority: z.enum(['BAIXA', 'MEDIA', 'ALTA']).optional(),
  vgvPotencial: z.number().optional(),
  propertyId: z.string().optional(),
  notes: z.string().optional(),
  // UTM attribution fields
  utmSource: z.string().max(255).optional(),
  utmMedium: z.string().max(255).optional(),
  utmCampaign: z.string().max(255).optional(),
  utmTerm: z.string().max(255).optional(),
  utmContent: z.string().max(255).optional(),
  fbclid: z.string().max(512).optional(),
  gclid: z.string().max(512).optional(),
  landingPage: z.string().url().max(2048).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const data = createLeadSchema.parse(body)

    // C8: ADMIN/SUPER_ADMIN/SERVICE podem especificar companyId para multi-empresa
    let targetCompanyId = auth.companyId
    if (body.companyId && ['ADMIN', 'SUPER_ADMIN', 'SERVICE', 'N8N_SERVICE'].includes(auth.user.role)) {
      // Validate companyId format (cuid)
      if (!/^c[a-z0-9]{24,}$/.test(body.companyId)) {
        return NextResponse.json(
          { error: 'companyId inválido' },
          { status: 400, headers: corsHeaders(req.headers.get('origin')) }
        )
      }
      targetCompanyId = body.companyId
    }

    const existingLead = await prisma.lead.findFirst({
      where: { companyId: targetCompanyId, phone: data.phone, archived: false },
    })

    if (existingLead) {
      return NextResponse.json(
        existingLead,
        { status: 200, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const lead = await prisma.lead.create({
      data: {
        companyId: targetCompanyId,
        name: data.name,
        phone: data.phone,
        email: data.email,
        source: data.source,
        stage: data.stage || 'NOVO',
        temperature: data.temperature || 'FRIO',
        priority: data.priority || 'MEDIA',
        vgvPotencial: data.vgvPotencial,
        propertyId: data.propertyId,
        notes: data.notes,
        lastContactAt: new Date(),
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        utmTerm: data.utmTerm,
        utmContent: data.utmContent,
        fbclid: data.fbclid,
        gclid: data.gclid,
        landingPage: data.landingPage,
      },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'CREATE',
        resource: 'Lead',
        resourceId: lead.id,
      },
    })

    syncGPFromLeads(auth.companyId).catch(err =>
      console.error('GP sync error (non-blocking):', err)
    )

    return NextResponse.json(lead, {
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
    console.error('Leads POST error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar lead' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
