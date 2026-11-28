import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Search, RefreshCw, FileText, X, Copy, Check } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqMetricEntry } from '../types/vernemq';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';
import { formatPrometheusExposition } from '../utils/prometheus';

const CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Metrics' },
  { id: 'mqtt', label: 'MQTT Packets' },
  { id: 'queue', label: 'Session Queues' },
  { id: 'router', label: 'Routing Trie' },
  { id: 'retain', label: 'Retain Store' },
  { id: 'cluster', label: 'Cluster Comms' },
  { id: 'socket', label: 'Sockets & Bytes' },
  { id: 'webhooks', label: 'Webhooks' },
  { id: 'system', label: 'BEAM VM' },
];

export const MetricsView: React.FC = () => {
  const { client, connection, notify } = useCluster();
  const [metrics, setMetrics] = useState<VmqMetricEntry[]>([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [showRawModal, setShowRawModal] = useState(false);
  const [copiedRaw, setCopiedRaw] = useState(false);

  const loadMetrics = useCallback(async () => {
    try {
      const list = await client.fetchMetrics();
      setMetrics(list);
    } catch (e) {
      notify('error', 'Failed to scrape /metrics', e instanceof Error ? e.message : String(e));
    }
  }, [client, notify]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const filtered = metrics.filter((m) => {
    if (category !== 'all' && m.category !== category) return false;
    if (search && !m.name.toLowerCase().includes(search.toLowerCase()) && !m.description.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  const showCmd = buildCommandArtifacts(['metrics', 'show'], {}, {}, connection);
  const rawExposition = formatPrometheusExposition(metrics);

  const handleCopyRaw = () => {
    navigator.clipboard.writeText(rawExposition);
    setCopiedRaw(true);
    setTimeout(() => setCopiedRaw(false), 1600);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            Prometheus & Broker Telemetry (`vmq-admin metrics show`)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect counters & gauges across MQTT 3.1.1/5.0 frames, Erlang queues, routing trie, and BEAM scheduler
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRawModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-cyan-300"
          >
            <FileText className="w-3.5 h-3.5" />
            View `/metrics` Exposition
          </button>
          <button
            onClick={loadMetrics}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Scrape Now
          </button>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                category === cat.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search metric name or description (e.g. mqtt_publish, netsplit, router_memory)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <CodePreviewBar
          cliCommand={showCmd.cliString}
          curlCommand={`curl -s -H "Accept: text/plain" "${connection.baseUrl.replace(/\/+$/, '')}/metrics"`}
          compact
        />
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((m, idx) => (
          <div
            key={`${m.name}-${idx}`}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between gap-2"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <code className="font-mono text-xs font-semibold text-cyan-300 break-all">{m.name}</code>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase shrink-0 ${
                    m.type === 'gauge'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-indigo-500/15 text-indigo-300'
                  }`}
                >
                  {m.type}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{m.description}</p>
            </div>

            <div className="flex items-baseline justify-between pt-2 border-t border-slate-800/80">
              <span className="text-xl font-mono font-bold text-slate-100">{m.value.toLocaleString()}</span>
              {Object.keys(m.labels).length > 0 && (
                <span className="text-[11px] font-mono text-slate-500">
                  {Object.entries(m.labels)
                    .map(([k, v]) => `${k}="${v}"`)
                    .join(', ')}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Raw Prometheus Exposition Modal */}
      {showRawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-100">Prometheus Text Exposition (`GET /metrics`)</h3>
                <p className="text-xs text-slate-400">OpenMetrics / Prometheus 0.0.4 scrape output</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyRaw}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-xs text-slate-200"
                >
                  {copiedRaw ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedRaw ? 'Copied' : 'Copy'}
                </button>
                <button onClick={() => setShowRawModal(false)} className="p-1 text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs font-mono text-slate-200 overflow-y-auto max-h-[65vh] leading-relaxed">
              {rawExposition}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
