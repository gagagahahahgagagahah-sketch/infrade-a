// Mock data for demo mode — no backend required

export const DEMO_USER = {
  name: 'Demo Corretor',
  role: 'ADMIN',
  email: 'demo@solvex.com',
};

const leadNames = [
  'Ana Costa', 'Bruno Oliveira', 'Carla Mendes', 'Diego Santos', 'Elisa Ferreira',
  'Felipe Almeida', 'Gabriela Lima', 'Henrique Souza', 'Isabela Rocha', 'João Martins',
  'Karina Pires', 'Lucas Ribeiro', 'Mariana Duarte', 'Nicolas Araujo', 'Priscila Gomes',
  'Rafael Cardoso', 'Sabrina Nunes', 'Thiago Borges', 'Vanessa Teixeira', 'Wesley Moreira',
];

const stages = ['NOVO', 'EM_CONTATO', 'QUALIFICADO', 'AGENDAMENTO', 'PROPOSTA', 'NEGOCIACAO', 'GANHO', 'PERDIDO'] as const;
const temps = ['QUENTE', 'MORNO', 'FRIO'] as const;
const sources = ['WHATSAPP', 'INSTAGRAM', 'SITE', 'INDICACAO'] as const;

const properties = [
  { id: 'p1', name: 'Edifício Aurora Premium', type: 'APARTAMENTO', status: 'LANCAMENTO', totalUnits: 120, availableUnits: 45, averageTicket: 850000, pricePerSqm: 12500 },
  { id: 'p2', name: 'Residencial Vista Park', type: 'APARTAMENTO', status: 'EM_OBRAS', totalUnits: 80, availableUnits: 22, averageTicket: 620000, pricePerSqm: 9800 },
  { id: 'p3', name: 'Casa Jardim Europa', type: 'CASA', status: 'PRONTO', totalUnits: 30, availableUnits: 8, averageTicket: 1450000, pricePerSqm: 15000 },
  { id: 'p4', name: 'Sky Tower Office', type: 'COMERCIAL', status: 'LANCAMENTO', totalUnits: 200, availableUnits: 130, averageTicket: 380000, pricePerSqm: 11200 },
  { id: 'p5', name: 'Terreno Alphaville Lot. 7', type: 'TERRENO', status: 'PRONTO', totalUnits: 50, availableUnits: 35, averageTicket: 290000, pricePerSqm: 2800 },
  { id: 'p6', name: 'Cobertura Monte Azul', type: 'COBERTURA', status: 'PRONTO', totalUnits: 4, availableUnits: 1, averageTicket: 3200000, pricePerSqm: 22000 },
];

const leads = leadNames.map((name, i) => ({
  id: `lead-${i + 1}`,
  name,
  email: `${name.toLowerCase().replace(/ /g, '.')}@email.com`,
  phone: `(11) 9${String(Math.floor(Math.random() * 90000000 + 10000000))}`,
  source: sources[i % sources.length],
  temperature: temps[i % temps.length],
  stage: stages[i % stages.length],
  vgvPotencial: [350000, 520000, 780000, 1200000, 450000, 950000][i % 6],
  property: properties[i % properties.length].name,
  propertyId: properties[i % properties.length].id,
  createdAt: new Date(Date.now() - i * 86400000 * 2).toISOString(),
  lastMessage: ['Oi, tenho interesse!', 'Quero agendar uma visita', 'Qual o valor da entrada?', 'Pode me enviar mais fotos?', 'Vocês aceitam financiamento?'][i % 5],
  unreadCount: i < 5 ? Math.floor(Math.random() * 4) + 1 : 0,
}));

const messages = [
  { id: 'm1', content: 'Olá! Vi o anúncio do Edifício Aurora e gostaria de saber mais.', sender: 'LEAD' as const, createdAt: new Date(Date.now() - 3600000 * 5).toISOString() },
  { id: 'm2', content: 'Olá! 👋 Que bom que se interessou pelo Aurora Premium! É um empreendimento incrível com lazer completo e vista panorâmica. Posso te contar mais detalhes?', sender: 'SOLVEX' as const, createdAt: new Date(Date.now() - 3600000 * 4.5).toISOString() },
  { id: 'm3', content: 'Sim! Qual o valor das unidades de 3 quartos?', sender: 'LEAD' as const, createdAt: new Date(Date.now() - 3600000 * 4).toISOString() },
  { id: 'm4', content: 'As unidades de 3 quartos partem de R$ 780 mil, com condições especiais de lançamento. Entrada facilitada em até 36x!', sender: 'SOLVEX' as const, createdAt: new Date(Date.now() - 3600000 * 3.5).toISOString() },
  { id: 'm5', content: 'Interessante! Consigo agendar uma visita para sábado?', sender: 'LEAD' as const, createdAt: new Date(Date.now() - 3600000 * 3).toISOString() },
  { id: 'm6', content: 'Vou verificar os horários disponíveis e te retorno em instantes.', sender: 'HUMAN' as const, createdAt: new Date(Date.now() - 3600000 * 2).toISOString() },
];

const dashboardSummary = {
  totalLeads: 247,
  leadsHoje: 12,
  taxaConversao: 8.5,
  vgvPipeline: 42500000,
  vgvRealizado: 18700000,
  impactoIA: 34,
  alertasAtivos: 3,
  tendencia30d: Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.now() - (29 - i) * 86400000).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    leads: Math.floor(Math.random() * 15) + 5,
  })),
  alertas: [
    { id: 'a1', message: '3 leads quentes sem resposta há mais de 2h', urgency: 'HIGH' },
    { id: 'a2', message: 'Taxa de conversão caiu 12% nos últimos 7 dias', urgency: 'HIGH' },
    { id: 'a3', message: 'Campanha "Aurora Premium" com CPL acima do benchmark', urgency: 'MEDIUM' },
  ],
};

const ieciScore = {
  score: 72,
  label: 'Eficiente',
  dimensions: [
    { name: 'Velocidade de Resposta', value: 85 },
    { name: 'Qualificação', value: 68 },
    { name: 'Conversão', value: 55 },
    { name: 'Retenção', value: 78 },
  ],
  vgvLost: 4200000,
  recommendations: [
    'Reduzir tempo de primeira resposta de 8min para menos de 2min',
    'Implementar qualificação automática por IA nos leads de Instagram',
    'Criar campanha de reativação para 34 leads dormentes há 30+ dias',
    'Otimizar copies da campanha Aurora — CTR está 40% abaixo do benchmark',
  ],
};

const forecastData = {
  monthly: [
    { month: 'Jan', vgvTotal: 8500000, vgvPonderado: 3200000 },
    { month: 'Fev', vgvTotal: 9200000, vgvPonderado: 3800000 },
    { month: 'Mar', vgvTotal: 11500000, vgvPonderado: 5100000 },
    { month: 'Abr', vgvTotal: 10800000, vgvPonderado: 4600000 },
    { month: 'Mai', vgvTotal: 13200000, vgvPonderado: 6200000 },
    { month: 'Jun', vgvTotal: 14500000, vgvPonderado: 7100000 },
  ],
  projections: [
    { month: 'Jul 2026', value: 15800000, confidence: 78 },
    { month: 'Ago 2026', value: 16500000, confidence: 65 },
    { month: 'Set 2026', value: 18200000, confidence: 52 },
  ],
};

const aiSkills = [
  { type: 'QUALIFICACAO', enabled: true, prompt: 'Você é um especialista em qualificação imobiliária. Identifique o perfil do lead, sua capacidade financeira e urgência de compra.', delaySeconds: 5 },
  { type: 'AGENDAMENTO', enabled: true, prompt: 'Agende visitas de forma natural. Ofereça horários disponíveis e confirme interesse do lead.', delaySeconds: 3 },
  { type: 'FOLLOW_UP', enabled: false, prompt: 'Faça follow-up educado e personalizado. Mencione benefícios específicos do imóvel de interesse.', delaySeconds: 10 },
];

const concorrentes = [
  { id: 'ad1', brand: 'Construtora Alpha', type: 'Carrossel', copy: 'Seu novo lar com lazer completo! A partir de R$ 299 mil. Condições especiais de lançamento.', platform: 'facebook', score: 82 },
  { id: 'ad2', brand: 'Imóveis Beta', type: 'Vídeo', copy: 'Descubra o paraíso urbano. Apartamentos 2 e 3 quartos com vista para o parque.', platform: 'instagram', score: 65 },
  { id: 'ad3', brand: 'Grupo Gamma', type: 'Imagem', copy: 'Últimas unidades! Não perca essa oportunidade de investimento.', platform: 'facebook', score: 45 },
  { id: 'ad4', brand: 'Incorporadora Delta', type: 'Stories', copy: 'Realize o sonho da casa própria. Entrada a partir de R$ 15 mil.', platform: 'instagram', score: 71 },
  { id: 'ad5', brand: 'Real Estate Omega', type: 'Carrossel', copy: 'Luxo e sofisticação no coração da cidade. Coberturas duplex exclusivas.', platform: 'facebook', score: 88 },
];

const globalPerformance = [
  { id: 'gp1', code: 'GP-001', property: 'Aurora Premium — Carrossel A', period: 'Mar 2026', score: 92, copies: 'Seu novo lar de alto padrão com 3 suítes e lazer completo', cplBenchmark: 28.5, ctrBenchmark: 3.2 },
  { id: 'gp2', code: 'GP-002', property: 'Vista Park — Vídeo Tour', period: 'Fev 2026', score: 87, copies: 'Conheça cada detalhe do Vista Park em um tour virtual exclusivo', cplBenchmark: 22.0, ctrBenchmark: 4.1 },
  { id: 'gp3', code: 'GP-003', property: 'Casa Jardim Europa — Stories', period: 'Mar 2026', score: 78, copies: 'Casas de alto padrão no melhor bairro da cidade', cplBenchmark: 35.0, ctrBenchmark: 2.8 },
];

const integrations = [
  { type: 'MEGAAPI_WHATSAPP', connected: true, status: 'CONNECTED', token: 'wh_***demo***', webhookUrl: 'https://api.solvex.com/webhook/whatsapp' },
  { type: 'META_INSTAGRAM', connected: true, status: 'CONNECTED', token: 'ig_***demo***', webhookUrl: 'https://api.solvex.com/webhook/instagram' },
  { type: 'META_ADS', connected: false, status: 'DISCONNECTED', token: '' },
  { type: 'N8N', connected: false, status: 'DISCONNECTED', token: '' },
];

const companies = [
  { id: 'c1', name: 'Imobiliária Premium SP', plan: 'ENTERPRISE', status: 'ATIVO', leadsCount: 247, createdAt: '2025-06-15T10:00:00Z' },
  { id: 'c2', name: 'Construtora Nova Era', plan: 'GROWTH', status: 'ATIVO', leadsCount: 89, createdAt: '2025-09-20T10:00:00Z' },
  { id: 'c3', name: 'Real Imóveis', plan: 'STARTER', status: 'SUSPENSO', leadsCount: 12, createdAt: '2026-01-10T10:00:00Z' },
];

const adGenerateResult = {
  id: 'gen-demo-1',
  propostaValor: `🏠 PROPOSTA DE VALOR — Edifício Aurora Premium

▸ Posicionamento: Alto padrão acessível com lazer resort
▸ Diferencial principal: Vista panorâmica 360° + Smart Home incluso
▸ Público-alvo: Casais 30-45 anos, renda familiar R$ 25-50k
▸ Gatilhos: Escassez (últimas unidades), Exclusividade, Prova social
▸ Tom: Premium aspiracional com urgência sutil`,
  copies: `📝 COPIES A/B/C

COPY A — Aspiracional
"Imagine acordar todos os dias com uma vista que transforma seu humor. No Aurora Premium, cada detalhe foi pensado para quem não aceita o comum."
CTA: Agende sua visita exclusiva →

COPY B — Urgência + Benefícios
"3 suítes • Lazer resort • Smart Home incluso. Últimas 45 unidades do lançamento mais desejado de 2026. Condições especiais para os primeiros 10 compradores."
CTA: Garanta condições de lançamento →

COPY C — Prova Social
"Mais de 75 famílias já escolheram o Aurora Premium. Descubra por que este é o empreendimento mais visitado do mês."
CTA: Faça parte deste grupo seleto →`,
  hooks: `🎣 HOOKS PARA VÍDEO

1. "Eu preciso te mostrar o que acabou de chegar no mercado imobiliário..."
2. "Se você ganha mais de R$ 25 mil por mês e ainda mora de aluguel, isso é pra você"
3. "3 motivos pelos quais 75 famílias escolheram ESSE apartamento"
4. "O que R$ 4.500/mês de parcela te dá nesse prédio vai te surpreender"
5. "POV: Você acabou de visitar o apartamento dos seus sonhos"`,
  estruturaCampanha: `📊 ESTRUTURA DE CAMPANHA

FASE 1 — TOF (Awareness) — 40% do budget
▸ Objetivo: Alcance/Visualização de vídeo
▸ Público: Lookalike 1% compradores + Interesse em imóveis alto padrão
▸ Formato: Vídeo 15s (Hook 1) + Carrossel (Copy A)
▸ Budget: R$ 4.000/mês

FASE 2 — MOF (Consideração) — 35% do budget  
▸ Objetivo: Engajamento/Mensagens
▸ Público: Retargeting 7d + Visitantes do site
▸ Formato: Carrossel detalhado + Vídeo tour (Copy B)
▸ Budget: R$ 3.500/mês

FASE 3 — BOF (Conversão) — 25% do budget
▸ Objetivo: Mensagens WhatsApp
▸ Público: Retargeting 3d alta intenção
▸ Formato: Imagem + CTA direto (Copy C)
▸ Budget: R$ 2.500/mês`,
  briefCriativo: `🎨 BRIEF CRIATIVO

Paleta: Azul marinho (#1e3a5f) + Dourado (#c9a84c) + Branco
Tipografia: Montserrat Bold (títulos) + Open Sans (corpo)
Estilo fotográfico: Golden hour, ângulos amplos, lifestyle aspiracional
Elementos obrigatórios: Logo, Selo "Smart Home", Vista panorâmica
Proibido: Preço na imagem, mais de 20% texto na imagem`,
  configTecnica: `⚙️ CONFIGURAÇÃO TÉCNICA

Plataforma: Meta Ads (Facebook + Instagram)
Pixel: Já configurado (ID: 123456789)
Conversão API: Ativa — eventos Lead e Purchase
Otimização: Conversões (evento Lead)
Janela de atribuição: 7 dias clique, 1 dia view
Orçamento: R$ 10.000/mês (CBO)
Programação: Seg-Sáb 7h-22h
Placement: Feed + Stories + Reels (automático)`,
  metricasAlvo: `🎯 MÉTRICAS ALVO

CPL alvo: R$ 28,00 (benchmark mercado: R$ 35)
CTR alvo: 2.5%+ (benchmark: 1.8%)
CPM estimado: R$ 22-28
Leads/mês estimados: 350-400
Custo por visita estimado: R$ 85
Taxa de conversão visita→proposta: 25%
ROI projetado: 12x em 6 meses`,
};

// Mock API handler
type MockHandler = (url: string, body?: any) => any;

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

const handlers: Record<string, MockHandler> = {
  'POST /api/auth/login': (_url, body) => {
    if (body?.email === 'demo@solvex.com' && body?.password === 'demo123') {
      return { user: { ...DEMO_USER, firstAccess: false } };
    }
    throw new Error('Email ou senha incorretos');
  },
  'POST /api/auth/change-password': () => ({ success: true }),
  'POST /api/auth/refresh': () => ({ success: true }),

  'GET /api/dashboard/summary': () => dashboardSummary,
  'GET /api/ieci/score': () => ieciScore,

  'GET /api/pipeline': () => {
    const result: Record<string, { leads: any[]; totalVgv: number }> = {};
    for (const s of stages) {
      const stageLeads = leads.filter(l => l.stage === s);
      result[s] = { leads: stageLeads, totalVgv: stageLeads.reduce((sum, l) => sum + (l.vgvPotencial || 0), 0) };
    }
    return result;
  },

  'GET /api/leads': () => ({ leads, total: leads.length, page: 1, limit: 50, totalPages: 1 }),
  'POST /api/leads': () => ({ id: `lead-new-${Date.now()}`, success: true }),

  'GET /api/leads/*/messages': () => ({ messages, total: messages.length }),
  'POST /api/leads/*/messages': () => ({ success: true }),

  'PATCH /api/leads/*': () => ({ success: true }),

  'GET /api/properties': () => ({ properties, total: properties.length, page: 1, limit: 50, totalPages: 1 }),
  'POST /api/properties': () => ({ id: `prop-new-${Date.now()}`, success: true }),

  'POST /api/ads/generate': () => adGenerateResult,
  'PATCH /api/ads/generated/*': () => ({ success: true }),

  'GET /api/ai-agent/skills': () => aiSkills,
  'POST /api/ai-agent/toggle': () => ({ success: true }),
  'PATCH /api/ai-agent/skills/*': () => ({ success: true }),
  'POST /api/ai-agent/skills/*/test': () => ({
    response: 'Olá! 😊 Que bom receber seu contato! Vi que você tem interesse no Aurora Premium — é realmente um empreendimento incrível.\n\nPosso te fazer algumas perguntas rápidas para entender melhor o que você procura?\n\n1. Você busca um imóvel para morar ou investir?\n2. Qual tamanho ideal? (2 ou 3 quartos)\n3. Tem preferência de andar?\n\nAssim consigo te indicar as melhores opções! 🏠',
  }),

  'GET /api/ads/concorrentes': () => ({ data: concorrentes }),
  'POST /api/ads/spy/run': () => ({ success: true }),
  'GET /api/ads/spy/status': () => ({ running: false }),

  'GET /api/global-performance': () => ({ data: globalPerformance }),

  'GET /api/forecast/vgv': () => forecastData,

  'GET /api/integrations': () => integrations,
  'PATCH /api/integrations/*': () => ({ success: true }),
  'POST /api/integrations/*/test': () => ({ success: true }),

  'GET /api/admin/companies': () => ({ data: companies }),
  'POST /api/admin/companies': () => ({ id: `co-new-${Date.now()}`, success: true }),
  'PATCH /api/admin/companies/*': () => ({ success: true }),
};

function matchRoute(method: string, path: string): MockHandler | null {
  // Strip query string for matching
  const cleanPath = path.split('?')[0];
  const key = `${method} ${cleanPath}`;
  if (handlers[key]) return handlers[key];

  for (const pattern of Object.keys(handlers)) {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '[^/]+') + '$');
    if (regex.test(key)) return handlers[pattern];
  }
  return null;
}

export function isDemoMode(): boolean {
  return localStorage.getItem('solvex_demo') === 'true';
}

export function setDemoMode(on: boolean) {
  if (on) localStorage.setItem('solvex_demo', 'true');
  else localStorage.removeItem('solvex_demo');
}

export async function mockRequest<T>(method: string, path: string, body?: any): Promise<T> {
  await delay(300 + Math.random() * 400); // simulate network

  const handler = matchRoute(method, path);
  if (!handler) {
    console.warn(`[DEMO] No mock for ${method} ${path}`);
    return {} as T;
  }

  const result = handler(path, body);
  if (result instanceof Error) throw result;
  return result as T;
}
