import React, { useState } from 'react';
import { X, Server, Shield, Cpu, CheckCircle2 } from 'lucide-react';
import { useCluster } from '../../context/ClusterContext';
import { AuthHeaderMode, ClusterConnectionConfig, ConnectionMode } from '../../types/vernemq';

interface ConnectionModalProps {
  open: boolean;
  onClose: () => void;
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({ open, onClose }) => {
  const { connection, updateConnection } = useCluster();
  const [draft, setDraft] = useState<ClusterConnectionConfig>(connection);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateConnection(draft);
    onClose();
  };

  const modes: Array<{ id: ConnectionMode; title: string; desc: string }> = [
    {
      id: 'simulator',
      title: 'Interactive Cluster Simulator',
      desc: 'Built-in 3-node VerneMQ 2.0 cluster sandbox supporting every CLI & HTTP v1 endpoint.',
    },
    {
      id: 'bridge',
      title: 'Live Cluster via CORS/CLI Bridge',
      desc: 'Routes requests through server/index.mjs (:8787) to avoid browser CORS and enable CLI trace.',
    },
    {
      id: 'direct',
      title: 'Direct Browser HTTP API',
      desc: 'Calls VerneMQ HTTP listener (e.g. http://localhost:8888/api/v1) directly from browser.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Server className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-100">Cluster Connection & API Credentials</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Connection Mode
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, mode: m.id })}
                  className={`text-left p-3 rounded-xl border transition ${
                    draft.mode === m.id
                      ? 'border-cyan-500 bg-cyan-500/10 text-slate-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-100">{m.title}</span>
                    {draft.mode === m.id && <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Cluster Profile Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                placeholder="eu-central-prod"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                VerneMQ HTTP Management Base URL
              </label>
              <input
                type="text"
                value={draft.baseUrl}
                onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                placeholder="http://localhost:8888"
              />
            </div>
          </div>

          {draft.mode === 'bridge' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Local Proxy / CLI Bridge Server URL (`npm run server`)
              </label>
              <input
                type="text"
                value={draft.bridgeUrl}
                onChange={(e) => setDraft({ ...draft, bridgeUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                placeholder="http://127.0.0.1:8787"
              />
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Shield className="w-4 h-4" />
              HTTP API Authentication (`vmq-admin api-key create scope=mgmt`)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Management API Key</label>
                <input
                  type="password"
                  value={draft.apiKey}
                  onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  placeholder="Enter VerneMQ mgmt API key"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Auth Header Scheme</label>
                <select
                  value={draft.authMode}
                  onChange={(e) => setDraft({ ...draft, authMode: e.target.value as AuthHeaderMode })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  <option value="basic">Basic Auth (&lt;key&gt;:)</option>
                  <option value="x-api-key">x-api-key Header</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Cpu className="w-4 h-4 text-slate-400" />
              Global Erlang RPC & Telemetry Polling Options
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Default `--node` Target (Optional)</label>
                <input
                  type="text"
                  value={draft.targetNode || ''}
                  onChange={(e) => setDraft({ ...draft, targetNode: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-100"
                  placeholder="All / connected node"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">RPC Timeout (`-rpctimeout` sec)</label>
                <input
                  type="number"
                  min={5}
                  value={draft.rpcTimeout || 60}
                  onChange={(e) => setDraft({ ...draft, rpcTimeout: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Auto-Poll Interval</label>
                <select
                  value={draft.pollIntervalMs}
                  onChange={(e) => setDraft({ ...draft, pollIntervalMs: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
                >
                  <option value={2000}>Every 2 seconds</option>
                  <option value={4000}>Every 4 seconds</option>
                  <option value={10000}>Every 10 seconds</option>
                  <option value={0}>Manual refresh only</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-700 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-sm font-medium text-white shadow-lg shadow-cyan-900/30"
            >
              Apply Connection Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
