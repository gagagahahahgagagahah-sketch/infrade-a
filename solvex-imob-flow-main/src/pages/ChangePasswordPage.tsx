import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      await api.post('/api/auth/change-password', { currentPassword, newPassword });
      toast.success('Senha alterada com sucesso!');
      navigate('/dashboard');
    } catch {
      toast.error('Erro ao alterar senha');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center" style={{ background: '#070510' }}>
      <div className="w-full max-w-sm">
        <h2 className="text-xl font-semibold mb-2">Alterar Senha</h2>
        <p className="text-muted-foreground text-sm mb-8">Sua senha precisa ser alterada no primeiro acesso.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input type="password" placeholder="Senha atual" value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)} className="solvex-input w-full pl-10" required />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input type="password" placeholder="Nova senha" value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)} className="solvex-input w-full pl-10" required />
          </div>
          <button type="submit" disabled={loading} className="solvex-btn-primary w-full">
            {loading ? 'Salvando...' : 'Alterar Senha'}
          </button>
        </form>
      </div>
    </div>
  );
}
