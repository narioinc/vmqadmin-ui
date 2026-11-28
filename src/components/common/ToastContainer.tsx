import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useCluster } from '../../context/ClusterContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useCluster();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto rounded-xl border border-slate-800 bg-slate-900/95 backdrop-blur-md p-3.5 shadow-2xl flex items-start gap-2.5 text-xs"
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-slate-100">{t.title}</div>
            {t.detail && <div className="text-slate-400 font-mono text-[11px] mt-0.5 break-words">{t.detail}</div>}
          </div>
          <button onClick={() => dismissToast(t.id)} className="text-slate-500 hover:text-slate-300 shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
