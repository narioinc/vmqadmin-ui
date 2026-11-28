import React, { useCallback, useEffect, useState } from 'react';
import {
  Radio,
  Plus,
  Play,
  Square,
  RotateCcw,
  Trash2,
  RefreshCw,
  Lock,
  Globe,
  Shield,
  X,
} from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { StartListenerParams, VmqListener } from '../types/vernemq';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

export const ListenersView: React.FC = () => {
  const { client, connection, nodesStatus, notify, refreshClusterSummary } = useCluster();
  const [listeners, setListeners] = useState<VmqListener[]>([]);
  const [nodeFilter, setNodeFilter] = useState('');
  const [protoFilter, setProtoFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [stopConfirm, setStopConfirm] = useState<VmqListener | null>(null);
  const [killSessionsOnStop, setKillSessionsOnStop] = useState(false);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState<StartListenerParams>({
    address: '0.0.0.0',
    port: 1885,
    mountpoint: '',
    max_connections: 25000,
    nr_of_acceptors: 10,
    websocket: false,
    http: false,
    ssl: false,
    tls_version: 'tlsv1.3',
    certfile: '/etc/vernemq/certs/broker.crt',
    cafile: '/etc/vernemq/certs/ca.crt',
    keyfile: '/etc/vernemq/certs/broker.key',
    require_certificate: false,
    proxy_protocol: false,
    node: '',
  });

  const loadListeners = useCallback(
    async (silent = true) => {
      try {
        const data = await client.fetchListeners(silent);
        setListeners(data);
      } catch (e) {
        notify('error', 'Failed to fetch listeners', e instanceof Error ? e.message : String(e));
      }
    },
    [client, notify]
  );

  useEffect(() => {
    loadListeners(true);
  }, [loadListeners]);

  const filteredListeners = listeners.filter((l) => {
    if (nodeFilter && l.node !== nodeFilter) return false;
    if (protoFilter && l.type !== protoFilter) return false;
    return true;
  });

  const handleStartListener = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload: StartListenerParams = {
        address: form.address.trim() || '0.0.0.0',
        port: Number(form.port),
        mountpoint: form.mountpoint || undefined,
        max_connections: form.max_connections,
        nr_of_acceptors: form.nr_of_acceptors,
        websocket: form.websocket || undefined,
        http: form.http || undefined,
        ssl: form.ssl || undefined,
        proxy_protocol: form.proxy_protocol || undefined,
        node: form.node || undefined,
        ...(form.ssl
          ? {
              tls_version: form.tls_version,
              certfile: form.certfile,
              cafile: form.cafile,
              keyfile: form.keyfile,
              require_certificate: form.require_certificate,
            }
          : {}),
      };
      const out = await client.startListener(payload);
      notify('success', `Started listener ${payload.address}:${payload.port}`, out);
      setShowCreateModal(false);
      await Promise.all([loadListeners(true), refreshClusterSummary()]);
    } catch (err) {
      notify('error', 'Failed to start listener', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleMutate = async (
    action: 'stop' | 'restart' | 'delete',
    l: VmqListener,
    kill = false
  ) => {
    setBusy(true);
    try {
      const out = await client.mutateListener(action, l.address, l.port, l.node, kill);
      notify('success', `Listener ${action} (${l.address}:${l.port})`, out);
      setStopConfirm(null);
      await Promise.all([loadListeners(true), refreshClusterSummary()]);
    } catch (err) {
      notify('error', `Listener ${action} failed`, err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const showCmd = buildCommandArtifacts(['listener', 'show'], {}, {}, connection);
  const createPreview = buildCommandArtifacts(
    ['listener', 'start'],
    { address: form.address || '0.0.0.0', port: form.port },
    {
      mountpoint: form.mountpoint || undefined,
      max_connections: form.max_connections,
      nr_of_acceptors: form.nr_of_acceptors,
      websocket: form.websocket || undefined,
      http: form.http || undefined,
      ssl: form.ssl || undefined,
      tls_version: form.ssl ? form.tls_version : undefined,
      certfile: form.ssl ? form.certfile : undefined,
      cafile: form.ssl ? form.cafile : undefined,
      keyfile: form.ssl ? form.keyfile : undefined,
      require_certificate: form.ssl && form.require_certificate ? true : undefined,
      proxy_protocol: form.proxy_protocol || undefined,
      node: form.node || undefined,
    },
    connection
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            MQTT, WebSocket, TLS & HTTP Listeners
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Bind Ranch TCP/TLS acceptors dynamically across nodes (`mqtt`, `mqtts`, `mqttws`, `mqttwss`, `http`, `vmq`)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadListeners(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white shadow-lg shadow-cyan-950/40"
          >
            <Plus className="w-3.5 h-3.5" />
            Start New Listener
          </button>
        </div>
      </div>

      {/* Filters + CLI preview */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="">All Cluster Nodes ({listeners.length})</option>
            {nodesStatus.map((n) => (
              <option key={n.node} value={n.node}>
                {n.node}
              </option>
            ))}
          </select>

          <select
            value={protoFilter}
            onChange={(e) => setProtoFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="">All Protocols</option>
            <option value="mqtt">mqtt (TCP)</option>
            <option value="mqtts">mqtts (TLS)</option>
            <option value="mqttws">mqttws (WebSocket)</option>
            <option value="mqttwss">mqttwss (WSS TLS)</option>
            <option value="http">http (Mgmt / Metrics)</option>
            <option value="vmq">vmq (Inter-Node Clustering)</option>
          </select>
        </div>
        <CodePreviewBar cliCommand={showCmd.cliString} curlCommand={showCmd.curlString} compact />
      </div>

      {/* Listener Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Bind Endpoint</th>
                <th className="py-3 px-3">Protocol</th>
                <th className="py-3 px-3">Node</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Mountpoint</th>
                <th className="py-3 px-3">Connections (Active / Max)</th>
                <th className="py-3 px-3">TLS / mTLS</th>
                <th className="py-3 px-4 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredListeners.map((l, idx) => {
                const isTls = l.type === 'mqtts' || l.type === 'mqttwss' || l.type === 'https';
                return (
                  <tr key={`${l.node}-${l.address}-${l.port}-${idx}`} className="hover:bg-slate-800/35">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-100">
                      <div>
                        {l.address}:{l.port}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        acceptors: {l.nr_of_acceptors ?? 10}
                        {l.proxy_protocol ? ' • PROXYv2' : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 font-mono text-cyan-300 uppercase text-[11px]">
                        {isTls ? <Lock className="w-3 h-3 text-emerald-400" /> : <Globe className="w-3 h-3" />}
                        {l.type}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">{l.node}</td>
                    <td className="py-3 px-3">
                      <StatusBadge status={l.status} pulse />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">{l.mountpoint || '"" (default)'}</td>
                    <td className="py-3 px-3 font-mono">
                      <span className="text-slate-100 font-semibold">{l.active_conns.toLocaleString()}</span>
                      <span className="text-slate-500"> / {String(l.max_conns)}</span>
                      <div className="text-[11px] text-slate-500">total: {l.all_conns.toLocaleString()}</div>
                    </td>
                    <td className="py-3 px-3 text-[11px]">
                      {isTls ? (
                        <div className="space-y-0.5">
                          <div className="font-mono text-emerald-300">{l.tls_version || 'tlsv1.3'}</div>
                          {l.require_certificate && (
                            <span className="inline-flex items-center gap-1 text-cyan-300">
                              <Shield className="w-3 h-3" /> mTLS cert req
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500">Cleartext</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {l.status === 'running' ? (
                          <button
                            disabled={busy}
                            onClick={() => {
                              setStopConfirm(l);
                              setKillSessionsOnStop(false);
                            }}
                            title="vmq-admin listener stop"
                            className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-amber-300"
                          >
                            <Square className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            disabled={busy}
                            onClick={() => handleMutate('restart', l)}
                            title="vmq-admin listener restart"
                            className="p-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          disabled={busy}
                          onClick={() => handleMutate('restart', l)}
                          title="vmq-admin listener restart"
                          className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        {l.type !== 'vmq' && (
                          <button
                            disabled={busy}
                            onClick={() => handleMutate('delete', l)}
                            title="vmq-admin listener delete"
                            className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Start Listener Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-semibold text-slate-100">Start VerneMQ Listener (`vmq-admin listener start`)</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 text-slate-400 hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleStartListener} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Bind Address</label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Port</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={65535}
                    value={form.port}
                    onChange={(e) => setForm({ ...form, port: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Target Node (`--node`)</label>
                  <select
                    value={form.node || ''}
                    onChange={(e) => setForm({ ...form, node: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                  >
                    <option value="">Default / Local Node</option>
                    {nodesStatus.map((n) => (
                      <option key={n.node} value={n.node}>
                        {n.node}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Mountpoint (`--mountpoint`)</label>
                  <input
                    type="text"
                    value={form.mountpoint || ''}
                    onChange={(e) => setForm({ ...form, mountpoint: e.target.value })}
                    placeholder='"" (default)'
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Max Connections</label>
                  <input
                    type="number"
                    value={Number(form.max_connections || 10000)}
                    onChange={(e) => setForm({ ...form, max_connections: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Ranch Acceptors (`--nr_of_acceptors`)</label>
                  <input
                    type="number"
                    min={1}
                    value={form.nr_of_acceptors || 10}
                    onChange={(e) => setForm({ ...form, nr_of_acceptors: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.websocket)}
                    onChange={(e) => setForm({ ...form, websocket: e.target.checked, http: false })}
                  />
                  <span>WebSocket (`--websocket`)</span>
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.ssl)}
                    onChange={(e) => setForm({ ...form, ssl: e.target.checked })}
                  />
                  <span>TLS / SSL (`--ssl`)</span>
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.http)}
                    onChange={(e) => setForm({ ...form, http: e.target.checked, websocket: false })}
                  />
                  <span>HTTP Mgmt (`--http`)</span>
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.proxy_protocol)}
                    onChange={(e) => setForm({ ...form, proxy_protocol: e.target.checked })}
                  />
                  <span>HAProxy (`--proxy_protocol`)</span>
                </label>
              </div>

              {form.ssl && (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-4 space-y-3">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" /> TLS / mTLS Certificate Configuration
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">TLS Version (`--tls_version`)</label>
                      <select
                        value={form.tls_version}
                        onChange={(e) => setForm({ ...form, tls_version: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
                      >
                        <option value="tlsv1.3">tlsv1.3</option>
                        <option value="tlsv1.2">tlsv1.2</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 pt-5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form.require_certificate)}
                        onChange={(e) => setForm({ ...form, require_certificate: e.target.checked })}
                      />
                      <span className="text-slate-200">Require Client X.509 Cert (`--require_certificate`)</span>
                    </label>
                    <div>
                      <label className="block text-slate-400 mb-1">`--certfile`</label>
                      <input
                        type="text"
                        value={form.certfile || ''}
                        onChange={(e) => setForm({ ...form, certfile: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">`--keyfile`</label>
                      <input
                        type="text"
                        value={form.keyfile || ''}
                        onChange={(e) => setForm({ ...form, keyfile: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-400 mb-1">`--cafile`</label>
                      <input
                        type="text"
                        value={form.cafile || ''}
                        onChange={(e) => setForm({ ...form, cafile: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              <CodePreviewBar cliCommand={createPreview.cliString} curlCommand={createPreview.curlString} compact />

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold text-white"
                >
                  Bind & Start Listener
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stop Listener Confirmation */}
      {stopConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">
              Suspend Listener `{stopConfirm.address}:{stopConfirm.port}`?
            </h3>
            <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={killSessionsOnStop}
                onChange={(e) => setKillSessionsOnStop(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="font-medium text-slate-200">Drop active TCP connections (`-k` / `--kill_sessions`)</div>
                <div className="text-slate-400 mt-0.5">
                  Otherwise stops accepting new connections while allowing existing clients to stay connected.
                </div>
              </div>
            </label>
            <CodePreviewBar
              cliCommand={`vmq-admin listener stop address=${stopConfirm.address} port=${stopConfirm.port} --node=${
                stopConfirm.node
              }${killSessionsOnStop ? ' -k' : ''}`}
              compact
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setStopConfirm(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => handleMutate('stop', stopConfirm, killSessionsOnStop)}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
              >
                Stop Listener
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
