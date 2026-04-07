# Documentação Oficial n8n — Referência Completa
# Fonte: docs.n8n.io (atualizado março 2026, n8n v2.x)

---

## ÍNDICE

1. Conceitos fundamentais
2. Core Nodes — lista completa e oficial
3. Action Nodes (App Nodes) — lista completa oficial (400+)
4. Cluster Nodes (AI/LangChain) — Root e Sub-nodes
5. Expressions e built-ins
6. Flow logic
7. Dados e estrutura
8. Hosting e infra
9. Triggers especiais

---

## 1. CONCEITOS FUNDAMENTAIS

### O que é n8n
Fair-code workflow automation. Combina AI com automação de processos. Self-hosted ou Cloud.

### Tipos de nó
- **Trigger**: inicia o workflow (evento, schedule, webhook)
- **Action/Core**: processa ou envia dados
- **Cluster (root + sub-nodes)**: grupos que trabalham juntos — principalmente AI/LangChain
- **Community nodes**: instalados via npm, não built-in

### Execução
- `executionOrder: "v1"` — padrão atual obrigatório
- Manual, partial, production
- `alwaysOutputData: true` — emite item vazio mesmo sem dados
- `executeOnce: true` — processa só o primeiro item
- `retryOnFail: true` — reexecuta em caso de erro
- `continueOnFail: true` — não para o workflow em erro

### Estrutura de item n8n
```json
{
  "json": { ...dados... },
  "binary": { "data": { "data": "base64...", "mimeType": "...", "fileName": "..." } }
}
```

---

## 2. CORE NODES — LISTA OFICIAL COMPLETA

### Triggers (Core)
| Node | Tipo | Uso |
|------|------|-----|
| `n8n-nodes-base.manualWorkflowTrigger` | Manual | Teste manual |
| `n8n-nodes-base.scheduleTrigger` | Schedule | Cron / intervalos |
| `n8n-nodes-base.webhook` | Webhook | HTTP POST/GET externo |
| `n8n-nodes-base.formTrigger` | Form | Interface de formulário |
| `n8n-nodes-base.emailImap` | Email | Email via IMAP |
| `n8n-nodes-base.errorTrigger` | Erro | Captura erros de workflow |
| `n8n-nodes-base.executionData` | Execução | Dados de execução |
| `n8n-nodes-base.evaluationTrigger` | Avaliação | Testes e evals |
| `n8n-nodes-base.localFileTrigger` | Arquivo | Mudanças em arquivo local |
| `n8n-nodes-base.rssFeedReadTrigger` | RSS | Novos itens em feed RSS |
| `n8n-nodes-base.sseTrigger` | SSE | Server-Sent Events |
| `n8n-nodes-base.workflowTrigger` | Workflow | Ativação/desativação de workflow |
| `n8n-nodes-base.activationTrigger` | Ativação | Ao ativar o workflow |
| `n8n-nodes-base.executeWorkflowTrigger` | Sub-workflow | Trigger de sub-workflow |
| `@n8n/n8n-nodes-langchain.chatTrigger` | Chat | Interface de chat n8n |
| `@n8n/n8n-nodes-langchain.mcpTrigger` | MCP | MCP Server Trigger |

### Flow Control
| Node | Tipo oficial | Descrição |
|------|-------------|-----------|
| `n8n-nodes-base.if` | If | Condicional true/false |
| `n8n-nodes-base.switch` | Switch | Múltiplos caminhos |
| `n8n-nodes-base.filter` | Filter | Filtra itens |
| `n8n-nodes-base.splitInBatches` | Loop Over Items | Loop/batch processing |
| `n8n-nodes-base.merge` | Merge | Combina múltiplos fluxos |
| `n8n-nodes-base.wait` | Wait | Pausa execução |
| `n8n-nodes-base.stopAndError` | Stop and Error | Força erro |
| `n8n-nodes-base.noOp` | No Operation | Não faz nada (passthrough) |
| `n8n-nodes-base.limit` | Limit | Limita número de itens |
| `n8n-nodes-base.executeWorkflow` | Execute Sub-workflow | Chama outro workflow |

### Transformação de Dados
| Node | Tipo oficial | Descrição |
|------|-------------|-----------|
| `n8n-nodes-base.set` | Edit Fields (Set) | Define/mapeia campos |
| `n8n-nodes-base.code` | Code | JavaScript ou Python |
| `n8n-nodes-base.aggregate` | Aggregate | Agrega itens |
| `n8n-nodes-base.splitOut` | Split Out | Explode array em itens |
| `n8n-nodes-base.sort` | Sort | Ordena itens |
| `n8n-nodes-base.summarize` | Summarize | Agrega com funções (sum, avg, etc.) |
| `n8n-nodes-base.removeDuplicates` | Remove Duplicates | Remove duplicatas |
| `n8n-nodes-base.renameKeys` | Rename Keys | Renomeia chaves |
| `n8n-nodes-base.compareDatasets` | Compare Datasets | Compara dois datasets |
| `n8n-nodes-base.aiTransform` | AI Transform | Transforma dados com AI |
| `n8n-nodes-base.dateTime` | Date & Time | Manipulação de datas |
| `n8n-nodes-base.crypto` | Crypto | Hash, encrypt, decrypt |
| `n8n-nodes-base.jwt` | JWT | Gera/valida JWT |
| `n8n-nodes-base.html` | HTML | Extrai/gera HTML |
| `n8n-nodes-base.markdown` | Markdown | Converte Markdown↔HTML |
| `n8n-nodes-base.xml` | XML | Converte XML↔JSON |
| `n8n-nodes-base.dataTable` | Data Table | Tabela de dados |
| `n8n-nodes-base.evaluation` | Evaluation | Avalia outputs de AI |

### HTTP e Arquivos
| Node | Tipo oficial | Descrição |
|------|-------------|-----------|
| `n8n-nodes-base.httpRequest` | HTTP Request | Chamadas HTTP genéricas |
| `n8n-nodes-base.graphql` | GraphQL | Queries GraphQL |
| `n8n-nodes-base.webhook` | Webhook | Recebe HTTP |
| `n8n-nodes-base.respondToWebhook` | Respond to Webhook | Responde webhook |
| `n8n-nodes-base.extractFromFile` | Extract From File | Extrai de PDF/XLS/CSV/etc |
| `n8n-nodes-base.convertToFile` | Convert to File | Converte dados em arquivo |
| `n8n-nodes-base.readWriteFile` | Read/Write Files | Lê/escreve disco (self-hosted) |
| `n8n-nodes-base.compression` | Compression | Zip/unzip |
| `n8n-nodes-base.ftp` | FTP | Transferência FTP/SFTP |
| `n8n-nodes-base.ssh` | SSH | Comandos SSH |
| `n8n-nodes-base.git` | Git | Operações Git |
| `n8n-nodes-base.editImage` | Edit Image | Edita imagens |
| `n8n-nodes-base.rssFeedRead` | RSS Read | Lê feeds RSS |

### Outros Core
| Node | Tipo oficial | Descrição |
|------|-------------|-----------|
| `n8n-nodes-base.sendEmail` | Send Email | SMTP |
| `n8n-nodes-base.form` | n8n Form | Formulário multi-step |
| `n8n-nodes-base.n8n` | n8n | Gerencia workflows/execuções via API |
| `n8n-nodes-base.ldap` | LDAP | Integração LDAP |
| `n8n-nodes-base.totp` | TOTP | Two-factor auth |
| `n8n-nodes-base.debugHelper` | Debug Helper | Gera dados de teste |
| `n8n-nodes-base.executeCommand` | Execute Command | Shell commands |
| `@n8n/n8n-nodes-langchain.guardrails` | Guardrails | Moderação de conteúdo |
| `@n8n/n8n-nodes-langchain.mcpClient` | MCP Client | Conecta a servidores MCP |
| `@n8n/n8n-nodes-langchain.respondToChat` | Respond to Chat | Responde chat |
| `@n8n/n8n-nodes-langchain.chat` | Chat | Interface chat inline |

---

## 3. ACTION NODES (APP NODES) — LISTA OFICIAL COMPLETA

Fonte: docs.n8n.io/integrations/builtin/app-nodes (400+ nodes)

### A
- Action Network, ActiveCampaign, Adalo, Affinity, Agile CRM
- Airtable, Airtop, AMQP Sender
- Anthropic (n8n-nodes-langchain.anthropic)
- APITemplate.io, Asana, Autopilot
- AWS: Certificate Manager, Cognito, Comprehend, DynamoDB, ELB, IAM, Lambda, Rekognition, S3, SES, SNS, SQS, Textract, Transcribe
- Azure: Cosmos DB, Storage

### B
- BambooHR, Bannerbear, Baserow, Beeminder, Bitly, Bitwarden, Box, Brandfetch, Brevo, Bubble

### C
- Chargebee, CircleCI, Webex by Cisco, Clearbit, ClickUp, Clockify, Cloudflare
- Cockpit, Coda, CoinGecko, Contentful, ConvertKit, Copper, Cortex, CrateDB
- crowd.dev, Customer.io

### D
- DeepL, Demio, DHL, Discord, Discourse, Disqus, Drift, Dropbox, Dropcontact

### E
- E-goi, Elasticsearch, Elastic Security, Emelia, ERPNext

### F
- Facebook Graph API, FileMaker, Flow, Freshdesk, Freshservice, Freshworks CRM

### G
- GetResponse, Ghost, GitHub, GitLab
- Gmail (Draft, Label, Message, Thread operations)
- Gong
- Google: Ads, Analytics, BigQuery, Books, Business Profile, Calendar, Chat
- Google: Cloud Firestore, Cloud Natural Language, Cloud Realtime DB, Cloud Storage
- Google: Contacts, Docs, Drive, Gemini, Perspective, Sheets, Slides, Tasks, Translate
- Google Workspace Admin
- Gotify, GoToWebinar, Grafana, Grist

### H
- Hacker News, HaloPSA, Harvest, Help Scout, HighLevel, Home Assistant
- HubSpot, Humantic AI, Hunter

### I-J-K
- Intercom, Invoice Ninja, Iterable
- Jenkins, Jina AI, Jira Software
- Kafka, Keap, Kitemaker, KoboToolbox

### L
- Lemlist, Line, Linear, LingvaNex, LinkedIn, LoneScale

### M
- Magento 2, Mailcheck, Mailchimp, MailerLite, Mailgun, Mandrill
- Matrix, Mattermost, Mautic, Medium, MessageBird, Microsoft: Excel, OneDrive, Outlook, SQL, Teams, To Do
- Mindee, Monday.com, MQTT, MySQL

### N-O
- NASA, NocoDB, Notion
- OpenAI (n8n-nodes-langchain.openAi) — standalone com vision, audio, text
- OpenThesaurus

### P-Q
- PagerDuty, PayPal, Peekalink, Phantombuster, Pipedrive, Plivo, PostHog
- Pushbullet, Pushcut, Pushover
- Qdrant (vector store action)

### R
- Reddit, RocketChat

### S
- S3 (generic), Salesforce, SendGrid, Sendy, ServiceNow, Shopify
- Signl4, Slack, Snowflake, Splunk, Spotify, Strapi, Stripe, SurveyMonkey

### T
- Taiga, Telegram, TheHive, Todoist, Toggl, Trello, Twake, Twilio, Twitter/X

### U-V-W
- Uplead, uProc
- Vero
- Webflow, WhatsApp, Wise, WooCommerce, WordPress

### X-Z
- Xata, Xero
- YouTube, Zendesk, Zoho CRM, Zoom, Zulip

---

## 4. CLUSTER NODES (AI/LANGCHAIN)

### ROOT NODES (nós pai — porta main)

| Node | Tipo | Descrição |
|------|------|-----------|
| `@n8n/n8n-nodes-langchain.agent` | AI Agent | Agente com tools, memória, raciocínio |
| `@n8n/n8n-nodes-langchain.chainLlm` | Basic LLM Chain | LLM simples com parser |
| `@n8n/n8n-nodes-langchain.chainRetrievalQa` | Question and Answer Chain | RAG chain |
| `@n8n/n8n-nodes-langchain.chainSummarization` | Summarization Chain | Sumariza documentos |
| `@n8n/n8n-nodes-langchain.vectorStorePinecone` | Pinecone (insert mode) | Inserção em vector store |
| `@n8n/n8n-nodes-langchain.vectorStoreMongoDBAtlas` | MongoDB Atlas (insert) | Inserção em vector store |
| `@n8n/n8n-nodes-langchain.vectorStoreQdrant` | Qdrant (insert) | Inserção em vector store |
| `@n8n/n8n-nodes-langchain.vectorStoreSupabase` | Supabase (insert) | Inserção em vector store |
| `@n8n/n8n-nodes-langchain.vectorStoreInMemory` | In-Memory Vector Store | Vector store temporário |
| `@n8n/n8n-nodes-langchain.code` | LangChain Code | Código LangChain customizado |
| `@n8n/n8n-nodes-langchain.openAi` | OpenAI | Standalone: image, audio, text, assistants |
| `@n8n/n8n-nodes-langchain.googleGemini` | Google Gemini | Standalone Gemini |
| `@n8n/n8n-nodes-langchain.anthropic` | Anthropic | Standalone Claude |

### SUB-NODES — LANGUAGE MODELS (porta: ai_languageModel)

| Node | Provedor | Modelos principais |
|------|---------|-------------------|
| `@n8n/n8n-nodes-langchain.lmChatOpenAi` | OpenAI | gpt-4o, gpt-4o-mini, gpt-4.1, o1, o3-mini |
| `@n8n/n8n-nodes-langchain.lmChatAnthropic` | Anthropic (Claude) | claude-3-5-sonnet, claude-3-opus |
| `@n8n/n8n-nodes-langchain.lmChatGoogleGemini` | Google Gemini | gemini-2.0-flash, gemini-2.5-pro |
| `@n8n/n8n-nodes-langchain.lmChatGroq` | Groq | llama-3.1-70b-versatile, mixtral |
| `@n8n/n8n-nodes-langchain.lmChatMistralCloud` | Mistral | mistral-large, mistral-small |
| `@n8n/n8n-nodes-langchain.lmChatDeepSeek` | DeepSeek | deepseek-chat, deepseek-r1 |
| `@n8n/n8n-nodes-langchain.lmChatOllama` | Ollama | Modelos locais |
| `@n8n/n8n-nodes-langchain.lmChatHuggingFaceInference` | HuggingFace | Modelos HF |
| `@n8n/n8n-nodes-langchain.lmChatAzureOpenAi` | Azure OpenAI | GPT via Azure |
| `@n8n/n8n-nodes-langchain.lmChatAwsBedrock` | AWS Bedrock | Claude, Llama via AWS |
| `@n8n/n8n-nodes-langchain.lmChatXAiGrok` | xAI Grok | grok-beta |
| `@n8n/n8n-nodes-langchain.lmChatVertexAi` | Vertex AI (Google) | Gemini via Vertex |
| `@n8n/n8n-nodes-langchain.lmOllama` | Ollama (completion) | Modelos locais completion |
| `@n8n/n8n-nodes-langchain.lmCohere` | Cohere | command, command-r |

### SUB-NODES — MEMORY (porta: ai_memory)

| Node | Descrição |
|------|-----------|
| `@n8n/n8n-nodes-langchain.memoryBufferWindow` | Janela de N mensagens recentes |
| `@n8n/n8n-nodes-langchain.memoryPostgresChat` | Memória persistente no PostgreSQL |
| `@n8n/n8n-nodes-langchain.memoryRedisChat` | Memória persistente no Redis |
| `@n8n/n8n-nodes-langchain.memoryMongoDbChat` | Memória persistente no MongoDB |
| `@n8n/n8n-nodes-langchain.memoryXata` | Memória no Xata |
| `@n8n/n8n-nodes-langchain.memoryMotorhead` | Motorhead memory server |
| `@n8n/n8n-nodes-langchain.memorySqlite` | SQLite (self-hosted) |
| `@n8n/n8n-nodes-langchain.memoryZep` | Zep memory server |

**Parâmetro de session key (memoryBufferWindow):**
```json
{
  "sessionIdType": "customKey",
  "sessionKey": "=memory_{{ $('Trigger').item.json.user_id }}"
}
```

### SUB-NODES — TOOLS (porta: ai_tool)

| Node | Descrição |
|------|-----------|
| `@n8n/n8n-nodes-langchain.toolVectorStore` | Expõe vector store como tool |
| `@n8n/n8n-nodes-langchain.toolWorkflow` | Chama sub-workflow como tool |
| `@n8n/n8n-nodes-langchain.toolHttpRequest` | HTTP request como tool |
| `@n8n/n8n-nodes-langchain.toolCode` | Código JavaScript como tool |
| `@n8n/n8n-nodes-langchain.toolCalculator` | Calculadora |
| `@n8n/n8n-nodes-langchain.toolWikipedia` | Wikipedia search |
| `@n8n/n8n-nodes-langchain.toolWolframAlpha` | Wolfram Alpha |
| `@n8n/n8n-nodes-langchain.toolThink` | Permite o agente "pensar" antes de agir |
| `@n8n/n8n-nodes-langchain.toolSerpApi` | Google Search via SerpApi |
| `@n8n/n8n-nodes-langchain.toolTavilySearch` | Tavily AI search |
| `@n8n/n8n-nodes-langchain.toolMcpClient` | Ferramentas via MCP |

### SUB-NODES — OUTPUT PARSERS (porta: ai_outputParser)

| Node | Descrição |
|------|-----------|
| `@n8n/n8n-nodes-langchain.outputParserStructured` | JSON com schema Zod |
| `@n8n/n8n-nodes-langchain.outputParserAutofixing` | Corrige JSON inválido automaticamente |
| `@n8n/n8n-nodes-langchain.outputParserItemList` | Lista de itens separados |

**outputParserStructured — exemplo:**
```json
{
  "jsonSchemaExample": "{ \"nome\": \"string\", \"score\": 0, \"tags\": [\"string\"] }"
}
```

### SUB-NODES — EMBEDDINGS (porta: ai_embedding)

| Node | Provedor |
|------|---------|
| `@n8n/n8n-nodes-langchain.embeddingsOpenAi` | OpenAI (text-embedding-3-small/large) |
| `@n8n/n8n-nodes-langchain.embeddingsGoogleGemini` | Google (text-embedding-004) |
| `@n8n/n8n-nodes-langchain.embeddingsAzureOpenAi` | Azure OpenAI |
| `@n8n/n8n-nodes-langchain.embeddingsOllama` | Ollama local |
| `@n8n/n8n-nodes-langchain.embeddingsHuggingFaceInference` | HuggingFace |
| `@n8n/n8n-nodes-langchain.embeddingsCohere` | Cohere |
| `@n8n/n8n-nodes-langchain.embeddingsMistralCloud` | Mistral |
| `@n8n/n8n-nodes-langchain.embeddingsAwsBedrock` | AWS Bedrock |

### SUB-NODES — DOCUMENT LOADERS (porta: ai_document)

| Node | Descrição |
|------|-----------|
| `@n8n/n8n-nodes-langchain.documentDefaultDataLoader` | Carrega dados binários/JSON |
| `@n8n/n8n-nodes-langchain.documentGithubLoader` | Repositório GitHub |
| `@n8n/n8n-nodes-langchain.documentJsonInputLoader` | JSON direto |
| `@n8n/n8n-nodes-langchain.documentBinaryInputDataLoader` | Binário (PDF, DOCX, etc) |
| `@n8n/n8n-nodes-langchain.documentNotionInput` | Notion pages |
| `@n8n/n8n-nodes-langchain.documentConfluenceInput` | Confluence pages |

### SUB-NODES — TEXT SPLITTERS (porta: ai_textSplitter)

| Node | Descrição |
|------|-----------|
| `@n8n/n8n-nodes-langchain.textSplitterRecursiveCharacterTextSplitter` | Chunk recursivo (mais usado) |
| `@n8n/n8n-nodes-langchain.textSplitterCharacterTextSplitter` | Chunk por caractere simples |
| `@n8n/n8n-nodes-langchain.textSplitterTokenSplitter` | Chunk por tokens |

**Parâmetros textSplitterRecursiveCharacterTextSplitter:**
```json
{
  "chunkSize": 1000,
  "chunkOverlap": 200,
  "options": { "splitCode": "markdown" }
}
```

### SUB-NODES — VECTOR STORES (porta: ai_vectorStore)

| Node | Mode | Porta de conexão |
|------|------|-----------------|
| `@n8n/n8n-nodes-langchain.vectorStorePinecone` | retrieve/retrieve-as-tool | ai_vectorStore |
| `@n8n/n8n-nodes-langchain.vectorStoreMongoDBAtlas` | retrieve/retrieve-as-tool | ai_vectorStore |
| `@n8n/n8n-nodes-langchain.vectorStoreQdrant` | retrieve/retrieve-as-tool | ai_vectorStore |
| `@n8n/n8n-nodes-langchain.vectorStoreSupabase` | retrieve/retrieve-as-tool | ai_vectorStore |
| `@n8n/n8n-nodes-langchain.vectorStoreInMemory` | retrieve/retrieve-as-tool | ai_vectorStore |
| `@n8n/n8n-nodes-langchain.vectorStoreElasticsearch` | retrieve/retrieve-as-tool | ai_vectorStore |

**Nota sobre modos de vector store:**
- `insert` → porta main (root node recebe dados, insere no DB)
- `retrieve` → porta ai_vectorStore (conecta como sub-node de QA chain ou agent tool)
- `retrieve-as-tool` → porta ai_tool (conecta diretamente como tool do agente)

---

## 5. EXPRESSIONS E BUILT-INS

### Sintaxe
```
{{ expressão }}          // expressão dinâmica
={{ expressão }}         // no início de campo de texto
```

### Referências a nós
```javascript
$json.campo                              // item atual
$json.objeto.nested.campo               // aninhado
$json.array[0].campo                    // array

$('Nome do Nó').item.json.campo         // nó específico (item atual)
$('Nome do Nó').first().json.campo      // primeiro item
$('Nome do Nó').last().json.campo       // último item
$('Nome do Nó').all()                   // todos os itens (array)
$('Nome do Nó').all()[2].json.campo     // item de índice específico
```

### Variáveis de sistema
```javascript
$now                                    // DateTime atual (Luxon)
$today                                  // Data atual (sem hora)
$now.toISO()                           // ISO string
$now.format('yyyy-MM-dd')             // formatado
$now.minus({ days: 1 })               // subtração
$now.plus({ hours: 2 })               // adição
$now.toMillis()                        // timestamp ms

$workflow.id                           // ID do workflow
$workflow.name                         // nome do workflow
$execution.id                          // ID da execução
$execution.mode                        // 'test' | 'production'
$runIndex                              // índice da execução atual no loop
$itemIndex                             // índice do item atual
$node.name                            // nome do nó atual
$env.VARIAVEL                         // variável de ambiente
$vars.VARIAVEL                        // variável de workflow
$secrets.NOME                         // secret externo
```

### Métodos úteis
```javascript
// String
$json.texto.includes('palavra')
$json.texto.toLowerCase()
$json.texto.replace(/regex/g, 'novo')
$json.texto.split(',')
$json.texto.trim()

// Array
$json.lista.length
$json.lista.map(item => item.campo)
$json.lista.filter(item => item.ativo)
$json.lista.find(item => item.id === 123)
$json.lista.some(item => item.valor > 0)
$json.lista.join(', ')
$json.lista.includes('valor')

// Object
Object.keys($json.objeto)
Object.values($json.objeto)
JSON.stringify($json)
JSON.parse($json.string)

// Fallback e null safety
$json.campo ?? 'default'
$json.objeto?.campo?.nested ?? null
$json.campo || 'fallback'
```

### Luxon (datas)
```javascript
$now.toISO()                           // "2024-01-15T10:30:00.000Z"
$now.format('dd/MM/yyyy')             // "15/01/2024"
$now.minus({ days: 15, hours: 2 })
$now.startOf('day')
$now.endOf('month')
DateTime.fromISO('2024-01-15')        // parse ISO
DateTime.fromFormat('15/01/2024', 'dd/MM/yyyy')
$json.data.toDateTime()               // string → DateTime
$json.timestamp.toDateTime('s')       // Unix seconds → DateTime
```

---

## 6. FLOW LOGIC

### If Node — parâmetros completos
```json
{
  "conditions": {
    "options": {
      "version": 2,
      "caseSensitive": true,
      "typeValidation": "strict"
    },
    "combinator": "and",
    "conditions": [
      {
        "id": "uuid",
        "operator": {
          "type": "string",
          "operation": "equals"
        },
        "leftValue": "={{ $json.status }}",
        "rightValue": "ativo"
      }
    ]
  },
  "options": {}
}
```

**Operadores disponíveis:**
- string: `equals`, `notEquals`, `contains`, `notContains`, `startsWith`, `endsWith`, `regex`, `empty`, `notEmpty`
- number: `equals`, `notEquals`, `gt`, `gte`, `lt`, `lte`
- boolean: `true`, `false`, `equals`
- dateTime: `before`, `after`, `between`
- array: `contains`, `notContains`, `empty`, `notEmpty`, `lengthEquals`
- object: `empty`, `notEmpty`

### Switch Node
```json
{
  "rules": {
    "values": [
      {
        "outputKey": "NomeOutput",
        "renameOutput": true,
        "conditions": {
          "options": { "version": 2, "caseSensitive": true, "typeValidation": "strict" },
          "combinator": "and",
          "conditions": [{ "operator": { "type": "string", "operation": "equals" }, "leftValue": "={{ $json.tipo }}", "rightValue": "A" }]
        }
      }
    ]
  },
  "options": {
    "fallbackOutput": "extra",
    "renameFallbackOutput": "default"
  }
}
```

### Loop (splitInBatches)
```json
{ "options": { "batchSize": 1 } }
```
- Output 0 → processa item atual
- Output 1 → todos processados (fim do loop)
- Conectar `input 0` de volta ao próprio nó para continuar

### Merge Node — modos
```json
{ "mode": "combine", "joinMode": "keepEverything", "fieldsToMatchString": "id", "options": {} }
{ "mode": "combine", "joinMode": "keepMatches", "fieldsToMatchString": "id" }
{ "mode": "combine", "joinMode": "keepNonMatches" }
{ "mode": "append" }
{ "mode": "chooseBranch", "numberInputs": 9 }
```

### Wait Node — modos
```json
{ "resume": "timeInterval", "amount": 15, "unit": "seconds" }
{ "resume": "webhook" }
{ "resume": "specificTime", "dateTime": "2024-12-31T23:59:59" }
```

### Error Handling
```json
// No nó:
{ "onError": "continueRegularOutput" }   // continua no fluxo
{ "onError": "continueErrorOutput" }     // vai para saída de erro
// No workflow: errorWorkflow configurado nas settings
```

### Sub-workflows
- `executeWorkflow` chama outro workflow pelo ID
- `executeWorkflowTrigger` é o trigger do sub-workflow
- Dados passados via input/output normais

---

## 7. DADOS E ESTRUTURA

### Como n8n estrutura dados
Todo nó processa e retorna arrays de items:
```json
[
  { "json": { "campo": "valor" }, "binary": {} },
  { "json": { "campo": "outro" }, "binary": {} }
]
```

### Code Node — modos
```javascript
// Run Once for All Items (padrão)
const items = $input.all();
return items.map(item => ({ json: { ...item.json, novo: 'campo' } }));

// Run Once for Each Item
const data = $input.item.json;
return { json: { resultado: data.campo * 2 } };

// Retornar múltiplos itens
return [
  { json: { id: 1 } },
  { json: { id: 2 } }
];

// Acessar nó específico
const ref = $('Nome do Nó').first().json;

// Binary data
const binaryData = $input.item.binary.data;
```

### HTTP Request — autenticações
```json
// Header Auth
{ "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth" }

// Query Auth
{ "authentication": "genericCredentialType", "genericAuthType": "httpQueryAuth" }

// Basic Auth
{ "authentication": "genericCredentialType", "genericAuthType": "httpBasicAuth" }

// Bearer Token (via header)
{ "sendHeaders": true, "headerParameters": { "parameters": [{ "name": "Authorization", "value": "Bearer {{ $json.token }}" }] } }

// OAuth2
{ "authentication": "predefinedCredentialType", "nodeCredentialType": "oAuth2Api" }
```

### Webhook — configurações
```json
{
  "httpMethod": "POST",         // GET, POST, PUT, DELETE, PATCH, HEAD
  "path": "meu-webhook",        // path customizado
  "responseMode": "onReceived", // ou "lastNode"
  "responseData": "firstEntryJson",
  "options": {
    "rawBody": true,            // recebe corpo raw
    "responseHeaders": { "entries": [{ "name": "Content-Type", "value": "application/json" }] }
  }
}
```

### pinData
```json
// No workflow JSON, para dados fixos de teste:
"pinData": {
  "Nome do Nó": [{ "json": { "dado": "fixo para teste" } }]
}
```

---

## 8. HOSTING E INFRA (Self-hosted)

### Variáveis de ambiente principais
```env
# Database
DB_TYPE=postgresdb
DB_POSTGRESDB_HOST=postgres
DB_POSTGRESDB_PORT=5432
DB_POSTGRESDB_DATABASE=n8n
DB_POSTGRESDB_USER=postgres
DB_POSTGRESDB_PASSWORD=senha

# n8n config
N8N_ENCRYPTION_KEY=chave-aleatoria-32-chars
N8N_HOST=meu-dominio.com
N8N_EDITOR_BASE_URL=https://meu-dominio.com/
WEBHOOK_URL=https://webhooks.meu-dominio.com/
N8N_PROTOCOL=https
NODE_ENV=production

# Queue (Redis)
EXECUTIONS_MODE=queue
QUEUE_BULL_REDIS_HOST=redis
QUEUE_BULL_REDIS_PORT=6379
QUEUE_BULL_REDIS_DB=2

# Timezone e locale
GENERIC_TIMEZONE=America/Sao_Paulo
N8N_DEFAULT_LOCALE=pt-BR

# Módulos externos no Code node
NODE_FUNCTION_ALLOW_EXTERNAL=moment,lodash,moment-with-locales,axios

# Limpeza de execuções
EXECUTIONS_DATA_PRUNE=true
EXECUTIONS_DATA_MAX_AGE=336

# AI
N8N_AI_ENABLED=true
```

### Modos de execução
- `regular` — padrão, single process
- `queue` — Bull queue com Redis, múltiplos workers

### Docker Compose básico (produção)
```yaml
services:
  n8n:
    image: n8nio/n8n:latest
    environment:
      - DB_TYPE=postgresdb
      - EXECUTIONS_MODE=queue
      - QUEUE_BULL_REDIS_HOST=redis
    depends_on: [postgres, redis]
    volumes:
      - n8n_data:/home/node/.n8n
  
  postgres:
    image: postgres:15
    environment:
      - POSTGRES_PASSWORD=senha
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
```

---

## 9. TRIGGERS ESPECIAIS E COMMUNITY NODES

### Triggers de apps (exemplos)
| App | Trigger Type |
|-----|-------------|
| Gmail | gmailTrigger (novo email) |
| Google Drive | googleDriveTrigger (arquivo criado/atualizado) |
| Google Calendar | googleCalendarTrigger |
| Telegram | telegramTrigger (mensagens) |
| WhatsApp | whatsAppTrigger (Business API) |
| Discord | discordTrigger |
| Slack | slackTrigger |
| GitHub | githubTrigger (webhook) |
| Shopify | shopifyTrigger |
| Stripe | stripeTrigger |
| Jira | jiraTrigger |
| Airtable | airtableTrigger |
| Notion | notionTrigger |
| HubSpot | hubspotTrigger |
| Pipedrive | pipedriveTrigger |
| Typeform | typeformTrigger |
| AMQP | amqpTrigger |
| Kafka | kafkaTrigger |
| MQTT | mqttTrigger |
| Redis | redisTrigger |
| RabbitMQ | rabbitmqTrigger |

### Community Nodes relevantes (verificados)
Instalar via Settings > Community Nodes > Install:
- `n8n-nodes-blotato` — publicação em múltiplas redes sociais
- `n8n-nodes-evolution-api` — Evolution API (WhatsApp não-oficial)
- `n8n-nodes-chatwoot` — Chatwoot CRM
- `n8n-nodes-langfuse` — Observabilidade de LLMs
- `n8n-nodes-mcp` — MCP protocol

### Evolution API (webhook customizado)
Não é node oficial — usa webhook + httpRequest:
- Trigger: `n8n-nodes-base.webhook` recebe eventos
- Enviar: `n8n-nodes-base.httpRequest` para `{server_url}/message/sendText/{instance}`

---

## RESUMO DE CREDENCIAIS POR SERVIÇO

| Serviço | Credential Type |
|---------|----------------|
| OpenAI | openAiApi |
| Anthropic (Claude) | anthropicApi |
| Google (Gemini/Sheets/Drive/etc) | googlePalmApi / googleSheetsOAuth2Api / googleDriveOAuth2Api |
| Groq | httpHeaderAuth (Authorization: Bearer) |
| Telegram | telegramApi |
| WhatsApp Business | whatsAppApi / whatsAppTriggerApi |
| Redis | redis |
| Pinecone | pineconeApi |
| MongoDB | mongoDb |
| Qdrant | qdrantApi |
| Supabase | supabaseApi |
| Slack | slackApi / slackOAuth2Api |
| Discord | discordApi / discordBotToken |
| GitHub | githubApi / githubOAuth2Api |
| Notion | notionApi |
| Airtable | airtableTokenApi |
| HubSpot | hubspotAppToken |
| Jira | jiraSoftwareCloudApi |
| PostgreSQL | postgres |
| MySQL | mySql |
| Generic HTTP Header | httpHeaderAuth |
| Generic HTTP Query | httpQueryAuth |
| Generic OAuth2 | oAuth2Api |
