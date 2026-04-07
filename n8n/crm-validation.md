# CRM and Flow Logic Validation

## Node: Groq Whisper — Transcrever
- Type: n8n-nodes-base.httpRequest
## Node: Groq Vision — Analisar Imagem
- Type: n8n-nodes-base.groq
## Node: Alice — Agente IA
- Type: @n8n/n8n-nodes-langchain.agent
- text: =<DadosLead>
Nome: {{ $json.leadName }}
Telefone: {{ $json.leadPhone }}
Etapa: {{ $json.leadStage }}...
## Node: Groq LLM
- Type: @n8n/n8n-nodes-langchain.lmChatGroq
## Node: Salvar Msg Lead
- Type: n8n-nodes-base.httpRequest
- jsonBody:
```json
={{ JSON.stringify({ sender: 'LEAD', content: $('Mensagens Consolidadas').first().json.consolidated }) }}
```
## Node: Salvar Msg Alice
- Type: n8n-nodes-base.httpRequest
- jsonBody:
```json
={{ JSON.stringify({ sender: 'SOLVEX', content: $json.output, skill: $('Detectar Skill + Contexto').first().json.targetSkill }) }}
```
## Node: Humanizador
- Type: @n8n/n8n-nodes-langchain.chainLlm
- text: =<mensagem_agente>
{{ $('Alice — Agente IA').first().json.output }}
</mensagem_agente>...
## Node: Groq LLM — Humanizador
- Type: @n8n/n8n-nodes-langchain.lmChatGroq
## Node: Groq LLM — Autofix
- Type: @n8n/n8n-nodes-langchain.lmChatGroq
## Node: Preparar Msg FU
- Type: n8n-nodes-base.set
- assignments:
```json
{
  "assignments": [
    {
      "id": "fu_msg",
      "name": "fuMessage",
      "type": "string",
      "value": "={{ $json.text || 'Oi! Tudo bem? Vi que ficou interessado, posso te ajudar?' }}"
    },
    {
      "id": "fu_phone",
      "name": "phone",
      "type": "string",
      "value": "={{ $('Loop — Cada Lead FU').item.json.phone }}"
    },
    {
      "id": "fu_lid",
      "name": "leadId",
      "type": "string",
      "value": "={{ $('Loop — Cada Lead FU').item.json.leadId }}"
    },
    {
      "id": "fu_lvl",
      "name": "fuLevel",
      "type": "number",
      "value": "={{ $('Determinar Nível FU').item.json.fuLevel }}"
    }
  ]
}
```
## Node: Salvar Msg FU — CRM
- Type: n8n-nodes-base.httpRequest
- jsonBody:
```json
={{ JSON.stringify({ sender: 'SOLVEX', content: $('Preparar Msg FU').item.json.fuMessage, skill: 'FOLLOW_UP' }) }}
```
## Node: Groq — FU 1 (1 dia)
- Type: @n8n/n8n-nodes-langchain.chainLlm
- text: Última mensagem do cliente: {{$json.lastMessage}}\n\nGere uma mensagem curta de follow-up (1ª tentat...
## Node: Groq — FU 2 (5 dias)
- Type: @n8n/n8n-nodes-langchain.chainLlm
- text: Última mensagem do cliente: {{$json.lastMessage}}\n\nGere uma mensagem curta de follow-up (2ª tentat...
## Node: Groq — FU 3 (10 dias)
- Type: @n8n/n8n-nodes-langchain.chainLlm
- text: Última mensagem do cliente: {{$json.lastMessage}}\n\nGere uma mensagem curta de follow-up (1ª tentat...
## Node: Groq LLM — Follow Up
- Type: @n8n/n8n-nodes-langchain.lmChatGroq
