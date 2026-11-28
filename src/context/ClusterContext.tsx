import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { VerneMQClient } from '../services/vernemqClient';
import {
  ClusterConnectionConfig,
  CommandAuditEntry,
  VmqHealthReport,
  VmqNodeStatusJson,
} from '../types/vernemq';

const STORAGE_KEY = 'vernemq_admin_conn_v1';

const DEFAULT_CONNECTION: ClusterConnectionConfig = {
  mode: 'simulator',
  name: 'eu-central-prod (Simulated 3-Node)',
  baseUrl: 'http://localhost:8888',
  bridgeUrl: 'http://127.0.0.1:8787',
  apiKey: 'vmq_mgmt_prod_9f82a71c44b0e19d',
  authMode: 'basic',
  targetNode: '',
  rpcTimeout: 60,
  pollIntervalMs: 4000,
};

interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

interface ClusterContextValue {
  client: VerneMQClient;
  connection: ClusterConnectionConfig;
  updateConnection: (next: ClusterConnectionConfig) => void;
  nodesStatus: VmqNodeStatusJson[];
  health: VmqHealthReport | null;
  throughputHistory: Array<{ ts: string; msgIn: number; msgOut: number; activeSessions: number }>;
  auditLog: CommandAuditEntry[];
  clearAuditLog: () => void;
  isPolling: boolean;
  lastUpdated: string | null;
  connectionError: string | null;
  refreshClusterSummary: () => Promise<void>;
  notify: (type: ToastNotification['type'], title: string, detail?: string) => void;
  toasts: ToastNotification[];
  dismissToast: (id: string) => void;
}

const ClusterContext = createContext<ClusterContextValue | null>(null);

export const ClusterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [connection, setConnection] = useState<ClusterConnectionConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_CONNECTION, ...JSON.parse(saved) } : DEFAULT_CONNECTION;
    } catch {
      return DEFAULT_CONNECTION;
    }
  });

  const clientRef = useRef<VerneMQClient>(new VerneMQClient(connection));
  const [nodesStatus, setNodesStatus] = useState<VmqNodeStatusJson[]>([]);
  const [health, setHealth] = useState<VmqHealthReport | null>(null);
  const [throughputHistory, setThroughputHistory] = useState<
    Array<{ ts: string; msgIn: number; msgOut: number; activeSessions: number }>
  >([]);
  const [auditLog, setAuditLog] = useState<CommandAuditEntry[]>([]);
  const [isPolling, setIsPolling] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const prevTotalsRef = useRef<{ inSum: number; outSum: number } | null>(null);

  const notify = useCallback((type: ToastNotification['type'], title: string, detail?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, type, title, detail }, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const unsub = clientRef.current.onAudit((entry) => {
      setAuditLog((prev) => [entry, ...prev.slice(0, 99)]);
    });
    return unsub;
  }, []);

  useEffect(() => {
    let cancelled = false;
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      // ignore storage access issues
    }
    fetch('/vmq-bridge/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cancelled || !cfg || cfg.mode !== 'bridge') return;
        const autoConn: ClusterConnectionConfig = {
          ...DEFAULT_CONNECTION,
          mode: 'bridge',
          name: cfg.name || 'Kubernetes VerneMQ Cluster',
          baseUrl: cfg.baseUrl || DEFAULT_CONNECTION.baseUrl,
          bridgeUrl: cfg.bridgeUrl ?? '',
          apiKey: cfg.serverManagedAuth ? '' : DEFAULT_CONNECTION.apiKey,
        };
        clientRef.current.setConfig(autoConn);
        setConnection(autoConn);
      })
      .catch(() => {
        // ignore when running standalone Vite dev without bridge
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateConnection = useCallback(
    (next: ClusterConnectionConfig) => {
      clientRef.current.setConfig(next);
      setConnection(next);
      prevTotalsRef.current = null;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      notify('info', `Switched to ${next.mode === 'simulator' ? 'Cluster Simulator' : next.baseUrl}`);
    },
    [notify]
  );

  const refreshClusterSummary = useCallback(async () => {
    setIsPolling(true);
    try {
      const [statusData, healthData] = await Promise.all([
        clientRef.current.fetchStatusJson(),
        clientRef.current.fetchHealthReport(),
      ]);
      setNodesStatus(statusData);
      setHealth(healthData);
      setConnectionError(null);
      const nowLabel = new Date().toLocaleTimeString([], { hour12: false });
      setLastUpdated(nowLabel);

      const inSum = statusData.reduce((a, b) => a + b.queue_in, 0);
      const outSum = statusData.reduce((a, b) => a + b.queue_out, 0);
      const sessSum = statusData.reduce((a, b) => a + b.active_sessions, 0);

      let rateIn = 0;
      let rateOut = 0;
      if (prevTotalsRef.current) {
        rateIn = Math.max(0, inSum - prevTotalsRef.current.inSum);
        rateOut = Math.max(0, outSum - prevTotalsRef.current.outSum);
      } else {
        rateIn = 240;
        rateOut = 236;
      }
      prevTotalsRef.current = { inSum, outSum };

      setThroughputHistory((prev) => [
        ...prev.slice(-23),
        { ts: nowLabel, msgIn: rateIn, msgOut: rateOut, activeSessions: sessSum },
      ]);
    } catch (err) {
      setConnectionError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsPolling(false);
    }
  }, []);

  useEffect(() => {
    refreshClusterSummary();
    if (connection.pollIntervalMs <= 0) return;
    const id = setInterval(refreshClusterSummary, connection.pollIntervalMs);
    return () => clearInterval(id);
  }, [connection, refreshClusterSummary]);

  const clearAuditLog = useCallback(() => setAuditLog([]), []);

  const value = useMemo<ClusterContextValue>(
    () => ({
      client: clientRef.current,
      connection,
      updateConnection,
      nodesStatus,
      health,
      throughputHistory,
      auditLog,
      clearAuditLog,
      isPolling,
      lastUpdated,
      connectionError,
      refreshClusterSummary,
      notify,
      toasts,
      dismissToast,
    }),
    [
      connection,
      updateConnection,
      nodesStatus,
      health,
      throughputHistory,
      auditLog,
      clearAuditLog,
      isPolling,
      lastUpdated,
      connectionError,
      refreshClusterSummary,
      notify,
      toasts,
      dismissToast,
    ]
  );

  return <ClusterContext.Provider value={value}>{children}</ClusterContext.Provider>;
};

export function useCluster(): ClusterContextValue {
  const ctx = useContext(ClusterContext);
  if (!ctx) throw new Error('useCluster must be used within ClusterProvider');
  return ctx;
}
