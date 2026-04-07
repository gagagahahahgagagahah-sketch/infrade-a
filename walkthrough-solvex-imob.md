# SOLVEX IMOB v2.4 (Security Hardening & Refactor) — Walkthrough Completo

> Guia técnico para entender, rodar, e evoluir o projeto do zero.

---

## 1. O que é este projeto?

O **SOLVEX IMOB** é um SaaS multi-tenant de Inteligência Artificial para imobiliárias brasileiras. A partir da versão 2.4, integra blindagem P0 robusta e regras estritas de lint/TS. Ele automatiza o atendimento de leads via WhatsApp e Instagram usando IA (Groq/LLaMA 3), gerencia um pipeline de vendas (CRM), gera campanhas de anúncios com IA, e calcula índices de performance comercial.

### Stack

| Camada | Tecnologia |
|--------|------------|
| **Frontend** | Vite + React 18 + TypeScript + Tailwind CSS + shadcn/ui |
| **Backend** | Next.js 16 (App Router) + TypeScript |
| **Banco** | PostgreSQL (Supabase) + Prisma ORM v5 |
| **IA** | Groq API (LLaMA 3 70B) |
| **Auth** | JWT em cookies httpOnly (24h access + 30d refresh) |
| **Cripto** | AES-256-CBC para tokens de integração |
| **Deploy** | AWS EC2 + PM2 + Nginx |

### Arquitetura

```
┌─────────────────────────────────────────────────┐
│                   FRONTEND                       │
│          Vite + React (porta 5173)               │
│                                                   │
│  Login → Dashboard → Leads → Pipeline → Ads →    │
│  Properties → AI Agent → Integrations → Admin    │
└──────────────────┬──────────────────────────────┘
                   │ fetch() com credentials: 'include'
                   │ (cookies httpOnly enviados auto)
                   ▼
┌─────────────────────────────────────────────────┐
│                   BACKEND                        │
│          Next.js 16 (porta 3000)                 │
│                                                   │
│  43 API Routes em /app/api/                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│  │   Auth   │ │   CRM    │ │   Ads    │         │
│  │ 5 routes │ │ 11 routes│ │ 10 routes│         │
│  └──────────┘ └──────────┘ └──────────┘         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│  │Dashboard │ │   AI     │ │  Admin   │         │
│  │ 3 routes │ │ 4 routes │ │ 3 routes │         │
│  └──────────┘ └──────────┘ └──────────┘         │
│                                                   │
│  Libs: auth, prisma, llm, ai-service, crypto,    │
│        middleware, cors, rate-limiter, gp-sync    │
└──────────────────┬──────────────────────────────┘
                   │ Prisma ORM
                   ▼
┌─────────────────────────────────────────────────┐
│              POSTGRESQL (SUPABASE)               │
│                                                   │
│  14 Models: Company, User, Lead, Message,        │
│  Property, GeneratedAd, AdsConcorrencia,         │
│  GlobalPerformance, Integration, AgentSkill,     │
│  AuditLog, ServiceToken, WorkflowExecution,      │
│  WeeklyReport                                    │
│                                                   │
│  16 Enums: Plan, UserRole, LeadStage, etc.       │
└─────────────────────────────────────────────────┘
         ▲                        ▲
         │                        │
    ┌────┴─────┐           ┌──────┴──────┐
    │ Groq API │           │ EvolutionAPI│
    │  (LLM)   │           │ (WhatsApp)  │
    └──────────┘           └─────────────┘
```

---

## 2. Primeiros Passos

### 2.1 Instalar dependências

```bash
cd "infra de ia perfeita"
npm install
```

### 2.2 Configurar variáveis de ambiente

```bash
cp .env.example .env.local
```

**Variáveis obrigatórias (preencher com dados reais):**

```env
# Banco — pegue no painel do Supabase (Settings → Database → Session pooler)
# IMPORTANTE: Use o Session Pooler para IPv4 (compatível com Windows)
DATABASE_URL="postgresql://postgres.[PROJECT]:[PASSWORD]@aws-1-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT]:[PASSWORD]@aws-1-[REGION].pooler.supabase.com:5432/postgres?sslmode=require"

# JWT — gerar: node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"
JWT_SECRET="<sua-chave-secreta>"

# Encryption — gerar: node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
ENCRYPTION_KEY="<32-hex-chars>"

# Groq (já vem preenchido)
GROQ_API_KEY="gsk_..."
```

**⚠️ IMPORTANTE — Conexão com Supabase:**

O Supabase pode retornar apenas IPv6 no host direto (`db.*.supabase.co`). No Windows, isso causa erro `P1001: Can't reach database server`.

**Solução:** Use o **Session Pooler** do Supabase:
1. Acesse **Settings → Database** no painel do Supabase
2. Clique em **"Connect to your project"**
3. Selecione **"Session pooler"**
4. Copie a connection string (termina com `.pooler.supabase.com`)
5. Cole no `.env` (adicione `?sslmode=require` no final do DIRECT_URL)

**Variáveis opcionais (só se for usar WhatsApp/Instagram/n8n):**

```env
EVOLUTION_API_URL="http://3.12.166.63:8080"
EVOLUTION_GLOBAL_APIKEY="solvex_master_secret_2026"
META_APP_SECRET=""              # Meta Business
N8N_BASE_URL=""                 # n8n automação
N8N_API_KEY=""
```

### 2.3 Aplicar schema no banco

```bash
npx prisma generate    # Gerar cliente TypeScript
npx prisma db push     # Criar tabelas no banco
```

### 2.4 Criar admin inicial

```bash
curl -X POST http://localhost:3000/api/seed/admin
```

Credenciais:
- Email: `admin@solvex.com`
- Senha: `admin123`
- Role: `SUPER_ADMIN`

### 2.5 Iniciar

```bash
# Terminal 1 — Backend
npm run dev            # http://localhost:3000

# Terminal 2 — Frontend
cd solvex-imob-flow-main
npm install
npm run dev            # http://localhost:5173
```

### 2.6 Verificar saúde

```bash
curl http://localhost:3000/api/health
# Esperado: {"status":"ok","database":"connected","llm":"connected"}
```

---

## 3. Estrutura de Pastas

```
/
├── app/
│   ├── api/                        # 43 endpoints REST
│   │   ├── auth/                   # Login, refresh, senha, tokens
│   │   ├── leads/                  # CRUD leads + mensagens
│   │   ├── pipeline/               # Pipeline por estágio
│   │   ├── properties/             # CRUD imóveis
│   │   ├── dashboard/              # Métricas + resumo
│   │   ├── ieci/                   # Índice I.E.C.I.™
│   │   ├── forecast/               # VGV projetado
│   │   ├── ai-agent/               # Skills de IA
│   │   ├── ads/                    # Gerador + concorrentes + spy
│   │   ├── global-performance/     # Fichas GP
│   │   ├── integrations/           # WhatsApp, Instagram, etc.
│   │   ├── admin/                  # Gerenciar empresas
│   │   ├── webhooks/               # Receber mensagens WA/IG
│   │   ├── seed/                   # Dados iniciais
│   │   └── health/                 # Health check
│   ├── layout.tsx
│   └── page.tsx                    # Landing page
├── lib/                            # Utilitários core
│   ├── auth.ts                     # JWT + bcrypt
│   ├── prisma.ts                   # Singleton Prisma
│   ├── middleware.ts               # Auth + cookies + roles
│   ├── llm.ts                      # Chamadas Groq API
│   ├── ai-service.ts               # 5 funções de IA
│   ├── crypto.ts                   # AES-256-CBC
│   ├── cors.ts                     # Headers CORS
│   ├── rate-limiter.ts             # Rate limit em memória
│   └── gp-sync.ts                  # Sincronização GP
├── prisma/
│   └── schema.prisma               # 13 models, 16 enums
├── solvex-imob-flow-main/          # Frontend (NÃO TOCAR)
│   └── src/
│       ├── lib/api.ts              # Cliente HTTP (BASE_URL hardcoded)
│       ├── lib/auth.ts             # sessionStorage (nome/role)
│       ├── pages/                  # 16 páginas React
│       └── components/             # UI components
├── .env.local                      # Variáveis de ambiente
├── .env.example                    # Template
└── README.md                       # Documentação completa
```

---

## 4. Modelos do Banco (Prisma)

### Relacionamentos

```
Company (root multi-tenant)
  ├── 1:N User          (cascade delete)
  ├── 1:N Lead          (cascade delete)
  ├── 1:N Property      (cascade delete)
  ├── 1:N GeneratedAd   (cascade delete)
  ├── 1:N AdsConcorrencia (cascade delete)
  ├── 1:N GlobalPerformance (cascade delete)
  ├── 1:N Integration   (cascade delete)
  ├── 1:N AgentSkill    (cascade delete)
  ├── 1:N AuditLog      (cascade delete)
  ├── 1:N ServiceToken  (cascade delete)
  └── 1:N WorkflowExecution (cascade delete)

Lead
  ├── N:1 Company
  ├── N:1 User? (assignedTo)
  ├── N:1 Property?
  └── 1:N Message (cascade delete)

Message
  └── N:1 Lead (cascade delete)
```

### Índices

Todo model tem `@@index([companyId])` para garantir performance nas queries multi-tenant.

### Regra de Ouro

> **TODA query Prisma tem `WHERE companyId = decoded.companyId`**
> Sem exceção. Nunca buscar dados de outra empresa.

---

## 5. Autenticação e Segurança

### Fluxo de Login

1. Frontend envia `POST /api/auth/login` com email/senha
2. Backend valida com bcrypt, gera JWT (24h) + refresh (30d)
3. Tokens ficam em cookies `httpOnly` (seguro contra XSS)
4. Frontend guarda apenas `name`, `role`, `email` no sessionStorage

### Padrão de endpoint protegido

```typescript
export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth  // erro 401

    const { companyId, user } = auth

    // TODA query com companyId
    const data = await prisma.lead.findMany({
      where: { companyId },  // ← SEMPRE
    })

    return NextResponse.json(data, {
      headers: corsHeaders(req.headers.get('origin'))
    })
  } catch (error) {
    console.error('Erro:', error)
    return NextResponse.json(
      { error: 'Erro interno' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}
```

### CORS

Todo endpoint tem:
- `OPTIONS` handler com `corsHeaders()`
- Headers CORS em TODAS as respostas
- `Access-Control-Allow-Credentials: true` (para cookies)

### Criptografia

Tokens de integração (WhatsApp, Instagram) são criptografados com AES-256-CBC antes de salvar no banco. Só são descriptografados em:
- Teste de conexão (`POST /api/integrations/[type]/test`)
- Envio via webhook (`/api/webhooks/whatsapp/[companyId]`)

---

## 6. Agente IA

### 3 Skills padrão

| Skill | Quando ativa | O que faz |
|-------|-------------|-----------|
| **QUALIFICACAO** | Lead NOVO ou FRIO | Fluxo consultivo: nome, objetivo, tipo, localização, orçamento, urgência |
| **AGENDAMENTO** | Lead QUALIFICADO + MORNO | Agenda visita com 2 opções de horário |
| **FOLLOW_UP** | >2h sem resposta | Sequência progressiva: 2h → 24h → 72h → 7d |

### Fluxo de resposta automática (WhatsApp)

1. Webhook recebe mensagem do lead
2. Busca lead pelo phone + companyId
3. Cria mensagem com `sender: LEAD`
4. Se `company.iaEnabled`:
   - Determina skill baseado no stage/temperature do lead
   - Busca prompt da skill no banco
   - Chama Groq LLM
   - Aplica delay configurado
   - Cria mensagem com `sender: SOLVEX`
   - Envia via Evolution API se token configurado

---

## 7. Global Performance (GP)

O GP opera automaticamente em background. Não precisa aparecer no frontend — ele atualiza sozinho:

| Evento | Ação GP |
|--------|---------|
| Lead criado | Sincroniza estatísticas |
| Lead stage muda | Atualiza fichas GP |
| Lead vira GANHO | Cria snapshot diário |
| Anúncio aprovado | Atualiza ficha GP |
| Spy concluído | Cria Auditoria Master |

### Fichas padrão

| GP Code | Segmento | CPL Excelente | CPL Bom | CPL Aceitável |
|---------|----------|---------------|---------|---------------|
| GP-MCMV-001 | MCMV | R$20 | R$40 | R$80 |
| GP-MCI-001 | MEDIO | R$50 | R$100 | R$180 |
| GP-ALTO-001 | ALTO_PADRAO | R$200 | R$400 | R$700 |
| GP-LOTE-001 | LOTEAMENTO | R$40 | R$80 | R$150 |

---

## 8. I.E.C.I.™ — Índice de Eficiência Comercial Imobiliária

Score de 0 a 100 pontos:

| Dimensão | Pts | Critério |
|----------|-----|----------|
| Conversão | 0-25 | `taxaConversao / 15% * 25` |
| Tempo Resposta | 0-25 | ≤5min=25, ≤30min=15, ≤60min=8, >60=0 |
| Follow-up | 0-25 | `% leads com msg nos últimos 7 dias / 100 * 25` |
| Pipeline | 0-25 | `leadsAtivos / (totalLeads * 0.8) * 25` |

---

## 9. Deploy AWS

### Arquitetura de Deploy

```
┌──────────────────────────────────────────────────────────────────────┐
│                      ARQUITETURA COMPLETA                            │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐     │
│  │              AWS EC2 — 3.12.166.63 (Ubuntu 24.04)           │     │
│  │                                                              │     │
│  │   ┌──────────────┐     ┌──────────────┐                     │     │
│  │   │   Nginx :80  │     │   PM2        │                     │     │
│  │   │              │     │              │                     │     │
│  │   │  /api/ ──────┼────►│ solvex-api   │──┐                  │     │
│  │   │              │     │ (Next.js     │  │                  │     │
│  │   │              │     │  standalone  │  │                  │     │
│  │   │              │     │  porta 3000) │  │                  │     │
│  │   │  / ──────────┼────►│ solvex-front │  │                  │     │
│  │   │              │     │ (serve       │  │                  │     │
│  │   │              │     │  porta 5173) │  │                  │     │
│  │   └──────────────┘     └──────────────┘  │                  │     │
│  └──────────────────────────────────────────┼──────────────────┘     │
│                                              │                       │
│                    ┌─────────────────────────┼─────────────────┐     │
│                    │       APIs Externas      │                 │     │
│                    │  ┌──────────┐  ┌─────────▼────────┐       │     │
│                    │  │ Supabase │  │     Groq API      │       │     │
│                    │  │ Postgres │  │   (LLaMA 3 70B)   │       │     │
│                    │  └──────────┘  └──────────────────┘       │     │
│                    │  ┌──────────┐  ┌──────────────────┐       │     │
│                    │  │ Evolution│  │    Meta API       │       │     │
│                    │  │WhatsApp  │  │ (Instagram/Ads)   │       │     │
│                    │  └──────────┘  └──────────────────┘       │     │
│                    └───────────────────────────────────────────┘     │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐     │
│  │    Servidor n8n (EXTERNO — IP separado)                     │     │
│  │    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │     │
│  │    │  8 Workflows │  │  Redis       │  │  n8n API     │    │     │
│  │    │  (automacao) │  │  (debounce)  │  │  (porta 5678)│    │     │
│  │    └──────────────┘  └──────────────┘  └──────────────┘    │     │
│  └─────────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────────┘
```

### Servidor EC2

| Item | Valor |
|------|-------|
| IP | `3.12.166.63` |
| SO | Ubuntu 24.04 LTS |
| Usuário | `ubuntu` |
| Chave | `infra/api.pem` |
| SSH | `ssh -i infra/api.pem ubuntu@3.12.166.63` |
| Pasta Backend | `/home/ubuntu/solvex-api` |
| Pasta Frontend | `/home/ubuntu/solvex-frontend` |
| Logs | `/home/ubuntu/logs/` |

### Scripts de Deploy

Todos os scripts estão em `infra/`:

| Script | Plataforma | Descrição |
|--------|------------|-----------|
| `setup-ec2.sh` | Linux/Mac | Setup inicial da EC2 (1ª vez) |
| `deploy.sh` | Linux/Mac | Deploy completo com build local |
| `deploy.ps1` | Windows | Deploy completo + Setup + Status + Logs |
| `deploy-quick.sh` | Linux/Mac | Deploy rápido (build no servidor) |
| `ssh.sh` | Linux/Mac | Conectar na EC2 rapidamente |

### Setup Inicial da EC2 (primeira vez)

O setup instala tudo que o servidor precisa:

**Linux/Mac:**
```bash
chmod +x infra/setup-ec2.sh
./infra/setup-ec2.sh
```

**Windows (PowerShell):**
```powershell
.\infra\deploy.ps1 -Setup
```

O que o setup faz:
1. Atualiza o sistema (`apt-get upgrade`)
2. Instala Node.js 20 LTS
3. Instala `git`, `nginx`, `certbot`, `ufw`
4. Instala PM2 e serve globalmente
5. Configura firewall (portas 22, 80, 443)
6. Cria pastas: `/home/ubuntu/solvex-api`, `solvex-frontend`, `logs`, `backups`
7. Envia `.env.production` para `/home/ubuntu/solvex-api/.env`

### Deploy Completo (recomendado)

Build local → envia tarball → instala no servidor → reinicia PM2.

**Linux/Mac:**
```bash
chmod +x infra/deploy.sh
./infra/deploy.sh
```

**Windows (PowerShell):**
```powershell
.\infra\deploy.ps1 -Deploy
```

**O deploy executa 6 etapas:**
1. Build do backend local (`npm install` → `prisma generate` → `npm run build`)
2. Build do frontend local (`npm install` → `npm run build`)
3. Envia backend (tarball `.tar.gz`) para EC2 via SCP
4. Envia frontend (`dist/`) para EC2 via SCP
5. Configura Nginx (copiando `infra/nginx.conf`)
6. Inicia PM2 com `infra/ecosystem.config.js`

**Resultado:**
```
Frontend: http://3.12.166.63
API:      http://3.12.166.63/api/health
```

### Deploy Rápido (sem build local)

Envia o código-fonte e faz build no servidor. Útil para updates rápidos (mas consome mais CPU no servidor).

**Linux/Mac:**
```bash
chmod +x infra/deploy-quick.sh
./infra/deploy-quick.sh
```

**Windows (PowerShell):**
```powershell
.\infra\deploy.ps1 -Quick
```

### Comandos do PowerShell (Windows)

```powershell
.\infra\deploy.ps1 -Setup      # Primeira vez: instala tudo na EC2
.\infra\deploy.ps1 -Deploy     # Deploy completo (build local + upload)
.\infra\deploy.ps1 -Quick      # Deploy rápido (build no servidor)
.\infra\deploy.ps1 -Status     # Ver status PM2 + Nginx
.\infra\deploy.ps1 -Logs       # Ver logs do backend
.\infra\deploy.ps1 -Restart    # Reiniciar tudo
```

### Configuração do Nginx

O arquivo `infra/nginx.conf` define o reverse proxy:

```
┌─────────────────────────────────────────────────┐
│                  Nginx :80                       │
│                                                   │
│  /api/* ──────► 127.0.0.1:3000 (Next.js)         │
│  / ───────────► 127.0.0.1:5173 (Vite/serve)      │
│  *.js/css/img ► 127.0.0.1:5173 (cache 30d)       │
│                                                   │
│  Headers: X-Frame, X-Content-Type, XSS, Referrer │
│  Gzip: text, css, json, js, xml                  │
│  Max body: 10M                                    │
└─────────────────────────────────────────────────┘
```

**Aplicar manualmente no servidor:**
```bash
ssh -i infra/api.pem ubuntu@3.12.166.63
sudo nano /etc/nginx/sites-available/solvex
# Colar conteúdo do infra/nginx.conf
sudo ln -sf /etc/nginx/sites-available/solvex /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx
```

### Configuração do PM2

O arquivo `infra/ecosystem.config.js` gerencia 2 processos:

| App | Script | Diretório | Porta | Memória |
|-----|--------|-----------|-------|---------|
| `solvex-api` | `server.js` (Next.js standalone) | `/home/ubuntu/solvex-api/.next/standalone` | 3000 | 1GB |
| `solvex-frontend` | `npx serve -s dist -l 5173` | `/home/ubuntu/solvex-frontend` | 5173 | 512MB |

**Características:**
- Auto-restart ativado (máx 10 restarts, 5s delay)
- Logs separados em `/home/ubuntu/logs/`
- `pm2 save` persiste processos após reboot do servidor
- Next.js standalone mode (menor footprint)

### Variáveis de Ambiente de Produção

O arquivo `infra/.env.production` é enviado como `/home/ubuntu/solvex-api/.env`.

```env
# Database (Supabase — Session Pooler para IPv4)
DATABASE_URL="postgresql://postgres.[PROJECT]:[PASSWORD]@aws-1-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require"
DIRECT_URL="postgresql://postgres.[PROJECT]:[PASSWORD]@aws-1-[REGION].pooler.supabase.com:5432/postgres?sslmode=require"

# Security
JWT_SECRET="[gerar: node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"]"
ENCRYPTION_KEY="[32 chars hex — gerar: node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"]"

# Groq IA
GROQ_API_URL="https://api.groq.com/openai/v1"
GROQ_API_KEY="gsk_..."
GROQ_MODEL="llama3-70b-8192"

# Evolution API (WhatsApp)
EVOLUTION_API_URL="http://3.12.166.63:8080"
EVOLUTION_GLOBAL_APIKEY="solvex_master_secret_2026"

# Meta API (Instagram/Ads)
META_APP_SECRET=""

# CORS — Produção
FRONTEND_URL="http://3.12.166.63"
ALLOWED_ORIGIN="http://3.12.166.63"

# n8n (servidor externo — CONFIGURAR)
N8N_BASE_URL=""      # Ex: http://IP_N8N:5678
N8N_API_KEY=""       # Settings → API → Create API Key

# Ambiente
NODE_ENV="production"
PORT=3000
```

### Comandos Úteis no Servidor

```bash
# SSH
ssh -i infra/api.pem ubuntu@3.12.166.63

# Status
pm2 status
sudo systemctl status nginx

# Logs
pm2 logs solvex-api --lines 100
pm2 logs solvex-frontend --lines 100
tail -f /home/ubuntu/logs/solvex-api-error.log
sudo tail -f /var/log/nginx/error.log

# Reiniciar
pm2 restart all
pm2 restart solvex-api
sudo systemctl restart nginx

# Monitor
pm2 monit

# Salvar/restaurar PM2
pm2 save
pm2 resurrect

# Health check
curl http://localhost:3000/api/health
curl http://3.12.166.63/api/health

# Verificar portas
sudo lsof -i :3000
sudo lsof -i :5173
sudo lsof -i :80

# Prisma (se necessário)
cd /home/ubuntu/solvex-api
npx prisma generate
npx prisma db push
```

### Troubleshooting de Deploy

**PM2 não inicia:**
```bash
pm2 logs solvex-api --lines 50   # Ver erro
pm2 delete all                    # Limpar processos
pm2 start ecosystem.config.js --env production
```

**Nginx 502 Bad Gateway:**
```bash
pm2 status                              # Backend está rodando?
curl http://localhost:3000/api/health    # Backend responde?
pm2 restart solvex-api                  # Reiniciar backend
```

**Nginx 504 Gateway Timeout:**
```bash
pm2 logs solvex-api --lines 20   # Ver se Groq está timeout
# Verificar GROQ_API_KEY no .env
```

**Build falha no servidor (deploy-quick):**
```bash
# Falta memória no servidor t2.micro
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

**.env não existe no servidor:**
```bash
scp -i infra/api.pem infra/.env.production ubuntu@3.12.166.63:/home/ubuntu/solvex-api/.env
pm2 restart solvex-api
```

**Nginx não responde:**
```bash
sudo nginx -t                           # Testar config
sudo systemctl restart nginx            # Reiniciar
sudo cat /var/log/nginx/error.log       # Ver erros
```

**Permissão SSH negada:**
```bash
chmod 400 infra/api.pem
ssh -i infra/api.pem ubuntu@3.12.166.63
```

---

## 10. Configuração do n8n

### Visão Geral

O n8n roda em um servidor **separado** da EC2. Ele executa 8 workflows de automação que se comunicam com a API SOLVEX via HTTP.

### Arquitetura n8n

```
┌─────────────────────────────────────────────────────────────┐
│                 SERVIDOR n8n (EXTERNO)                       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                  n8n (porta 5678)                     │   │
│  │                                                       │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │   │
│  │  │ 06 Orquestr │  │ 07 Ads Spy  │  │ 08 WhatsApp │   │   │
│  │  │ (seg 08:00) │  │ (schedule)  │  │ (webhook)   │   │   │
│  │  └──────┬──────┘  └─────────────┘  └──────┬──────┘   │   │
│  │         │                                  │          │   │
│  │  ┌──────▼──────┐  ┌─────────────┐  ┌──────▼──────┐   │   │
│  │  │ 01 Dashbord │  │ 02 IECI     │  │ 03 Pipeline │   │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘   │   │
│  │  ┌─────────────┐  ┌─────────────┐                    │   │
│  │  │ 04 Forecast │  │ 05 Ads      │                    │   │
│  │  └─────────────┘  └─────────────┘                    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐                         │
│  │    Redis     │  │  n8n Storage │                         │
│  │ (debounce)   │  │  (workflows) │                         │
│  │  :6379       │  │              │                         │
│  └──────────────┘  └──────────────┘                         │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP
                            ▼
┌─────────────────────────────────────────────────┐
│           AWS EC2 — 3.12.166.63                  │
│           SOLVEX API (Next.js :3000)             │
└─────────────────────────────────────────────────┘
```

### Workflows Disponíveis

| # | Arquivo | Descrição | Trigger | Redis? |
|---|---------|-----------|---------|--------|
| 01 | `01-sub-workflow-dashboard.json` | KPIs do dashboard (VGV, IECI, leads) | Sub-workflow | Não |
| 02 | `02-sub-workflow-ieci.json` | Score I.E.C.I. + dimensões | Sub-workflow | Não |
| 03 | `03-sub-workflow-pipeline.json` | Pipeline por estágio + VGV | Sub-workflow | Não |
| 04 | `04-sub-workflow-forecast.json` | VGV projetado + confiança | Sub-workflow | Não |
| 05 | `05-sub-workflow-ads.json` | Campanhas de ads geradas | Sub-workflow | Não |
| 06 | `06-orquestrador-relatorio-semanal.json` | Relatório semanal (executa 01-05) | Schedule (seg 08:00) | Não |
| 07 | `07-ads-spy-analise-competitiva.json` | Análise de concorrentes com IA | Schedule | Não |
| 08 | `08-whatsapp-ai-agent.json` | Chat WhatsApp + follow-up automático | Webhook + Schedule (10h) | **Sim** |

### Passo a Passo

**1. Instalar n8n no servidor externo (Docker):**
```bash
docker run -d --name n8n -p 5678:5678 \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n
```

**2. Instalar Redis (obrigatório para workflow 08):**
```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

**3. Acessar o painel n8n:**
```
http://SEU_IP_N8N:5678
```

**4. Configurar variáveis de ambiente no n8n:**

Painel → Settings → Variables:

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `SOLVEX_API_URL` | `http://3.12.166.63` | URL da API SOLVEX |
| `SOLVEX_API_EMAIL` | `admin@solvex.com` | Email para login |
| `SOLVEX_API_PASSWORD` | `admin123` | Senha para login |
| `COMPANY_ID` | (pegar via API) | ID da empresa no banco |
| `GROQ_API_KEY` | `gsk_...` | Chave do Groq |
| `GROQ_MODEL` | `llama3-70b-8192` | Modelo LLM |
| `EVOLUTION_API_URL` | `http://3.12.166.63:8080` | URL da Evolution |
| `EVOLUTION_GLOBAL_APIKEY` | `solvex_master_secret_2026` | Token WhatsApp |
| `COMPANY_NAME` | `Solvex Demo` | Nome da empresa |
| `SOLVEX_SERVICE_TOKEN` | (token JWT longo) | Service Token Prisma |

**Para pegar o COMPANY_ID:**
```bash
curl -X POST http://3.12.166.63/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@solvex.com","password":"admin123"}'

# A resposta contém user.companyId
```

**Variáveis para sub-workflows (IDs após importar):**

| Variável | Workflow |
|----------|----------|
| `SOLVEX_WF_DASHBOARD_ID` | ID do workflow 01 |
| `SOLVEX_WF_IECI_ID` | ID do workflow 02 |
| `SOLVEX_WF_PIPELINE_ID` | ID do workflow 03 |
| `SOLVEX_WF_FORECAST_ID` | ID do workflow 04 |
| `SOLVEX_WF_ADS_ID` | ID do workflow 05 |

**5. Configurar credencial Redis:**

Painel → Settings → Credentials → Add → Redis:
- Host: `localhost` (ou IP do container Redis)
- Port: `6379`

**6. Importar workflows (nesta ordem):**

Via painel: Workflows → Import from File

1. `n8n/01-sub-workflow-dashboard.json`
2. `n8n/02-sub-workflow-ieci.json`
3. `n8n/03-sub-workflow-pipeline.json`
4. `n8n/04-sub-workflow-forecast.json`
5. `n8n/05-sub-workflow-ads.json`
6. `n8n/06-orquestrador-relatorio-semanal.json`
7. `n8n/07-ads-spy-analise-competitiva.json`
8. `n8n/08-whatsapp-ai-agent.json`

Após importar, anote o ID de cada workflow e configure as variáveis `SOLVEX_WF_*_ID`.

**7. Ativar workflows:**

Ativar pelo painel. O workflow 08 é o principal — processa WhatsApp em tempo real.

**8. Configurar webhook no Evolution API:**

No painel da Evolution API, apontar o webhook para:
```
http://SEU_IP_N8N:5678/webhook/solvex-whatsapp-agent
```

**9. Atualizar `.env.production` no servidor EC2:**
```bash
ssh -i infra/api.pem ubuntu@3.12.166.63
nano /home/ubuntu/solvex-api/.env

# Adicionar:
N8N_BASE_URL="http://SEU_IP_N8N:5678"
N8N_API_KEY="sua-api-key-n8n"

pm2 restart solvex-api
```

### Fluxo do Workflow 08 (WhatsApp AI Agent)

```
Evolution API webhook
      │
      ▼
Normalizar Payload
      │
      ▼
Redis PUSH (buffer por chat_id)
      │
      ▼
Redis GET → Debounce 15s?
      │                    │
      ▼ (Prosseguir)      ▼ (Esperar)
Redis DELETE              Wait 15s → volta ao Redis GET
      │
      ▼
Consolidar mensagens
      │
      ▼
Login SOLVEX API
      │
      ▼
Lead Find/Create (POST /api/leads)
      │
      ▼
Buscar Skills (GET /api/ai-agent/skills)
      │
      ▼
Detectar Skill (QUALIFICACAO/AGENDAMENTO/FOLLOW_UP)
      │
      ▼
Groq — Gerar Resposta (LLaMA 3 70B)
      │
      ├──────────────────┐
      ▼                  ▼
Salvar Msg Lead    Salvar Resposta IA
      │                  │
      │                  ▼
      │            Evolution API — Enviar Resposta
      │                  │
      │                  ▼
      └──────────► Atualizar lastContact
```

### Fluxo do Workflow 06 (Relatório Semanal)

```
Schedule (segunda 08:00)
      │
      ├──► Sub-wf 01 (Dashboard) ──┐
      ├──► Sub-wf 02 (IECI) ───────┤
      ├──► Sub-wf 03 (Pipeline) ───┼──► Merge
      ├──► Sub-wf 04 (Forecast) ───┤
      └──► Sub-wf 05 (Ads) ───────┘
                                        │
                                        ▼
                              Code — Preparar Contexto
                                        │
                                        ▼
                                    Login SOLVEX
                                        │
                                        ▼
                                    Groq — Relatório
                                        │
                                        ▼
                                  Salvar + WhatsApp
```

### Troubleshooting n8n

**Workflow não ativa:**
- Verificar se Redis está rodando: `docker ps | grep redis`
- Verificar se variáveis estão configuradas: Settings → Variables

**Webhook não recebe mensagens:**
- Verificar URL no Evolution API: deve ser `http://IP_N8N:5678/webhook/solvex-whatsapp-agent`
- Verificar se workflow 08 está ativo
- Verificar logs: `docker logs n8n`

**Erro de autenticação na API SOLVEX:**
- Verificar `SOLVEX_API_EMAIL` e `SOLVEX_API_PASSWORD`
- Verificar se API está acessível: `curl http://3.12.166.63/api/health`

**Redis connection refused:**
- Verificar se Redis está rodando: `docker ps | grep redis`
- Reiniciar: `docker restart redis`

---

## 11. Frontend — Integração

O frontend está em `solvex-imob-flow-main/` (Vite + React).

### Configuração

O frontend aponta para o backend via `BASE_URL` em `src/lib/api.ts`.

**Para desenvolvimento local:** alterar para `http://localhost:3000`
**Para produção:** usar `http://3.139.101.218:3000`

### Como funciona

- Usa `credentials: 'include'` → cookies httpOnly enviados automaticamente
- `sessionStorage` apenas para nome/role (NÃO para token)
- Refresh automático de token em caso de 401
- Modo demo com mock data quando sem backend

### Compatibilidade

- Login: retorna `user`, `accessToken` ✅
- Enums em português: `NOVO`, `FRIO`, `WHATSAPP` ✅
- Campos em camelCase: `vgvPotencial`, `lastContactAt` ✅
- Todos os 16 endpoints que o frontend chama existem no backend ✅

---

## 12. Troubleshooting

### Erro: "P1001: Can't reach database server"

O Supabase pode retornar apenas IPv6, que não funciona no Windows.

**Solução:**
1. Use o **Session Pooler** do Supabase (host termina com `.pooler.supabase.com`)
2. Acesse **Settings → Database → "Connect to your project" → Session pooler**
3. Copie a connection string e atualize o `.env`
4. Adicione `?sslmode=require` no final do DIRECT_URL

Exemplo correto:
```env
DATABASE_URL="postgresql://postgres.mozywkkjlvxzssfzjpwl:SENHA@aws-1-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.mozywkkjlvxzssfzjpwl:SENHA@aws-1-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require"
```

### Erro: "P1000: Authentication failed"

A senha do banco está incorreta.

**Solução:**
1. Vá em **Settings → Database** no Supabase
2. Clique em **"Reset database password"**
3. Copie a nova senha
4. Atualize o `.env` com a nova senha
5. Rode `npx prisma db push` novamente

### Erro: "Environment variable not found: DATABASE_URL"

→ Configure `.env.local` com as credenciais do Supabase.

### Erro: "Token não fornecido"

→ Faça login primeiro. O token fica em cookie httpOnly.

### Erro: "Acesso negado"

→ Seu role não tem permissão. Use um usuário ADMIN ou SUPER_ADMIN.

### Erro: "Serviço de IA temporariamente indisponível"

→ Verifique se `GROQ_API_KEY` está configurado no `.env.local`.

### Frontend não conecta ao backend

→ Verifique o `BASE_URL` em `solvex-imob-flow-main/src/lib/api.ts`.

---

## 13. Endpoints Completos (43)

### Auth (5)
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Renovar token |
| POST | `/api/auth/change-password` | Alterar senha |
| POST | `/api/auth/service-token` | Criar token de serviço |
| POST | `/api/auth/revoke-token` | Revogar token |

### Leads (7)
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/leads` | Listar (filtros, paginação) |
| POST | `/api/leads` | Criar (deduplica por phone) |
| GET | `/api/leads/[id]` | Detalhes + últimas 10 msgs |
| PATCH | `/api/leads/[id]` | Atualizar stage/temperature |
| DELETE | `/api/leads/[id]` | Arquivar (soft delete) |
| GET | `/api/leads/[id]/messages` | Mensagens paginadas |
| POST | `/api/leads/[id]/messages` | Enviar mensagem |

### Pipeline (1)
| GET | `/api/pipeline` | Leads por stage + VGV |

### Properties (5)
| GET/POST | `/api/properties` | Listar/Criar |
| GET/PATCH/DELETE | `/api/properties/[id]` | Detalhes/Atualizar/Arquivar |

### Dashboard (2)
| GET | `/api/dashboard` | Métricas completas + IECI |
| GET | `/api/dashboard/summary` | Resumo rápido |

### IECI (2)
| GET | `/api/ieci` | Score completo + histórico 30d |
| GET | `/api/ieci/score` | Score simplificado |

### Forecast (1)
| GET | `/api/forecast/vgv` | VGV projetado |

### AI Agent (5)
| GET | `/api/ai-agent/skills` | Listar skills |
| GET/PATCH | `/api/ai-agent/skills/[type]` | Skill individual |
| POST | `/api/ai-agent/skills/[type]/test` | Testar skill |
| PATCH | `/api/ai-agent/toggle` | Ativar/desativar IA |

### Ads (6)
| POST | `/api/ads/generate` | Gerar campanha |
| GET | `/api/ads/generated` | Listar campanhas |
| GET/PATCH/DELETE | `/api/ads/generated/[id]` | Detalhes/Editar/Remover |
| POST | `/api/ads/generated/[id]/approve` | Aprovar |

### Concorrentes (5)
| GET/POST | `/api/ads/concorrentes` | Listar/Criar |
| PATCH/DELETE | `/api/ads/concorrentes/[id]` | Atualizar/Remover |

### Spy (2)
| POST | `/api/ads/spy/run` | Iniciar análise |
| GET | `/api/ads/spy/status` | Status da execução |

### Global Performance (6)
| GET/POST | `/api/global-performance` | Listar/Criar |
| GET/PATCH | `/api/global-performance/[id]` | Detalhes/Atualizar |
| GET | `/api/global-performance/summary` | Resumo completo |
| POST | `/api/global-performance/sync` | Sincronizar manualmente |

### Integrations (4)
| GET | `/api/integrations` | Listar (tokens mascarados) |
| PATCH/DELETE | `/api/integrations/[type]` | Configurar/Remover |
| POST | `/api/integrations/[type]/test` | Testar conexão |

### Admin (5)
| GET/POST | `/api/admin/companies` | Listar/Criar empresa |
| GET/PATCH/DELETE | `/api/admin/companies/[id]` | Detalhes/Atualizar/Remover |

### Webhooks (2)
| POST | `/api/webhooks/whatsapp/[companyId]` | Receber msgs WhatsApp |
| POST | `/api/webhooks/instagram/[companyId]` | Receber msgs Instagram |

### Sistema (3)
| GET | `/api/health` | Health check |
| POST | `/api/seed/admin` | Criar admin (1x) |
| POST | `/api/seed/demo-leads` | Criar 10 leads demo |

---

## 14. Auditoria Completa — 30/03/2026

Executada em 30/03/2026. Leitura completa de todo o projeto: README, schema Prisma, 9 arquivos em `lib/`, 42 endpoints em `app/api/`, 5 arquivos do frontend, `.env.local` e `.env.example`.

### Skills e Agents utilizados

| Skill/Agent | Uso |
|-------------|-----|
| `senior-backend` | Padrões de API, CORS, autenticação, multi-tenant |
| `senior-security` | Auditoria de segurança, HMAC, criptografia, JWT |
| `code-reviewer` | Validação Zod, anti-patterns, tratamento de erros |
| `security-auditor` (agent) | Checklist de segurança OWASP |
| `backend-architect` (agent) | Validação de arquitetura e isolamento multi-tenant |

### Problemas encontrados e corrigidos

| # | Arquivo | Problema | Severidade | Correção |
|---|---------|----------|------------|----------|
| 1 | `app/api/ads/concorrentes/[id]/route.ts` | PATCH sem validação Zod — body passado direto pro Prisma update() permitindo injeção de campos arbitrários | **CRÍTICO** | Adicionado `updateConcorrenteSchema` com validação de todos os campos permitidos |
| 2 | `app/api/global-performance/[id]/route.ts` | PATCH sem validação Zod — mesmo problema, body direto no update() | **CRÍTICO** | Adicionado `updateGPSchema` com validação |
| 3 | `app/api/webhooks/whatsapp/[companyId]/route.ts` | HMAC verificava existência da assinatura mas NÃO calculava nem comparava o hash — qualquer request passava | **CRÍTICO** | Implementado `createHmac('sha256', secret).update(body).digest('hex')` com comparação do header `x-hub-signature` |
| 4 | `app/api/webhooks/whatsapp/[companyId]/route.ts` | Token enviado para Evolution API sem descriptografar — usava `tokenEnc` cru do banco | **ALTO** | Adicionado `decrypt(integration.tokenEnc)` antes de enviar para API |
| 5 | `app/api/ads/generated/[id]/route.ts` | Faltavam endpoints PATCH e DELETE — só tinha GET | **ALTO** | Adicionados PATCH (atualizar) e DELETE (remover) com autenticação |

### Detalhes das correções

**1. `ads/concorrentes/[id]/route.ts` — PATCH blindado com Zod**

```typescript
// ANTES (PERIGOSO):
const updated = await prisma.adsConcorrencia.update({
  where: { id },
  data: body,  // ← Qualquer campo do banco podia ser alterado
})

// DEPOIS (SEGURO):
const updateConcorrenteSchema = z.object({
  brand: z.string().min(1).optional(),
  type: z.string().min(1).optional(),
  // ... só campos permitidos
})
const data = updateConcorrenteSchema.parse(body)
const updated = await prisma.adsConcorrencia.update({
  where: { id },
  data: updateData,
})
```

**2. `global-performance/[id]/route.ts` — PATCH blindado com Zod**

```typescript
// ANTES (PERIGOSO):
const ficha = await prisma.globalPerformance.update({
  where: { id },
  data: body,  // ← Qualquer campo alterável
})

// DEPOIS (SEGURO):
const updateGPSchema = z.object({
  segmento: z.string().min(1).optional(),
  contexto: z.string().optional(),
  // ... só campos permitidos
})
const data = updateGPSchema.parse(body)
const ficha = await prisma.globalPerformance.update({
  where: { id },
  data: data as any,
})
```

**3. `webhooks/whatsapp/[companyId]/route.ts` — HMAC real**

```typescript
// ANTES (INSEGURO):
if (secret) {
  const signature = req.headers.get('x-hub-signature')
  if (!signature) return 401
  // ← Não verificava se o hash batia! Qualquer assinatura passava.
}

// DEPOIS (SEGURO):
import { createHmac } from 'crypto'
if (secret) {
  const signature = req.headers.get('x-hub-signature')
  if (!signature) return 401
  const rawBody = JSON.stringify(body)
  const expectedSig = createHmac('sha256', secret).update(rawBody).digest('hex')
  if (signature !== expectedSig && signature !== `sha256=${expectedSig}`) {
    return 401  // Assinatura inválida
  }
}
```

**4. `webhooks/whatsapp/[companyId]/route.ts` — Token descriptografado**

```typescript
// ANTES (ERRADO):
const token = integration.tokenEnc  // ← Enviava token encriptado para Evolution API

// DEPOIS (CORRETO):
import { decrypt } from '@/lib/crypto'
const token = decrypt(integration.tokenEnc)  // ← Descriptografa antes de usar
```

**5. `ads/generated/[id]/route.ts` — PATCH e DELETE adicionados**

```typescript
// PATCH - Atualizar anúncio (status, copies, etc.)
export async function PATCH(req, { params }) {
  const auth = await authenticate(req)
  // verifica companyId
  // atualiza o anúncio
}

// DELETE - Remover anúncio permanentemente
export async function DELETE(req, { params }) {
  const auth = await authenticate(req)
  // verifica companyId
  // deleta o anúncio
}
```

### Validação pós-correção

| Verificação | Resultado |
|-------------|-----------|
| `npx tsc --noEmit` | **0 erros** |
| `npm run build` | **0 erros** |
| Endpoints no build | **43/43** |
| `npx prisma validate` | **Válido** |
| `npx prisma generate` | **Gerado** |
| `npx prisma format` | **Formatado** |

### Compatibilidade Frontend verificada

| Campo | Frontend espera | Backend retorna | Status |
|-------|----------------|----------------|--------|
| Login `user.id` | Sim | Sim | ✅ |
| Login `user.email` | Sim | Sim | ✅ |
| Login `user.name` | Sim | Sim | ✅ |
| Login `user.role` | Sim | Sim | ✅ |
| Login `user.companyId` | Sim | Sim | ✅ |
| Login `user.firstAccess` | Sim | Sim | ✅ |
| Login `accessToken` | Sim | Sim | ✅ |
| Lead `vgvPotencial` | Sim | Sim | ✅ |
| Lead `lastContactAt` | Sim | Sim | ✅ |
| Enums `NOVO, FRIO, WHATSAPP` | Sim | Sim | ✅ |
| `credentials: 'include'` | Sim | Sim | ✅ |
| `/api/leads` | Sim | Sim | ✅ |
| `/api/dashboard` | Sim | Sim | ✅ |
| `/api/ai-agent/skills` | Sim | Sim | ✅ |

### Itens pendentes (não-bloqueantes)

1. **Rate limiter em `/api/auth/login`** — `rateLimit()` existe mas não é aplicado no endpoint de login
2. **Remover enum `SolvexSkill`** — duplica `SkillType`, não usado em nenhum model (só `SkillType` é usado)
3. **`BASE_URL` hardcoded** — frontend aponta para `http://3.139.101.218:3000`, precisa de variável de ambiente `VITE_API_URL` para flexibilidade
4. **`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`** — não usados no backend (podem ser removidos do `.env.local`)

---

*Última atualização: 30/03/2026 — Auditoria completa aplicada*


## Fase 8: Deploy SaaS do N8N Externo e Override Master

Durante os testes de integracao, validamos que o N8N reside em uma infraestrutura externa isolada em relacao ao painel principal AWS. Fomos capazes de resolver:

1. Bloqueio de $env: O n8n Cloud bloqueou expressoes $env nos nos de HTTPs. Substituimos pela gerencia nativa de Credenciais Customizadas (Generic Webhook Auth) para isolar a variavel da AWS com seguranca estrita.
2. Override Master: Construimos na API pp/api/reports/route.ts uma porta bypass para receber requisicoes Master (quando os workflows rodam no background), atrelando o LLaMA Report � root company perfeitamente no Postgres Supabase.
3. Deploy Visual do Frontend: Codificamos via SSH e recompilamos via ite build na nuvem o novo Componente <Dialog> para permitir a ampliacao visual do laudo integral.

## [2026-04-05] Atualiza��es de Estabilidade e Integra��o
* **N8N Ads Spy**: Corre��o do Webhook para modo onReceived para eliminar limites de Timeout e travas no scraper. Substitui��o da sintaxe visual de N8N ({{ }}) na URL de Salvar An�lise para express�o estrita (={{ }}) para debugar o erro 404 (Missing ID). Substitui��o de .item.json por .first().json para imunizar refer�ncias cross-node.
* **AWS Server (Solvex API)**: Corre��o do problema No space left on device decorrente do cache PM2/APT. Limpeza estrita de log de servidor (/var/log) resgatando disco.
* **N8N Agente Alice**: Troca total da matriz MegaAPI para Evolution API (mapeamento universal ody.data.message.conversation em webhooks). Blindagem anti-vazamento de .item.json implementada ap�s n�s do tipo "Wait".
* **CRM Backend**: A migra��o de MegaAPI para Evolution API estendida para o painel de mensagens, com altera��o das vari�veis .env e recompila��o direta do servidor via terminal.
