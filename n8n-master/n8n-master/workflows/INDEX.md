# Índice de Workflows de Referência

## WF-01: Facebook Ads AI Media Buyer → Google Sheets
**Caso de uso:** Análise de performance de anúncios com IA
**Trigger:** Manual / Schedule
**Padrões-chave:**
- Token refresh condicional (verifica expiração antes de chamar API)
- Split paralelo: path de métricas individuais + path de benchmark
- Code nodes JavaScript para agregação complexa de KPIs (ROAS, CPP, CVR, CTR, CPM)
- `Structured Output Parser` garantindo JSON tipado do LLM
- `appendOrUpdate` no Google Sheets fazendo upsert por `ad_id`
- `Aggregate` para combinar dados antes do LLM
- `SplitOut` para iterar sobre array de resultados do LLM
**Nós:** manualTrigger, nocoDb, code(x5), httpRequest, filter, sort, merge, aggregate, chainLlm, lmChatGoogleGemini, outputParserStructured, splitOut, googleSheets(x2), if, set
**Integrações:** Facebook Graph API v22, Google Sheets, Google Gemini, NocoDB

---

## WF-02: Viral AI Video Generator (NanoBanana + VEO3 + Blotato)
**Caso de uso:** Geração automática de vídeos virais e publicação em redes sociais
**Trigger:** Telegram (recebe imagem + caption)
**Padrões-chave:**
- Telegram como interface de input (foto + caption)
- Google Drive para armazenar imagem de referência
- OpenAI Vision para analisar imagem de referência (output YAML)
- AI Agent com Structured Output Parser para gerar prompt de vídeo em JSON estruturado
- Wait nodes para polling de APIs assíncronas (VEO3, NanoBanana)
- Fan-out para 9 plataformas simultâneas via Blotato (TikTok, Instagram, LinkedIn, Facebook, Twitter/X, YouTube, Threads, Bluesky, Pinterest)
- Merge com 9 inputs para aguardar todas as plataformas
- Status tracking no Google Sheets
**Nós:** telegramTrigger, telegram(x4), googleDrive, googleSheets(x5), set, httpRequest(x4), wait(x3), openAi(x2), agent, lmChatOpenAi, toolThink, outputParserStructured, code, blotato(x9), merge(x2)
**Integrações:** Telegram, Google Drive, Google Sheets, OpenAI GPT-4o, VEO3 (kie.ai), NanoBanana (fal.ai), Blotato

---

## WF-03: Conversion Rate Optimizer (Landing Page Roast)
**Caso de uso:** Análise e otimização de landing pages com IA
**Trigger:** Form Trigger (URL da landing page)
**Padrões-chave:**
- `formTrigger` como interface amigável para usuário
- HTTP Request para scraping da página
- AI Agent com modelo o1 (reasoning alto) para análise profunda
- Prompt detalhado com framework ROAST + RECOMMENDATIONS
- Minimalismo: apenas 4 nós no total
**Nós:** formTrigger, httpRequest, agent, lmChatOpenAi(o1)
**Integrações:** OpenAI o1

---

## WF-04: RAG com Google Drive + Pinecone + Chat
**Caso de uso:** Chat com documentos da empresa (HR assistant, knowledge base)
**Trigger:** googleDriveTrigger (criação/atualização) + chatTrigger
**Padrões-chave:**
- Dual-trigger: ingestion (Drive) + retrieval (chat) no mesmo workflow
- Pipeline de ingestion: Download → Pinecone Insert com embeddings
- `documentDefaultDataLoader` + `textSplitterRecursiveCharacterTextSplitter` para chunking
- `vectorStorePinecone` em modo `insert` para ingestion e em modo retrieval via `toolVectorStore`
- `memoryBufferWindow` para memória de conversa
- Embeddings Google Gemini (`text-embedding-004`)
**Nós:** googleDriveTrigger(x2), googleDrive, vectorStorePinecone(x2), embeddingsGoogleGemini(x2), documentDefaultDataLoader, textSplitterRecursiveCharacterTextSplitter, agent, toolVectorStore, memoryBufferWindow, chatTrigger, lmChatGoogleGemini(x2)
**Integrações:** Google Drive, Pinecone, Google Gemini

---

## WF-05: AI Institutional Stock Valuation Engine (Multi-LLM + Tiebreaker)
**Caso de uso:** Análise financeira institucional de ações com scoring e alertas
**Trigger:** Schedule (a cada 3 dias às 16h)
**Padrões-chave:**
- `splitInBatches` para loop sobre lista de tickers do Google Sheets
- Cache inteligente: verifica se dados financeiros estão frescos antes de chamar API
- Multi-API parallel: Balance Sheet + Profile + Income Statement + CashFlow + Price (Alpha Vantage) com Wait nodes entre chamadas para respeitar rate limits
- Múltiplos `merge` nodes para combinar dados de múltiplas APIs
- Dual-LLM first round: ChatGPT + Gemini em paralelo com mesmo prompt
- Consensus vs Tiebreaker: se modelos discordam (gap > 25% ou veredictos opostos), ativa rodada de tiebreaker com Bull (ChatGPT) vs Bear (Gemini)
- Piotroski F-Score calculado em Code node JavaScript
- Graham Number e DCF Anchor calculados automaticamente
- MA50, MA200, RSI(14), earnings date via Alpha Vantage
- Alertas Telegram com formatação Markdown (BUY/SELL/WATCHLIST)
- Thesis Reversal Detection: compara com veredicto anterior
- Loop back ao `splitInBatches` após processar cada ticker
**Nós:** scheduleTrigger, googleSheets(x6), splitInBatches, code(x12), httpRequest(x10), merge(x7), if(x6), wait(x7), openAi(x2), googleGemini(x2), set(x2), xml, telegram(x4), aggregate
**Integrações:** Google Sheets, Alpha Vantage API, OpenAI GPT-4o, Google Gemini 2.5 Pro, Telegram

---

## WF-06: Research Report Generation + Instantly AI
**Caso de uso:** Geração automática de relatórios de mercado imobiliário e envio para leads
**Trigger:** Schedule
**Padrões-chave:**
- Exa AI para pesquisa web estruturada
- Polling pattern com If + Wait para aguardar task assíncrona completar
- PandaDoc para gerar apresentação profissional via template
- Aprovação humana via Slack antes de distribuir
- `splitInBatches` para envio em lotes para Instantly AI (respeitar rate limits)
- Atualização de status no Google Sheets após cada envio
- Notificação Slack ao completar
**Nós:** scheduleTrigger, exa(x2), if(x2), wait(x2), httpRequest(x3), slack(x2), googleSheets(x2), splitInBatches, code(x2)
**Integrações:** Exa AI, PandaDoc, Slack, Google Sheets, Instantly AI

---

## WF-07: WhatsApp Knowledge Base Agent (Multi-modal + MongoDB RAG)
**Caso de uso:** Assistente de WhatsApp que responde perguntas com base em documentos internos, suportando texto, áudio, imagem e documentos
**Trigger:** whatsAppTrigger + manualTrigger (ingestion)
**Padrões-chave:**
- Dual workflow pattern: ingestion manual (Google Docs → MongoDB) + chat em tempo real
- `switch` node para roteamento por tipo de mensagem (text/audio/image/document)
- `switch` aninhado para roteamento por MIME type do documento (11 tipos diferentes)
- Download de mídia via WhatsApp API + httpRequest com header auth
- OpenAI Whisper para transcrição de áudio
- OpenAI Vision para análise de imagens
- Extração de PDF, XLS, XLSX com nós nativos do n8n
- MongoDB Atlas Vector Store com embeddings OpenAI
- `memoryBufferWindow` com session key dinâmica por usuário WhatsApp
- Resposta via WhatsApp API
**Nós:** whatsAppTrigger, whatsApp(x4), switch(x2), httpRequest(x3), openAi(x2), set(x4), code, extractFromFile(x3), agent, lmChatOpenAi, embeddingsOpenAi(x2), vectorStoreMongoDBAtlas(x2), memoryBufferWindow, googleDocs, manualTrigger, documentDefaultDataLoader, textSplitterRecursiveCharacterTextSplitter
**Integrações:** WhatsApp Business API, OpenAI GPT-4o-mini + Whisper + Vision, MongoDB Atlas, Google Docs

---

## WF-08: Buffer de Mensagens WhatsApp (Evolution API + Redis)
**Caso de uso:** Agrupar múltiplas mensagens do usuário antes de processar (evita responder a cada mensagem separada)
**Trigger:** Webhook (Evolution API)
**Padrões-chave:**
- **Normalização de payload Evolution API** via Set node: extrai message_id, chat_id, content_type, content, timestamp, content_url, event (incoming/outcoming)
- **Redis como fila de mensagens** por chat_id: `push` para adicionar, `get` para ler, `delete` para limpar
- **Redis lista (LPUSH/LRANGE)**: usa `push message buffer` com `tail: true` para append
- **Lógica de debounce com Switch de 3 vias:**
  - "nada a fazer": message_id do primeiro item da fila ≠ message_id atual (outro worker está processando)
  - "prosseguir": último timestamp da fila é anterior a `$now.minus(15, 'seconds')` — silêncio de 15s = processar
  - "esperar" (fallback): aguardar → Wait 15s → volta para `get messages buffer`
- **Consolidação**: após deletar buffer, mapeia todos os conteúdos em string única com `\n`
- **pinData** com payload real da Evolution API para desenvolvimento/teste
**Nós:** webhook, set(normalizacao), redis(push/get/delete), switch(3 saídas), wait(15s), noOp, set(messages)
**Integrações:** Evolution API, Redis
**Padrão central:** Message Debounce Buffer — agrupa mensagens rápidas antes de processar

---

## WF-09: Chain-of-Thought Reasoning com Groq + Redis (o1-style)
**Caso de uso:** Simular raciocínio passo a passo estilo o1 usando modelos fast (Llama 3.1 via Groq) com memória Redis
**Trigger:** chatTrigger
**Padrões-chave:**
- **Redis como memória manual de conversação** (lista de mensagens JSON serializadas)
- **Chain-of-Thought loop**: cada passo retorna JSON `{title, content, next_action}` onde next_action = "continue" | "final_answer"
- **Switch por next_action**: continua loop se "continue", finaliza se "final_answer"
- **Guarda de segurança**: `If $runIndex >= 25` → força final_answer (evita loop infinito)
- **Sequência de mensagens manual**:
  1. Push system message (prompt CoT detalhado)
  2. Push user message
  3. Push assistant "priming" message ("Thank you! I will now think step by step...")
  4. Get messages → Request Body → Groq API (json_object mode) → Parse JSON
  5. Push step como assistant → Switch → continua ou vai para final
  6. Se final: push "Please provide the final answer..." → Get all → Groq API 2 → Answer → Reset memory
- **Groq API via httpRequest** com `response_format.type: json_object` para steps e texto livre para resposta final
- **Reset de memória** após cada conversa completa
**Nós:** chatTrigger, set(x6), redis(push x4, get x2, delete), httpRequest(Groq x2), if, switch
**Integrações:** Groq API (Llama 3.1-70b), Redis
**Padrão central:** Manual Chain-of-Thought Loop com Redis memory + runIndex guard

---

## WF-10: Intervenção Humana — Bloqueio de IA no WhatsApp (Evolution API + Redis)
**Caso de uso:** Bloquear automaticamente a IA quando um humano assume a conversa no WhatsApp
**Trigger:** Webhook (Evolution API)
**Padrões-chave:**
- **Normalização Evolution API** igual WF-08 + captura de `instance.name`, `instance.apikey`, `instance.server_url` para usar na resposta
- **Detecção de direção da mensagem**: Switch por `message.event` → "outcoming" (humano respondeu) ou "incoming" (cliente escreveu)
- **Se outcoming (humano interveio)**: Redis SET com TTL 900s (15 min) na chave `{chat_id}_block = "true"` — bloqueia a IA
- **Se incoming (cliente escreveu)**: Redis GET da chave `{chat_id}_block` → Switch Block:
  - `block` vazio → "IA PODE RESPONDER" → OpenAI GPT-4o-mini → responder
  - `block == "true"` → "IA NAO PODE RESPONDER" → não faz nada
- **Resposta via Evolution API REST**: `POST /message/sendText/{instance}` com `apikey` no header — URL dinâmica com server_url da instância
- **TTL automático do Redis** (900s = 15min): bloqueia a IA por 15 minutos após cada mensagem humana, sem precisar desbloquear manualmente
**Nós:** webhook, set(normalizacao), switch(outcoming/incoming), redis(set com TTL / get), switch(block/no-block), openAi, httpRequest(Evolution API)
**Integrações:** Evolution API, Redis, OpenAI GPT-4o-mini
**Padrão central:** Human-in-the-Loop bloqueio com Redis TTL + roteamento por direção de mensagem

---

## INFRAESTRUTURA DE REFERÊNCIA (gabriel-g2n)

### Stack Docker Swarm
- **n8n**: n8nio/n8n:1.63.4 com PostgreSQL 15 + Redis
- **Redis**: redis:7 com appendonly, porta 6379, DB 2 para Bull queue
- **Timezone**: America/Sao_Paulo, locale pt-BR
- **Variáveis críticas**: N8N_ENCRYPTION_KEY, WEBHOOK_URL separado do editor URL
- **NODE_FUNCTION_ALLOW_EXTERNAL**: moment, lodash, moment-with-locales
- **EXECUTIONS_DATA_MAX_AGE**: 336 horas (14 dias)
- **Traefik**: labels para SSL automático com Let's Encrypt

### Padrão de URL n8n
- Editor: `https://buffer.[DOMINIO]/`
- Webhooks: `https://buffer.[DOMINIO]/` (mesmo host — instância dedicada para webhooks)

### Padrão Evolution API
Payload normalizado (campos padrão extraídos em todos os workflows):
```
body.data.key.id              → message_id
body.data.key.remoteJid       → chat_id
body.data.key.fromMe          → event (outcoming/incoming)
body.data.message.*           → content, content_type, content_url
body.data.messageTimestamp    → timestamp (converter com .toDateTime('s').toISO())
body.instance                 → instance.name
body.apikey                   → instance.apikey
body.server_url               → instance.server_url
```

---

## WF-08: SOLVEX WhatsApp AI Agent — 3 Skills (Qualificação + Agendamento + Follow-up)
**Caso de uso:** Agente IA para imobiliárias (SaaS SOLVEX IMOB). Recebe mensagens WhatsApp via MegaAPI, detecta skill correta pelo stage/temperature do lead, gera resposta com Groq LLaMA 3, salva no banco e envia de volta.
**Trigger:** Webhook (POST MegaAPI)
**Padrões-chave:**
- **Skill Routing**: Switch node roteando por 3 skills (QUALIFICACAO / AGENDAMENTO / FOLLOW_UP) baseado no stage do lead + horas desde último contato
- **Prompt Dinâmico**: Busca prompt do banco via API SOLVEX, substitui `{nomeEmpresa}` em tempo real
- **Delay Natural**: Wait node com delay variável (Qualificação=5s, Agendamento=3s, Follow-up=10s) para simular tempo humano de resposta
- **Multi-API Chain**: Auth → Lead CRUD → Skill Fetch → Groq LLM → DB Save → MegaAPI Send
- **Fallback**: Se stage desconhecido, cai em QUALIFICACAO por padrão
**Nós:** webhook, code(x4), httpRequest(x8), switch, wait, respondToWebhook
**Integrações:** SOLVEX API (Next.js), MegaAPI (WhatsApp), Groq API (LLaMA 3 70B)
**Skills embutidas:**
- **QUALIFICACAO**: Lead NOVO/FRIO → fluxo consultivo (nome, objetivo, tipo, localização, orçamento, urgência)
- **AGENDAMENTO**: Lead QUALIFICADO+MORNO → agenda visita/videochamada com 2 opções de horário
- **FOLLOW_UP**: >2h sem resposta → reengajamento progressivo (2h→24h→72h→7d)
**Variáveis de ambiente:** SOLVEX_API_URL, SOLVEX_API_EMAIL, SOLVEX_API_PASSWORD, GROQ_API_KEY, GROQ_MODEL, MEGAAPI_BASE_URL, MEGAAPI_TOKEN, COMPANY_ID, COMPANY_NAME
