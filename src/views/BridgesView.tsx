import React, { useCallback, useEffect, useState } from 'react';
import { Waypoints, Play, Square, RotateCcw, RefreshCw, ArrowLeftRight } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqBridge } from '../types/vernemq';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

export const BridgesView: React.FC = () => {
  const { client, connection, notify } = useCluster();
  const [bridges, setBridges] = useState<VmqBridge[]>([]);
  const [busy, setBusy] = useState(false);

  const loadBridges = useCallback(
    async (silent = true) => {
      try {
        const list = await client.fetchBridges(silent);
        setBridges(list);
      } catch (e) {
        notify('error', 'Failed to query bridges', e instanceof Error ? e.message : String(e));
      }
    },
    [client, notify]
  );

  useEffect(() => {
    loadBridges(true);
  }, [loadBridges]);

  const handleControl = async (action: 'start' | 'stop' | 'restart', name?: string) => {
    setBusy(true);
    try {
      const out = await client.controlBridge(action, name);
      notify('success', `Bridge ${action} executed`, out);
      await loadBridges(true);
    } catch (e) {
      notify('error', `Bridge ${action} failed`, e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const showCmd = buildCommandArtifacts(['bridge', 'show'], {}, {}, connection);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Waypoints className="w-5 h-5 text-cyan-400" />
            MQTT Broker Bridges (`vmq_bridge`)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Monitor TCP/TLS upstream broker bridges, offline ring buffers, dropped counters, and bidirectional topic trees
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadBridges(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Run `bridge show`
          </button>
          <button
            disabled={busy}
            onClick={() => handleControl('restart')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart All Bridges
          </button>
        </div>
      </div>

      <CodePreviewBar cliCommand={showCmd.cliString} curlCommand={showCmd.curlString} compact />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {bridges.map((b) => {
          const bufPct = Math.min(100, Math.round((b.buffer_size / Math.max(1, b.buffer_max)) * 100));
          return (
            <div
              key={`${b.node}-${b.name}`}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-mono font-semibold text-slate-100">{b.name}</h3>
                    <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[11px] uppercase text-cyan-300">
                      {b.protocol}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">
                    {b.endpoint} • client_id: <span className="text-slate-200">{b.client_id}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Hosted on {b.node}</p>
                </div>
                <StatusBadge status={b.status} pulse />
              </div>

              {/* Counters & Buffer */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <div className="text-slate-400">Outbound Forwarded</div>
                  <div className="font-mono text-sm font-semibold text-cyan-300 mt-0.5">
                    {b.out_counter.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <div className="text-slate-400">Inbound Imported</div>
                  <div className="font-mono text-sm font-semibold text-emerald-300 mt-0.5">
                    {b.in_counter.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                  <div className="text-slate-400">Buffer Utilization</div>
                  <div className="font-mono text-sm font-semibold text-slate-100 mt-0.5">
                    {b.buffer_size} / {b.buffer_max.toLocaleString()}
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-cyan-500" style={{ width: `${Math.max(2, bufPct)}%` }} />
                  </div>
                </div>
              </div>

              {/* Topic Forwarding Rules */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-400" /> Configured Topic Mappings (`vernemq.conf`)
                </div>
                <div className="space-y-1.5">
                  {b.topics.map((t, i) => (
                    <div
                      key={`${t.pattern}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-mono"
                    >
                      <span className="text-cyan-300">{t.pattern}</span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-slate-800 uppercase text-slate-200">{t.direction}</span>
                        <span className="text-slate-400">QoS {t.qos}</span>
                        {t.remote_prefix && <span className="text-emerald-400">remote_prefix="{t.remote_prefix}"</span>}
                        {t.local_prefix && <span className="text-indigo-400">local_prefix="{t.local_prefix}"</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
                {b.status === 'connected' ? (
                  <button
                    disabled={busy}
                    onClick={() => handleControl('stop', b.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300"
                  >
                    <Square className="w-3 h-3" /> Stop Bridge
                  </button>
                ) : (
                  <button
                    disabled={busy}
                    onClick={() => handleControl('start', b.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300"
                  >
                    <Play className="w-3 h-3" /> Start Bridge
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => handleControl('restart', b.name)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200"
                >
                  <RotateCcw className="w-3 h-3" /> Restart
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
