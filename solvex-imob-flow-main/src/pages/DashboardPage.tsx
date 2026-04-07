import { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, Bot, Bell, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '@/lib/api';
import { fmtBRL } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { IECIGauge } from '@/components/IECIGauge';
import { ChartTooltipContent } from '@/components/ChartTooltip';

interface DashboardSummary {
  totalLeads: number;
  leadsHoje: number;
  taxaConversao: number;
  vgvPipeline: number;
  vgvRealizado: number;
  impactoIA: number;
  alertasAtivos: number;
  tendencia30d: { date: string; leads: number }[];
  alertas: { id: string; message: string; urgency: string }[];
}

interface IECIScore {
  score: number;
  label: string;
  dimensions: { name: string; value: number }[];
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [ieci, setIeci] = useState<IECIScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    Promise.all([
      api.get<DashboardSummary>('/api/dashboard/summary'),
      api.get<IECIScore>('/api/ieci/score'),
    ])
      .then(([s, i]) => { setSummary(s); setIeci(i); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!summary || !ieci) return null;

  const kpis = [
    { label: 'VGV Pipeline', value: fmtBRL(summary.vgvPipeline), icon: DollarSign, color: '#8b5cf6' },
    { label: 'VGV Realizado', value: fmtBRL(summary.vgvRealizado), icon: TrendingUp, color: '#10b981' },
    { label: 'Impacto IA', value: `${summary.impactoIA}%`, icon: Bot, color: '#a855f7' },
    { label: 'Alertas Ativos', value: summary.alertasAtivos, icon: Bell, color: '#f59e0b' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Score + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="solvex-card p-4 flex items-center justify-center">
          <IECIGauge score={ieci.score} label={ieci.label} />
        </div>
        {kpis.map((k) => (
          <div key={k.label} className="solvex-card p-5 relative overflow-hidden">
            <k.icon className="absolute top-4 right-4 h-5 w-5 opacity-40" style={{ color: k.color }} />
            <p className="text-2xl font-bold font-mono" style={{ color: k.color }}>{k.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Radar */}
        <div className="solvex-card p-5">
          <h3 className="text-sm font-semibold mb-4">Dimensões I.E.C.I.™</h3>
          <ResponsiveContainer width="100%" height={250}>
            <RadarChart data={ieci.dimensions}>
              <PolarGrid stroke="rgba(139,92,246,0.15)" />
              <PolarAngleAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <Radar dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Area */}
        <div className="solvex-card p-5">
          <h3 className="text-sm font-semibold mb-4">Tendência 30 dias</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={summary.tendencia30d}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="leads" stroke="#8b5cf6" fill="url(#grad1)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alerts */}
      {summary.alertas?.length > 0 && (
        <div className="solvex-card p-5">
          <h3 className="text-sm font-semibold mb-4">Alertas</h3>
          <div className="space-y-3">
            {summary.alertas.map((a) => (
              <div key={a.id} className="flex items-start gap-3 text-sm">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5"
                  style={{ color: a.urgency === 'HIGH' ? '#ef4444' : '#f59e0b' }} />
                <span className="text-muted-foreground">{a.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
