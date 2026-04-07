import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  BarChart3, Bot, ChevronLeft, ChevronRight, Diamond, DollarSign, Inbox, LayoutDashboard,
  LogOut, Shield, Sparkles, TrendingUp, Users, Home, Workflow, FileText
} from 'lucide-react';
import { getUser, isSuperAdmin, logout } from '@/lib/auth';
import { cn } from '@/lib/utils';

const mainNav = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Inbox', icon: Inbox, path: '/inbox', badge: true },
  { label: 'Pipeline', icon: TrendingUp, path: '/pipeline' },
  { label: 'Leads', icon: Users, path: '/leads' },
  { label: 'Relatórios', icon: FileText, path: '/reports' },
];

const toolsNav = [
  { label: 'Imóveis', icon: Home, path: '/properties' },
  { label: 'Gerador de Ads', icon: Sparkles, path: '/ad-generator' },
  { label: 'Agente Solvex', icon: Bot, path: '/ai-agent' },
  { label: 'Análises de Campanha', icon: BarChart3, path: '/ads' },
];

const analysisNav = [
  { label: 'I.E.C.I.™', icon: TrendingUp, path: '/ieci' },
  { label: 'Forecast', icon: DollarSign, path: '/forecast' },
];

const configNav = [
  { label: 'Integrações', icon: Workflow, path: '/integrations' },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();

  const NavItem = ({ item }: { item: typeof mainNav[0] }) => {
    const active = location.pathname === item.path;
    return (
      <button
        onClick={() => navigate(item.path)}
        className={cn(
          'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-all',
          active
            ? 'sidebar-item-active'
            : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
        )}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        {!collapsed && <span>{item.label}</span>}
      </button>
    );
  };

  const SectionLabel = ({ label }: { label: string }) =>
    collapsed ? null : (
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 px-3 mt-5 mb-2">{label}</p>
    );

  return (
    <aside
      className="flex flex-col border-r border-border shrink-0 transition-all duration-200 overflow-hidden"
      style={{
        width: collapsed ? 64 : 240,
        background: 'hsl(var(--sidebar-background))',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-border">
        <Diamond className="h-6 w-6 text-primary shrink-0" style={{ filter: 'drop-shadow(0 0 8px rgba(124,58,237,0.5))' }} />
        {!collapsed && <span className="font-bold text-sm tracking-wide">SOLVEX IMOB</span>}
      </div>

      {/* Agent badge */}
      {!collapsed && (
        <div className="mx-4 mt-3 flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(16,185,129,0.1)' }}>
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
          <span className="text-[11px] text-success">Agente online</span>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 mt-2 space-y-0.5">
        <SectionLabel label="Principal" />
        {mainNav.map((item) => <NavItem key={item.path} item={item} />)}

        <SectionLabel label="Ferramentas IA" />
        {toolsNav.map((item) => <NavItem key={item.path} item={item} />)}

        <SectionLabel label="Análises" />
        {analysisNav.map((item) => <NavItem key={item.path} item={item} />)}

        <SectionLabel label="Config" />
        {configNav.map((item) => <NavItem key={item.path} item={item} />)}
        {isSuperAdmin() && (
          <NavItem item={{ label: 'Admin', icon: Shield, path: '/admin' }} />
        )}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center py-2 text-muted-foreground hover:text-foreground border-t border-border"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>

      {/* User footer */}
      <div className="border-t border-border px-3 py-3 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
          {user?.name?.charAt(0) || '?'}
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">{user?.name || 'Usuário'}</p>
            <p className="text-[10px] text-muted-foreground">{user?.role || ''}</p>
          </div>
        )}
        <button onClick={logout} className="text-muted-foreground hover:text-destructive shrink-0" title="Sair">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
