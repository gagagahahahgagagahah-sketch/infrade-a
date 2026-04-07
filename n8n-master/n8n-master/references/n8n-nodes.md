# Referência de Nodes n8n

## TRIGGERS (Como um workflow começa)

### Triggers Comuns
| Node | Tipo | Quando usar |
|------|------|-------------|
| `manualTrigger` | Manual | Testes, execuções pontuais |
| `scheduleTrigger` | Agendamento | Recorrência: cron, a cada X minutos/horas/dias |
| `webhookTrigger` | HTTP | Receber dados externos via POST/GET |
| `formTrigger` | Formulário | Interface amigável para usuário sem código |
| `chatTrigger` | Chat | Interface de chat nativa do n8n |
| `telegramTrigger` | Telegram | Receber mensagens/fotos/arquivos via bot |
| `whatsAppTrigger` | WhatsApp | Receber mensagens WhatsApp Business |
| `googleDriveTrigger` | Google Drive | Novo arquivo ou atualização em pasta |

### Estrutura scheduleTrigger
```json
{
  "rule": {
    "interval": [
      { "daysInterval": 3, "triggerAtHour": 16 }
    ]
  }
}
```

---

## FLOW CONTROL (Controle de fluxo)

### `if` - Condicional simples (true/false)
```json
{
  "conditions": {
    "combinator": "and",
    "conditions": [{
      "operator": { "type": "boolean", "operation": "true", "singleValue": true },
      "leftValue": "={{ $json.needs_refresh }}"
    }]
  }
}
```

### `switch` - Múltiplos caminhos por valor
Ideal para roteamento por tipo (ex: tipo de mídia WhatsApp, MIME type).
```json
{
  "rules": {
    "values": [
      {
        "outputKey": "Text",
        "conditions": { "conditions": [{ "leftValue": "={{ $json.type }}", "rightValue": "text" }] },
        "renameOutput": true
      }
    ]
  }
}
```

### `filter` - Filtra itens que não passam na condição
```json
{
  "conditions": {
    "conditions": [{
      "operator": { "operation": "equals" },
      "leftValue": "={{ $json.objective }}",
      "rightValue": "OUTCOME_SALES"
    }]
  }
}
```

### `splitInBatches` - Loop sobre lista de itens
- **Output 0:** loop ativo (processar item)  
- **Output 1:** loop finalizado (todos processados)  
- Conectar output 0 de volta ao próprio nó para fazer o loop continuar

### `wait` - Pausa a execução
```json
{ "amount": 20 }  // espera 20 segundos
```
Essencial para polling de APIs assíncronas e respeito de rate limits.

### `merge` - Combina múltiplos fluxos
```json
{ "mode": "combine", "joinMode": "keepEverything", "fieldsToMatchString": "stock" }
```
Modos: `combine`, `chooseBranch`, `append`

### `aggregate` - Agrega todos os itens em um único item
```json
{ "aggregate": "aggregateAllItemData" }
```

### `splitOut` - Explode um array em múltiplos itens
```json
{ "fieldToSplitOut": "output" }
```

### `sort` - Ordena itens
```json
{
  "sortFieldsUi": { "sortField": [{ "fieldName": "total_spend", "order": "descending" }] }
}
```

---

## DADOS (Transformação de dados)

### `set` - Define/mapeia campos
```json
{
  "assignments": {
    "assignments": [
      { "name": "accessToken", "type": "string", "value": "={{ $json.longAccessToken }}" }
    ]
  }
}
```

### `code` - JavaScript / Python customizado
```javascript
// Modo: runOnceForAllItems
const allItems = $input.all();
// Modo: runOnceForEachItem
const item = $input.item.json;
return [{ json: { resultado: "valor" } }];
// ou
return { json: { resultado: "valor" } };
```

### `xml` - Converte XML para JSON
```json
{ "dataPropertyName": "sa_xml" }
```

### `extractFromFile` - Extrai conteúdo de arquivos
Operações: `pdf`, `xls`, `xlsx`, `csv`, `text`

---

## HTTP / APIs

### `httpRequest` - Chamadas HTTP genéricas
```json
{
  "url": "https://api.example.com/endpoint",
  "method": "POST",
  "sendBody": true,
  "contentType": "json",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth"
}
```
Para query params:
```json
{
  "sendQuery": true,
  "queryParameters": {
    "parameters": [{ "name": "symbol", "value": "={{ $json.stock }}" }]
  }
}
```

---

## GOOGLE WORKSPACE

### `googleSheets` - Planilhas Google
Operações principais:
- `append` - adiciona nova linha
- `update` - atualiza linha existente (necessita `matchingColumns`)
- `appendOrUpdate` - upsert inteligente
- `getAll` - lê todas as linhas
- `getRow` / filtersUI para busca

```json
{
  "operation": "appendOrUpdate",
  "documentId": { "__rl": true, "mode": "url", "value": "URL_DA_PLANILHA" },
  "sheetName": { "__rl": true, "mode": "list", "value": "gid=0" },
  "columns": {
    "mappingMode": "defineBelow",
    "matchingColumns": ["id_campo"],
    "value": { "campo1": "={{ $json.campo1 }}" }
  }
}
```

### `googleDrive` - Google Drive
- `download` - baixa arquivo
- `upload` - faz upload

### `googleDocs` - Google Docs
- `get` - lê conteúdo do documento

---

## AI / LANGCHAIN

### `agent` - Agente com tools e memória
```json
{
  "promptType": "define",
  "text": "={{ $json.mensagem }}",
  "options": { "systemMessage": "Você é um especialista em..." }
}
```
Sub-nós conectados via porta `ai_*`:
- `ai_languageModel` → modelo LLM
- `ai_memory` → memória
- `ai_tool` → ferramentas
- `ai_outputParser` → parser de saída

### `chainLlm` - Chain LLM simples (sem tools)
```json
{
  "text": "={{ $json.prompt }}",
  "promptType": "define",
  "hasOutputParser": true
}
```

### Modelos LLM disponíveis
| Node | Modelo padrão | Porta |
|------|--------------|-------|
| `lmChatOpenAi` | gpt-4o, gpt-4.1-mini, o1 | ai_languageModel |
| `lmChatGoogleGemini` | gemini-2.0-flash, gemini-2.5-pro | ai_languageModel |
| `openAi` | gpt-4o (vision, audio, text) | standalone |
| `googleGemini` | gemini-2.5-pro | standalone |

### `outputParserStructured` - Força output JSON com schema
```json
{
  "jsonSchemaExample": "{ \"field\": \"value\", \"number\": 0 }"
}
```

### Memória
- `memoryBufferWindow` - janela de mensagens recentes
```json
{
  "sessionIdType": "customKey",
  "sessionKey": "=memory_{{ $('Trigger').item.json.user_id }}"
}
```

### Vector Stores
- `vectorStorePinecone` - modo `insert` ou `retrieve-as-tool`
- `vectorStoreMongoDBAtlas` - modo `insert` ou `retrieve-as-tool`
- Sub-nós: `embeddingsOpenAi`, `embeddingsGoogleGemini`
- `documentDefaultDataLoader` + `textSplitterRecursiveCharacterTextSplitter`

### Tools especiais
- `toolVectorStore` - expõe vector store como tool para agente
- `toolThink` - permite que o agente "pense" antes de responder

---

## MENSAGERIA

### `telegram` - Enviar mensagens Telegram
```json
{
  "chatId": "={{ $('Trigger').item.json.message.chat.id }}",
  "text": "Mensagem aqui",
  "additionalFields": { "parse_mode": "Markdown" }
}
```
Operações: `sendMessage`, `sendVideo`, `sendDocument`

### `whatsApp` - WhatsApp Business API
```json
{
  "operation": "send",
  "phoneNumberId": "SEU_PHONE_ID",
  "recipientPhoneNumber": "={{ $json.messages[0].from }}",
  "textBody": "={{ $json.output }}"
}
```
Operações: `send`, `mediaUrlGet`

### `slack` - Slack
- `postMessage` - enviar mensagem para canal ou usuário

---

## PADRÕES AVANÇADOS

### Polling assíncrono (aguardar task completar)
```
[Iniciar Task] → [Check Status] → [If completo?]
                                       ↓ NÃO
                                    [Wait 20s]
                                       ↓
                               (volta para Check Status)
                                       ↓ SIM
                               [Próximo passo]
```

### Cache com Google Sheets
```
[Loop Ticker] → [Buscar no Sheets] → [Code: verificar se cache válido]
                                         ↓ NÃO (buscar API)    ↓ SIM (usar cache)
                                    [APIs externas]         [Usar dados do Sheets]
                                         ↓
                                    [Upsert no Sheets]
```

### Multi-LLM com Tiebreaker
```
[Dados] → [LLM 1 (GPT-4o)] → [Clean Output 1] → [Merge]
        → [LLM 2 (Gemini)] → [Clean Output 2] → [Merge]
                                                    ↓
                                        [Code: comparar veredictos]
                                         ↓ discordam    ↓ concordam
                                    [Tiebreaker LLMs]  [Resultado final]
```

### Fan-out para múltiplas plataformas
```
[Upload Media] → [Plataforma 1]  ↘
               → [Plataforma 2]   → [Merge(9 inputs)] → [Próximo passo]
               → [Plataforma N]  ↗
```

---

## REDIS (n8n-nodes-base.redis)

Node essencial para: buffer de mensagens, memória de conversação, bloqueio temporário (TTL), filas.

### Operações

**push** — adiciona item ao final de uma lista
```json
{
  "operation": "push",
  "list": "={{ $json.chat_id }}",
  "messageData": "={{ JSON.stringify($json.message) }}",
  "tail": true
}
```

**get** — lê valor ou lista por chave
```json
{
  "operation": "get",
  "propertyName": "messages",
  "key": "={{ $json.chat_id }}",
  "options": {}
}
```
Retorna: `{ messages: ["json1", "json2", ...] }` para listas

**set** — define valor com TTL opcional
```json
{
  "operation": "set",
  "key": "={{ $json.chat_id }}_block",
  "value": "true",
  "keyType": "string",
  "expire": true,
  "ttl": 900
}
```

**delete** — remove chave
```json
{
  "operation": "delete",
  "key": "={{ $json.chat_id }}"
}
```

### Credencial
```json
"credentials": { "redis": { "id": "credential-id", "name": "Redis account" } }
```
typeVersion: 1

### Parse de lista Redis
```javascript
// Redis retorna array de strings JSON — sempre parsear:
$json.messages.map(str => JSON.parse(str))

// Pegar primeiro/último:
JSON.parse($json.messages.first())
JSON.parse($json.messages.last()).timestamp
```
