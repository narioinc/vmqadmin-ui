import React, { useCallback, useEffect, useState } from 'react';
import { Database, Search, Trash2, RefreshCw, Plus, FileJson, X } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqRetainedMessage } from '../types/vernemq';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

export const RetainedView: React.FC = () => {
  const { client, connection, notify, refreshClusterSummary } = useCluster();
  const [messages, setMessages] = useState<VmqRetainedMessage[]>([]);
  const [topicFilter, setTopicFilter] = useState('');
  const [mountpointFilter, setMountpointFilter] = useState('');
  const [selected, setSelected] = useState<VmqRetainedMessage | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);

  const [pubMountpoint, setPubMountpoint] = useState('');
  const [pubTopic, setPubTopic] = useState('grid/tariffs/eu-west');
  const [pubQos, setPubQos] = useState<0 | 1 | 2>(1);
  const [pubPayload, setPubPayload] = useState('{\n  "currency": "EUR",\n  "kwh_rate": 0.249,\n  "tier": "solar-midday"\n}');

  const loadRetained = useCallback(
    async (silent = true) => {
      try {
        const list = await client.fetchRetained(topicFilter || undefined, mountpointFilter || undefined, silent);
        setMessages(list);
      } catch (e) {
        notify('error', 'Failed to fetch retained messages', e instanceof Error ? e.message : String(e));
      }
    },
    [client, topicFilter, mountpointFilter, notify]
  );

  useEffect(() => {
    loadRetained(true);
  }, [loadRetained]);

  const handleDelete = async (msg: VmqRetainedMessage) => {
    try {
      const out = await client.deleteRetained(msg.mountpoint, msg.topic);
      notify('success', `Deleted retained message on ${msg.topic}`, out);
      if (selected?.topic === msg.topic && selected?.mountpoint === msg.mountpoint) {
        setSelected(null);
      }
      await Promise.all([loadRetained(true), refreshClusterSummary()]);
    } catch (e) {
      notify('error', 'Failed to delete retained message', e instanceof Error ? e.message : String(e));
    }
  };

  const handleSimulatedPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTopic.trim()) return;
    await client.publishSimulatedRetained(pubMountpoint.trim(), pubTopic.trim(), pubPayload, pubQos);
    notify('success', `Published retained message to ${pubTopic.trim()}`);
    setShowPublishModal(false);
    await Promise.all([loadRetained(true), refreshClusterSummary()]);
  };

  const formatPayload = (raw: string) => {
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  };

  const showCmd = buildCommandArtifacts(
    ['retain', 'show'],
    {},
    {
      payload: true,
      topic: topicFilter || undefined,
      mountpoint: mountpointFilter || undefined,
    },
    connection
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Database className="w-5 h-5 text-cyan-400" />
            Retained Message Store (`vmq_retain_srv`)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect cluster-replicated retained payloads (`vmq-admin retain show --payload`) and purge stale topics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadRetained(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Query Store
          </button>
          {connection.mode === 'simulator' && (
            <button
              onClick={() => setShowPublishModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Simulate Retained Publish
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              placeholder="Filter --topic=grid/tariffs/..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={mountpointFilter}
            onChange={(e) => setMountpointFilter(e.target.value)}
            placeholder='--mountpoint= ("" for default)'
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <CodePreviewBar cliCommand={showCmd.cliString} curlCommand={showCmd.curlString} compact />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Retained Topic List */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">MQTT Topic & Mountpoint</th>
                  <th className="py-3 px-3">QoS</th>
                  <th className="py-3 px-3">Size</th>
                  <th className="py-3 px-3">Payload Preview</th>
                  <th className="py-3 px-4 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {messages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No retained messages found matching filter.
                    </td>
                  </tr>
                ) : (
                  messages.map((m) => (
                    <tr
                      key={`${m.mountpoint}:${m.topic}`}
                      onClick={() => setSelected(m)}
                      className={`cursor-pointer transition ${
                        selected?.topic === m.topic && selected?.mountpoint === m.mountpoint
                          ? 'bg-cyan-500/10'
                          : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-cyan-300">{m.topic}</div>
                        <div className="text-[11px] text-slate-500">
                          mp: <code>{m.mountpoint || '""'}</code> • {m.node}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-200">QoS {m.qos}</td>
                      <td className="py-3 px-3 font-mono text-slate-300">{m.size_bytes} B</td>
                      <td className="py-3 px-3 font-mono text-slate-400 max-w-xs truncate">{m.payload}</td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleDelete(m)}
                          title="vmq-admin retain delete"
                          className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payload Inspector Panel */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <FileJson className="w-3.5 h-3.5 text-cyan-400" /> Retained Payload Inspector
                  </div>
                  <h3 className="text-sm font-mono font-semibold text-slate-100 mt-1 break-all">{selected.topic}</h3>
                </div>
                <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-slate-500">Mountpoint</div>
                  <div className="font-mono text-slate-200">{selected.mountpoint || '"" (default)'}</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-slate-500">Size / QoS</div>
                  <div className="font-mono text-slate-200">
                    {selected.size_bytes} bytes • QoS {selected.qos}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Decoded Payload</div>
                <pre className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs font-mono text-emerald-300 overflow-x-auto max-h-64">
                  {formatPayload(selected.payload)}
                </pre>
              </div>

              <CodePreviewBar
                cliCommand={`vmq-admin retain delete mountpoint="${selected.mountpoint}" topic="${selected.topic}"`}
                compact
              />
            </div>
          ) : (
            <div className="py-16 text-center text-slate-500 text-xs">
              Select a retained topic row to inspect its formatted JSON/UTF-8 payload and CLI purge command.
            </div>
          )}
        </div>
      </div>

      {/* Simulate Publish Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">Publish Simulated Retained Message</h3>
              <button onClick={() => setShowPublishModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSimulatedPublish} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-400 mb-1">Topic</label>
                  <input
                    type="text"
                    required
                    value={pubTopic}
                    onChange={(e) => setPubTopic(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">QoS</label>
                  <select
                    value={pubQos}
                    onChange={(e) => setPubQos(Number(e.target.value) as 0 | 1 | 2)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                  >
                    <option value={0}>QoS 0</option>
                    <option value={1}>QoS 1</option>
                    <option value={2}>QoS 2</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Mountpoint (optional)</label>
                <input
                  type="text"
                  value={pubMountpoint}
                  onChange={(e) => setPubMountpoint(e.target.value)}
                  placeholder='"" (default)'
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Payload</label>
                <textarea
                  rows={5}
                  value={pubPayload}
                  onChange={(e) => setPubPayload(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold text-white">
                  Store Retained Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
