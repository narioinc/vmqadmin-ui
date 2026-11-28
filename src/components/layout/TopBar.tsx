import React from 'react';
import { Menu, RefreshCw, History, Settings2, AlertTriangle } from 'lucide-react';
import { useCluster } from '../../context/ClusterContext';
import { StatusBadge } from '../common/StatusBadge';

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onOpenConnection: () => void;
  onOpenAudit: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu, onOpenConnection, onOpenAudit }) => {
  const {
    connection,
    health,
    auditLog,
    isPolling,
    lastUpdated,
    connectionError,
    refreshClusterSummary,
  } = useCluster();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/85 backdrop-blur-md">
      <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-900"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenConnection}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/90 hover:border-cyan-500/40 transition text-left"
          >
            <StatusBadge
              status={
                connectionError
                  ? 'unreachable'
                  : health?.overall.ok === false
                  ? 'degraded'
                  : connection.mode === 'simulator'
                  ? 'healthy'
                  : 'connected'
              }
              pulse
            />
            <div>
              <div className="text-xs font-semibold text-slate-100">{connection.name}</div>
              <div className="text-[11px] font-mono text-slate-400">
                {connection.mode === 'simulator' ? 'Simulated 3-Node Cluster' : connection.baseUrl}
              </div>
            </div>
            <Settings2 className="w-3.5 h-3.5 text-slate-400 ml-1" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="hidden sm:inline text-[11px] font-mono text-slate-500 mr-1">
              Sync: {lastUpdated}
            </span>
          )}

          <button
            onClick={refreshClusterSummary}
            title="Refresh cluster telemetry"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPolling ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>

          <button
            onClick={onOpenAudit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
          >
            <History className="w-3.5 h-3.5 text-cyan-400" />
            <span>Audit Log</span>
            {auditLog.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 font-mono text-[10px]">
                {auditLog.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {connectionError && (
        <div className="px-6 py-2 bg-rose-950/60 border-t border-rose-500/30 flex items-center justify-between gap-2 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Unable to reach VerneMQ HTTP API ({connectionError}). Check API key, CORS proxy (`npm run server`), or switch to Simulator mode.
            </span>
          </div>
          <button onClick={onOpenConnection} className="underline font-semibold shrink-0">
            Configure Connection
          </button>
        </div>
      )}
    </header>
  );
};
