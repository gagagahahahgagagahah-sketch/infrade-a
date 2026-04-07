const { PlaywrightCrawler, log } = require('crawlee');
const fetch = require('node-fetch');

log.setLevel(log.LEVELS.INFO);

// --- CONFIGURAÇÕES DA VARREDURA GLOBAL (TUDO DO RAMO) ---

// URLs de pesquisa agregada por PALAVRAS-CHAVE. Ele varre todos os anúncios do Brasil sobre o tema, não importando a agência.
const BUSCAS_GLOBAIS = [
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=apartamento%20lan%C3%A7amento&search_type=keyword_unordered', 
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=apartamento%20decorado&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=imobiliaria&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=casa%20em%20condominio&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=imovel%20na%20planta&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=minha%20casa%20minha%20vida&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=loteamento&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=terreno%20em%20condominio&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=corretor%20de%20imoveis&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=lan%C3%A7amento%20imobiliario&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=investimento%20imobiliario&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=apartamento%20studio&search_type=keyword_unordered',
    'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=cobertura%20duplex&search_type=keyword_unordered'
];

// O Webhook de PRODUÇÃO do N8N onde os anúncios extraídos baterão
const N8N_WEBHOOK_URL = 'https://n8n.flowdexai.com.br/webhook/ads-spy';
const COMPANY_ID = 'cmnf3dmpu0000g67e2p09cyks'; // A Root Company do SaaS

// ------------------------------------------

const crawler = new PlaywrightCrawler({
    requestHandlerTimeoutSecs: 300, // Dá 5 minutos para o robô extrair 400+ anúncios sem a página fechar
    maxRequestsPerCrawl: 50,
    launchContext: {
        launchOptions: {
            args: [
                '--disable-blink-features=AutomationControlled',
                '--no-sandbox',
                '--disable-setuid-sandbox'
            ],
        }
    },
    browserPoolOptions: {
        useFingerprints: true
    },
    // Meta (Facebook) solta códigos HTTP 403 falsos só para assustar os robôs. Nós ignoraremos e olharemos o conteúdo.
    sessionPoolOptions: {
        blockedStatusCodes: [401, 429] // Retiramos o 403 da lista de pânico
    },
    autoscaledPoolOptions: {
        desiredConcurrency: 1,
        maxConcurrency: 1
    },
    async requestHandler({ page, request, log }) {
        log.info(`🕵️ Varrendo: ${request.url}`);

        // Bloqueia imagens, vídeos e fontes pra não afogar a memória da t3.micro
        await page.route('**/*', (route) => {
            const type = route.request().resourceType();
            if (['image', 'media', 'font', 'stylesheet'].includes(type)) {
                route.abort();
            } else {
                route.continue();
            }
        });

        // Espera de estabilização agressiva devido aos iframes massivos do React da Meta Ads
        await page.waitForTimeout(5000);

        // Simulador de Scroll humano para forçar carregamento das imagens e de mais cards
        log.info('Rolando a página para carregar anúncios ocultos...');
        for (let i = 0; i < 3; i++) {
            await page.mouse.wheel(0, 3000);
            await page.waitForTimeout(2000);
        }

        // Tentar pegar o nome da marca na header
        const brand = await page.locator('div.q52yl3lc div.rp0wzhl').first().innerText().catch(() => 'Marca Dinâmica');

        // Selecionadores de card nativos do FB (podem variar dependendo da DOM)
        const adElements = await page.locator('div._7jvw, div[class*="xh8yej3"], div[class*="x1yztbdb"], div:has(> div > a[target="_blank"])').all();
        
        log.info(`Encontrados ${adElements.length} alertas potenciais. Formatando...`);

        // Sistema de Diagnóstico - Seachar se caiu em Captcha ou Tela de Login Bloqueada
        if (adElements.length === 0) {
            const corpo = await page.innerText('body').catch(() => 'Conteúdo Inacessível');
            log.warning(`O Facebook devolveu uma tela sem os anúncios. Título da página: ${await page.title()}`);
            log.warning(`Primeiras palavras que ele viu: ${corpo.substring(0, 150).replace(/\n/g, ' ')}...`);
        }

        // Limite para os primeiros 30 anúncios para não torrar a CPU nem estourar o tempo na t3.micro
        const processedElements = adElements.slice(0, 30);
        for (const ad of processedElements) {
            try {
                // Tenta puxar o texto bruto do anúncio inteiro (mais seguro que buscar classes específicas)
                const copyText = await ad.innerText().catch(() => '');
                // Tenta decifrar se é imagem ou vídeo
                const hasVideo = await ad.locator('video').count() > 0;
                
                // Formatação dos Dados idêntica ao que construímos no normalizador do Payload no N8N (Workflow 07)
                const payload = {
                    brand: brand || 'Concorrente Automático',
                    copy: copyText.substring(0, 1500) || '[Anúncio sem texto]',
                    type: hasVideo ? 'VIDEO' : 'IMAGEM',
                    daysActive: 1, // Dado padrão para novas capturas passivas
                    platform: request.url.includes('instagram') ? 'INSTAGRAM' : 'META_ADS',
                    companyId: COMPANY_ID,
                    urlReferencia: request.url
                };

                // Enviando carga ao Orquestrador
                if (payload.copy !== '') {
                    log.info(`🚀 Arremessando Payload para Orquestrador N8N... [${payload.type}]`);
                    
                    try {
                        const response = await fetch(N8N_WEBHOOK_URL, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                        });
                        
                        if(!response.ok) {
                            log.error(`N8N Recusou o payload. Status: ${response.status}`);
                        }
                    } catch (netErr) {
                         log.error('Sem conexão com o N8N local(Webhook inativo ou porta 5678 bloqueada)');
                    }
                }
            } catch (adError) {
                log.warning(`Uma malha de anúncio se corrompeu, saltando... Motivo: ${adError.message}`);
            }
        }
    },
    failedRequestHandler({ request, log }) {
        log.error(`O varredor tropeçou gravemente em: ${request.url}`);
    },
});

async function main() {
    log.info('--- 🌐 INICIANDO PROTOCOLO CRAWLEE (OLHEIRO A.I) ---');
    await crawler.run(BUSCAS_GLOBAIS);
    log.info('--- ✅ VARREDURA CONCLUIDA ---');
}

main();
