import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { api } from '@/lib/api';
import { fmtBRL } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { ChartTooltipContent } from '@/components/ChartTooltip';

const STAGE_COLORS: Record<string, string> = {
  NOVO: '#8b5cf6',
  EM_CONTATO: '#a78bfa',
  QUALIFICADO: '#3b82f6',
  AGENDAMENTO: '#06b6d4',
  PROPOSTA: '#10b981',
  NEGOCIACAO: '#f59e0b',
  GANHO: '#22c55e',
  PERDIDO: '#ef4444',
};

export default function ForecastPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api.get<any>('/api/forecast/vgv').then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const breakdown = data.breakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Forecast de VGV</h1>
        <div className="solvex-card px-4 py-2">
          <p className="text-[10px] text-muted-foreground">Confiança</p>
          <p className="text-lg font-bold font-mono text-primary">{data.confianca || 0}%</p>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="solvex-card p-5">
          <p className="text-xs text-muted-foreground">VGV Projetado</p>
          <p className="text-2xl font-bold font-mono text-primary mt-1">{fmtBRL(data.vgvProjetado || 0)}</p>
        </div>
        <div className="solvex-card p-5">
          <p className="text-xs text-muted-foreground">Total de Leads</p>
          <p className="text-2xl font-bold font-mono text-primary mt-1">{breakdown.reduce((sum: number, b: any) => sum + (b.leads || 0), 0)}</p>
        </div>
        <div className="solvex-card p-5">
          <p className="text-xs text-muted-foreground">Estágios Ativos</p>
          <p className="text-2xl font-bold font-mono text-primary mt-1">{breakdown.length}</p>
        </div>
      </div>

      {/* Gráfico */}
      {breakdown.length > 0 ? (
        <div className="solvex-card p-6">
          <h3 className="text-sm font-semibold mb-4">VGV por Estágio do Pipeline</h3>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={breakdown}>
              <XAxis dataKey="stage" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => fmtBRL(v)} />
              <Tooltip content={<ChartTooltipContent />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
              <Bar dataKey="vgvTotal" name="VGV Total" radius={[6, 6, 0, 0]}>
                {breakdown.map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={STAGE_COLORS[entry.stage] || '#8b5cf6'} />
                ))}
              </Bar>
              <Bar dataKey="vgvPonderado" name="VGV Ponderado" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="solvex-card p-8 text-center">
          <p className="text-muted-foreground">Nenhum lead cadastrado ainda.</p>
          <p className="text-xs text-muted-foreground mt-1">Cadastre leads para ver o forecast de VGV.</p>
        </div>
      )}

      {/* Detalhamento por estágio */}
      {breakdown.length > 0 && (
        <div className="solvex-card p-6">
          <h3 className="text-sm font-semibold mb-4">Detalhamento por Estágio</h3>
          <div className="space-y-3">
            {breakdown.map((item: any) => (
              <div key={item.stage} className="flex items-center justify-between p-3 rounded-lg bg-accent/10">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ background: STAGE_COLORS[item.stage] || '#8b5cf6' }} />
                  <div>
                    <p className="text-sm font-medium">{item.stage.replace('_', ' ')}</p>
                    <p className="text-[10px] text-muted-foreground">{item.leads} lead(s) • {(item.probabilidade * 100).toFixed(0)}% prob.</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-mono font-bold">{fmtBRL(item.vgvTotal)}</p>
                  <p className="text-[10px] text-primary font-mono">{fmtBRL(item.vgvPonderado)} pond.</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
