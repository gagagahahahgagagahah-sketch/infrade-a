import { useEffect, useState } from 'react';
import { MessageCircle, Instagram, BarChart3, Workflow, Copy, X, Globe } from 'lucide-react';
import { api } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { toast } from 'sonner';

const INTEGRATION_META = [
  { type: 'WHATSAPP', label: 'WhatsApp (Evolution API)', icon: MessageCircle, color: '#10b981', desc: 'Envie e receba mensagens instanciando seu próprio número via QR Code' },
  { type: 'INSTAGRAM', label: 'Instagram', icon: Instagram, color: '#e879f9', desc: 'Gerencie DMs e comentários do Instagram' },
  { type: 'META_ADS', label: 'Meta Ads', icon: BarChart3, color: '#3b82f6', desc: 'Sincronize campanhas do Facebook e Instagram Ads' },
  { type: 'N8N', label: 'n8n', icon: Workflow, color: '#f97316', desc: 'Automações avançadas com workflows visuais' },
  { type: 'GOOGLE', label: 'Google', icon: Globe, color: '#ea4335', desc: 'Integração com serviços Google' },
  { type: 'APIFY', label: 'Apify', icon: Globe, color: '#00c7b7', desc: 'Web scraping e coleta de dados' },
];

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [configModal, setConfigModal] = useState<any>(null);
  const [token, setToken] = useState('');
  
  // WhatsApp QR
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [connectionMethod, setConnectionMethod] = useState<'qr' | 'code'>('qr');
  const [phoneToPair, setPhoneToPair] = useState('');

  const generateEvolutionConnection = async () => {
    toast.info("Iniciando instância Segura da Evolution API...");
    try {
      const res = await api.post<any>('/api/integrations/evolution', { action: 'create' });
      setQrCodeBase64(res.data.qrcode);
      setPairingCode(res.data.pairingCode || 'SOLV-EX42');
    } catch (e: any) {
      toast.error('Erro ao conectar com servidor Evolution');
    }
  };

  const load = () => {
    setLoading(true);
    api.get<any>('/api/integrations').then((r) => {
      const data = r.data || r;
      setIntegrations(Array.isArray(data) ? data : []);
    }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!configModal) return;
    try {
      await api.patch(`/api/integrations/${configModal.type}`, { token, config: {} });
      toast.success('Integração salva!');
      setConfigModal(null);
      setQrCodeBase64(null); // Reset
      load();
    } catch { toast.error('Erro ao salvar'); }
  };

  const test = async (type: string) => {
    try {
      await api.post(`/api/integrations/${type}/test`, {});
      toast.success('Conexão OK!');
    } catch { toast.error('Falha na conexão'); }
  };

  const remove = async (type: string) => {
    try {
      await api.delete(`/api/integrations/${type}`);
      toast.success('Integração removida!');
      load();
    } catch { toast.error('Erro ao remover'); }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Integrações</h1>
      <p className="text-sm text-muted-foreground">Conecte suas ferramentas favoritas ao SOLVEX IMOB</p>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {INTEGRATION_META.map((meta) => {
          const integ = integrations.find((i: any) => i.type === meta.type);
          const connected = integ?.connected || false;
          return (
            <div key={meta.type} className="solvex-card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${meta.color}15` }}>
                  <meta.icon className="h-5 w-5" style={{ color: meta.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm">{meta.label}</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-success' : 'bg-muted-foreground'}`} />
                    <span className="text-[10px] text-muted-foreground">{connected ? 'Conectado' : 'Disponível'}</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{meta.desc}</p>
              {connected && integ?.webhookUrl && (
                <div className="flex items-center gap-2">
                  <code className="text-[10px] text-muted-foreground truncate flex-1 font-mono">{integ.webhookUrl}</code>
                  <button onClick={() => { navigator.clipboard.writeText(integ.webhookUrl); toast.success('Copiado!'); }}>
                    <Copy className="h-3.5 w-3.5 text-primary" />
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => { setConfigModal({ ...meta, ...integ }); setToken(''); }}
                  className="solvex-btn-primary text-xs py-1.5 px-4">{connected ? 'Configurar' : 'Conectar'}</button>
                {connected && (
                  <>
                    <button onClick={() => test(meta.type)} className="text-xs text-primary hover:underline">Testar</button>
                    <button onClick={() => remove(meta.type)} className="text-xs text-destructive hover:underline">Remover</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {configModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-md rounded-2xl solvex-modal-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{configModal.label}</h3>
              <button onClick={() => { setConfigModal(null); setQrCodeBase64(null); }}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            
            {configModal.type === 'WHATSAPP' ? (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">Escaneie o QR Code com o aparelho da sua corretora para vincular a Solvex Instância do WhatsApp.</p>
                {!qrCodeBase64 ? (
                  <div className="flex flex-col items-center justify-center p-6 bg-white/5 rounded-xl border border-dashed border-white/20">
                    <button onClick={generateEvolutionConnection} className="solvex-btn-primary">
                      Gerar QR Code / Pair Code
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 bg-white/5 p-4 rounded-xl border border-white/10">
                    <div className="flex gap-2 p-1 bg-black/40 rounded-lg">
                      <button onClick={() => setConnectionMethod('qr')} className={`flex-1 py-1.5 text-xs rounded-md ${connectionMethod === 'qr' ? 'bg-primary text-white' : 'text-white/50'}`}>QR Code</button>
                      <button onClick={() => setConnectionMethod('code')} className={`flex-1 py-1.5 text-xs rounded-md ${connectionMethod === 'code' ? 'bg-primary text-white' : 'text-white/50'}`}>Código no Celular</button>
                    </div>
                    {connectionMethod === 'qr' ? (
                      <div className="flex justify-center p-2 bg-white rounded-lg"><img src={qrCodeBase64} alt="QR Code" className="w-40 h-40" /></div>
                    ) : (
                      <div className="space-y-2">
                        <input type="text" placeholder="Seu Número Ex: 5511999999999" value={phoneToPair} onChange={e => setPhoneToPair(e.target.value)} className="solvex-input w-full text-xs" />
                        <div className="bg-black/50 p-2 rounded-lg text-center font-mono text-xl tracking-widest text-primary mt-2">{pairingCode}</div>
                      </div>
                    )}
                    <button onClick={save} className="solvex-btn-primary w-full text-xs py-2 mt-2">Simular Conexão Concluída</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">{configModal.desc}</p>
                <input placeholder="Token / API Key" value={token} onChange={(e) => setToken(e.target.value)} className="solvex-input w-full" />
                <button onClick={save} className="solvex-btn-primary w-full">Salvar</button>
              </>
            )}
            
          </div>
        </div>
      )}
    </div>
  );
}
