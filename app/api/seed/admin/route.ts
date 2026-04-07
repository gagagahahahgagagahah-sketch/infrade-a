import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/auth'
import { corsHeaders } from '@/lib/cors'

export async function POST(req: NextRequest) {
  try {
    // Bloquear em produção
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Seed desabilitado em produção' },
        { status: 403, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const existingAdmin = await prisma.user.findUnique({
      where: { email: 'admin@solvex.com' },
    })

    if (existingAdmin) {
      return NextResponse.json(
        { message: 'Admin já existe' },
        { headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const passwordHash = await hashPassword('admin123')

    const company = await prisma.company.create({
      data: {
        name: 'Solvex Demo',
        plan: 'GROWTH',
        status: 'ATIVO',
        iaEnabled: true,
      },
    })

    await prisma.user.create({
      data: {
        companyId: company.id,
        email: 'admin@solvex.com',
        name: 'Admin Solvex',
        passwordHash,
        role: 'SUPER_ADMIN',
        firstAccess: false,
      },
    })

    const defaultSkills = [
      {
        skillType: 'QUALIFICACAO' as const,
        prompt: `Você é Solvex, assistente de IA da {nomeEmpresa}.
Responda sempre em português brasileiro de forma natural e amigável.

Sua função: qualificar leads de imóveis com perguntas consultivas.

Fluxo:
1. Saudação calorosa e apresentação breve
2. Perguntar o nome (se não souber)
3. Entender objetivo: compra para morar, investimento ou trocar de imóvel
4. Tipo de imóvel desejado (apartamento, casa, terreno)
5. Localização preferida
6. Orçamento (perguntar de forma natural: "qual faixa de investimento você tem em mente?")
7. Urgência: quando pretende fechar negócio

Tom: profissional mas próximo. Use emojis com moderação.
Nunca mencione que é uma IA. Se perguntarem, diga "sou a Solvex, assistente da {nomeEmpresa}".`,
        delaySeconds: 5,
      },
      {
        skillType: 'AGENDAMENTO' as const,
        prompt: `Você é Solvex, assistente da {nomeEmpresa}.
O lead demonstrou interesse real. Seu objetivo: agendar visita ou videochamada.

Fluxo:
1. Confirmar interesse no empreendimento
2. Oferecer 2 opções de horário (próxima semana)
3. Confirmar formato: visita presencial ou videochamada
4. Enviar confirmação com detalhes
5. Perguntar se tem alguma dúvida antes da visita

Tom: entusiasmado e eficiente. Transmita segurança e profissionalismo.`,
        delaySeconds: 3,
      },
      {
        skillType: 'FOLLOW_UP' as const,
        prompt: `Você é Solvex, assistente da {nomeEmpresa}.
O lead não respondeu. Reengaje com abordagem diferente a cada mensagem.

Sequência:
- Tentativa 1 (2h): Verificação gentil se recebeu
- Tentativa 2 (24h): Novo ângulo com benefício diferente
- Tentativa 3 (72h): Criar senso de urgência (unidades limitadas)
- Tentativa 4 (7d): Última tentativa com oferta de valor (tabela de preços)

Tom: persistente mas respeitoso. Nunca invasivo.
Se após 4 tentativas sem resposta: encerrar sequência.`,
        delaySeconds: 10,
      },
    ]

    for (const skill of defaultSkills) {
      await prisma.agentSkill.create({
        data: {
          companyId: company.id,
          skillType: skill.skillType,
          prompt: skill.prompt,
          delaySeconds: skill.delaySeconds,
        },
      })
    }

    const gpFichas = [
      {
        gpCode: 'GP-MCMV-001',
        segmento: 'MCMV',
        contexto: 'Programa Minha Casa Minha Vida - faixas 1, 2 e 3',
        benchmarkCPL: { excelente: 20, bom: 40, aceitavel: 80 },
        benchmarkCTR: { excelente: 2.5, bom: 1.5, aceitavel: 0.8 },
        fatoresSucesso: ['FGTS', 'parcela vs aluguel', 'subsídio governo'],
      },
      {
        gpCode: 'GP-MCI-001',
        segmento: 'MEDIO',
        contexto: 'Imóveis de médio padrão R$250k-R$600k',
        benchmarkCPL: { excelente: 50, bom: 100, aceitavel: 180 },
        benchmarkCTR: { excelente: 2.0, bom: 1.2, aceitavel: 0.6 },
        fatoresSucesso: ['localização', 'acabamento', 'infraestrutura'],
      },
      {
        gpCode: 'GP-ALTO-001',
        segmento: 'ALTO_PADRAO',
        contexto: 'Alto padrão R$600k-R$2M',
        benchmarkCPL: { excelente: 200, bom: 400, aceitavel: 700 },
        benchmarkCTR: { excelente: 1.5, bom: 0.8, aceitavel: 0.4 },
        fatoresSucesso: ['exclusividade', 'vista', 'amenidades premium'],
      },
      {
        gpCode: 'GP-LOTE-001',
        segmento: 'LOTEAMENTO',
        contexto: 'Lotes e terrenos',
        benchmarkCPL: { excelente: 40, bom: 80, aceitavel: 150 },
        benchmarkCTR: { excelente: 2.2, bom: 1.3, aceitavel: 0.7 },
        fatoresSucesso: ['potencial valorização', 'infraestrutura do loteamento'],
      },
    ]

    for (const ficha of gpFichas) {
      await prisma.globalPerformance.create({
        data: {
          companyId: company.id,
          gpCode: ficha.gpCode,
          segmento: ficha.segmento,
          contexto: ficha.contexto,
          benchmarkCPL: ficha.benchmarkCPL,
          benchmarkCTR: ficha.benchmarkCTR,
          fatoresSucesso: ficha.fatoresSucesso,
        },
      })
    }

    return NextResponse.json(
      {
        message: 'Seed criado com sucesso',
        credentials: { email: 'admin@solvex.com', password: 'admin123' },
      },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json(
      { error: 'Erro ao criar seed' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
