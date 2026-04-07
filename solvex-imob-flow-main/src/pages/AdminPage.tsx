import { useEffect, useState } from 'react';
import { Plus, Shield, X } from 'lucide-react';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import { isSuperAdmin } from '@/lib/auth';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Company } from '@/types/shared';

export default function AdminPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: '', plan: 'STARTER', adminEmail: '', adminPassword: '' });
  const [selected, setSelected] = useState<Company | null>(null);
  const isAdmin = isSuperAdmin();

  const load = () => {
    setLoading(true);
    api.get<{data?: Company[], companies?: Company[]}>('/api/admin/companies').then((r) => setCompanies(r.companies || r.data || (r as unknown as Company[]))).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const create = async () => {
    try {
      await api.post('/api/admin/companies', form);
      toast.success('Empresa criada!');
      setShowNew(false);
      load();
    } catch { toast.error('Erro ao criar empresa'); }
  };

  const updateCompany = async (id: string, updates: any) => {
    try {
      await api.patch(`/api/admin/companies/${id}`, updates);
      toast.success('Atualizado!');
      load();
    } catch { toast.error('Erro ao atualizar'); }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin</h1>
        <button onClick={() => setShowNew(true)} className="solvex-btn-primary flex items-center gap-2 text-sm">
          <Plus className="h-4 w-4" /> Nova Empresa
        </button>
      </div>

      {companies.length === 0 ? <EmptyState icon={Shield} message="Nenhuma empresa" /> : (
        <div className="solvex-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-4 py-3 text-xs text-muted-foreground">Nome</th>
                <th className="px-4 py-3 text-xs text-muted-foreground">Plano</th>
                <th className="px-4 py-3 text-xs text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-xs text-muted-foreground">Leads</th>
                <th className="px-4 py-3 text-xs text-muted-foreground">Criação</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c: any) => (
                <tr key={c.id} onClick={() => setSelected(c)} className="border-b border-border/50 hover:bg-accent/20 cursor-pointer">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[10px] bg-primary/10 text-primary">{c.plan}</span></td>
                  <td className="px-4 py-3">
                    <span className={`w-1.5 h-1.5 rounded-full inline-block mr-1.5 ${c.status === 'ATIVO' ? 'bg-success' : 'bg-destructive'}`} />
                    <span className="text-xs">{c.status}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{c.leadsCount || 0}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{c.createdAt ? fmtDate(c.createdAt) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-md rounded-2xl solvex-modal-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Nova Empresa</h3>
              <button onClick={() => setShowNew(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <input placeholder="Nome da empresa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="solvex-input w-full" />
            <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} className="solvex-input w-full">
              <option value="STARTER">Starter</option>
              <option value="GROWTH">Growth</option>
              <option value="ENTERPRISE">Enterprise</option>
            </select>
            <input placeholder="Email do admin" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} className="solvex-input w-full" />
            <input type="password" placeholder="Senha do admin" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} className="solvex-input w-full" />
            <button onClick={create} className="solvex-btn-primary w-full">Criar Empresa</button>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end solvex-modal-overlay" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md h-full overflow-y-auto solvex-modal-card p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-lg">{selected.name}</h3>
              <button onClick={() => setSelected(null)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground">Plano</label>
                <select value={selected.plan} onChange={(e) => { setSelected({ ...selected, plan: e.target.value as any }); updateCompany(selected.id, { plan: e.target.value as any }); }} className="solvex-input w-full mt-1">
                  <option value="STARTER">Starter</option>
                  <option value="GROWTH">Growth</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Status</label>
                <div className="flex gap-2 mt-1">
                  {['ATIVO', 'SUSPENSO'].map((s) => (
                    <button key={s} onClick={() => { setSelected({ ...selected, status: s as any }); updateCompany(selected.id, { status: s as any }); }}
                      className={`px-3 py-1.5 rounded-lg text-xs ${selected.status === s ? 'solvex-btn-primary' : 'solvex-input'}`}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
