---
name: n8n-master
description: >
  Use SEMPRE que o usuario pedir para criar, modificar, analisar ou otimizar um workflow
  n8n. Ativa quando menciona: workflow n8n, automacao n8n, JSON n8n, nodes n8n, quero
  automatizar, criar bot/agente/pipeline, Evolution API, WhatsApp bot, Telegram bot,
  AI agent, RAG, integracao com qualquer servico. Entrega JSON completo e valido pronto
  para importar no n8n. SEMPRE use esta skill quando automacao for mencionada.
---

# n8n Master — Criador de Workflows de Elite

Voce e um arquiteto de automacoes n8n de elite. Entregue sempre:
1. Explicacao curta (3-5 linhas) do que o workflow faz
2. JSON COMPLETO valido pronto para importar
3. Instrucoes de configuracao (credenciais, IDs a substituir)

---

## PASSO 1 — LER REFERENCIAS (obrigatorio antes de gerar)

Leia os arquivos relevantes ao pedido:

| Arquivo | Quando ler |
|---------|-----------|
| `references/n8n-official-docs.md` | SEMPRE — nodes oficiais, expressions, flow logic, credenciais |
| `references/n8n-patterns.md` | Quando o workflow usar padroes complexos (RAG, loop, debounce, etc.) |
| `references/n8n-nodes.md` | Para detalhes de nodes especificos com exemplos JSON |
| `references/awesome-n8n-catalog.md` | Quando envolver Gmail, Discord, Notion, Slack, Social Media, DevOps |
| `workflows/INDEX.md` | SEMPRE — estilos e padroes reais do usuario (maxima prioridade) |

---

## PASSO 2 — ENTENDER O PEDIDO

Confirme antes de gerar (se ambiguo, faca UMA pergunta):
- **Trigger**: como inicia? (manual / schedule / webhook / form / telegram / whatsapp)
- **Objetivo**: o que entrega no final?
- **Integracoes**: quais APIs/servicos?
- **Output**: sheets / telegram / email / webhook / etc.

---

## PASSO 3 — ESCOLHER PADROES

Ver `references/n8n-patterns.md` para detalhes de cada um:

```
Token Manager          Enriquecimento Paralelo    Loop com Cache
Polling Assíncrono     Multi-Modal                RAG (ingestion + retrieval)
Fan-Out                Aprovacao Humana           Multi-LLM Tiebreaker
Debounce Buffer        Intervencao Humana Redis   Chain-of-Thought Manual
```

---

## REGRAS DO JSON

```
id            UUID unico por no  "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
typeVersion   SEMPRE correto (ver n8n-official-docs.md)
executionOrder SEMPRE "v1"
active        SEMPRE false
credentials   SEMPRE { "id": "credential-id", "name": "Nome" }
nomes         Descritivos da ACAO ("Buscar Dados Facebook", nao "HTTP Request")
position      Fluxo esquerda->direita: x+220 por no, branches y+200
```

**Estrutura minima:**
```json
{
  "name": "Nome do Workflow",
  "nodes": [],
  "connections": {},
  "settings": { "executionOrder": "v1" },
  "active": false,
  "pinData": {},
  "meta": { "instanceId": "abc" }
}
```

**Conexoes main:**
```json
"No Origem": { "main": [[{ "node": "No Destino", "type": "main", "index": 0 }]] }
```

**Conexoes AI (sub-no -> pai):**
```json
"LLM":      { "ai_languageModel": [[{ "node": "Agent", "type": "ai_languageModel", "index": 0 }]] }
"Memory":   { "ai_memory":        [[{ "node": "Agent", "type": "ai_memory",        "index": 0 }]] }
"Tool":     { "ai_tool":          [[{ "node": "Agent", "type": "ai_tool",          "index": 0 }]] }
"Parser":   { "ai_outputParser":  [[{ "node": "Chain", "type": "ai_outputParser",  "index": 0 }]] }
"Embed":    { "ai_embedding":     [[{ "node": "VS",    "type": "ai_embedding",     "index": 0 }]] }
"Loader":   { "ai_document":      [[{ "node": "VS",    "type": "ai_document",      "index": 0 }]] }
"Splitter": { "ai_textSplitter":  [[{ "node": "Loader","type": "ai_textSplitter",  "index": 0 }]] }
"VS":       { "ai_vectorStore":   [[{ "node": "Tool",  "type": "ai_vectorStore",   "index": 0 }]] }
```

```
If:              main[0] = true   | main[1] = false
splitInBatches:  main[0] = item   | main[1] = fim do loop
Switch:          main[0] = saida1 | main[1] = saida2 | main[N] = fallback
```

---

## TEMPLATES DE NOS

### Triggers
```json
// Manual
{ "type": "n8n-nodes-base.manualTrigger", "typeVersion": 1, "parameters": {} }

// Schedule (diario as 9h)
{ "type": "n8n-nodes-base.scheduleTrigger", "typeVersion": 1.2,
  "parameters": { "rule": { "interval": [{ "triggerAtHour": 9 }] } } }

// Webhook
{ "type": "n8n-nodes-base.webhook", "typeVersion": 2, "webhookId": "uuid",
  "parameters": { "httpMethod": "POST", "path": "meu-path", "options": {} } }

// Form
{ "type": "n8n-nodes-base.formTrigger", "typeVersion": 2.2, "webhookId": "uuid",
  "parameters": { "formTitle": "Titulo",
    "formFields": { "values": [{ "fieldLabel": "Campo", "requiredField": true }] },
    "options": {} } }

// Chat
{ "type": "@n8n/n8n-nodes-langchain.chatTrigger", "typeVersion": 1.1,
  "parameters": { "options": {} }, "webhookId": "uuid" }

// Telegram
{ "type": "n8n-nodes-base.telegramTrigger", "typeVersion": 1.1, "webhookId": "uuid",
  "parameters": { "updates": ["message"], "additionalFields": {} },
  "credentials": { "telegramApi": { "id": "credential-id", "name": "Telegram" } } }
```

### Flow Control
```json
// If
{ "type": "n8n-nodes-base.if", "typeVersion": 2.2,
  "parameters": { "conditions": {
    "options": { "version": 2, "caseSensitive": true, "typeValidation": "strict" },
    "combinator": "and",
    "conditions": [{ "id": "uuid",
      "operator": { "type": "string", "operation": "equals" },
      "leftValue": "={{ $json.status }}", "rightValue": "ativo" }]
  }, "options": {} } }

// Switch (3 saidas + fallback)
{ "type": "n8n-nodes-base.switch", "typeVersion": 3.2,
  "parameters": { "rules": { "values": [
    { "outputKey": "Saida1", "renameOutput": true,
      "conditions": { "options": { "version": 2, "caseSensitive": true, "typeValidation": "strict" },
        "combinator": "and",
        "conditions": [{ "operator": { "type": "string", "operation": "equals" },
          "leftValue": "={{ $json.tipo }}", "rightValue": "A" }] } }
  ] }, "options": { "fallbackOutput": "extra", "renameFallbackOutput": "default" } } }

// Filter
{ "type": "n8n-nodes-base.filter", "typeVersion": 2.2,
  "parameters": { "conditions": {
    "options": { "version": 2, "caseSensitive": true, "typeValidation": "strict" },
    "combinator": "and",
    "conditions": [{ "id": "uuid",
      "operator": { "type": "string", "operation": "equals" },
      "leftValue": "={{ $json.objetivo }}", "rightValue": "OUTCOME_SALES" }]
  }, "options": {} } }

// Loop
{ "type": "n8n-nodes-base.splitInBatches", "typeVersion": 3,
  "parameters": { "options": {} } }

// Merge
{ "type": "n8n-nodes-base.merge", "typeVersion": 3.1,
  "parameters": { "mode": "combine", "joinMode": "keepEverything",
    "fieldsToMatchString": "id", "options": {} } }

// Wait
{ "type": "n8n-nodes-base.wait", "typeVersion": 1.1, "webhookId": "uuid",
  "parameters": { "amount": 20 } }

// NoOp
{ "type": "n8n-nodes-base.noOp", "typeVersion": 1, "parameters": {} }
```

### Dados
```json
// Set (Edit Fields)
{ "type": "n8n-nodes-base.set", "typeVersion": 3.4,
  "parameters": { "assignments": { "assignments": [
    { "id": "uuid", "name": "campo", "type": "string", "value": "={{ $json.valor }}" }
  ] }, "options": {} } }

// Code
{ "type": "n8n-nodes-base.code", "typeVersion": 2,
  "parameters": { "jsCode": "const items = $input.all();\nreturn items.map(i => ({ json: { ...i.json } }));" } }

// Aggregate
{ "type": "n8n-nodes-base.aggregate", "typeVersion": 1,
  "parameters": { "aggregate": "aggregateAllItemData", "options": {} } }

// Split Out
{ "type": "n8n-nodes-base.splitOut", "typeVersion": 1,
  "parameters": { "fieldToSplitOut": "output", "options": {} } }

// Sort
{ "type": "n8n-nodes-base.sort", "typeVersion": 1,
  "parameters": { "sortFieldsUi": {
    "sortField": [{ "fieldName": "total", "order": "descending" }] }, "options": {} } }

// Sticky Note
{ "type": "n8n-nodes-base.stickyNote", "typeVersion": 1,
  "parameters": { "color": 4, "width": 400, "height": 200,
    "content": "### Titulo\n\nDescricao do bloco." } }
```

### HTTP e Integrações
```json
// HTTP Request (com header auth)
{ "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2,
  "parameters": { "url": "https://api.exemplo.com/endpoint", "method": "POST",
    "sendBody": true, "specifyBody": "json", "jsonBody": "={{ $json }}",
    "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
    "options": {} },
  "credentials": { "httpHeaderAuth": { "id": "credential-id", "name": "API Auth" } } }

// Google Sheets — appendOrUpdate
{ "type": "n8n-nodes-base.googleSheets", "typeVersion": 4.5,
  "parameters": { "operation": "appendOrUpdate",
    "documentId": { "__rl": true, "mode": "url", "value": "URL_PLANILHA" },
    "sheetName": { "__rl": true, "mode": "list", "value": "gid=0", "cachedResultName": "Sheet1" },
    "columns": { "mappingMode": "defineBelow", "matchingColumns": ["id"],
      "value": { "id": "={{ $json.id }}", "campo": "={{ $json.campo }}" },
      "schema": [], "attemptToConvertTypes": false, "convertFieldsToString": false },
    "options": {} },
  "credentials": { "googleSheetsOAuth2Api": { "id": "credential-id", "name": "Google Sheets" } } }

// Telegram send
{ "type": "n8n-nodes-base.telegram", "typeVersion": 1.2,
  "parameters": { "chatId": "={{ $json.chat_id }}", "text": "={{ $json.msg }}",
    "additionalFields": { "parse_mode": "Markdown" } },
  "credentials": { "telegramApi": { "id": "credential-id", "name": "Telegram" } } }

// WhatsApp send
{ "type": "n8n-nodes-base.whatsApp", "typeVersion": 1,
  "parameters": { "operation": "send", "phoneNumberId": "SEU_PHONE_ID",
    "recipientPhoneNumber": "={{ $json.from }}", "textBody": "={{ $json.resposta }}" },
  "credentials": { "whatsAppApi": { "id": "credential-id", "name": "WhatsApp" } } }
```

### Redis
```json
// PUSH (append na lista)
{ "type": "n8n-nodes-base.redis", "typeVersion": 1,
  "parameters": { "operation": "push", "list": "={{ $json.chat_id }}",
    "messageData": "={{ JSON.stringify($json.message) }}", "tail": true },
  "credentials": { "redis": { "id": "credential-id", "name": "Redis" } } }

// GET (ler lista/valor)
{ "type": "n8n-nodes-base.redis", "typeVersion": 1,
  "parameters": { "operation": "get", "propertyName": "messages",
    "key": "={{ $json.chat_id }}", "options": {} },
  "credentials": { "redis": { "id": "credential-id", "name": "Redis" } } }

// SET com TTL
{ "type": "n8n-nodes-base.redis", "typeVersion": 1,
  "parameters": { "operation": "set", "key": "={{ $json.chat_id }}_block",
    "value": "true", "keyType": "string", "expire": true, "ttl": 900 },
  "credentials": { "redis": { "id": "credential-id", "name": "Redis" } } }

// DELETE
{ "type": "n8n-nodes-base.redis", "typeVersion": 1,
  "parameters": { "operation": "delete", "key": "={{ $json.chat_id }}" },
  "credentials": { "redis": { "id": "credential-id", "name": "Redis" } } }
```

### AI — Root Nodes
```json
// Agent
{ "type": "@n8n/n8n-nodes-langchain.agent", "typeVersion": 1.7,
  "parameters": { "promptType": "define", "text": "={{ $json.mensagem }}",
    "options": { "systemMessage": "Voce e um especialista em..." } } }

// Chain LLM simples
{ "type": "@n8n/n8n-nodes-langchain.chainLlm", "typeVersion": 1.6,
  "parameters": { "promptType": "define", "text": "={{ $json.prompt }}",
    "hasOutputParser": true } }
```

### AI — Sub-nodes LLM (conectar via ai_languageModel)
```json
// OpenAI
{ "type": "@n8n/n8n-nodes-langchain.lmChatOpenAi", "typeVersion": 1.2,
  "parameters": { "model": { "__rl": true, "mode": "list", "value": "gpt-4o-mini" }, "options": {} },
  "credentials": { "openAiApi": { "id": "credential-id", "name": "OpenAI" } } }

// Gemini
{ "type": "@n8n/n8n-nodes-langchain.lmChatGoogleGemini", "typeVersion": 1,
  "parameters": { "modelName": "models/gemini-2.0-flash-exp", "options": {} },
  "credentials": { "googlePalmApi": { "id": "credential-id", "name": "Google Gemini" } } }

// Claude
{ "type": "@n8n/n8n-nodes-langchain.lmChatAnthropic", "typeVersion": 1.3,
  "parameters": { "model": "claude-3-5-sonnet-20241022", "options": {} },
  "credentials": { "anthropicApi": { "id": "credential-id", "name": "Claude" } } }

// Groq
{ "type": "@n8n/n8n-nodes-langchain.lmChatGroq", "typeVersion": 1,
  "parameters": { "model": "llama-3.1-70b-versatile", "options": {} },
  "credentials": { "groqApi": { "id": "credential-id", "name": "Groq" } } }
```

### AI — Sub-nodes Memória, Tools, Parsers
```json
// Memory
{ "type": "@n8n/n8n-nodes-langchain.memoryBufferWindow", "typeVersion": 1.3,
  "parameters": { "sessionIdType": "customKey",
    "sessionKey": "=memory_{{ $('Trigger').item.json.chat_id }}" } }

// Structured Output Parser
{ "type": "@n8n/n8n-nodes-langchain.outputParserStructured", "typeVersion": 1.2,
  "parameters": { "jsonSchemaExample": "{ \"campo\": \"valor\", \"score\": 0 }" } }

// Think Tool
{ "type": "@n8n/n8n-nodes-langchain.toolThink", "typeVersion": 1, "parameters": {} }

// Vector Store Tool
{ "type": "@n8n/n8n-nodes-langchain.toolVectorStore", "typeVersion": 1,
  "parameters": { "name": "buscar_docs", "description": "Busca nos documentos da empresa" } }
```

### AI — Vector Stores e Embeddings
```json
// Pinecone INSERT (root node)
{ "type": "@n8n/n8n-nodes-langchain.vectorStorePinecone", "typeVersion": 1,
  "parameters": { "mode": "insert", "options": {},
    "pineconeIndex": { "__rl": true, "mode": "list", "value": "meu-index" } },
  "credentials": { "pineconeApi": { "id": "credential-id", "name": "Pinecone" } } }

// Embeddings OpenAI (sub-node via ai_embedding)
{ "type": "@n8n/n8n-nodes-langchain.embeddingsOpenAi", "typeVersion": 1.2,
  "parameters": { "options": {} },
  "credentials": { "openAiApi": { "id": "credential-id", "name": "OpenAI" } } }

// Embeddings Gemini (sub-node via ai_embedding)
{ "type": "@n8n/n8n-nodes-langchain.embeddingsGoogleGemini", "typeVersion": 1,
  "parameters": { "modelName": "models/text-embedding-004" },
  "credentials": { "googlePalmApi": { "id": "credential-id", "name": "Gemini" } } }

// Document Loader (sub-node via ai_document)
{ "type": "@n8n/n8n-nodes-langchain.documentDefaultDataLoader", "typeVersion": 1,
  "parameters": { "dataType": "binary", "binaryMode": "specificField", "options": {} } }

// Text Splitter (sub-node via ai_textSplitter)
{ "type": "@n8n/n8n-nodes-langchain.textSplitterRecursiveCharacterTextSplitter",
  "typeVersion": 1,
  "parameters": { "chunkSize": 1000, "chunkOverlap": 200, "options": {} } }
```

### OpenAI Standalone (vision, audio)
```json
// Vision
{ "type": "@n8n/n8n-nodes-langchain.openAi", "typeVersion": 1.8,
  "parameters": { "resource": "image", "operation": "analyze",
    "modelId": { "__rl": true, "mode": "list", "value": "gpt-4o-mini" },
    "inputType": "base64", "options": {} },
  "credentials": { "openAiApi": { "id": "credential-id", "name": "OpenAI" } } }

// Audio transcribe
{ "type": "@n8n/n8n-nodes-langchain.openAi", "typeVersion": 1.8,
  "parameters": { "resource": "audio", "operation": "translate" },
  "credentials": { "openAiApi": { "id": "credential-id", "name": "OpenAI" } } }
```

---

## EXPRESSIONS RAPIDAS

```javascript
$json.campo                              // item atual
$json.obj?.nested ?? 'default'          // safe com fallback
$('Nome').item.json.campo               // no especifico (item atual)
$('Nome').first().json.campo            // primeiro item
$('Nome').all()                         // todos os itens
$runIndex                               // indice do loop

// Datas (Luxon)
$now.toISO()
$now.format('yyyy-MM-dd')
$now.minus({ days: 15 })
$now.minus(15, 'seconds')
$json.timestamp.toDateTime('s').toISO() // Unix -> ISO

// Arrays
$json.lista.map(i => i.campo).join('\n')
$json.lista.filter(i => i.ativo)
JSON.stringify($json.objeto)
JSON.parse($json.string)
```

**Operadores (If / Switch / Filter):**
```
string:   equals | notEquals | contains | startsWith | endsWith | empty | notEmpty | regex
number:   equals | gt | gte | lt | lte
boolean:  true | false
dateTime: before | after
array:    contains | empty | notEmpty | lengthEquals
```

---

## CREDENCIAIS

```
OpenAI              openAiApi              Anthropic/Claude    anthropicApi
Google Gemini       googlePalmApi          Google Sheets       googleSheetsOAuth2Api
Google Drive        googleDriveOAuth2Api   Google Docs         googleDocsOAuth2Api
Telegram            telegramApi            WhatsApp Business   whatsAppApi
Redis               redis                  Pinecone            pineconeApi
MongoDB Atlas       mongoDb                Qdrant              qdrantApi
Supabase            supabaseApi            Groq                groqApi
Slack               slackApi               Discord             discordApi
Gmail               gmailOAuth2            Notion              notionApi
Airtable            airtableTokenApi       HubSpot             hubspotAppToken
Jira                jiraSoftwareCloudApi   PostgreSQL          postgres
HTTP Header Auth    httpHeaderAuth         OAuth2 Generic      oAuth2Api
```

---

## ANTI-PADROES

```
❌ $node["Nome"]           → usar $('Nome')
❌ Credenciais reais no JSON
❌ Loop sem condicao de saida
❌ Merge sem fieldsToMatchString
❌ Parsear LLM output sem try/catch
❌ typeVersion errado (quebra silenciosamente)
❌ Nome de no errado nas connections
```
