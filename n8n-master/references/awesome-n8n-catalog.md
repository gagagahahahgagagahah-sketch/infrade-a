# Catálogo awesome-n8n-templates (enescingoz)
# Fonte: https://github.com/enescingoz/awesome-n8n-templates
# 280+ templates organizados por categoria — 20.1k stars, atualizado março 2026

## COMO USAR ESTE CATÁLOGO
Quando o usuário pedir um workflow relacionado a qualquer serviço abaixo, consulte esta
referência para identificar padrões já estabelecidos pela comunidade naquela integração.
Use os nomes dos templates como guia de "o que já foi feito" para inspirar ou complementar
o workflow gerado.

---

## CATEGORIAS E WORKFLOWS DISPONÍVEIS

### 📧 EMAIL (9 templates)
Pasta: `/Email/`
- AI Gmail Label Automation — classifica emails recebidos com IA (OpenAI)
- Gmail Auto-Categorize with OpenAI API — categorização via API direta
- Gmail Draft Reply Generator — gera rascunhos de resposta com GPT
- Phishing Detection with ChatGPT — detecta emails suspeitos + screenshot
- Human-in-the-Loop Email Response — IMAP → AI resume → draft para revisão antes de enviar
- Outlook AI Email Categorizer — move para pastas por categoria via AI
- Outlook AI Assistant with Airtable Rules — regras do Airtable + Monday.com
- FT.com Financial News to Outlook — extrai notícias financeiras → entrega diária
**Padrões:** gmailTrigger + AI classify → label/move; IMAP trigger; human approval antes de enviar

---

### 💬 TELEGRAM (18 templates)
Pasta: `/Telegram/`
- Advanced Telegram AI Chatbot (LangChain + OpenAI) — bot conversacional completo
- Voice-to-Text Translation Bot (55 idiomas) — áudio → transcrição → tradução
- PDF Chat Bot — upload de PDF + perguntas sobre o documento
- Image Analysis Bot — análise de imagens via Vision
- Spotify Integration Bot — controle do Spotify via Telegram
- AI Support Bot — atendimento ao cliente automatizado
- AI Marketing Bot — geração de conteúdo marketing
- Content Moderation Bot — moderação de conteúdo com IA
**Padrões:** telegramTrigger → switch por tipo → processamento → telegram send

---

### 📱 WHATSAPP (4 templates)
Pasta: `/WhatsApp/`
- Automate Sales Meeting Prep with AI & APIFY → WhatsApp
- Building Your First WhatsApp Chatbot — guia básico de chatbot
- Complete Business WhatsApp AI-Powered RAG Chatbot (OpenAI) — RAG completo para negócios
- Respond to WhatsApp Messages with AI Like a Pro — respostas profissionais com IA
**Padrões:** whatsAppTrigger → AI agent → whatsApp send; RAG com vector store

---

### 📊 AIRTABLE (5 templates)
Pasta: `/Airtable/`
- AI Agent for Project Management and Meetings with Airtable + Fireflies
- AI Agent to Chat with Airtable and Analyze Data
- Get Airtable Data via AI and Obsidian Notes
- Handling Job Application Submissions with AI and n8n Forms
- vAssistant for HubSpot Chat using OpenAI and Airtable
**Padrões:** airtable como banco de dados para regras de negócio + AI agent

---

### 📁 GOOGLE DRIVE & SHEETS
Pasta: `/Google_Drive_and_Google_Sheets/`
- Múltiplos templates de sincronização Drive ↔ Sheets
- AI-powered document processing com Google Docs
- Automated reporting para Google Sheets
**Padrões:** googleDriveTrigger → processar → googleSheets append/update

---

### 📝 NOTION
Pasta: `/Notion/`
- AI content creation pipeline → Notion
- Database sync workflows
- Meeting notes automation → Notion
**Padrões:** webhookTrigger → AI generate → notion create page/block

---

### 💬 SLACK
Pasta: `/Slack/`
- AI Slack Bot — responde perguntas no Slack
- Incident management workflows
- Human approval workflows via Slack
**Padrões:** slackTrigger → AI process → slack postMessage

---

### 🎮 DISCORD
Pasta: `/Discord/`
- AI Discord Bot — categoriza mensagens (success/urgent/ticket) → roteamento por departamento
- Calvin and Hobbes Daily Comics → Discord (com tradução)
- Community management automation
**Padrões:** discordTrigger → switch por categoria → discord send para canal específico

---

### 🗄️ DATABASE & STORAGE
Pasta: `/Database_and_Storage/`
- Vector DB workflows (Pinecone, Qdrant, Supabase, Elasticsearch)
- PostgreSQL / SQLite / MongoDB automation
- RAG pipeline templates
- Anomaly detection com vector DB + KNN classification
- Big data analysis com AI agents
**Padrões:** trigger → processar → vectorStore insert/retrieve; SQL queries com AI

---

### 🤖 AI AGENTS (categoria central)
Workflows de AI Agents espalhados por todas as pastas:
- Deep Research Agent (n8n + Apify + OpenAI) — pesquisa web autônoma
- Self-hosted AI Research Agent — pesquisa profunda sem APIs externas
- RAG Chatbot com múltiplos vector DBs
- Multi-modal agents (texto + áudio + imagem + documento)
- Perplexity AI integration para queries avançadas
- Web scraping inteligente com análise de negócio
**Padrões:** agent + tools + memory + vector store; sub-agents como tools

---

### 🌐 SOCIAL MEDIA (10 templates)
Pasta: `/Social_Media/`
- Instagram content creation via AI (trend analysis + image generation)
- Twitter/X dynamic profile banner automation
- LinkedIn content automation
- YouTube content workflows
- Reddit monitoring
- Manychat + OpenAI para Instagram DM automation
- Social media scheduling
**Padrões:** schedule → AI generate content → post via API

---

### 🔧 DEVOPS
Pasta: `/devops/`
- GitHub webhook automation
- CI/CD pipeline notifications
- Server monitoring alerts
- Docker/Linux automation
- Visual regression testing (Apify + AI Vision)
**Padrões:** webhookTrigger (GitHub) → process → notify (Slack/Telegram)

---

### 📄 DOCUMENT PROCESSING
Distribuído por várias pastas:
- Invoice data extraction (LlamaParse + OpenAI structured output)
- PDF text extraction com Vertex AI (Gemini)
- License plate OCR via Vision LLM + n8n Form
- PDF → CSV converter
- Excel/Spreadsheet reconciliation (OpenAI)
- Trustpilot review scraping + sentiment analysis (DeepSeek + OpenAI)
**Padrões:** formTrigger/upload → extractFromFile → AI process → structured output

---

### 💼 BUSINESS & CRM
Distribuído por várias pastas:
- Lead qualification with AI
- HubSpot integration workflows
- Pipedrive AI reply categorizer
- Job application processing
- Sales meeting prep automation
- HR workflows
**Padrões:** CRM trigger → AI qualify/categorize → update CRM + notify

---

### 📰 CONTENT & WORDPRESS
- WordPress AI post writer (keywords → article)
- Content repurposing workflows
- Perplexity research → HTML content
- Podcast episode summarizer (+ Wikipedia enrichment)
**Padrões:** schedule/webhook → AI write → publish via API

---

### 🎵 MISC & NICHE
- Spotify playlist archiver (monthly tracks → playlists)
- Obsidian notes → audio podcast feed
- Siri-powered AI agent (Apple Shortcuts)
- UTM links + QR codes + Google Analytics reports
- Todoist AI task organizer
- Zoom meetings → summary + ClickUp tasks + follow-up scheduling
- LINE assistant (Google Calendar + Gmail)
- Hacker News job listings scraper
- Recipe recommendations (Qdrant + Mistral AI)
- Printify product title/description optimizer
- SQL → chart visualizations (OpenAI + Quickchart.io)
**Padrões:** schedule → scrape → AI process → deliver

---

## ARQUIVO ESPECIAL: ALL_unique_nodes.txt
O repositório contém um arquivo `ALL_unique_nodes.txt` com **todos os nodes únicos** usados
em todos os 280+ templates. Isso é uma referência definitiva de quais nodes existem no n8n.

Nodes mais comuns identificados no repositório (além dos básicos):
- n8n-nodes-base.gmail / gmailTrigger
- n8n-nodes-base.discord / discordTrigger  
- n8n-nodes-base.notion
- n8n-nodes-base.airtable
- n8n-nodes-base.hubspot
- n8n-nodes-base.pipedrive
- n8n-nodes-base.todoist
- n8n-nodes-base.spotify
- n8n-nodes-base.wordpress
- @n8n/n8n-nodes-langchain.openAi (vision, audio, text)
- @n8n/n8n-nodes-langchain.vectorStoreQdrant
- @n8n/n8n-nodes-langchain.vectorStoreSupabase
- @n8n/n8n-nodes-langchain.lmChatAnthropic (Claude)
- @n8n/n8n-nodes-langchain.lmChatMistralCloud
- @n8n/n8n-nodes-langchain.lmChatDeepSeek
- n8n-nodes-base.apify (web scraping)
- n8n-nodes-base.llmChain (deprecated → usar chainLlm)

---

## PADRÕES IDENTIFICADOS NO REPOSITÓRIO

### Padrão "Form → AI → Output"
formTrigger (coleta dados/arquivo) → httpRequest ou extract → AI agent → resposta/output
Usado em: processamento de invoices, análise de landing pages, licença de placa

### Padrão "Schedule → Scrape → AI → Deliver"
scheduleTrigger → httpRequest (scraping) → code (parse) → AI analyze → telegram/slack/email
Usado em: monitoramento de notícias, análise de reviews, relatórios diários

### Padrão "Trigger → Classify → Route"
qualquerTrigger → AI classify (categoria) → switch → ação específica por categoria
Usado em: Discord bot por departamento, Gmail por tipo, Outlook por assunto

### Padrão "RAG Completo"
ingestion: googleDrive/notion trigger → chunk → embed → vectorStore
retrieval: chatTrigger → agent + vectorStore tool + memory → resposta
Usado em: WhatsApp RAG, Slack bot, knowledge base

### Padrão "Human-in-the-Loop"  
AI gera → Slack/email para aprovação → wait webhook → continuar se aprovado
Usado em: email drafts, content publishing, relatórios para clientes

### Padrão "Multi-Platform Publish"
AI gera conteúdo → em paralelo para Instagram + Twitter + LinkedIn + etc
Usado em: content automation, social media management

---

## INTEGRAÇÕES COBERTAS (lista completa)
Plataformas: Gmail, Outlook, IMAP, Telegram, WhatsApp, Discord, Slack, Notion, Airtable,
Google Drive, Google Sheets, Google Docs, HubSpot, Pipedrive, Monday.com, ClickUp, Todoist,
Asana, Jira, WordPress, Instagram, Twitter/X, LinkedIn, YouTube, Reddit, Pinterest, Spotify,
Zoom, Line, Apple Shortcuts, Obsidian, Printify, Apify, Quickchart.io

AI/ML: OpenAI GPT-4/4o/4.1, Claude (Anthropic), Google Gemini/Vertex AI, DeepSeek R1,
Mistral AI, LangChain, Perplexity AI, Hugging Face, LlamaParse, NeurochainAI

Vector DBs: Pinecone, Qdrant, Supabase (pgvector), Elasticsearch, MongoDB Atlas

Databases: PostgreSQL, MySQL, SQLite, MongoDB, Airtable, NocoDB, Baserow

DevOps: GitHub, Docker, Linux servers

Outros: Apify (scraping), PandaDoc, Instantly AI, Exa AI, Blotato, NanoBanana
