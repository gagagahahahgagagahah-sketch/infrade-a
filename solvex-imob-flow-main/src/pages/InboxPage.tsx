import { useEffect, useState, useCallback } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { api } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState';
import { cn } from '@/lib/utils';
import { Lead } from '@/types/shared';

interface Conversation { id: string; name: string; lastMessage?: string; unread?: number; }
interface Message { id: string; content: string; sender: 'LEAD' | 'SOLVEX' | 'HUMAN'; createdAt: string; }

export default function InboxPage() {
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ leads?: Lead[], data?: Lead[] }>('/api/leads?limit=50')
      .then((r) => {
        const list = r.leads || r?.data || (Array.isArray(r) ? r : []);
        setConvos(list.map((l: Lead) => ({ id: l.id, name: l.name, lastMessage: (l as any).notes, unread: 0 })));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    const load = async () => {
      if (!active) return;
      try {
        const r = await api.get<{ messages?: Message[] }>(`/api/leads/${selectedId}/messages`);
        if (active) setMessages((r.messages as Message[]) || (r as unknown as Message[]) || []);
      } catch {}
      if (active) setTimeout(load, 3000);
    };
    load();
    return () => { active = false; };
  }, [selectedId]);

  const sendMessage = async () => {
    if (!input.trim() || !selectedId) return;
    const content = input;
    setInput('');
    try {
      await api.post(`/api/leads/${selectedId}/messages`, { content, sender: 'HUMAN' });
      setMessages((m) => [...m, { id: Date.now().toString(), content, sender: 'HUMAN', createdAt: new Date().toISOString() }]);
    } catch {
      setInput(content);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="flex h-[calc(100vh-6rem)]">
      {/* Conversations list */}
      <div className="w-80 border-r border-border overflow-y-auto shrink-0">
        <div className="p-4 border-b border-border">
          <h2 className="font-semibold">Inbox</h2>
        </div>
        {convos.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedId(c.id)}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 text-left transition-all border-l-2',
              selectedId === c.id
                ? 'border-l-primary bg-primary/5'
                : 'border-l-transparent hover:bg-accent/30'
            )}
          >
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-bold shrink-0">
              {c.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium truncate">{c.name}</span>
                {(c.unread || 0) > 0 && (
                  <span className="w-5 h-5 rounded-full bg-primary text-[10px] flex items-center justify-center text-primary-foreground font-bold">
                    {c.unread}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">{c.lastMessage || '...'}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Chat */}
      <div className="flex-1 flex flex-col">
        {!selectedId ? (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState icon={Send} message="Selecione uma conversa" />
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div key={m.id} className={cn('flex', m.sender === 'LEAD' ? 'justify-start' : 'justify-end')}>
                  <div
                    className="max-w-[70%] rounded-2xl px-4 py-2.5 text-sm"
                    style={
                      m.sender === 'SOLVEX'
                        ? { background: 'linear-gradient(135deg, #7c3aed, #a855f7)', color: 'white' }
                        : m.sender === 'HUMAN'
                        ? { background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }
                        : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(139,92,246,0.1)' }
                    }
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      {m.sender === 'SOLVEX' ? <Bot className="h-3 w-3" /> : m.sender === 'HUMAN' ? <User className="h-3 w-3" /> : null}
                      <span className="text-[10px] opacity-60">
                        {m.sender === 'SOLVEX' ? 'Solvex IA' : m.sender === 'HUMAN' ? 'Corretor' : 'Lead'}
                      </span>
                    </div>
                    <p>{m.content}</p>
                    <p className="text-[10px] opacity-40 mt-1 font-mono">
                      {new Date(m.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border p-3 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Digite sua mensagem..."
                className="solvex-input flex-1"
              />
              <button onClick={sendMessage} className="solvex-btn-primary px-4">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
