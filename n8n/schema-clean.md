```json
[
  {
    "id": "n01",
    "name": "phone",
    "type": "string",
    "value": "={{ $('Webhook — Evolution API').first().json.body.phone || $('Webhook — Evolution API').first().json.body.from || $('Webhook — Evolution API').first().json.body.sender?.id || $('Webhook — Evolution API').first().json.body?.data?.key?.remoteJid?.split('@')[0] || '' }}"
  },
  {
    "id": "n02",
    "name": "pushName",
    "type": "string",
    "value": "={{(() => { const raw = $('Webhook — Evolution API').first().json.body.pushName || $('Webhook — Evolution API').first().json.body.push_name || $('Webhook — Evolution API').first().json.body?.data?.pushName || $('Webhook — Evolution API').first().json.body.sender?.name || ''; return raw.split(' ').filter(w => w).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '); })()}}"
  },
  {
    "id": "n03",
    "name": "content",
    "type": "string",
    "value": "={{ $('Webhook — Evolution API').first().json.body.message || $('Webhook — Evolution API').first().json.body.text || $('Webhook — Evolution API').first().json.body.body || $('Webhook — Evolution API').first().json.body?.data?.message?.conversation || $('Webhook — Evolution API').first().json.body?.data?.message?.extendedTextMessage?.text || '' }}"
  },
  {
    "id": "n04",
    "name": "messageType",
    "type": "string",
    "value": "={{ $('Webhook — Evolution API').first().json.body.type || 'text' }}"
  },
  {
    "id": "n05",
    "name": "mediaUrl",
    "type": "string",
    "value": "={{ $('Webhook — Evolution API').first().json.body.media_url || '' }}"
  },
  {
    "id": "n06",
    "name": "timestamp",
    "type": "string",
    "value": "={{ $now.toISO() }}"
  },
  {
    "id": "n07",
    "name": "agentName",
    "type": "string",
    "value": "Alice"
  },
  {
    "id": "n08",
    "name": "bufferDelay",
    "type": "number",
    "value": "15"
  },
  {
    "id": "n09",
    "name": "companyId",
    "type": "string",
    "value": "={{ $(\"Webhook — Evolution API\").first().json.body?.instance || $(\"Webhook — Evolution API\").first().json.instance }}"
  }
]
```