import React from 'react';
import { X, Trash2, History, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCluster } from '../../context/ClusterContext';
import { CodePreviewBar } from '../common/CodePreviewBar';

interface AuditDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const AuditDrawer: React.FC<AuditDrawerProps> = ({ open, onClose }) => {
  const { auditLog, clearAuditLog } = useCluster();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Command & API Execution Audit Log</h2>
              <p className="text-xs text-slate-400">
                Every UI action mapped to its exact <code className="text-cyan-300">vmq-admin</code> & HTTP API v1 call
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {auditLog.length > 0 && (
              <button
                onClick={clearAuditLog}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {auditLog.length === 0 ? (
            <div className="text-center py-16 text-slate-500 text-sm">
              No administrative commands executed yet in this session.
            </div>
          ) : (
            auditLog.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {entry.status === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                    )}
                    <span className="font-mono text-slate-300">
                      {entry.httpMethod} {entry.httpPath}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-400">
                    <span>{entry.durationMs} ms</span>
                    <span>{new Date(entry.timestamp).toLocaleTimeString([], { hour12: false })}</span>
                  </div>
                </div>
                <CodePreviewBar cliCommand={entry.cliCommand} curlCommand={entry.curlCommand} compact />
                <div className="text-xs font-mono text-slate-400 bg-slate-900/80 rounded px-2.5 py-1.5 border border-slate-800/80">
                  → {entry.responsePreview}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
