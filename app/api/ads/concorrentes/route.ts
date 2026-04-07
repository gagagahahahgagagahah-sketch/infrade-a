import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const concorrentes = await prisma.adsConcorrencia.findMany({
      where: { companyId: auth.companyId },
      orderBy: { coletadoEm: 'desc' },
    })

    return NextResponse.json({ concorrentes, total: concorrentes.length }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Concorrentes GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar concorrentes' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

const createConcorrenteSchema = z.object({
  brand: z.string().min(1),
  type: z.string().min(1),
  copy: z.string().min(1),
  mediaUrls: z.array(z.string()).default([]),
  engagement: z.record(z.string(), z.unknown()).default({}),
  daysActive: z.number().int().default(0),
  platform: z.string().min(1),
  publishedAt: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const data = createConcorrenteSchema.parse(body)

    const concorrente = await prisma.adsConcorrencia.create({
      data: {
        companyId: auth.companyId,
        brand: data.brand,
        type: data.type,
        copy: data.copy,
        mediaUrls: data.mediaUrls,
        engagement: data.engagement as any,
        daysActive: data.daysActive,
        platform: data.platform,
        publishedAt: data.publishedAt ? new Date(data.publishedAt) : undefined,
      },
    })

    return NextResponse.json(concorrente, {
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
    console.error('Concorrentes POST error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar concorrente' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
