
--- NODE: Webhook — Evolution API (n8n-nodes-base.webhook) ---
{
  "httpMethod": "POST",
  "path": "alice-whatsapp-webhook",
  "options": {
    "responseMode": "responseNode"
  }
}
--- NODE: Respond — 200 OK (n8n-nodes-base.respondToWebhook) ---
{
  "respondWith": "json",
  "responseBody": "={ \"received\": true }",
  "options": {}
}
--- NODE: Evolution API — Enviar WhatsApp (n8n-nodes-base.httpRequest) ---
{
  "method": "POST",
  "url": "http://3.12.166.63:8080/message/sendText/solvex_instance",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Content-Type",
        "value": "application/json"
      },
      {
        "name": "apikey",
        "value": "solvex_master_secret_2026"
      }
    ]
  },
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ JSON.stringify({\n  number: $('Webhook — Evolution API').first().json.body?.data?.key?.remoteJid || $('Normalizar Payload').first().json.phone,\n  textMessage: { text: $json['output.mensagens'] }\n}) }}",
  "options": {
    "timeout": 10000
  }
}
--- NODE: Webhook — Human Block (n8n-nodes-base.webhook) ---
{
  "httpMethod": "POST",
  "path": "alice-human-block",
  "responseMode": "onReceived",
  "responseData": "allEntries",
  "options": {}
}
--- NODE: Evolution API — Enviar FU (n8n-nodes-base.httpRequest) ---
{
  "method": "POST",
  "url": "http://3.12.166.63:8080/message/sendText/solvex_instance",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Content-Type",
        "value": "application/json"
      },
      {
        "name": "apikey",
        "value": "solvex_master_secret_2026"
      }
    ]
  },
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ JSON.stringify({ number: $json.phone, textMessage: { text: $json.fuMessage } }) }}",
  "options": {
    "timeout": 10000
  }
}
--- TOOL/SEARCH NODE: Buscar/Criar Lead (n8n-nodes-base.httpRequest) ---
{
  "method": "POST",
  "url": "http://3.12.166.63/api/leads",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Authorization",
        "value": "={{ $json.authHeader }}"
      },
      {
        "name": "Content-Type",
        "value": "application/json"
      }
    ]
  },
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ JSON.stringify({ name: $('Mensagens Consolidadas').first().json.push_name || $('Mensagens Consolidadas').first().json.chat_id, phone: $('Mensagens Consolidadas').first().json.chat_id, source: 'WHATSAPP', companyId: $('Normalizar Payload').first().json.companyId || undefined }) }}",
  "options": {}
}
--- TOOL/SEARCH NODE: Buscar Skills IA (n8n-nodes-base.httpRequest) ---
{
  "method": "GET",
  "url": "http://3.12.166.63/api/ai-agent/skills",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Authorization",
        "value": "={{ $('Auth — Service Token').first().json.authHeader }}"
      }
    ]
  },
  "options": {}
}
--- TOOL/SEARCH NODE: buscar_imoveis (n8n-nodes-base.httpRequestTool) ---
{
  "toolDescription": "buscar_imoveis\nBusca imóveis disponíveis no catálogo da imobiliária. Use SEMPRE que o lead perguntar sobre imóveis, preços, localizações, tipos de imóvel, ou quando precisar recomendar opções.",
  "method": "GET",
  "url": "http://3.12.166.63/api/properties?status=LANCAMENTO&status=EM_OBRAS&status=PRONTO&type={{ /*n8n-auto-generated-fromAI-override*/ $fromAI('tipo', 'APARTAMENTO, CASA, COMERCIAL, TERRENO ou COBERTURA. Deixe vazio para buscar todos.', 'string') }}&city={{ /*n8n-auto-generated-fromAI-override*/ $fromAI('cidade', 'Nome da cidade. Deixe vazio para todas.', 'string') }}&search={{ /*n8n-auto-generated-fromAI-override*/ $fromAI('busca', 'Termo de busca por nome ou bairro. Deixe vazio para todos.', 'string') }}",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Authorization",
        "value": "={{ $('Auth — Service Token').first().json.authHeader }}"
      }
    ]
  },
  "options": {}
}
--- VISION NODE: Groq Vision — Analisar Imagem ---
{
  "resource": "chat",
  "operation": "message",
  "model": "llama-3.2-90b-vision-preview",
  "messages": {
    "messageValues": [
      {
        "role": "system",
        "content": "Descreva a imagem detalhadamente em português. Se houver texto, transcreva-o."
      },
      {
        "role": "user",
        "content": "={{ $('Normalizar Payload').first().json.content || 'Descreva esta imagem' }}"
      }
    ]
  },
  "options": {
    "sendImage": true,
    "imageUrls": [
      "={{ $('Normalizar Payload').first().json.mediaUrl }}"
    ]
  }
}