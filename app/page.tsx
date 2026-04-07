export default function Home() {
  return (
    <main style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <h1>SOLVEX IMOB API</h1>
      <p>SaaS multi-tenant de IA para imobiliárias brasileiras</p>
      <p>Status: <span style={{ color: 'green' }}>Online</span></p>
      <h2>Endpoints disponíveis:</h2>
      <ul>
        <li>/api/health - Health check</li>
        <li>/api/auth/login - Autenticação</li>
        <li>/api/auth/refresh - Renovar token</li>
        <li>/api/leads - CRUD de leads</li>
        <li>/api/pipeline - Pipeline de vendas</li>
        <li>/api/properties - CRUD de imóveis</li>
        <li>/api/dashboard - Dashboard com métricas</li>
        <li>/api/ieci - Score I.E.C.I.</li>
        <li>/api/forecast/vgv - Forecast de VGV</li>
        <li>/api/ai-agent/skills - Skills do agente IA</li>
        <li>/api/ads/generate - Gerar campanhas</li>
        <li>/api/integrations - Integrações</li>
        <li>/api/admin/companies - Administração</li>
        <li>/api/webhooks/whatsapp/[companyId] - Webhook WhatsApp</li>
        <li>/api/webhooks/instagram/[companyId] - Webhook Instagram</li>
      </ul>
    </main>
  );
}
