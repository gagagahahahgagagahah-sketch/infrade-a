import { useEffect, useState } from 'react';
import { Bot, Sliders, X } from 'lucide-react';
import { api } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { toast } from 'sonner';

const SKILL_ICONS: Record<string, string> = { QUALIFICACAO: '🎯', AGENDAMENTO: '📅', FOLLOW_UP: '🔄' };
const SKILL_LABELS: Record<string, string> = { QUALIFICACAO: 'Qualificação', AGENDAMENTO: 'Agendamento', FOLLOW_UP: 'Follow-up' };

export default function AIAgentPage() {
  const [agentEnabled, setAgentEnabled] = useState(false);
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [testModal, setTestModal] = useState<string | null>(null);
  const [testInput, setTestInput] = useState('');
  const [testResult, setTestResult] = useState('');
  const [testLoading, setTestLoading] = useState(false);

  const load = () => {
    setLoading(true);
    api.get<any[]>('/api/ai-agent/skills')
      .then((res) => setSkills(res.map((s) => ({ ...s, type: s.skillType }))))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleAgent = async () => {
    const next = !agentEnabled;
    setAgentEnabled(next);
    try { await api.patch('/api/ai-agent/toggle', { enabled: next }); }
    catch { setAgentEnabled(!next); toast.error('Erro ao alternar agente'); }
  };

  const saveSkill = async (skill: any) => {
    try {
      await api.patch(`/api/ai-agent/skills/${skill.type}`, { prompt: skill.prompt, enabled: skill.enabled, delaySeconds: skill.delaySeconds });
      toast.success('Skill salva!');
    } catch { toast.error('Erro ao salvar'); }
  };

  const runTest = async () => {
    if (!testModal || !testInput) return;
    setTestLoading(true);
    try {
      const res = await api.post<{ response: string }>(`/api/ai-agent/skills/${testModal}/test`, { testMessage: testInput });
      setTestResult(res.response);
    } catch { toast.error('Erro no teste'); }
    finally { setTestLoading(false); }
  };

  const updateSkill = (type: string, field: string, value: any) => {
    setSkills((s) => s.map((sk) => sk.type === type ? { ...sk, [field]: value } : sk));
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Agente Solvex</h1>
        <button onClick={toggleAgent}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
          style={agentEnabled
            ? { background: 'rgba(16,185,129,0.15)', color: '#10b981', boxShadow: '0 0 20px rgba(16,185,129,0.2)' }
            : { background: 'rgba(255,255,255,0.05)', color: '#64748b' }}>
          <span className={`w-2 h-2 rounded-full ${agentEnabled ? 'bg-success animate-pulse' : 'bg-muted-foreground'}`} />
          {agentEnabled ? 'Ativo' : 'Inativo'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {skills.map((skill) => (
          <div key={skill.type} className="solvex-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">{SKILL_ICONS[skill.type]}</span>
                <h3 className="font-semibold text-sm">{SKILL_LABELS[skill.type] || skill.type}</h3>
              </div>
              <button onClick={() => updateSkill(skill.type, 'enabled', !skill.enabled)}
                className={`w-10 h-5 rounded-full transition-all relative ${skill.enabled ? 'bg-primary' : 'bg-muted'}`}>
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${skill.enabled ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>

            <textarea value={skill.prompt || ''} onChange={(e) => updateSkill(skill.type, 'prompt', e.target.value)}
              className="solvex-input w-full h-32 resize-none text-xs" placeholder="Prompt customizável..." />

            <div>
              <label className="text-xs text-muted-foreground">Delay: {skill.delaySeconds || 0}s</label>
              <input type="range" min={0} max={30} value={skill.delaySeconds || 0}
                onChange={(e) => updateSkill(skill.type, 'delaySeconds', +e.target.value)}
                className="w-full accent-primary" />
            </div>

            <div className="flex gap-2">
              <button onClick={() => { setTestModal(skill.type); setTestResult(''); }} className="text-xs text-primary hover:underline">Testar skill</button>
              <button onClick={() => saveSkill(skill)} className="solvex-btn-primary text-xs py-1.5 px-4 ml-auto">Salvar</button>
            </div>
          </div>
        ))}
      </div>

      {testModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 solvex-modal-overlay">
          <div className="w-full max-w-md rounded-2xl solvex-modal-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Testar {SKILL_LABELS[testModal]}</h3>
              <button onClick={() => setTestModal(null)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <textarea value={testInput} onChange={(e) => setTestInput(e.target.value)}
              placeholder="Simule a mensagem do lead..." className="solvex-input w-full h-24 resize-none" />
            <button onClick={runTest} disabled={testLoading} className="solvex-btn-primary w-full">
              {testLoading ? 'Testando...' : 'Testar'}
            </button>
            {testResult && <div className="solvex-card p-4 text-sm whitespace-pre-wrap">{testResult}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
