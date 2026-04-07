# Padrões e Boas Práticas n8n

## ESTRUTURA DE UM WORKFLOW N8N (JSON)

```json
{
  "name": "Nome do Workflow",
  "nodes": [ ...array de nós... ],
  "connections": { ...mapa de conexões... },
  "settings": { "executionOrder": "v1" },
  "active": false,
  "meta": { "instanceId": "abc123" }
}
```

### Estrutura de um nó
```json
{
  "id": "uuid-unico",
  "name": "Nome Legível do Nó",
  "type": "n8n-nodes-base.httpRequest",
  "typeVersion": 4.2,
  "position": [x, y],
  "parameters": {},
  "credentials": {
    "httpHeaderAuth": { "id": "credential-id", "name": "Nome da Credencial" }
  }
}
```

### Estrutura de conexões
```json
{
  "connections": {
    "Nome do Nó Origem": {
      "main": [[{ "node": "Nome do Nó Destino", "type": "main", "index": 0 }]]
    }
  }
}
```

Regras de conexão:
- main[0] = saída padrão (ou "true" para If)
- main[1] = segunda saída ("false" para If, loop completo para splitInBatches)
- Sub-nós AI usam porta tipada: ai_languageModel, ai_memory, ai_tool, ai_outputParser, ai_embedding, ai_document, ai_textSplitter, ai_vectorStore

---

## EXPRESSÕES N8N

Referenciar item atual: {{ $json.campo }}
Referenciar nó específico: {{ $('Nome do Nó').item.json.campo }}
Primeiro item de um nó: {{ $('Nome do Nó').first().json.campo }}
Todos os itens: {{ $('Nome do Nó').all() }}
Data atual: {{ $now.format('yyyy-MM-dd') }}
Fallback seguro: {{ $json.campo ?? 'default' }}

---

## PADRÕES RECORRENTES

### 1. Token Manager (WF-01)
Buscar Token → Code: calcular expiração → If: precisa renovar?
  → SIM: Chamar OAuth → Salvar token novo → Continuar
  → NÃO: Usar token existente → Continuar

### 2. Enriquecimento Paralelo (WF-01, WF-05)
[Trigger] → [API 1] → [Clean 1] ↘
           → [API 2] → [Clean 2]  → [Merge por campo-chave] → [Processar]
           → [API N] → [Clean N] ↗

### 3. Loop com Cache (WF-05)
[Lista] → [splitInBatches] → [Buscar cache] → [Code: válido?]
               ↑               → SIM: usar cache
          (loop back)          → NÃO: chamar API → salvar cache
               |                        ↓
          [Wait rate limit]        [Processar resultado]
                                        ↓
                                   (loop back)

### 4. Polling Assíncrono (WF-02, WF-06)
[POST task] → [GET status] → [If: completo?]
                  ↑              → NÃO: [Wait 20s] → (volta)
                                 → SIM: [Prosseguir]

### 5. Multi-Modal (WF-07)
[Trigger] → [Switch: tipo]
  → text: mapear direto
  → audio: download → Whisper
  → image: download → Vision
  → document: download → Switch MIME → Extract PDF/XLS/etc
                ↓ (todos convergem)
           [AI Agent] → [Responder]

### 6. Aprovação Humana (WF-06)
[Gerar conteúdo] → [Enviar para Slack] → [Wait webhook] → [Continuar]

### 7. Fan-Out + Sync (WF-02)
[Dados] → [Destino 1] ↘
        → [Destino 2]  → [Merge(N inputs)] → [Continuar]
        → [Destino N] ↗

### 8. RAG - Ingestion
[Manual] → [Importar doc] → [Vector Store Insert]
                              + [Embeddings] + [Doc Loader] + [Text Splitter]

### 8. RAG - Retrieval
[Chat] → [AI Agent] + [LLM] + [Memory] + [Tool: Vector Store]

### 9. Structured LLM Output
Via outputParserStructured ligado ao chainLlm ou agent.
Via json_object mode no openAi direto.
Via Code node com JSON.parse e try/catch.

---

## BOAS PRÁTICAS

Nomenclatura: nomes descritivos da AÇÃO ("Fetch Facebook Ad Data", não "HTTP Request")
Fallback em Code: function num(v) { const n = Number(v); return isFinite(n) ? n : null; }
Rate limiting: Wait node 10-30s entre chamadas de API com limite
Documentação: stickyNote nodes para cada seção do workflow
Credenciais: sempre placeholder "credential-id" nos JSONs exportados
Posicionamento: fluxo esquerda→direita, branches em y diferente

---

## ANTI-PADRÕES

- $node["Nome"] → usar $('Nome')
- Hardcodar credenciais reais
- Loops sem condição de saída
- Confiar em posição dos itens no Merge sem fieldsToMatchString
- Parsear output de LLM sem try/catch

---

## VERSÕES DOS NÓS

googleSheets: 4.5-4.7 | httpRequest: 4.2-4.4 | code: 2 | set: 3.4
if: 2.2-2.3 | switch: 3.2 | merge: 3.1-3.2 | filter: 2.2 | splitInBatches: 3
agent: 1.7-2 | lmChatOpenAi: 1.2 | lmChatGoogleGemini: 1
outputParserStructured: 1.2-1.3 | memoryBufferWindow: 1.3
vectorStorePinecone: 1 | telegram: 1.2 | whatsApp: 1
scheduleTrigger: 1.2-1.3 | formTrigger: 2.2

---

## PADRÕES AVANÇADOS (gabriel-g2n workflows)

### Padrão Message Debounce Buffer (WF-08)
Problema: usuário manda 3 mensagens rápidas ("oi" / "tudo bem?" / "quero saber sobre X")
Solução: agrupa todas antes de processar

```
[Webhook Evolution] → [Normalizar] → [Redis PUSH message no chat_id list]
                                            ↓
                                    [Redis GET messages list]
                                            ↓
                              [Switch 3 vias por timestamp]:
                              
  "nada a fazer": first().message_id ≠ message_id atual
      → [NoOp] (outro worker processa, este para)
      
  "prosseguir": last().timestamp < $now.minus(15s)
      → [Redis DELETE buffer] → [Set: join messages com \n] → [Próximo passo AI]
      
  "esperar" (fallback): mensagem muito recente
      → [Wait 15s] → (volta para GET messages)
```

Chave Redis: `chat_id` (ex: "554488581702@s.whatsapp.net")
Push: `redis.push list=chat_id messageData=JSON.stringify(message) tail=true`
Get: `redis.get propertyName=messages key=chat_id`

### Padrão Intervenção Humana com Redis TTL (WF-10)
Problema: humano assume conversa, IA continua respondendo
Solução: Redis TTL automático

```
[Webhook] → [Normalizar] → [Switch: outcoming ou incoming?]

  outcoming (humano respondeu):
      → [Redis SET key="{chat_id}_block" value="true" TTL=900s]
      → bloqueia IA por 15 minutos automaticamente
      
  incoming (cliente escreveu):
      → [Redis GET key="{chat_id}_block"]
      → [Switch: block vazio? ou block="true"?]
           vazio → [IA responde]
           "true" → [NoOp — IA silenciosa]
```

TTL = 900 segundos (15 min). Cada mensagem humana renova o bloqueio.
Chave: `{chat_id}_block` (ex: "554488581702@s.whatsapp.net_block")

### Padrão Redis Memory Manual (WF-09)
Alternativa ao memoryBufferWindow nativo — mais controle sobre o histórico

```
Inicializar:
[Set: system msg] → [Redis PUSH system] → [Set: user msg] → [Redis PUSH user]
→ [Set: assistant priming] → [Redis PUSH assistant]

Loop:
[Redis GET messages] → [Set: body {messages: parsed, model, temperature}]
→ [httpRequest: API] → [Parse JSON response]
→ [Set: assistant step] → [Redis PUSH step]
→ [Switch: next_action == "final_answer" ou "continue"]
    continue → [If: runIndex >= 25?] → SIM: força final / NÃO: volta ao GET
    final_answer → [Set: request final] → [Redis PUSH] → [Redis GET all]
    → [httpRequest: API final sem json_object mode] → [Set: answer] → [Redis DELETE]
```

Key: string fixa por sessão (ex: "o1-teste_memory" ou "memory_{user_id}")
Cada mensagem: `JSON.stringify({role, content})` na lista

### Padrão Normalização Evolution API
Todo workflow que recebe da Evolution API deve ter este nó Set no início:

```javascript
// Campos obrigatórios a extrair:
message.message_id  = body.data.key.id
message.chat_id     = body.data.key.remoteJid
message.event       = body.data.key.fromMe ? 'outcoming' : 'incoming'
message.timestamp   = body.data.messageTimestamp.toDateTime('s').toISO()

// Content (multi-tipo):
message.content_type = extendedTextMessage ? 'text' : conversation ? 'text' : audioMessage ? 'audio' : imageMessage ? 'image' : ''
message.content      = extendedTextMessage?.text || imageMessage?.caption || conversation || ''
message.content_url  = audioMessage?.url || imageMessage?.url || ''

// Instance (para responder de volta):
instance.name       = body.instance
instance.apikey     = body.apikey
instance.server_url = body.server_url
```

### Padrão Resposta Evolution API
Para enviar mensagem de volta via Evolution API:
```json
POST {{ instance.server_url }}/message/sendText/{{ instance.name }}
Headers: { "apikey": "{{ instance.apikey }}" }
Body: { "number": "{{ message.chat_id }}", "text": "{{ resposta }}" }
```

### Redis — Operações Usadas nos Workflows
| Operação | Uso |
|----------|-----|
| `push` com `tail: true` | Append no final da lista (fila) |
| `get` com `propertyName` | Lê lista/valor por chave |
| `set` com `expire: true` + `ttl` | Valor com expiração automática (TTL) |
| `delete` | Limpa buffer/memória após processar |

### Groq API (alternativa rápida ao OpenAI)
```json
POST https://api.groq.com/openai/v1/chat/completions
Headers: { "Authorization": "Bearer {GROQ_KEY}", "Content-Type": "application/json" }
Body: {
  "model": "llama-3.1-70b-versatile",
  "messages": [...],
  "temperature": 0.2,
  "max_tokens": 300,
  "response_format": { "type": "json_object" }  // apenas nos steps de raciocínio
}
```
