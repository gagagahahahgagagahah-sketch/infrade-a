import { useEffect, useState } from 'react';
import { Plus, Home, Sparkles, X, Image, Video, Upload, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { fmtBRLFull } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import { toast } from 'sonner';
import { Property, MediaFile } from '@/types/shared';

const STATUS_BADGE: Record<string, string> = {
  LANCAMENTO: '#8b5cf6', EM_OBRAS: '#f59e0b', PRONTO: '#10b981', ENCERRADO: '#64748b',
};


export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'APARTAMENTO', status: 'LANCAMENTO', city: '', neighborhood: '', totalUnits: 0, availableUnits: 0, averageTicket: 0, pricePerSqm: 0 });
  const [mediaModal, setMediaModal] = useState<any>(null);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    api.get<any>('/api/properties').then((r) => { const arr = r?.properties || r?.data || r; setProperties(Array.isArray(arr) ? arr : []); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      await api.post('/api/properties', form);
      toast.success('Imóvel criado!');
      setShowNew(false);
      load();
    } catch { toast.error('Erro ao criar imóvel'); }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles: MediaFile[] = Array.from(files).map((f) => ({
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: f.name,
      type: f.type.startsWith('video/') ? 'video' : 'image',
      url: URL.createObjectURL(f),
    }));
    setMediaFiles((prev) => [...prev, ...newFiles]);
    toast.success(`${newFiles.length} arquivo(s) adicionado(s)`);
  };

  const removeMedia = (id: string) => {
    setMediaFiles((prev) => {
      const target = prev.find(f => f.id === id);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((f) => f.id !== id);
    });
    toast.success('Arquivo removido');
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Imóveis</h1>
        <button onClick={() => setShowNew(true)} className="solvex-btn-primary flex items-center gap-2 text-sm">
          <Plus className="h-4 w-4" /> Novo Imóvel
        </button>
      </div>

      {properties.length === 0 ? <EmptyState icon={Home} message="Nenhum imóvel cadastrado" /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {properties.map((p: any) => (
            <div key={p.id} className="solvex-card overflow-hidden">
              <div className="h-40 flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.05)' }}>
                <Home className="h-12 w-12 text-muted-foreground/30" />
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium" style={{ background: `${STATUS_BADGE[p.status]}20`, color: STATUS_BADGE[p.status] }}>
                    {p.status?.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-muted-foreground">{p.type}</span>
                </div>
                <h3 className="font-semibold">{p.name}</h3>
                <p className="font-mono text-sm text-primary">{fmtBRLFull(p.averageTicket || 0)}</p>
                <div className="flex items-center gap-3 mt-2">
                  <button onClick={() => setMediaModal(p)}
                    className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                    <Image className="h-3.5 w-3.5" /> Fotos/Vídeos
                  </button>
                  <button onClick={() => navigate(`/ad-generator?propertyId=${p.id}`)}
                    className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                    <Sparkles className="h-3.5 w-3.5" /> Gerar Anúncio
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Property Modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-md rounded-2xl solvex-modal-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Novo Imóvel</h3>
              <button onClick={() => setShowNew(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <input placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="solvex-input w-full" />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Cidade" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="solvex-input w-full" />
              <input placeholder="Bairro" value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} className="solvex-input w-full" />
            </div>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="solvex-input w-full">
              {['APARTAMENTO','CASA','COMERCIAL','TERRENO','COBERTURA'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="solvex-input w-full">
              {['LANCAMENTO','EM_OBRAS','PRONTO','ENCERRADO'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" placeholder="Total unidades" onChange={(e) => setForm({ ...form, totalUnits: +e.target.value })} className="solvex-input w-full" />
              <input type="number" placeholder="Disponíveis" onChange={(e) => setForm({ ...form, availableUnits: +e.target.value })} className="solvex-input w-full" />
            </div>
            <input type="number" placeholder="Ticket médio (R$)" onChange={(e) => setForm({ ...form, averageTicket: +e.target.value })} className="solvex-input w-full" />

            {/* Upload de mídia no cadastro */}
            <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
              <Upload className="h-6 w-6 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Adicionar fotos ou vídeos</span>
              <span className="text-[10px] text-muted-foreground">JPG, PNG, MP4, MOV</span>
              <input type="file" multiple accept="image/*,video/*" onChange={handleFileUpload} className="hidden" />
            </label>

            {mediaFiles.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {mediaFiles.map((file) => (
                  <div key={file.id} className="relative group rounded-lg overflow-hidden aspect-square" style={{ background: 'rgba(139,92,246,0.05)' }}>
                    {file.type === 'image' ? (
                      <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                        <Video className="h-5 w-5 text-primary/50" />
                        <span className="text-[9px] text-muted-foreground truncate px-1">{file.name}</span>
                      </div>
                    )}
                    <button onClick={() => removeMedia(file.id)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="h-2.5 w-2.5 text-destructive-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button onClick={create} className="solvex-btn-primary w-full">Criar Imóvel</button>
          </div>
        </div>
      )}

      {/* Media Modal */}
      {mediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-2xl rounded-2xl solvex-modal-card p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Mídia — {mediaModal.name}</h3>
              <button onClick={() => setMediaModal(null)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>

            {/* Upload area */}
            <label className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Clique para adicionar fotos ou vídeos</span>
              <span className="text-[10px] text-muted-foreground">JPG, PNG, MP4, MOV — até 50MB</span>
              <input type="file" multiple accept="image/*,video/*" onChange={handleFileUpload} className="hidden" />
            </label>

            {/* Media grid */}
            {mediaFiles.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {mediaFiles.map((file) => (
                  <div key={file.id} className="relative group rounded-xl overflow-hidden aspect-square" style={{ background: 'rgba(139,92,246,0.05)' }}>
                    {file.type === 'image' ? (
                      <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                        <Video className="h-8 w-8 text-primary/50" />
                        <span className="text-[10px] text-muted-foreground truncate px-2">{file.name}</span>
                      </div>
                    )}
                    <button
                      onClick={() => removeMedia(file.id)}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-destructive/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3 text-destructive-foreground" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 px-2 py-1 text-[10px] text-white/80" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.6))' }}>
                      {file.type === 'image' ? <Image className="h-3 w-3 inline mr-1" /> : <Video className="h-3 w-3 inline mr-1" />}
                      {file.name}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {mediaFiles.length === 0 && (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground">Nenhuma mídia adicionada</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
