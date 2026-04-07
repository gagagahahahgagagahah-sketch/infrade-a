import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Check, Copy, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

const STEPS = ['Briefing', 'Gerando', 'Resultado'];
const LOADING_TEXTS = [
  'Analisando o imóvel...',
  'Criando copies A/B/C...',
  'Montando estrutura de campanha...',
  'Gerando hooks para vídeo...',
  'Calculando métricas alvo...',
];
const TABS = ['📋 Proposta de Valor', '✏️ Copies A/B/C', '🎣 Hooks', '📊 Estrutura', '🎨 Brief Criativo', '⚙️ Config Técnica', '🎯 Métricas Alvo'];

const REGIOES = [
  'São Paulo - Capital', 'São Paulo - Interior', 'Rio de Janeiro', 'Belo Horizonte',
  'Curitiba', 'Florianópolis', 'Porto Alegre', 'Brasília', 'Salvador', 'Recife',
  'Fortaleza', 'Goiânia', 'Campinas', 'Santos', 'Ribeirão Preto', 'Outra',
];

export default function AdGeneratorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [properties, setProperties] = useState<any[]>([]);
  const [form, setForm] = useState({
    propertyId: searchParams.get('propertyId') || '',
    regiao: '',
    objetivo: 'LEADS',
  });
  const [result, setResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [loadingText, setLoadingText] = useState(0);

  useEffect(() => {
    api.get<any>('/api/properties').then((r) => setProperties(r.properties || r.data || r)).catch(() => {});
  }, []);

  useEffect(() => {
    if (step !== 1) return;
    const t = setInterval(() => setLoadingText((i) => (i + 1) % LOADING_TEXTS.length), 2500);
    return () => clearInterval(t);
  }, [step]);

  const generate = async () => {
    setStep(1);
    try {
      const res = await api.post<any>('/api/ads/generate', form);
      setResult(res);
      setStep(2);
    } catch {
      toast.error('Erro ao gerar anúncio');
      setStep(0);
    }
  };

  const copyContent = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado!');
  };

  const getTabContent = () => {
    if (!result) return '';
    const fields = [result.propostaValor, result.copies, result.hooks, result.estruturaCampanha, result.briefCriativo, result.configTecnica, result.metricasAlvo];
    const content = fields[activeTab];
    return typeof content === 'string' ? content : JSON.stringify(content, null, 2);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold">Gerador de Anúncios IA</h1>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i <= step ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`text-xs ${i <= step ? 'text-foreground' : 'text-muted-foreground'}`}>{s}</span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-border" />}
          </div>
        ))}
      </div>

      {/* Step 0: Briefing simplificado */}
      {step === 0 && (
        <div className="solvex-card p-6 space-y-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Imóvel</label>
            <select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="solvex-input w-full bg-[#1A1C29]">
              <option value="" className="bg-[#1A1C29] text-white">Selecione o imóvel</option>
              {Array.isArray(properties) && properties.map((p: any) => <option key={p.id} value={p.id} className="bg-[#1A1C29] text-white">{p.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Região</label>
            <select value={form.regiao} onChange={(e) => setForm({ ...form, regiao: e.target.value })} className="solvex-input w-full bg-[#1A1C29]">
              <option value="" className="bg-[#1A1C29] text-white">Selecione a região</option>
              {REGIOES.map((r) => <option key={r} value={r} className="bg-[#1A1C29] text-white">{r}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Objetivo</label>
            <select value={form.objetivo} onChange={(e) => setForm({ ...form, objetivo: e.target.value })} className="solvex-input w-full bg-[#1A1C29]">
              <option value="LEADS" className="bg-[#1A1C29] text-white">Geração de Leads</option>
              <option value="MENSAGENS_WHATSAPP" className="bg-[#1A1C29] text-white">Mensagens WhatsApp</option>
              <option value="VISITAS" className="bg-[#1A1C29] text-white">Visitas ao Imóvel</option>
              <option value="BRAND_AWARENESS" className="bg-[#1A1C29] text-white">Brand Awareness</option>
            </select>
          </div>

          <button onClick={generate} disabled={!form.propertyId || !form.regiao} className="solvex-btn-primary w-full">
            Gerar Anúncio com IA
          </button>
        </div>
      )}

      {/* Step 1: Loading */}
      {step === 1 && (
        <div className="solvex-card p-12 flex flex-col items-center gap-6">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
            <div className="absolute inset-0 rounded-full border-2 border-primary/10 border-b-primary animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
          </div>
          <p className="text-sm text-muted-foreground animate-pulse">{LOADING_TEXTS[loadingText]}</p>
        </div>
      )}

      {/* Step 2: Result */}
      {step === 2 && result && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            {TABS.map((tab, i) => (
              <button key={tab} onClick={() => setActiveTab(i)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all ${activeTab === i ? 'solvex-btn-primary' : 'solvex-input'}`}>
                {tab}
              </button>
            ))}
          </div>
          <div className="solvex-card p-6 relative">
            <button onClick={() => copyContent(getTabContent())} className="absolute top-4 right-4 text-primary hover:text-primary/80">
              <Copy className="h-4 w-4" />
            </button>
            <pre className="text-sm whitespace-pre-wrap font-mono text-muted-foreground">{getTabContent()}</pre>
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setStep(0); setResult(null); }} className="solvex-btn-primary">Gerar Novo</button>
          </div>
        </div>
      )}
    </div>
  );
}
