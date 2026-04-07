import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { gerarCampanha } from '@/lib/ai-service'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

function detectSegmento(ticket: number): string {
  if (ticket < 250000) return 'MCMV'
  if (ticket < 600000) return 'MEDIO'
  if (ticket < 2000000) return 'ALTO_PADRAO'
  return 'LUXO'
}

const generateSchema = z.object({
  propertyId: z.string().optional(),
  objetivo: z.string().default('GERACAO_LEADS'),
  orcamentoMensal: z.number().default(5000),
  cacMaximo: z.number().default(200),
  tom: z.string().default('profissional'),
  concorrentesMain: z.string().optional(),
  objecaoPrincipal: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const data = generateSchema.parse(body)

    let property = null
    if (data.propertyId) {
      property = await prisma.property.findFirst({
        where: { id: data.propertyId, companyId: auth.companyId },
      })
    }

    const segmento = property
      ? detectSegmento(Number(property.averageTicket))
      : 'MEDIO'

    const gpFicha = await prisma.globalPerformance.findFirst({
      where: { companyId: auth.companyId, segmento, ativo: true },
    })

    const concorrentes = await prisma.adsConcorrencia.findMany({
      where: {
        companyId: auth.companyId,
        coletadoEm: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
      take: 5,
    })

    const empreendimento = property
      ? `${property.name} - ${property.type} em ${property.neighborhood}, ${property.city} | R$${Number(property.averageTicket).toLocaleString('pt-BR')}`
      : 'Empreendimento genérico'

    const features = property?.features?.join(', ') || 'Não especificado'

    const result = await gerarCampanha(
      segmento,
      `${empreendimento}\nDiferenciais: ${features}`,
      'Comprador de imóvel interessado',
      `R$${data.orcamentoMensal}/mês`,
      data.objetivo,
      data.tom
    )

    const generatedAd = await prisma.generatedAd.create({
      data: {
        companyId: auth.companyId,
        propertyId: data.propertyId,
        segmento,
        propostaValor: (result.propostaValor as string) || '',
        copies: result.copies || {},
        hooks: result.hooks || [],
        estruturaCampanha: result.estruturaCampanha || {},
        briefCriativo: result.briefCriativo || {},
        configTecnica: result.configTecnica || {},
        metricasAlvo: result.metricasAlvo || {},
      },
    })

    return NextResponse.json({
      id: generatedAd.id,
      segmento,
      gpFicha,
      concorrentes: concorrentes.length,
      ...result,
    }, {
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
    console.error('Ads generate error:', error)
    return NextResponse.json(
      { error: 'Erro ao gerar campanha' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
