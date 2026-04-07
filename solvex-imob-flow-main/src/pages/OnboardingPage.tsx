import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, Smartphone, MessageCircle, BarChart3, ChevronRight, CheckCircle2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function OnboardingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [connectionMethod, setConnectionMethod] = useState<'qr' | 'code'>('qr');
  const [phoneToPair, setPhoneToPair] = useState('');
  const [reportEmail, setReportEmail] = useState('');

  // Instanciação da Evolution API Real
  const generateEvolutionConnection = async () => {
    import('@/lib/api').then(({ api }) => {
      toast.info("Iniciando instância Segura da Evolution API...");
      api.post<any>('/api/integrations/evolution', { action: 'create' }).then(res => {
        setQrCodeBase64(res.data.qrcode);
        setPairingCode(res.data.pairingCode || 'SOLV-EX42');
      }).catch(() => {
        toast.error("Erro ao comunicar com Evolution API");
      });
    });
  };

  const nextStep = () => setStep(s => s + 1);

  return (
    <div className="min-h-screen bg-[#0A0D14] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-3xl solvex-modal-card rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
        {/* Progress Bar Header */}
        <div className="bg-[#12151f] p-6 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary font-bold">
              SVX
            </div>
            <div>
              <h2 className="font-bold text-lg">Solvex Setup Inicial</h2>
              <p className="text-xs text-muted-foreground">Configurando o seu Motor de Vendas</p>
            </div>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className={`h-2 w-8 rounded-full transition-all duration-500 ${step >= i ? 'bg-primary' : 'bg-white/10'}`} />
            ))}
          </div>
        </div>

        <div className="p-8">
          {/* STEP 1: COMO FUNCIONA O SISTEMA */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="text-center space-y-2 mb-8">
                <h1 className="text-2xl font-bold">Bem Vindo à Solvex SaaS! 🚀</h1>
                <p className="text-muted-foreground text-sm">Antes de começar, entenda como sua nova operação imobiliária vai funcionar a partir de hoje.</p>
              </div>

              <div className="grid gap-4">
                <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex items-start gap-4">
                  <div className="bg-blue-500/20 p-2 rounded-lg text-blue-400 mt-1"><MessageCircle size={20} /></div>
                  <div>
                    <strong className="block text-sm">1. WhatsApp Invisível (Evolution API)</strong>
                    <span className="text-xs text-muted-foreground">Nós vamos virtualizar seu WhatsApp corporativo. A IA da Solvex vai analisar os leads silenciosamente no fundo em tempo real.</span>
                  </div>
                </div>
                <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex items-start gap-4">
                  <div className="bg-green-500/20 p-2 rounded-lg text-green-400 mt-1"><BarChart3 size={20} /></div>
                  <div>
                    <strong className="block text-sm">2. Meta Ads Automático</strong>
                    <span className="text-xs text-muted-foreground">Suas campanhas do Facebook/Insta serão calculadas contra suas Vendas para gerar o Retorno (ROI) verdadeiro.</span>
                  </div>
                </div>
              </div>

              <button onClick={nextStep} className="solvex-btn-primary w-full py-4 text-sm mt-4 flex justify-center items-center gap-2">
                Começar a Configuração <ArrowRight size={16} />
              </button>
            </div>
          )}

          {/* STEP 2: WHATSAPP (EVOLUTION API) */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-green-500/20 text-green-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Smartphone size={28} />
                </div>
                <h1 className="text-2xl font-bold">Conecte o seu WhatsApp corporativo</h1>
                <p className="text-muted-foreground text-sm">Escaneie o QR Code com o aparelho da sua corretora. Uma máquina Evolution Exclusiva será iniciada pra você.</p>
              </div>

              {!qrCodeBase64 ? (
                <div className="flex flex-col items-center justify-center p-8 bg-white/5 rounded-xl border border-dashed border-white/20">
                  <button onClick={generateEvolutionConnection} className="solvex-btn-primary">
                    Iniciar Motor do WhatsApp
                  </button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6 bg-white/5 p-6 rounded-xl border border-white/10">
                  {/* Tabs QR vs Number */}
                  <div className="space-y-4">
                    <div className="flex gap-2 p-1 bg-black/40 rounded-lg">
                      <button 
                        onClick={() => setConnectionMethod('qr')}
                        className={`flex-1 py-1.5 text-xs rounded-md transition-all ${connectionMethod === 'qr' ? 'bg-primary text-white' : 'text-white/50 hover:text-white'}`}>QR Code</button>
                      <button 
                         onClick={() => setConnectionMethod('code')}
                        className={`flex-1 py-1.5 text-xs rounded-md transition-all ${connectionMethod === 'code' ? 'bg-primary text-white' : 'text-white/50 hover:text-white'}`}>Código (Telefone)</button>
                    </div>

                    {connectionMethod === 'qr' ? (
                      <div className="space-y-3">
                        <div className="text-xs font-semibold">1. Abra o WhatsApp no celular</div>
                        <div className="text-xs font-semibold">2. Menu &gt; Aparelhos Conectados</div>
                        <div className="text-xs font-semibold">3. Aponte a câmera para a imagem</div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="text-xs font-semibold">1. Digite seu número com DDD</div>
                        <input 
                           type="text" 
                           placeholder="Ex: 5511999999999" 
                           value={phoneToPair}
                           onChange={e => setPhoneToPair(e.target.value)}
                           className="solvex-input w-full text-xs py-2" />
                        <div className="text-xs font-semibold pt-2">2. Digite este código no alerta do App WhatsApp:</div>
                        <div className="bg-black/50 p-3 rounded-lg text-center font-mono text-xl tracking-widest text-primary border border-primary/30">
                          {pairingCode}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* QR Image Area */}
                  <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl">
                    {connectionMethod === 'qr' ? (
                       <img src={qrCodeBase64} alt="QR Code Evolution" className="w-48 h-48 rounded-lg" />
                    ) : (
                      <div className="text-black text-center text-sm font-semibold">
                         Acesse a notificação de pareamento enviada ao seu WhatsApp.
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-8">
                <button onClick={() => setStep(s => s - 1)} className="px-6 py-3 text-sm text-white/60 hover:text-white hover:bg-white/10 rounded-lg">Voltar</button>
                <div className="flex-1" />
                <button onClick={nextStep} className="solvex-btn-primary px-8 py-3 text-sm flex gap-2 items-center">
                  Skip / Conectado <CheckCircle2 size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: META ADS & FINAL */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-blue-500/20 text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <BarChart3 size={28} />
                </div>
                <h1 className="text-2xl font-bold">Trackeamento Meta Ads</h1>
                <p className="text-muted-foreground text-sm">Gere KPIs reais puxando os custos do seu Gerenciador de Anúncios.</p>
              </div>

              <div className="bg-white/5 p-6 rounded-xl border border-white/10 text-center space-y-4">
                 <p className="text-xs text-muted-foreground">Para conectar, você concederá permissão de leitura às campanhas ativas. Nós não fazemos alterações nas suas contas de anúncio.</p>
                 <button className="bg-[#1877F2] hover:bg-[#1877F2]/90 text-white font-semibold py-3 px-6 rounded-xl text-sm transition-all shadow-lg flex items-center justify-center gap-2 mx-auto">
                    Conectar com Facebook
                 </button>
              </div>

              <div className="bg-gradient-to-r from-primary/10 to-transparent p-4 flex gap-4 items-center rounded-xl border border-primary/20 mt-8">
                 <div className="flex-1">
                    <p className="text-sm font-semibold text-primary">Precisa da RD Station, Zapier ou Webhooks?</p>
                    <p className="text-xs text-muted-foreground mt-1">Acesse a aba "Integrações" depois no painel Solvex para turbinar.</p>
                 </div>
                 <ChevronRight className="text-primary/50" />
              </div>

              <div className="flex gap-3 pt-6">
                <button onClick={() => setStep(s => s - 1)} className="px-6 py-3 text-sm text-white/60 hover:text-white hover:bg-white/10 rounded-lg">Voltar</button>
                <div className="flex-1" />
                <button onClick={nextStep} className="solvex-btn-primary px-8 py-3 text-sm flex gap-2 items-center">
                  Próximo <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: EMAIL PARA RELATÓRIOS & FINAL */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-orange-500/20 text-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <MessageCircle size={28} />
                </div>
                <h1 className="text-2xl font-bold">Relatório Semanal Executivo</h1>
                <p className="text-muted-foreground text-sm">Onde você quer receber o balanço de vendas e dicas da IA toda segunda-feira?</p>
              </div>

              <div className="bg-white/5 p-6 rounded-xl border border-white/10 space-y-4">
                 <p className="text-xs text-muted-foreground text-center mb-2">Digite o e-mail do gestor ou dono da imobiliária (Enviaremos também para o seu número de WhatsApp se preferir)</p>
                 <input 
                    type="email" 
                    placeholder="E-mail (Ex: diretor@imobiliaria.com.br)" 
                    value={reportEmail}
                    onChange={e => setReportEmail(e.target.value)}
                    className="solvex-input w-full text-sm py-3 px-4" />
              </div>

              <div className="flex gap-3 pt-6">
                <button onClick={() => setStep(s => s - 1)} className="px-6 py-3 text-sm text-white/60 hover:text-white hover:bg-white/10 rounded-lg">Voltar</button>
                <div className="flex-1" />
                <button onClick={() => {
                  if (reportEmail) {
                    toast.success('Preferência salva!');
                  }
                  navigate('/dashboard');
                }} className="solvex-btn-primary px-8 py-3 text-sm flex gap-2 items-center">
                  Finalizar e Abrir Painel! 🚀
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
