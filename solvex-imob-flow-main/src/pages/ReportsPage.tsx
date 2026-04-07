import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorState } from '@/components/ErrorState';
import { FileText, Calendar, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export default function ReportsPage() {
  const { data: reports, isLoading, error } = useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
      const res = await api.get<any>('/api/reports');
      return Array.isArray(res) ? res : (res.data || []);
    }
  });

  const [selectedReport, setSelectedReport] = useState<any>(null);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorState message="Erro ao carregar relatórios" />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold">Relatórios Semanais</h1>
          <p className="text-sm text-muted-foreground mt-1">Dossiê executivo e KPIs processados pela inteligência artificial</p>
        </div>
      </div>

      {!reports || reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-card rounded-xl border border-white/5 space-y-4">
           <FileText className="h-12 w-12 text-muted-foreground opacity-50" />
           <p className="text-sm text-muted-foreground">Ainda não temos seu relatório, espera mais alguns dias!</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reports.map((report: any) => (
            <div key={report.id} onClick={() => setSelectedReport(report)} className="solvex-card p-6 space-y-4 flex flex-col cursor-pointer hover:border-primary/50 transition-all group">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-white/5 px-2 py-1 rounded border border-white/5">
                  <Calendar className="h-3 w-3" />
                  {new Date(report.createdAt).toLocaleDateString('pt-BR')}
                </div>
              </div>
              
              <div className="flex-1">
                <h3 className="font-semibold text-white group-hover:text-primary transition-colors">Resumo Executivo</h3>
                <p className="text-xs text-muted-foreground mt-2 line-clamp-4 whitespace-pre-wrap font-mono">
                  {report.reportText}
                </p>
              </div>

              <div className="pt-4 border-t border-white/5 flex justify-between items-center text-xs font-semibold text-primary">
                 Ler Completo
                 <ChevronRight className="h-4 w-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal / Dialog para leitura completa */}
      <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
        <DialogContent className="max-w-2xl bg-[#0f1115] border-white/10 text-white max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileText className="h-5 w-5 text-primary" />
              Relatório Completo
            </DialogTitle>
            <DialogDescription>
              Gerado pela IA em {selectedReport ? new Date(selectedReport.createdAt).toLocaleDateString('pt-BR') : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
             {selectedReport && (
                <div className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-muted-foreground">
                  {selectedReport.reportText}
                </div>
             )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
