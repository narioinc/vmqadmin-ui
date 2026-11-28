import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  PlugZap,
  ShieldCheck,
  Activity,
  X,
} from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqSession } from '../types/vernemq';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

interface SessionsViewProps {
  onTraceClient?: (clientId: string) => void;
}

export const SessionsView: React.FC<SessionsViewProps> = ({ onTraceClient }) => {
  const { client, connection, nodesStatus, notify, refreshClusterSummary } = useCluster();
  const [sessions, setSessions] = useState<VmqSession[]>([]);
  const [clientIdFilter, setClientIdFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [mountpointFilter, setMountpointFilter] = useState('');
  const [onlineFilter, setOnlineFilter] = useState<'all' | 'true' | 'false'>('all');
  const [nodeFilter, setNodeFilter] = useState('');
  const [limit, setLimit] = useState(100);
  const [selectedSession, setSelectedSession] = useState<VmqSession | null>(null);
  const [disconnectCleanup, setDisconnectCleanup] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState<VmqSession | null>(null);

  const loadSessions = useCallback(
    async (silent = true) => {
      try {
        const list = await client.fetchSessions(
          {
            client_id: clientIdFilter || undefined,
            user: userFilter || undefined,
            mountpoint: mountpointFilter || undefined,
            is_online: onlineFilter === 'all' ? undefined : onlineFilter,
            node: nodeFilter || undefined,
            limit,
          },
          silent
        );
        setSessions(list);
      } catch (e) {
        notify('error', 'Failed to query sessions', e instanceof Error ? e.message : String(e));
      }
    },
    [client, clientIdFilter, userFilter, mountpointFilter, onlineFilter, nodeFilter, limit, notify]
  );

  useEffect(() => {
    loadSessions(true);
  }, [loadSessions]);

  const handleDisconnect = async () => {
    if (!confirmDisconnect) return;
    try {
      const msg = await client.disconnectSession(
        confirmDisconnect.client_id,
        confirmDisconnect.mountpoint,
        disconnectCleanup
      );
      notify('success', `Disconnected ${confirmDisconnect.client_id}`, msg);
      setConfirmDisconnect(null);
      if (selectedSession?.client_id === confirmDisconnect.client_id) setSelectedSession(null);
      await Promise.all([loadSessions(true), refreshClusterSummary()]);
    } catch (e) {
      notify('error', 'Disconnect failed', e instanceof Error ? e.message : String(e));
    }
  };

  const handleReauthorize = async (s: VmqSession) => {
    try {
      const msg = await client.reauthorizeSession(s.client_id, s.user, s.mountpoint);
      notify('success', `Reauthorized ${s.client_id}`, msg);
    } catch (e) {
      notify('error', 'Reauthorize failed', e instanceof Error ? e.message : String(e));
    }
  };

  const previewArtifacts = buildCommandArtifacts(
    ['session', 'show'],
    {},
    {
      client_id: clientIdFilter || undefined,
      user: userFilter || undefined,
      mountpoint: mountpointFilter || undefined,
      is_online: onlineFilter === 'all' ? undefined : onlineFilter,
      limit,
    },
    connection
  );

  const protoLabel = (p: number) => (p === 5 ? 'MQTT 5.0' : p === 4 ? 'MQTT 3.1.1' : 'MQTT 3.1');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            MQTT Client Sessions & Subscriptions (`vmq_ql`)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect live & persistent offline queues, force disconnect (`--cleanup`), or dynamically re-evaluate ACL subscriptions
          </p>
        </div>
        <button
          onClick={() => loadSessions(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Query Sessions
        </button>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={clientIdFilter}
              onChange={(e) => setClientIdFilter(e.target.value)}
              placeholder="Filter --client_id=..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            placeholder="--user=..."
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
          <input
            type="text"
            value={mountpointFilter}
            onChange={(e) => setMountpointFilter(e.target.value)}
            placeholder="--mountpoint= (blank=default)"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
          <select
            value={onlineFilter}
            onChange={(e) => setOnlineFilter(e.target.value as 'all' | 'true' | 'false')}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="all">State: All Sessions</option>
            <option value="true">Online Only (--is_online=true)</option>
            <option value="false">Offline Queues (--is_online=false)</option>
          </select>
          <select
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="">All Cluster Nodes</option>
            {nodesStatus.map((n) => (
              <option key={n.node} value={n.node}>
                {n.node}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <CodePreviewBar cliCommand={previewArtifacts.cliString} curlCommand={previewArtifacts.curlString} compact />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
            <span>Limit:</span>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-mono text-slate-200"
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={500}>500</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sessions Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Client ID & Mountpoint</th>
                <th className="py-3 px-3">State</th>
                <th className="py-3 px-3">User & Protocol</th>
                <th className="py-3 px-3">Peer Endpoint</th>
                <th className="py-3 px-3">Node</th>
                <th className="py-3 px-3">Queues (On / Off / Ack)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No MQTT sessions matched current `vmq_ql` filter criteria.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr
                    key={`${s.mountpoint}:${s.client_id}`}
                    onClick={() => setSelectedSession(s)}
                    className="hover:bg-slate-800/40 cursor-pointer transition"
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-slate-100">{s.client_id}</div>
                      <div className="text-[11px] text-slate-400">
                        mp: <code className="text-cyan-300">{s.mountpoint || '"" (default)'}</code> • clean_session:{' '}
                        {String(s.clean_session)}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={s.is_online ? 'online' : 'offline'} pulse />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-mono text-slate-200">{s.user || '<anonymous>'}</div>
                      <div className="text-[11px] text-slate-500">{protoLabel(s.protocol)}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {s.peer_host}:{s.peer_port}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">{s.node}</td>
                    <td className="py-3 px-3 font-mono">
                      <span className="text-cyan-300">{s.online_messages}</span> /{' '}
                      <span className={s.offline_messages > 0 ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
                        {s.offline_messages}
                      </span>{' '}
                      / <span className="text-slate-400">{s.waiting_acks}</span>
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {onTraceClient && (
                          <button
                            onClick={() => onTraceClient(s.client_id)}
                            title="Trace live MQTT packets for this client"
                            className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-cyan-400"
                          >
                            <Activity className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleReauthorize(s)}
                          title="vmq-admin session reauthorize"
                          className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-emerald-400"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setConfirmDisconnect(s);
                            setDisconnectCleanup(false);
                          }}
                          title="vmq-admin session disconnect"
                          className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                        >
                          <PlugZap className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Session Inspector Drawer */}
      {selectedSession && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full p-6 overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-mono font-semibold text-slate-100">{selectedSession.client_id}</h3>
                <p className="text-xs text-slate-400">
                  Erlang Session PID <code className="text-cyan-300">{selectedSession.session_pid || 'N/A'}</code> on{' '}
                  {selectedSession.node}
                </p>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
                <div className="text-slate-400">Protocol & Keepalive</div>
                <div className="font-mono text-slate-100 mt-1">
                  {protoLabel(selectedSession.protocol)} • {selectedSession.keep_alive}s
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
                <div className="text-slate-400">Peer Socket</div>
                <div className="font-mono text-slate-100 mt-1">
                  {selectedSession.peer_host}:{selectedSession.peer_port}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
                <div className="text-slate-400">Username / Mountpoint</div>
                <div className="font-mono text-slate-100 mt-1">
                  {selectedSession.user || '<anon>'} / {selectedSession.mountpoint || '""'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
                <div className="text-slate-400">Buffered Messages</div>
                <div className="font-mono text-slate-100 mt-1">
                  {selectedSession.online_messages} online • {selectedSession.offline_messages} offline
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Active Topic Subscriptions ({selectedSession.subscriptions.length})
              </h4>
              <div className="space-y-2">
                {selectedSession.subscriptions.map((sub, i) => (
                  <div
                    key={`${sub.topic}-${i}`}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
                  >
                    <code className="font-mono text-cyan-300">{sub.topic}</code>
                    <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-slate-200">QoS {sub.qos}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-slate-400">CLI Equivalents</div>
              <CodePreviewBar
                cliCommand={`vmq-admin session reauthorize client-id=${selectedSession.client_id} username=${selectedSession.user}${
                  selectedSession.mountpoint ? ` --mountpoint=${selectedSession.mountpoint}` : ''
                }`}
                compact
              />
              <CodePreviewBar
                cliCommand={`vmq-admin session disconnect client-id=${selectedSession.client_id}${
                  selectedSession.mountpoint ? ` --mountpoint=${selectedSession.mountpoint}` : ''
                } --cleanup`}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* Disconnect Confirmation Modal */}
      {confirmDisconnect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-slate-100">
              Disconnect Client `{confirmDisconnect.client_id}`?
            </h3>
            <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={disconnectCleanup}
                onChange={(e) => setDisconnectCleanup(e.target.checked)}
                className="mt-0.5 rounded border-slate-700"
              />
              <div className="text-xs">
                <div className="font-medium text-slate-200">Purge session state & offline queue (`--cleanup`)</div>
                <div className="text-slate-400 mt-0.5">
                  Drops all stored subscriptions and queued QoS 1/2 offline messages for this client ID.
                </div>
              </div>
            </label>
            <CodePreviewBar
              cliCommand={`vmq-admin session disconnect client-id=${confirmDisconnect.client_id}${
                confirmDisconnect.mountpoint ? ` --mountpoint=${confirmDisconnect.mountpoint}` : ''
              }${disconnectCleanup ? ' --cleanup' : ''}`}
              compact
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDisconnect(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleDisconnect}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
              >
                Disconnect Client
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
