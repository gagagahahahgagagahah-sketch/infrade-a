import { useEffect, useState } from 'react';
import { Search, Plus, Users, X } from 'lucide-react';
import { api } from '@/lib/api';
import { fmtBRL, fmtDate } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import { toast } from 'sonner';
import { Lead } from '@/types/shared';

const TEMP_BADGE: Record<string, { bg: string; text: string }> = {
  QUENTE: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444' },
  MORNO: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b' },
  FRIO: { bg: 'rgba(59,130,246,0.15)', text: '#3b82f6' },
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [tempFilter, setTempFilter] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newLead, setNewLead] = useState({ name: '', phone: '', email: '', source: 'WHATSAPP' });

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (stageFilter) params.set('stage', stageFilter);
    if (tempFilter) params.set('temperature', tempFilter);
    params.set('limit', '50');
    api.get<{ leads?: Lead[], data?: Lead[] }>(`/api/leads?${params}`)
      .then((r) => { setLeads(r.leads || r?.data || (Array.isArray(r) ? r : [])); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, stageFilter, tempFilter]);

  const createLead = async () => {
    try {
      await api.post('/api/leads', newLead);
      toast.success('Lead criado!');
      setShowNew(false);
      setNewLead({ name: '', phone: '', email: '', source: 'WHATSAPP' });
      load();
    } catch { toast.error('Erro ao criar lead'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Leads</h1>
        <button onClick={() => setShowNew(true)} className="solvex-btn-primary flex items-center gap-2 text-sm">
          <Plus className="h-4 w-4" /> Novo Lead
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome..." className="solvex-input w-full pl-10" />
        </div>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="solvex-input">
          <option value="">Todos os estágios</option>
          {['NOVO','EM_CONTATO','QUALIFICADO','AGENDAMENTO','PROPOSTA','NEGOCIACAO','GANHO','PERDIDO'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select value={tempFilter} onChange={(e) => setTempFilter(e.target.value)} className="solvex-input">
          <option value="">Todas temperaturas</option>
          <option value="QUENTE">Quente</option>
          <option value="MORNO">Morno</option>
          <option value="FRIO">Frio</option>
        </select>
      </div>

      {loading ? <LoadingSpinner /> : error ? <ErrorState message={error} onRetry={load} /> :
        leads.length === 0 ? <EmptyState icon={Users} message="Nenhum lead encontrado" /> : (
        <div className="solvex-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-4 py-3 text-xs text-muted-foreground font-medium">Nome</th>
                <th className="px-4 py-3 text-xs text-muted-foreground font-medium">Canal</th>
                <th className="px-4 py-3 text-xs text-muted-foreground font-medium">Temperatura</th>
                <th className="px-4 py-3 text-xs text-muted-foreground font-medium">Stage</th>
                <th className="px-4 py-3 text-xs text-muted-foreground font-medium">VGV</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l: any) => (
                <tr key={l.id} onClick={() => setSelectedLead(l)}
                  className="border-b border-border/50 hover:bg-accent/20 cursor-pointer transition-colors">
                  <td className="px-4 py-3 font-medium">{l.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{l.source}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-md text-xs font-medium"
                      style={{ background: TEMP_BADGE[l.temperature]?.bg, color: TEMP_BADGE[l.temperature]?.text }}>
                      {l.temperature}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{l.stage?.replace('_', ' ')}</td>
                  <td className="px-4 py-3 font-mono text-xs">{l.vgvPotencial ? fmtBRL(l.vgvPotencial) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* New Lead Modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-md rounded-2xl solvex-modal-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Novo Lead</h3>
              <button onClick={() => setShowNew(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <input placeholder="Nome" value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} className="solvex-input w-full" />
            <input placeholder="Telefone" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className="solvex-input w-full" />
            <input placeholder="Email (opcional)" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} className="solvex-input w-full" />
            <select value={newLead.source} onChange={(e) => setNewLead({ ...newLead, source: e.target.value })} className="solvex-input w-full">
              <option value="WHATSAPP">WhatsApp</option>
              <option value="INSTAGRAM">Instagram</option>
              <option value="MANUAL">Manual</option>
              <option value="INDICACAO">Indicação</option>
            </select>
            <button onClick={createLead} className="solvex-btn-primary w-full">Criar Lead</button>
          </div>
        </div>
      )}

      {/* Lead detail sheet */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end solvex-modal-overlay" onClick={() => setSelectedLead(null)}>
          <div className="w-full max-w-md h-full overflow-y-auto solvex-modal-card p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-lg">{selectedLead.name}</h3>
              <button onClick={() => setSelectedLead(null)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <div className="space-y-3 text-sm">
              <p><span className="text-muted-foreground">Email:</span> {selectedLead.email || '-'}</p>
              <p><span className="text-muted-foreground">Telefone:</span> {selectedLead.phone || '-'}</p>
              <p><span className="text-muted-foreground">Canal:</span> {selectedLead.source}</p>
              <p><span className="text-muted-foreground">Temperatura:</span> {selectedLead.temperature}</p>
              <p><span className="text-muted-foreground">Estágio:</span> {selectedLead.stage}</p>
              <p><span className="text-muted-foreground">VGV:</span> {selectedLead.vgvPotencial ? fmtBRL(selectedLead.vgvPotencial) : '-'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
