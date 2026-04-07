# SOLVEX IMOB — n8n Workflows

Automações n8n integradas à API SOLVEX IMOB v2.1. 8 workflows prontos para importar.

> **v2.2 (02/04/2026):** Alice unificada (SDR + Suporte + WhatsApp). Service Token auth, busca de imóveis via IA, follow-up 3 etapas, bloqueio humano, 75 nós.

---

## Visão Geral

```
┌─────────────────────────────────────────────────────────────────┐
│                    SOLVEX n8n Workflows                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐           │
│  │ 01 Dashboard│   │ 02 IECI     │   │ 03 Pipeline │           │
│  │ Sub-wf      │   │ Sub-wf      │   │ Sub-wf      │           │
│  └──────┬──────┘   └──────┬──────┘   └──────┬──────┘           │
│         │                 │                 │                   │
│  ┌──────┴──────┐   ┌──────┴──────┐          │                   │
│  │ 04 Forecast │   │ 05 Ads      │          │                   │
│  │ Sub-wf      │   │ Sub-wf      │          │                   │
│  └──────┬──────┘   └──────┴──────┘          │                   │
│         └────────┬──────────────────────────┘                   │
│                  ▼                                              │
│         ┌────────────────┐                                      │
│         │ 06 Orquestrador │ (Schedule seg 08h)                  │
│         │ Relatório       │→ Groq → WhatsApp                    │
│         └────────────────┘                                      │
│                                                                 │
│  ┌────────────────────┐   ┌──────────────────────────────┐      │
│  │ 07 Ads Spy         │   │ 08 Alice — Agente Unificado  │      │
│  │ Webhook→7 Passos   │   │                              │      │
│  │→API→Spy Run        │   │ ┌─ Webhook WhatsApp (reativo)│      │
│  └────────────────────┘   │ │  Debounce Redis 3 vias     │      │
│                           │ │  AI Agent + 3 Tools         │      │
│                           │ │  buscar_imoveis             │      │
│                           │ │  crm_update_lead            │      │
│                           │ │  redirect_human             │      │
│                           │ ├─ Follow-Up Proativo (1h)   │      │
│                           │ │  3 etapas: 1d, 5d, 10d     │      │
│                           │ ├─ Webhook Human Block       │      │
│                           │ │  Inbox → Redis → 15min TTL │      │
│                           │ └─ 75 nós total              │      │
│                           └──────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Arquivos

| # | Arquivo | Descrição | Trigger | Nodes |
|---|---------|-----------|---------|-------|
| 01 | `01-sub-workflow-dashboard.json` | KPIs: VGV pipeline, realizado, trend, alertas, score IECI | Sub-workflow | 4 |
| 02 | `02-sub-workflow-ieci.json` | Score I.E.C.I.™ (conversão, resposta, follow-up, pipeline) + histórico 30d | Sub-workflow | 4 |
| 03 | `03-sub-workflow-pipeline.json` | Pipeline por estágio com VGV total e ponderado | Sub-workflow | 4 |
| 04 | `04-sub-workflow-forecast.json` | VGV projetado por estágio com probabilidade e confiança | Sub-workflow | 4 |
| 05 | `05-sub-workflow-ads.json` | Métricas de ads: campanhas geradas, aprovados, concorrentes, score | Sub-workflow | 5 |
| 06 | `06-orquestrador-relatorio-semanal.json` | Orquestrador: chama 5 sub-wfs → consolida → Groq gera relatório → WhatsApp | Schedule (seg 08h) | 13 |
| 07 | `07-ads-spy-analise-competitiva.json` | Análise competitiva: webhook → Groq 7 passos → salvar → spy run | Webhook | 8 |
| **08** | **`08-alice-whatsapp-agent.json`** | **Alice: agente unificado SDR+Suporte+WhatsApp com 3 tools IA + follow-up proativo** | **Webhook + Schedule (1h)** | **75** |

---

## Como Importar

1. Abrir n8n (self-hosted ou cloud)
2. Ir em **Workflows** → **Import from File**
3. Selecionar o arquivo `.json`
4. Configurar credenciais e variáveis (abaixo)
5. Ativar o workflow

**Ordem de importação:**
1. Importar sub-workflows primeiro (01 a 05)
2. Copiar os IDs retornados pelo n8n
3. Configurar as variáveis `SOLVEX_WF_*_ID` no orquestrador (06)
4. Importar orquestrador (06)
5. Importar 07 e **08 (Alice)**
6. Gerar Service Token (ver abaixo)

---

## Variáveis de Ambiente

Configurar em **n8n → Settings → Variables**:

### API SOLVEX (obrigatórias)

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `SOLVEX_API_URL` | `http://localhost:3000` ou URL de produção | URL do backend Next.js |
| `SOLVEX_SERVICE_TOKEN` | Token gerado via API | **Substitui email/senha** — ver seção abaixo |
| `SOLVEX_COMPANY_ID` | UUID da empresa | ID da empresa no CRM |

### Groq (IA)

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `GROQ_API_KEY` | `gsk_...` | Chave da API Groq |

### Evolution API (WhatsApp)

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `Evolution API_BASE_URL` | `https://api.Evolution API.com.br` | URL base (default se vazio) |
| `Evolution API_TOKEN` | Token da instância | Token de autenticação Evolution API |
| `SOLVEX_REPORT_PHONE` | `5511999999999` | Telefone para relatório semanal |

### Alice (opcionais)

| Variável | Default | Descrição |
|----------|---------|-----------|
| `ALICE_AGENT_NAME` | `Alice` | Nome do agente — o lead pode mudar |
| `ALICE_BUFFER_DELAY` | `15` | Segundos de debounce para agrupar msgs |

### IDs dos Sub-workflows (orquestrador)

| Variável | Descrição |
|----------|-----------|
| `SOLVEX_WF_DASHBOARD_ID` | ID do workflow 01 no n8n |
| `SOLVEX_WF_IECI_ID` | ID do workflow 02 no n8n |
| `SOLVEX_WF_PIPELINE_ID` | ID do workflow 03 no n8n |
| `SOLVEX_WF_FORECAST_ID` | ID do workflow 04 no n8n |
| `SOLVEX_WF_ADS_ID` | ID do workflow 05 no n8n |

### Credenciais n8n

| Credencial | Tipo | Uso |
|------------|------|-----|
| `Redis [DB-0]` | Redis | Buffer, debounce, bloqueio humano, follow-up state |
| `Redis [DB-1]` | Redis | Memória de conversas do agente |
| `Groq` | Header Auth (Bearer) | LLM para agente Alice |

---

## Gerar Service Token (1 vez)

O workflow Alice **não usa mais login email/senha**. Usa um **Service Token** persistente e seguro.

```bash
# 1. Login como ADMIN
curl -X POST https://SEU-BACKEND/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email": "admin@empresa.com", "password": "sua-senha"}'

# 2. Gerar token (usar accessToken do passo 1)
curl -X POST https://SEU-BACKEND/api/auth/service-token \
  -H 'Content-Type: application/json' \
  -H 'Cookie: solvex_token=ACCESS_TOKEN_AQUI' \
  -d '{"service": "n8n-alice", "expiresIn": "90d"}'

# 3. Copiar token retornado → n8n → Settings → Variables → SOLVEX_SERVICE_TOKEN
```

O token dura **90 dias**. Quando expirar, gere outro.

---

## 08 — Alice: Agente Unificado (Detalhes)

**Consolidação de 3 workflows:**
- `[EA] AGENTE SDR` → Skill QUALIFICACAO
- `[EA] AGENTE ATENDIMENTO_SUPORTE` → Skills FOLLOW_UP + AGENDAMENTO + redirect humano
- `08-whatsapp-ai-agent` → Base: webhook, debounce, buffer Redis, Evolution API

### Arquitetura: 3 Triggers, 75 Nós

```
┌─────────────────────────────────────────────────────────────────────┐
│ TRIGGER 1: Webhook — Evolution API (mensagens WhatsApp)                  │
│                                                                     │
│ Webhook → Normalizar → Filtro → Redis Block Check → IA Pode?       │
│   ├─ SIM → Switch Mídia (texto/áudio/imagem/PDF)                   │
│   │   → Merge → Buffer Redis → Debounce 3 Vias                    │
│   │   → Consolidar → Service Token → Lead → Skills                 │
│   │   → Alice Agent (Groq LLM + 3 Tools)                          │
│   │      ├─ 🔍 buscar_imoveis (GET /api/properties)               │
│   │      ├─ 📝 crm_update_lead (PATCH /api/leads)                 │
│   │      └─ 👤 redirect_human (POST /api/leads/messages)           │
│   │   → Dividir Resposta → Split Partes → Loop Enviar → Evolution API   │
│   │   → Salvar Msg Lead + Salvar Msg Alice no CRM                 │
│   └─ NÃO → NoOp (IA bloqueada por humano)                         │
│                                                                     │
├─────────────────────────────────────────────────────────────────────┤
│ TRIGGER 2: Schedule — Follow-Up (a cada 1 hora)                    │
│                                                                     │
│ Schedule → Service Token → GET /api/leads → Filtrar Sem Resposta   │
│   → Loop cada lead → Redis Check FU State → Determinar Nível      │
│   → Switch:                                                        │
│      ├─ FU 1 (1 dia)  → Groq: msg leve de reengajamento           │
│      ├─ FU 2 (5 dias) → Groq: mercado movimentado                 │
│      ├─ FU 3 (10 dias)→ Groq: encerramento gentil                 │
│      └─ Skip (já encerrado ou muito cedo)                          │
│   → Evolution API Enviar → Salvar Msg FU no CRM → Redis Marcar FU       │
│                                                                     │
├─────────────────────────────────────────────────────────────────────┤
│ TRIGGER 3: Webhook — Human Block (bloqueio via Inbox)              │
│                                                                     │
│ POST /webhook/alice-human-block                                     │
│   → Redis SET block_human_{phone} TTL 900s (15 min)                │
│                                                                     │
│ Quando corretor envia msg pelo Inbox do CRM:                        │
│   1. Backend → Evolution API (msg chega no WhatsApp do lead)             │
│   2. Backend → Webhook → Redis (Alice bloqueada 15 min)            │
│   3. Após 15 min → Alice volta a responder automaticamente         │
└─────────────────────────────────────────────────────────────────────┘
```

### 3 Ferramentas do Agente IA

| Tool | Tipo | Quando a IA usa | Endpoint |
|------|------|-----------------|----------|
| `buscar_imoveis` | GET | Lead pergunta sobre imóveis, preços, localizações, tipos | `GET /api/properties` |
| `crm_update_lead` | PATCH | Qualificação progride (muda stage/temperature) | `PATCH /api/leads/{id}` |
| `redirect_human` | POST | Lead pede atendimento humano | `POST /api/leads/{id}/messages` |

### Exemplo de Conversa

```
Lead: "Oi, tô procurando um apartamento de 2 quartos no Jardins"

[Alice usa buscar_imoveis(tipo=APARTAMENTO, busca=Jardins)]
[API retorna: Residencial Aurora, Jardins, R$450k, 2 quartos, piscina]

Alice: "Oi! 😊 Encontrei o Residencial Aurora no Jardins!
A partir de R$ 450 mil, 2 quartos, com piscina e academia.
Quer agendar uma visita?"

Lead: "Quero sim!"

[Alice usa crm_update_lead(stage=AGENDAMENTO, temperature=QUENTE)]

Alice: "Ótimo! Posso agendar:
📅 Quinta às 10h
📅 Sexta às 15h
Qual prefere?"
```

### Follow-Up Proativo (3 Etapas)

| Etapa | Quando | Tom da mensagem | Redis State |
|-------|--------|-----------------|-------------|
| FU 1 | 1 dia sem resposta | Leve, lembra do interesse | `alice_fu_{phone}` = 1 |
| FU 2 | 5 dias sem resposta | Menciona mercado movimentado | `alice_fu_{phone}` = 2 |
| FU 3 | 10 dias sem resposta | Encerramento gentil, porta aberta | `alice_fu_{phone}` = 3 |

**Após FU 3:** Lead é considerado encerrado. Redis key expira em 30 dias.

### Debounce 3 Vias (Padrão Elite)

Quando o lead envia várias mensagens seguidas ("oi" → "tudo bem?" → "quero saber de apto"), o sistema agrupa tudo antes de responder:

```
Msg 1 → Redis RPUSH → Buffer count = 1 → Wait 15s
Msg 2 → Redis RPUSH → Buffer count = 2 → Outro Worker (ignora)
Msg 3 → Redis RPUSH → Buffer count = 3 → Outro Worker (ignora) 
                                    15s depois →
Redis GET → 3 msgs consolidadas → DELETE → Processar como 1 bloco
```

### Bloqueio Humano (Human-in-the-Loop)

O corretor pode assumir a conversa a qualquer momento pelo Inbox do CRM:

1. Corretor digita no inbox → msg chega no WhatsApp do lead
2. Redis key `block_human_{phone}` = TTL 15 min
3. Se lead responde → Alice checa Redis → bloqueada → não responde
4. Após 15 min sem atividade do corretor → Alice volta automaticamente

---

## Endpoints Utilizados

| Endpoint | Método | Workflow | Descrição |
|----------|--------|----------|-----------|
| `/api/auth/service-token` | POST | Setup | Gerar token para n8n (1 vez) |
| `/api/dashboard` | GET | 01 | KPIs completos |
| `/api/ieci` | GET | 02 | Score I.E.C.I.™ |
| `/api/pipeline` | GET | 03 | Leads por estágio |
| `/api/forecast/vgv` | GET | 04 | VGV projetado |
| `/api/ads/generated` | GET | 05 | Campanhas geradas |
| `/api/ads/concorrentes` | GET/PATCH | 05, 07 | Anúncios de concorrentes |
| `/api/ads/spy/run` | POST | 07 | Disparar auditoria master |
| `/api/leads` | POST/GET | 08 | Criar/buscar leads |
| `/api/leads/{id}` | PATCH | 08 | Atualizar stage/temperature |
| `/api/leads/{id}/messages` | POST | 06, 08 | Salvar mensagens |
| `/api/ai-agent/skills` | GET | 08 | Listar skills de IA |
| `/api/properties` | GET | 08 | **Buscar imóveis (tool Alice)** |

---

## Integrações

| Serviço | Uso | Workflow |
|---------|-----|----------|
| **SOLVEX API** (Next.js) | Backend principal — Service Token auth | Todos |
| **Groq API** (LLaMA 3.1 70B) | Geração de texto (relatórios, respostas, follow-up) | 06, 07, 08 |
| **Evolution API** (WhatsApp) | Envio e recebimento de mensagens | 06, 08 |
| **Redis** DB-0 | Buffer debounce, bloqueio humano, follow-up state | 08 |
| **Redis** DB-1 | Memória de conversas do agente IA (TTL 24h) | 08 |

---

## Troubleshooting

### Erro: "SOLVEX_SERVICE_TOKEN not configured"
→ Gerar service token (ver seção acima) e configurar em n8n Variables.

### Erro: 401 Unauthorized
→ Service token pode ter expirado. Gerar um novo via `POST /api/auth/service-token`.

### Alice não responde quando corretor está ativo
→ Comportamento **esperado**. O Redis bloqueia Alice por 15 min quando o corretor envia msg pelo Inbox. Após 15 min sem atividade, Alice volta automaticamente.

### Follow-up não envia
→ Verificar se o Schedule Trigger está ativo no n8n. Verificar Redis credentials.

### WhatsApp não envia
→ Verificar `Evolution API_TOKEN` e se a instância está conectada na Evolution API.

### Imóveis não aparecem na conversa
→ Verificar se existem imóveis cadastrados no CRM (`GET /api/properties`). A Alice usa a tool `buscar_imoveis` que consulta a API de propriedades.

### Sub-workflow não executa
→ Importar sub-workflows primeiro, copiar os IDs e configurar `SOLVEX_WF_*_ID` no orquestrador.

### Redis connection refused
→ Configurar credenciais Redis no n8n (Settings → Credentials → Redis). DB-0 para buffer, DB-1 para memória.

### Groq timeout
→ Modelo `llama-3.1-70b-versatile` pode demorar. Alternativa: `llama-3.1-8b-instant` (mais rápido, menos preciso).

---

*Última atualização: 02/04/2026 — v2.2 (Alice consolidada + buscar_imoveis + follow-up 3 etapas + bloqueio humano + inbox WhatsApp)*
