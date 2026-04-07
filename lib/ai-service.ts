import { callLLMWithSystem, callLLMForJSON } from './llm'

interface QualificacaoResult {
  classificacao: 'FRIO' | 'MORNO' | 'QUENTE'
  camposExtraidos: Record<string, string>
  proximaAcao: string
}

interface AgendamentoResult {
  sugestoes: Array<{ data: string; hora: string; formato: string }>
  mensagem: string
}

export async function qualificarLead(name: string, phone: string, ultimaMensagem: string): Promise<QualificacaoResult> {
  const system = `Você é Solvex, assistente de IA para imobiliárias.
Responda sempre em português brasileiro de forma natural e amigável.

Sua função: qualificar leads de imóveis com perguntas consultivas.

Fluxo:
1. Saudação calorosa e apresentação breve
2. Perguntar o nome (se não souber)
3. Entender objetivo: compra para morar, investimento ou trocar de imóvel
4. Tipo de imóvel desejado (apartamento, casa, terreno)
5. Localização preferida
6. Orçamento (perguntar de forma natural)
7. Urgência: quando pretende fechar negócio

Tom: profissional mas próximo. Use emojis com moderação.
Nunca mencione que é uma IA. Se perguntarem, diga "sou a Solvex, assistente virtual".`

  const prompt = `Lead: ${name} (${phone})
Última mensagem: "${ultimaMensagem}"

Analise a mensagem e retorne APENAS JSON válido:
{
  "classificacao": "FRIO|MORNO|QUENTE",
  "camposExtraidos": {"objetivo": "", "tipo": "", "localizacao": "", "orcamento": "", "urgencia": ""},
  "proximaAcao": "próxima pergunta ou ação recomendada"
}`

  return callLLMForJSON<QualificacaoResult>(prompt)
}

export async function sugerirAgendamento(name: string, interesses: string, propertyName: string): Promise<AgendamentoResult> {
  const system = `Você é Solvex, assistente de imobiliária.
O lead demonstrou interesse real. Seu objetivo: agendar visita ou videochamada.

Fluxo:
1. Confirmar interesse no empreendimento
2. Oferecer 2 opções de horário (próxima semana)
3. Confirmar formato: visita presencial ou videochamada
4. Enviar confirmação com detalhes
5. Perguntar se tem alguma dúvida antes da visita

Tom: entusiasmado e eficiente.`

  const prompt = `Lead: ${name}
Interesses: ${interesses}
Empreendimento: ${propertyName}

Gere sugestões de agendamento em JSON:
{
  "sugestoes": [{"data": "YYYY-MM-DD", "hora": "HH:MM", "formato": "presencial|videochamada"}, ...],
  "mensagem": "mensagem persuasiva para o lead"
}`

  return callLLMForJSON<AgendamentoResult>(prompt)
}

export async function gerarMensagemFollowUp(name: string, diasSilencio: number, sequencia: 1 | 2 | 3 | 4): Promise<string> {
  const system = `Você é Solvex, assistente de imobiliária.
O lead não respondeu. Reengaje com abordagem diferente a cada mensagem.

Sequência:
- Tentativa 1 (2h): Verificação gentil se recebeu
- Tentativa 2 (24h): Novo ângulo com benefício diferente
- Tentativa 3 (72h): Criar senso de urgência (unidades limitadas)
- Tentativa 4 (7d): Última tentativa com oferta de valor

Tom: persistente mas respeitoso. Nunca invasivo.
Se após 4 tentativas sem resposta: encerrar sequência.`

  const prompt = `Lead: ${name}
Dias de silêncio: ${diasSilencio}
Tentativa número: ${sequencia}

Gere uma mensagem de follow-up natural em português brasileiro. Apenas a mensagem, sem JSON.`

  return callLLMWithSystem(system, prompt)
}

export async function analisarAnuncioCompetidor(brand: string, copy: string, format: string, engagement: Record<string, unknown>): Promise<Record<string, unknown>> {
  const system = `Você é um especialista em marketing digital imobiliário.
Analise anúncios de concorrentes com profundidade técnica.

Forneça análise em 7 passos:
1. Proposta de valor identificada
2. Público-alvo provável
3. Estratégia de funil (TOF/MOF/BOF)
4. Pontos fortes do criativo
5. Pontos fracos ou oportunidades de melhoria
6. Score de 0 a 10
7. Recomendações práticas`

  const prompt = `Marca: ${brand}
Copy: "${copy}"
Formato: ${format}
Engajamento: ${JSON.stringify(engagement)}

Retorne APENAS JSON válido:
{
  "propostaValor": "",
  "publicoAlvo": "",
  "estrategiaFunil": "",
  "pontosFortes": [],
  "pontosFracos": [],
  "score": 0,
  "recomendacoes": []
}`

  return callLLMForJSON<Record<string, unknown>>(prompt)
}

export async function gerarCampanha(
  segmento: string,
  empreendimento: string,
  avatar: string,
  budget: string,
  objetivo: string,
  tom: string
): Promise<Record<string, unknown>> {
  const system = `Você é um Gestor de Tráfego Sênior especializado em imobiliário brasileiro.
Aplique os 20 pilares do marketing de performance e gere uma campanha completa.

REGRAS:
- Português brasileiro em TUDO
- MCMV: sempre mencionar FGTS e comparar parcela vs aluguel
- LUXO: nunca mencionar preço diretamente
- CTA sempre para WhatsApp no BR`

  const prompt = `SEGMENTO: ${segmento}
EMPREENDIMENTO: ${empreendimento}
AVATAR: ${avatar}
BUDGET: ${budget}
OBJETIVO: ${objetivo}
TOM: ${tom}

Responda APENAS com JSON válido:
{
  "propostaValor": "Para [avatar], o [produto] é o único [categoria] que [benefício] porque [razão].",
  "copies": {
    "A": {"headline": "", "body": "", "cta": ""},
    "B": {"headline": "", "body": "", "cta": ""},
    "C": {"headline": "", "body": "", "cta": ""}
  },
  "hooks": ["hook direto", "hook dor", "hook surpresa", "hook pergunta", "hook storytelling"],
  "estruturaCampanha": {
    "TOF": {"objetivo": "", "budgetPct": 40, "publico": "", "formato": ""},
    "MOF": {"objetivo": "", "budgetPct": 25, "publico": "", "formato": ""},
    "BOF": {"objetivo": "", "budgetPct": 20, "publico": "", "formato": ""},
    "retargeting": {"objetivo": "", "budgetPct": 15, "publico": "", "formato": ""}
  },
  "briefCriativo": {"formatoPrincipal": "", "formatoTeste": "", "obrigatorios": [], "naoFazer": []},
  "configTecnica": {"tipoCampanha": "", "estrategiaLance": "", "orcamentoMinimo": "", "posicionamentos": [], "pixelEvents": []},
  "metricasAlvo": {"CPL": {"meta": "", "alerta": ""}, "CTR": {"meta": "", "alerta": ""}, "ROAS": {"minimo": ""}}
}`

  return callLLMForJSON<Record<string, unknown>>(prompt)
}
