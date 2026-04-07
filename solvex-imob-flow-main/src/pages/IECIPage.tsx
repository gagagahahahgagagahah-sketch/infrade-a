import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { fmtBRL } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { IECIGauge } from '@/components/IECIGauge';

const LEVEL_RANGES = [
  { label: 'Crítico', range: '0-25', color: '#ef4444' },
  { label: 'Em Desenvolvimento', range: '26-50', color: '#f59e0b' },
  { label: 'Eficiente', range: '51-75', color: '#3b82f6' },
  { label: 'Elite', range: '76-100', color: '#10b981' },
];

export default function IECIPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api.get<any>('/api/ieci/score').then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const getBarColor = (v: number) => v >= 75 ? '#10b981' : v >= 50 ? '#f59e0b' : '#ef4444';
  const dimensions = data.dimensions || [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">I.E.C.I.™ — Índice de Eficiência Comercial Imobiliária</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Col 1 - Gauge */}
        <div className="solvex-card p-6 flex flex-col items-center justify-center">
          <IECIGauge score={data.score || 0} label={data.label || ''} size="lg" />
          <div className="mt-6 space-y-2 w-full">
            {LEVEL_RANGES.map((l) => (
              <div key={l.label} className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                <span className="text-muted-foreground">{l.label}</span>
                <span className="ml-auto font-mono text-muted-foreground">{l.range}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Col 2 - Dimensions */}
        <div className="solvex-card p-6 space-y-5">
          <h3 className="text-sm font-semibold mb-4">Dimensões</h3>
          {dimensions.length > 0 ? dimensions.map((d: any) => (
            <div key={d.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>{d.name}</span>
                <span className="font-mono font-bold" style={{ color: getBarColor(d.value) }}>{d.value}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{
                  width: `${d.value}%`,
                  background: getBarColor(d.value),
                  boxShadow: `0 0 8px ${getBarColor(d.value)}40`,
                }} />
              </div>
            </div>
          )) : (
            <p className="text-xs text-muted-foreground">Nenhuma dimensão calculada ainda.</p>
          )}
        </div>

        {/* Col 3 - Info */}
        <div className="space-y-4">
          {data.vgvLost != null && data.vgvLost > 0 && (
            <div className="solvex-card p-5" style={{ borderColor: 'rgba(239,68,68,0.3)', boxShadow: '0 0 20px rgba(239,68,68,0.1)' }}>
              <p className="text-xs text-muted-foreground mb-1">Vazamento de VGV</p>
              <p className="text-2xl font-bold font-mono" style={{ color: '#ef4444' }}>{fmtBRL(data.vgvLost)}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Valor perdido por lentidão</p>
            </div>
          )}
          {data.recommendations?.length > 0 && (
            <div className="solvex-card p-5">
              <h3 className="text-sm font-semibold mb-3">Recomendações</h3>
              <div className="space-y-2">
                {data.recommendations.map((r: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <span className="text-primary mt-0.5">→</span>
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
