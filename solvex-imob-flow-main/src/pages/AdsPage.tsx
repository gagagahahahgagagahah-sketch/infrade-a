import { useEffect, useState } from 'react';
import { BarChart3, Eye, TrendingUp, Target, X, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import { fmtBRL } from '@/lib/format';

export default function AdsPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null);

  const load = () => {
    setLoading(true);
    api.get<any>('/api/ads/generated').then((r) => setCampaigns(r.ads || r.data || r || [])).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const approve = async (id: string) => {
    try {
      await api.post(`/api/ads/generated/${id}/approve`, {});
      load();
    } catch { /* erro silencioso */ }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RASCUNHO': return '#f59e0b';
      case 'APROVADO': return '#3b82f6';
      case 'PUBLICADO': return '#10b981';
      default: return '#64748b';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'RASCUNHO': return 'Rascunho';
      case 'APROVADO': return 'Aprovado';
      case 'PUBLICADO': return 'Publicado';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Análises de Campanha</h1>
          <p className="text-sm text-muted-foreground mt-1">Campanhas geradas pela IA e métricas de performance</p>
        </div>
      </div>

      {campaigns.length === 0 ? (
        <EmptyState icon={BarChart3} message="Nenhuma campanha gerada ainda. Use o Gerador de Ads para criar campanhas com IA." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {campaigns.map((campaign: any) => (
            <div key={campaign.id} className="solvex-card p-5 space-y-4 cursor-pointer hover:border-primary/30 transition-all" onClick={() => setSelectedCampaign(campaign)}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.15)' }}>
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{campaign.segmento || 'Campanha'}</h3>
                    <p className="text-[10px] text-muted-foreground">{campaign.propertyId ? 'Vinculada a imóvel' : 'Genérica'}</p>
                  </div>
                </div>
                <span className="text-[10px] font-medium px-2 py-1 rounded-full" style={{ background: `${getStatusColor(campaign.status)}15`, color: getStatusColor(campaign.status) }}>
                  {getStatusLabel(campaign.status)}
                </span>
              </div>

              {campaign.copies && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {typeof campaign.copies === 'object' ? campaign.copies?.A?.headline || 'Campanha com copies A/B/C' : campaign.copies}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  <span>{campaign.segmento || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  <span>{campaign.metricasAlvo?.cpl?.meta ? fmtBRL(campaign.metricasAlvo.cpl.meta) : 'N/A'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay" onClick={() => setSelectedCampaign(null)}>
          <div className="w-full max-w-2xl rounded-2xl solvex-modal-card p-6 space-y-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">{selectedCampaign.segmento || 'Campanha'}</h3>
              <button onClick={() => setSelectedCampaign(null)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-1 rounded-full" style={{ background: `${getStatusColor(selectedCampaign.status)}15`, color: getStatusColor(selectedCampaign.status) }}>
                {getStatusLabel(selectedCampaign.status)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                Criada em {new Date(selectedCampaign.createdAt).toLocaleDateString('pt-BR')}
              </span>
            </div>

            {selectedCampaign.propostaValor && (
              <div className="solvex-card p-4">
                <h4 className="text-xs font-semibold text-primary mb-2">Proposta de Valor</h4>
                <p className="text-sm text-muted-foreground">{selectedCampaign.propostaValor}</p>
              </div>
            )}

            {selectedCampaign.copies && (
              <div className="space-y-3">
                <h4 className="text-xs font-semibold">Copies A/B/C</h4>
                {['A', 'B', 'C'].map((variant) => {
                  const copy = selectedCampaign.copies?.[variant];
                  if (!copy) return null;
                  return (
                    <div key={variant} className="solvex-card p-4 space-y-2">
                      <span className="text-[10px] font-mono text-primary">Variante {variant}</span>
                      {copy.headline && <p className="text-sm font-medium">{copy.headline}</p>}
                      {copy.body && <p className="text-xs text-muted-foreground">{copy.body}</p>}
                      {copy.cta && <p className="text-xs text-primary font-medium">CTA: {copy.cta}</p>}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedCampaign.hooks && selectedCampaign.hooks.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold">Hooks</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCampaign.hooks.map((hook: string, i: number) => (
                    <span key={i} className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary">{hook}</span>
                  ))}
                </div>
              </div>
            )}

            {selectedCampaign.metricasAlvo && (
              <div className="solvex-card p-4">
                <h4 className="text-xs font-semibold mb-3">Métricas Alvo</h4>
                <div className="grid grid-cols-3 gap-4">
                  {selectedCampaign.metricasAlvo.cpl && (
                    <div>
                      <p className="text-[10px] text-muted-foreground">CPL Meta</p>
                      <p className="text-sm font-mono font-bold text-primary">{fmtBRL(selectedCampaign.metricasAlvo.cpl.meta)}</p>
                    </div>
                  )}
                  {selectedCampaign.metricasAlvo.ctr && (
                    <div>
                      <p className="text-[10px] text-muted-foreground">CTR Meta</p>
                      <p className="text-sm font-mono font-bold text-primary">{selectedCampaign.metricasAlvo.ctr.meta}%</p>
                    </div>
                  )}
                  {selectedCampaign.metricasAlvo.roas && (
                    <div>
                      <p className="text-[10px] text-muted-foreground">ROAS Meta</p>
                      <p className="text-sm font-mono font-bold text-primary">{selectedCampaign.metricasAlvo.roas.meta}x</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {selectedCampaign.status === 'RASCUNHO' && (
              <button onClick={() => { approve(selectedCampaign.id); setSelectedCampaign(null); }} className="solvex-btn-primary w-full text-sm">
                <Eye className="h-4 w-4 mr-2" /> Aprovar Campanha
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
