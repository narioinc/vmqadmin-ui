import React from 'react';
import {
  Activity,
  Server,
  Users,
  ArrowDownLeft,
  ArrowUpRight,
  Database,
  HeartPulse,
  GitFork,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';

interface OverviewViewProps {
  onNavigate: (tab: string) => void;
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate }) => {
  const { nodesStatus, health, throughputHistory, connection } = useCluster();

  const runningNodes = nodesStatus.filter((n) => n.status === 'running').length;
  const totalOnline = nodesStatus.reduce((a, b) => a + b.active_sessions, 0);
  const totalOffline = nodesStatus.reduce((a, b) => a + (b.offline_sessions || 0), 0);
  const totalQueueIn = nodesStatus.reduce((a, b) => a + b.queue_in, 0);
  const totalQueueOut = nodesStatus.reduce((a, b) => a + b.queue_out, 0);
  const totalDrop = nodesStatus.reduce((a, b) => a + b.queue_drop, 0);
  const totalUnhandled = nodesStatus.reduce((a, b) => a + b.queue_unhandled, 0);
  const localSubs = nodesStatus.reduce((a, b) => a + b.matches_local, 0);
  const remoteSubs = nodesStatus.reduce((a, b) => a + b.matches_remote, 0);
  const retainedCount = nodesStatus[0]?.num_retained ?? 0;

  const maxRate = Math.max(100, ...throughputHistory.map((p) => Math.max(p.msgIn, p.msgOut)));

  const healthCards = [
    {
      label: 'GET /health',
      desc: 'Node joined & accepting MQTT traffic',
      probe: health?.overall,
    },
    {
      label: 'GET /health/ping',
      desc: 'Cowboy HTTP server liveness probe',
      probe: health?.ping,
    },
    {
      label: 'GET /health/listeners',
      desc: 'All configured listeners running',
      probe: health?.listeners,
    },
    {
      label: 'GET /health/listeners_full_cluster',
      desc: 'Full cluster membership + listeners',
      probe: health?.listenersFullCluster,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('cluster')}
          className="text-left rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>CLUSTER TOPOLOGY</span>
            <Server className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-100">
              {runningNodes} / {nodesStatus.length}
            </span>
            <span className="text-xs text-emerald-400">nodes active</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            SWC / Plumtree metadata replication • OTP 26
          </p>
        </button>

        <button
          onClick={() => onNavigate('sessions')}
          className="text-left rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>MQTT SESSIONS</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-100">{totalOnline}</span>
            <span className="text-xs text-slate-400">online • {totalOffline} persistent offline</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {formatNumber(localSubs)} local / {formatNumber(remoteSubs)} remote route matches
          </p>
        </button>

        <button
          onClick={() => onNavigate('metrics')}
          className="text-left rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>SESSION QUEUE THROUGHPUT</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="inline-flex items-center gap-1 text-lg font-bold text-slate-100">
              <ArrowDownLeft className="w-4 h-4 text-cyan-400" />
              {formatNumber(totalQueueIn)}
            </span>
            <span className="inline-flex items-center gap-1 text-lg font-bold text-slate-100">
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
              {formatNumber(totalQueueOut)}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {totalDrop} dropped • {totalUnhandled} unhandled msgs
          </p>
        </button>

        <button
          onClick={() => onNavigate('retain')}
          className="text-left rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/50 p-4 transition"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>RETAINED & ROUTING TRIE</span>
            <Database className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-100">{retainedCount}</span>
            <span className="text-xs text-slate-400">retained topics replicated</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Network total: {formatBytes(nodesStatus.reduce((a, b) => a + b.bytes_total, 0))}
          </p>
        </button>
      </div>

      {/* Health Probes Section */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-100">HTTP Health & Readiness Probes</h3>
              <p className="text-xs text-slate-400">
                Kubernetes / Load Balancer probe endpoints exposed on VerneMQ HTTP listener
              </p>
            </div>
          </div>
          <CodePreviewBar
            cliCommand="vmq-admin cluster show"
            curlCommand={`curl -i "${connection.baseUrl.replace(/\/+$/, '')}/health/listeners_full_cluster"`}
            compact
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {healthCards.map((hc) => (
            <div
              key={hc.label}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex flex-col justify-between gap-2 min-w-0"
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <code className="text-xs font-mono font-semibold text-cyan-300 min-w-0 break-all leading-snug">
                  {hc.label}
                </code>
                <StatusBadge status={hc.probe?.ok ? `${hc.probe.status} OK` : `${hc.probe?.status || 503} FAIL`} pulse />
              </div>
              <p className="text-xs text-slate-400">{hc.probe?.message || hc.desc}</p>
              <div className="text-[11px] text-slate-500 font-mono">
                Latency: {hc.probe?.latencyMs ?? 0} ms
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Throughput Chart + Cluster Node Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-slate-100">Real-Time Message Delta</h3>
              <span className="text-[11px] font-mono text-cyan-400">/status.json</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Cluster-wide <code className="text-slate-300">queue_in</code> vs <code className="text-slate-300">queue_out</code> per poll window
            </p>
          </div>

          <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-slate-800 pb-2">
            {throughputHistory.map((pt, i) => {
              const inPct = Math.max(8, Math.round((pt.msgIn / maxRate) * 100));
              const outPct = Math.max(8, Math.round((pt.msgOut / maxRate) * 100));
              return (
                <div key={`${pt.ts}-${i}`} className="flex-1 flex items-end gap-0.5 h-full group relative">
                  <div
                    style={{ height: `${inPct}%` }}
                    className="w-1/2 bg-cyan-500/75 rounded-t transition-all group-hover:bg-cyan-400"
                    title={`${pt.ts} In: ${pt.msgIn}`}
                  />
                  <div
                    style={{ height: `${outPct}%` }}
                    className="w-1/2 bg-emerald-500/75 rounded-t transition-all group-hover:bg-emerald-400"
                    title={`${pt.ts} Out: ${pt.msgOut}`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500" /> Queue In
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Queue Out
              </span>
            </div>
            <span className="font-mono text-[11px]">
              {throughputHistory[throughputHistory.length - 1]?.ts || '--:--:--'}
            </span>
          </div>
        </div>

        {/* Node Telemetry Table (/status.json) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <GitFork className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                Cluster Node Telemetry (<code className="font-mono text-xs text-cyan-400">/status.json</code>)
              </h3>
            </div>
            <button
              onClick={() => onNavigate('cluster')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
            >
              Manage Topology →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 pr-3">Erlang Node</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3">Sessions</th>
                  <th className="py-2.5 px-3">Queue In / Out</th>
                  <th className="py-2.5 px-3">Drops</th>
                  <th className="py-2.5 px-3">Matches (L/R)</th>
                  <th className="py-2.5 pl-3">BEAM Load</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {nodesStatus.map((node) => (
                  <tr key={node.node} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-3 font-mono font-medium text-slate-100">
                      <div>{node.node}</div>
                      <div className="text-[11px] text-slate-500">
                        v{node.version || '2.0'} {node.erlang_otp ? `• ${node.erlang_otp}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={node.status} pulse />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-200">
                      {node.active_sessions} <span className="text-slate-500">on</span> / {node.offline_sessions ?? 0}{' '}
                      <span className="text-slate-500">off</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {formatNumber(node.queue_in)} / {formatNumber(node.queue_out)}
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {node.queue_drop > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <AlertTriangle className="w-3 h-3" /> {node.queue_drop}
                        </span>
                      ) : (
                        <span className="text-slate-500">0</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {node.matches_local} / {node.matches_remote}
                    </td>
                    <td className="py-3 pl-3">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono text-slate-200">{node.cpu_utilization ?? 18}%</span>
                        {node.memory_used_mb && (
                          <span className="text-slate-500 font-mono">({node.memory_used_mb} MB)</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
