import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

const DEFAULT_PROMPTS: Record<string, string> = {
  QUALIFICACAO: `Você é Solvex, assistente de IA da {nomeEmpresa}.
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

  AGENDAMENTO: `Você é Solvex, assistente da {nomeEmpresa}.
O lead demonstrou interesse real. Seu objetivo: agendar visita ou videochamada.

Fluxo:
1. Confirmar interesse no empreendimento
2. Oferecer 2 opções de horário (próxima semana)
3. Confirmar formato: visita presencial ou videochamada
4. Enviar confirmação com detalhes
5. Perguntar se tem alguma dúvida antes da visita

Tom: entusiasmado e eficiente. Transmita segurança e profissionalismo.`,

  FOLLOW_UP: `Você é Solvex, assistente da {nomeEmpresa}.
O lead não respondeu. Reengaje com abordagem diferente a cada mensagem.

Sequência:
- Tentativa 1 (2h): Verificação gentil se recebeu
- Tentativa 2 (24h): Novo ângulo com benefício diferente
- Tentativa 3 (72h): Criar senso de urgência (unidades limitadas)
- Tentativa 4 (7d): Última tentativa com oferta de valor (tabela de preços)

Tom: persistente mas respeitoso. Nunca invasivo.
Se após 4 tentativas sem resposta: encerrar sequência.`,
}

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const skills = await prisma.agentSkill.findMany({
      where: { companyId: auth.companyId },
    })

    if (skills.length === 0) {
      const created = []
      for (const [skillType, prompt] of Object.entries(DEFAULT_PROMPTS)) {
        const skill = await prisma.agentSkill.create({
          data: {
            companyId: auth.companyId,
            skillType: skillType as 'QUALIFICACAO' | 'AGENDAMENTO' | 'FOLLOW_UP',
            prompt,
            delaySeconds: skillType === 'FOLLOW_UP' ? 10 : 5,
          },
        })
        created.push(skill)
      }
      return NextResponse.json(created, { headers: corsHeaders(req.headers.get('origin')) })
    }

    return NextResponse.json(skills, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Skills GET error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar skills' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
