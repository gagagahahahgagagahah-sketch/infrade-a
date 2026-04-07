import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';

export default function GlobalPerformancePage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api.get<any>('/api/global-performance/summary').then((r) => setCampaigns(r.data || r)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!campaigns.length) return <EmptyState icon={Trophy} message="Nenhuma campanha vencedora" />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Global Performance</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {campaigns.map((c: any, i: number) => (
          <div key={c.id || i} className="solvex-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-primary">{c.code || `GP-${i + 1}`}</span>
              <div className="flex items-center gap-1">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold font-mono text-primary">{c.score || 0}</span>
                </div>
              </div>
            </div>
            <h3 className="font-semibold text-sm">{c.property || c.name || 'Campanha'}</h3>
            <p className="text-xs text-muted-foreground">{c.period || ''}</p>
            {c.copies && <p className="text-xs text-muted-foreground truncate">{c.copies}</p>}
            <div className="flex gap-4 text-[10px] text-muted-foreground">
              {c.cplBenchmark && <span>CPL: R$ {c.cplBenchmark}</span>}
              {c.ctrBenchmark && <span>CTR: {c.ctrBenchmark}%</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
