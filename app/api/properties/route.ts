import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type')
    const status = searchParams.get('status')
    const city = searchParams.get('city')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: Record<string, unknown> = {
      companyId: auth.companyId,
      archived: false,
    }

    if (type) where.type = type
    if (status) where.status = status
    if (city) where.city = { contains: city, mode: 'insensitive' }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { neighborhood: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.property.count({ where }),
    ])

    return NextResponse.json(
      { properties, total, page, limit, totalPages: Math.ceil(total / limit) },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Properties GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar imóveis' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const createPropertySchema = z.object({
  name: z.string().min(1),
  type: z.enum(['APARTAMENTO', 'CASA', 'COMERCIAL', 'TERRENO', 'COBERTURA']),
  status: z.enum(['LANCAMENTO', 'EM_OBRAS', 'PRONTO', 'ENCERRADO']).optional(),
  city: z.string().min(1),
  neighborhood: z.string().min(1),
  totalUnits: z.number().int().positive(),
  availableUnits: z.number().int().min(0),
  averageTicket: z.number().positive(),
  pricePerSqm: z.number().optional(),
  minArea: z.number().optional(),
  maxArea: z.number().optional(),
  minBedrooms: z.number().int().optional(),
  maxBedrooms: z.number().int().optional(),
  parkingSpots: z.number().int().optional(),
  features: z.array(z.string()).optional(),
  mediaUrls: z.record(z.string(), z.unknown()).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const data = createPropertySchema.parse(body)

    const property = await prisma.property.create({
      data: {
        companyId: auth.companyId,
        name: data.name,
        type: data.type,
        status: data.status || 'LANCAMENTO',
        city: data.city,
        neighborhood: data.neighborhood,
        totalUnits: data.totalUnits,
        availableUnits: data.availableUnits,
        averageTicket: data.averageTicket,
        pricePerSqm: data.pricePerSqm,
        minArea: data.minArea,
        maxArea: data.maxArea,
        minBedrooms: data.minBedrooms,
        maxBedrooms: data.maxBedrooms,
        parkingSpots: data.parkingSpots,
        features: data.features || [],
        mediaUrls: (data.mediaUrls || {}) as any,
      },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'CREATE',
        resource: 'Property',
        resourceId: property.id,
      },
    })

    return NextResponse.json(property, {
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
    console.error('Properties POST error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar imóvel' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
