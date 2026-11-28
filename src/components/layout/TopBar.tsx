import React from 'react';
import { Menu, RefreshCw, History, Settings2, AlertTriangle, Sun, Moon } from 'lucide-react';
import { useCluster } from '../../context/ClusterContext';
import { useTheme } from '../../context/ThemeContext';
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
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/85 backdrop-blur-md transition-colors duration-150">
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
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 transition"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <button
            onClick={refreshClusterSummary}
            title="Refresh cluster telemetry"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPolling ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>

          <button
            onClick={onOpenAudit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 transition"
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
        <div className="px-6 py-2 bg-rose-500/15 border-t border-rose-500/30 flex items-center justify-between gap-2 text-xs text-rose-300">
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
