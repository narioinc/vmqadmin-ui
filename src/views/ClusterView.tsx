import React, { useCallback, useEffect, useState } from 'react';
import {
  GitFork,
  Plus,
  LogOut,
  Play,
  Square,
  RefreshCw,
  AlertTriangle,
  Server,
} from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqClusterMember } from '../types/vernemq';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

export const ClusterView: React.FC = () => {
  const { client, connection, nodesStatus, refreshClusterSummary, notify } = useCluster();
  const [members, setMembers] = useState<VmqClusterMember[]>([]);
  const [discoveryNode, setDiscoveryNode] = useState('VerneMQ@10.0.1.11');
  const [newNodeName, setNewNodeName] = useState('VerneMQ@10.0.1.14');
  const [leaveModalNode, setLeaveModalNode] = useState<string | null>(null);
  const [killSessionsOnLeave, setKillSessionsOnLeave] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadMembers = useCallback(async (silent = true) => {
    try {
      const data = await client.fetchClusterMembers(silent);
      setMembers(data);
    } catch (e) {
      notify('error', 'Failed to fetch cluster members', e instanceof Error ? e.message : String(e));
    }
  }, [client, notify]);

  useEffect(() => {
    loadMembers(true);
  }, [loadMembers, nodesStatus]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discoveryNode.trim()) return;
    setBusy(true);
    try {
      const msg = await client.joinCluster(discoveryNode.trim(), newNodeName.trim());
      notify('success', 'Cluster join executed', msg);
      await Promise.all([loadMembers(true), refreshClusterSummary()]);
      setNewNodeName(`VerneMQ@10.0.1.${12 + members.length}`);
    } catch (err) {
      notify('error', 'Cluster join failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!leaveModalNode) return;
    setBusy(true);
    try {
      const msg = await client.leaveCluster(leaveModalNode, killSessionsOnLeave);
      notify('success', `Cluster leave (${killSessionsOnLeave ? 'forced' : 'graceful'})`, msg);
      setLeaveModalNode(null);
      await Promise.all([loadMembers(true), refreshClusterSummary()]);
    } catch (err) {
      notify('error', 'Cluster leave failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleNodeAction = async (node: string, action: 'start' | 'stop') => {
    setBusy(true);
    try {
      const msg = await client.setNodeState(node, action);
      notify('success', `Node ${action} executed`, msg);
      await Promise.all([loadMembers(true), refreshClusterSummary()]);
    } catch (err) {
      notify('error', `Node ${action} failed`, err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const showPreview = buildCommandArtifacts(['cluster', 'show'], {}, {}, connection);
  const joinPreview = buildCommandArtifacts(
    ['cluster', 'join'],
    { 'discovery-node': discoveryNode || 'VerneMQ@10.0.1.11' },
    {},
    connection
  );

  return (
    <div className="space-y-6">
      {/* Header + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <GitFork className="w-5 h-5 text-cyan-400" />
            Cluster Membership & Node Lifecycle
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage Erlang discovery gossip, graceful listener drain, session migration, and node runtime status
          </p>
        </div>
        <button
          onClick={() => loadMembers(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Run `cluster show`
        </button>
      </div>

      <CodePreviewBar cliCommand={showPreview.cliString} curlCommand={showPreview.curlString} />

      {/* Cluster Nodes Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {nodesStatus.map((ns) => {
          const member = members.find((m) => m.Node === ns.node);
          const isRunning = ns.status === 'running';
          return (
            <div
              key={ns.node}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                      <Server className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-mono font-semibold text-slate-100">{ns.node}</h3>
                      <p className="text-[11px] text-slate-400">
                        VerneMQ {ns.version || '2.0.1'} • Ready: {String(member?.Ready ?? isRunning)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={ns.status} pulse />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-2.5">
                    <div className="text-slate-400 text-[11px]">Online / Offline</div>
                    <div className="font-mono font-semibold text-slate-100 mt-0.5">
                      {ns.active_sessions} / {ns.offline_sessions ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-2.5">
                    <div className="text-slate-400 text-[11px]">Routes (Local/Rem)</div>
                    <div className="font-mono font-semibold text-slate-100 mt-0.5">
                      {ns.matches_local} / {ns.matches_remote}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-2.5">
                    <div className="text-slate-400 text-[11px]">Queue In</div>
                    <div className="font-mono text-cyan-300 mt-0.5">{ns.queue_in.toLocaleString()}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-2.5">
                    <div className="text-slate-400 text-[11px]">Queue Out</div>
                    <div className="font-mono text-emerald-300 mt-0.5">{ns.queue_out.toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800">
                <div className="flex items-center gap-1.5">
                  {isRunning ? (
                    <button
                      disabled={busy}
                      onClick={() => handleNodeAction(ns.node, 'stop')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-amber-300"
                      title="vmq-admin node stop"
                    >
                      <Square className="w-3 h-3" /> Stop Node
                    </button>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => handleNodeAction(ns.node, 'start')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs text-emerald-300"
                      title="vmq-admin node start"
                    >
                      <Play className="w-3 h-3" /> Start Node
                    </button>
                  )}
                </div>

                <button
                  disabled={busy || nodesStatus.length <= 1}
                  onClick={() => {
                    setLeaveModalNode(ns.node);
                    setKillSessionsOnLeave(ns.status === 'leaving');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs text-rose-300 disabled:opacity-40"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {ns.status === 'leaving' ? 'Finalize Leave (-k)' : 'Leave Cluster'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Join Node Form */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-slate-100">Join Node to Cluster (`vmq-admin cluster join`)</h3>
        </div>
        <form onSubmit={handleJoin} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Discovery Peer (`discovery-node=...`)</label>
            <input
              type="text"
              required
              value={discoveryNode}
              onChange={(e) => setDiscoveryNode(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
              placeholder="VerneMQ@10.0.1.11"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Target / Joining Erlang Node {connection.mode === 'simulator' ? '(Simulated)' : '(--node)'}
            </label>
            <input
              type="text"
              value={newNodeName}
              onChange={(e) => setNewNodeName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
              placeholder="VerneMQ@10.0.1.14"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-sm font-medium text-white transition disabled:opacity-50"
          >
            Join Cluster
          </button>
        </form>
        <CodePreviewBar cliCommand={joinPreview.cliString} curlCommand={joinPreview.curlString} compact />
      </div>

      {/* Leave Cluster Modal */}
      {leaveModalNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-amber-300">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-base font-semibold text-slate-100">Remove {leaveModalNode} from Cluster</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              VerneMQ supports two-stage cluster departure: Stage 1 stops MQTT listeners on{' '}
              <code className="text-cyan-300">{leaveModalNode}</code> so clients gracefully reconnect to peer nodes.
              Stage 2 (<code className="text-amber-300">-k / --kill_sessions</code>) forcefully disconnects remaining
              sessions, migrates offline queues, and removes the node.
            </p>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={killSessionsOnLeave}
                onChange={(e) => setKillSessionsOnLeave(e.target.checked)}
                className="mt-0.5 rounded border-slate-700 bg-slate-900 text-cyan-500"
              />
              <div className="text-xs">
                <div className="font-medium text-slate-200">
                  Force session teardown & finalize removal (`-k` / `--kill_sessions`)
                </div>
                <div className="text-slate-400 mt-0.5">
                  Leave unchecked to only suspend MQTT listeners and initiate graceful drain first.
                </div>
              </div>
            </label>

            <CodePreviewBar
              cliCommand={`vmq-admin cluster leave node=${leaveModalNode}${killSessionsOnLeave ? ' -k' : ''}`}
              curlCommand={`curl -s -u "<API_KEY>:" "${connection.baseUrl.replace(/\/+$/, '')}/api/v1/cluster/leave?node=${encodeURIComponent(
                leaveModalNode
              )}${killSessionsOnLeave ? '&--kill_sessions=true' : ''}"`}
              compact
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setLeaveModalNode(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleLeave}
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
              >
                {killSessionsOnLeave ? 'Force Leave & Remove Node' : 'Start Graceful Drain'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
