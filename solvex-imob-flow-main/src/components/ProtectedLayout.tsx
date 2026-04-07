import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { setLoggedIn } from '@/lib/auth';
import { api } from '@/lib/api';
import { AppSidebar } from '@/components/AppSidebar';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export function ProtectedLayout() {
  const [status, setStatus] = useState<'loading' | 'auth' | 'unauth'>('loading');

  useEffect(() => {
    api.get<{user: any}>('/api/auth/me')
      .then((res) => {
        setLoggedIn(res.user);
        setStatus('auth');
      })
      .catch(() => {
        setStatus('unauth');
      });
  }, []);

  if (status === 'loading') return <div className="flex bg-[#070510] min-h-screen items-center justify-center w-full"><LoadingSpinner /></div>;
  if (status === 'unauth') return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen w-full" style={{ background: '#070510' }}>
      <AppSidebar />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
