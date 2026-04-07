import { useEffect, useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Bot, X } from 'lucide-react';
import { api } from '@/lib/api';
import { fmtBRL } from '@/lib/format';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { toast } from 'sonner';

const STAGES = ['NOVO', 'EM_CONTATO', 'QUALIFICADO', 'AGENDAMENTO', 'PROPOSTA', 'NEGOCIACAO', 'GANHO', 'PERDIDO'];
const STAGE_COLORS: Record<string, string> = {
  NOVO: '#3b82f6', EM_CONTATO: '#8b5cf6', QUALIFICADO: '#a855f7', AGENDAMENTO: '#f59e0b',
  PROPOSTA: '#f97316', NEGOCIACAO: '#ec4899', GANHO: '#10b981', PERDIDO: '#ef4444',
};
const TEMP_COLORS: Record<string, string> = { QUENTE: '#ef4444', MORNO: '#f59e0b', FRIO: '#3b82f6' };

interface Lead { id: string; name: string; temperature: string; vgvPotencial?: number; property?: string; }
interface StageData { leads: Lead[]; vgvTotal: number; vgvPonderado: number; count: number }
interface PipelineData { stages: { [stage: string]: StageData }; totals: { leads: number; vgvTotal: number; vgvPonderado: number } }

export default function PipelinePage() {
  const [data, setData] = useState<PipelineData>({ stages: {}, totals: { leads: 0, vgvTotal: 0, vgvPonderado: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aiModal, setAiModal] = useState<Lead | null>(null);
  const [aiTom, setAiTom] = useState('Profissional');
  const [aiExtra, setAiExtra] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get<PipelineData>('/api/pipeline')
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const { draggableId, source, destination } = result;
    if (source.droppableId === destination.droppableId) return;

    const prev = structuredClone(data);
    setData((d) => {
      const next = { ...d, stages: { ...d.stages } };
      const srcStage = next.stages[source.droppableId] || { leads: [], vgvTotal: 0, vgvPonderado: 0, count: 0 };
      const dstStage = next.stages[destination.droppableId] || { leads: [], vgvTotal: 0, vgvPonderado: 0, count: 0 };
      const srcLeads = [...srcStage.leads];
      const [moved] = srcLeads.splice(source.index, 1);
      const dstLeads = [...dstStage.leads];
      dstLeads.splice(destination.index, 0, moved);
      next.stages[source.droppableId] = { ...srcStage, leads: srcLeads };
      next.stages[destination.droppableId] = { ...dstStage, leads: dstLeads };
      return next;
    });

    try {
      await api.patch(`/api/leads/${draggableId}`, { stage: destination.droppableId });
    } catch {
      setData(prev);
      toast.error('Erro ao mover lead');
    }
  };

  const generateAI = async () => {
    if (!aiModal) return;
    setAiLoading(true);
    try {
      const res = await api.post<{ response: string }>('/api/ai-agent/skills/QUALIFICACAO/test', {
        testMessage: `Tom: ${aiTom}. Lead: ${aiModal.name}. ${aiExtra}`,
      });
      setAiResult(res.response);
    } catch {
      toast.error('Erro ao gerar mensagem');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pipeline</h1>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const col = data.stages?.[stage] || { leads: [], vgvTotal: 0, vgvPonderado: 0, count: 0 };
            return (
              <Droppable key={stage} droppableId={stage}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="solvex-card p-3 min-w-[240px] w-[240px] shrink-0 flex flex-col"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-2 h-2 rounded-full" style={{ background: STAGE_COLORS[stage] }} />
                      <span className="text-xs font-semibold">{stage.replace('_', ' ')}</span>
                      <span className="text-[10px] text-muted-foreground ml-auto">{col.leads.length}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mb-3 font-mono">{fmtBRL(col.vgvTotal)}</p>

                    <div className="space-y-2 flex-1 min-h-[100px]">
                      {col.leads.map((lead, i) => (
                        <Draggable key={lead.id} draggableId={lead.id} index={i}>
                          {(prov) => (
                            <div
                              ref={prov.innerRef}
                              {...prov.draggableProps}
                              {...prov.dragHandleProps}
                              className="group rounded-lg p-3 text-xs"
                              style={{
                                ...prov.draggableProps.style,
                                background: 'rgba(255,255,255,0.04)',
                                border: '1px solid rgba(139,92,246,0.1)',
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-medium truncate">{lead.name}</span>
                                <span className="w-2 h-2 rounded-full" style={{ background: TEMP_COLORS[lead.temperature] || '#64748b' }} />
                              </div>
                              {lead.property && <p className="text-muted-foreground mt-1 truncate">🏠 {lead.property}</p>}
                              <div className="flex items-center justify-between mt-2">
                                <span className="font-mono text-muted-foreground">{lead.vgvPotencial ? fmtBRL(lead.vgvPotencial) : '-'}</span>
                                <button
                                  onClick={() => { setAiModal(lead); setAiResult(''); }}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-primary"
                                  title="Gerar mensagem IA"
                                >
                                  <Bot className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>

      {/* AI Modal */}
      {aiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-md rounded-2xl solvex-modal-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Agente IA — {aiModal.name}</h3>
              <button onClick={() => setAiModal(null)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>

            <div className="flex gap-2 flex-wrap">
              {['Profissional', 'Amigável', 'Urgente', 'Empático'].map((t) => (
                <button key={t} onClick={() => setAiTom(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-all ${aiTom === t ? 'solvex-btn-primary' : 'solvex-input'}`}>
                  {t}
                </button>
              ))}
            </div>

            <textarea
              placeholder="Instrução extra (opcional)"
              value={aiExtra}
              onChange={(e) => setAiExtra(e.target.value)}
              className="solvex-input w-full h-20 resize-none"
            />

            <button onClick={generateAI} disabled={aiLoading} className="solvex-btn-primary w-full">
              {aiLoading ? 'Gerando...' : 'Gerar mensagem humanizada'}
            </button>

            {aiResult && (
              <div className="solvex-card p-4 text-sm whitespace-pre-wrap">{aiResult}
                <div className="flex gap-2 mt-3">
                  <button onClick={() => { navigator.clipboard.writeText(aiResult); toast.success('Copiado!'); }}
                    className="text-xs text-primary hover:underline">Copiar</button>
                  <button className="text-xs text-primary hover:underline">Enviar via WhatsApp</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
