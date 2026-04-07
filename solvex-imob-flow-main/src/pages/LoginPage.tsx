import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Diamond } from 'lucide-react';
import { api } from '@/lib/api';
import { setLoggedIn } from '@/lib/auth';
import { toast } from 'sonner';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const data = await api.post<{ user: { name: string; role: string; email: string; firstAccess?: boolean } }>('/api/auth/login', { email, password });
      setLoggedIn(data.user);
      if (data.user.firstAccess) {
        navigate('/change-password');
      } else {
        navigate('/dashboard');
      }
    } catch {
      toast.error('Email ou senha incorretos');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { value: '3x', label: 'Mais conversões' },
    { value: '87%', label: 'Leads qualificados' },
    { value: '8', label: 'Workflows ativos' },
  ];

  return (
    <div className="flex min-h-screen" style={{ background: '#070510' }}>
      {/* Left panel - desktop only */}
      <div className="hidden lg:flex flex-1 flex-col items-center justify-center relative overflow-hidden">
        {/* Grid pattern */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'linear-gradient(rgba(139,92,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.04) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
        {/* Orbs */}
        <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full" style={{ background: 'rgba(124,58,237,0.15)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-1/3 right-1/4 w-40 h-40 rounded-full" style={{ background: 'rgba(168,85,247,0.1)', filter: 'blur(40px)' }} />

        <div className="relative z-10 flex flex-col items-center gap-8">
          <Diamond className="h-16 w-16 text-primary" style={{ filter: 'drop-shadow(0 0 20px rgba(124,58,237,0.6))' }} />
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-wide">SOLVEX IMOB</h1>
            <p className="text-muted-foreground mt-2 text-sm">CRM + IA para imobiliárias de alta performance</p>
          </div>

          <div className="flex gap-4 mt-6">
            {stats.map((s) => (
              <div key={s.label} className="solvex-card px-5 py-4 text-center">
                <p className="text-2xl font-bold font-mono text-primary">{s.value}</p>
                <p className="text-[11px] text-muted-foreground mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 justify-center mb-10">
            <Diamond className="h-8 w-8 text-primary" />
            <span className="font-bold text-lg tracking-wide">SOLVEX IMOB</span>
          </div>

          <h2 className="text-xl font-semibold mb-1">Bem-vindo de volta</h2>
          <p className="text-muted-foreground text-sm mb-8">Entre na sua conta para continuar</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="solvex-input w-full pl-10"
                required
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="password"
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="solvex-input w-full pl-10"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="solvex-btn-primary w-full">
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
