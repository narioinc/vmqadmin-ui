import React, { useEffect, useState } from 'react';
import { Activity, Play, Square, Trash2, Filter } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqTraceEvent } from '../types/vernemq';
import { mockCluster } from '../services/mockCluster';
import { CodePreviewBar } from '../components/common/CodePreviewBar';

interface TraceViewProps {
  initialClientId?: string;
}

export const TraceView: React.FC<TraceViewProps> = ({ initialClientId }) => {
  const { connection, notify } = useCluster();
  const [clientId, setClientId] = useState(initialClientId || 'ev-charger-berlin-001');
  const [mountpoint, setMountpoint] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [directionFilter, setDirectionFilter] = useState<string>('all');
  const [isTracing, setIsTracing] = useState(false);
  const [events, setEvents] = useState<VmqTraceEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<VmqTraceEvent | null>(null);

  useEffect(() => {
    if (initialClientId) {
      setClientId(initialClientId);
      setIsTracing(true);
    }
  }, [initialClientId]);

  useEffect(() => {
    if (!isTracing) return;

    if (connection.mode === 'bridge') {
      const url = `${connection.bridgeUrl.replace(/\/+$/, '')}/vmq-bridge/trace?client-id=${encodeURIComponent(
        clientId
      )}&mountpoint=${encodeURIComponent(mountpoint)}`;
      const es = new EventSource(url);
      es.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data);
          const ev: VmqTraceEvent = {
            id: `sse-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: parsed.ts || new Date().toISOString(),
            node: connection.targetNode || 'VerneMQ',
            client_id: clientId,
            mountpoint,
            session_pid: '<live>',
            direction: parsed.line.includes('SEND') ? 'MQTT SEND' : parsed.line.includes('RECV') ? 'MQTT RECV' : 'HOOK',
            frame_type: 'PUBLISH',
            details: parsed.line,
          };
          setEvents((prev) => [ev, ...prev.slice(0, 149)]);
        } catch {
          // ignore malformed SSE line
        }
      };
      es.onerror = () => {
        notify('info', 'CLI SSE bridge unavailable — falling back to simulated frame stream');
        es.close();
      };
      return () => es.close();
    }

    const timer = setInterval(() => {
      const frame = mockCluster.generateTraceFrame(clientId, topicFilter || undefined);
      setEvents((prev) => [frame, ...prev.slice(0, 149)]);
    }, 1100);

    return () => clearInterval(timer);
  }, [isTracing, clientId, mountpoint, topicFilter, connection, notify]);

  const filteredEvents = events.filter((ev) => {
    if (directionFilter !== 'all' && ev.direction !== directionFilter) return false;
    return true;
  });

  const dirColor = (dir: VmqTraceEvent['direction']) => {
    if (dir === 'MQTT RECV') return 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30';
    if (dir === 'MQTT SEND') return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
    return 'text-amber-300 bg-amber-500/15 border-amber-500/30';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            Live MQTT Client Packet Tracer (`vmq-admin trace client`)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Attach Erlang recon trace probes to a specific Client ID to inspect real-time MQTT frames & auth hook execution
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setEvents([])}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Buffer ({events.length})
          </button>
          {isTracing ? (
            <button
              onClick={() => setIsTracing(false)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
            >
              <Square className="w-3.5 h-3.5" /> Stop Trace
            </button>
          ) : (
            <button
              onClick={() => setIsTracing(true)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              <Play className="w-3.5 h-3.5" /> Start Live Trace
            </button>
          )}
        </div>
      </div>

      {/* Trace Target Controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Client ID (`client-id=...`)</label>
            <input
              type="text"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Mountpoint (`--mountpoint=...`)</label>
            <input
              type="text"
              value={mountpoint}
              onChange={(e) => setMountpoint(e.target.value)}
              placeholder='"" (default)'
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Topic Highlight Filter (optional)</label>
            <input
              type="text"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              placeholder="telemetry/..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Frame Direction
            </label>
            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"
            >
              <option value="all">All Frames & Hooks</option>
              <option value="MQTT RECV">MQTT RECV (Inbound)</option>
              <option value="MQTT SEND">MQTT SEND (Outbound)</option>
              <option value="HOOK">HOOK (Plugin Callbacks)</option>
            </select>
          </div>
        </div>

        <CodePreviewBar
          cliCommand={`vmq-admin trace client client-id=${clientId}${mountpoint ? ` --mountpoint=${mountpoint}` : ''}`}
          compact
        />
      </div>

      {/* Live Stream Console + Frame Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-950 p-4 h-[460px] overflow-y-auto font-mono text-xs space-y-1.5">
          {filteredEvents.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
              <Activity className="w-6 h-6 text-slate-600" />
              <p>Click "Start Live Trace" to stream MQTT wire frames for `{clientId}`.</p>
            </div>
          ) : (
            filteredEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => setSelectedEvent(ev)}
                className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer transition ${
                  selectedEvent?.id === ev.id
                    ? 'border-cyan-500/60 bg-cyan-500/10'
                    : 'border-slate-900 bg-slate-900/50 hover:border-slate-800'
                }`}
              >
                <span className="text-slate-500 shrink-0">
                  {new Date(ev.timestamp).toLocaleTimeString([], { hour12: false })}
                </span>
                <span className={`px-1.5 py-0.5 rounded border text-[10px] shrink-0 ${dirColor(ev.direction)}`}>
                  {ev.direction}
                </span>
                <span className="text-slate-200 break-all">{ev.details}</span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-xs space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Frame & Session Metadata</h3>
          {selectedEvent ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1 font-mono">
                <div className="text-slate-400">Erlang Session Process</div>
                <div className="text-cyan-300">
                  {selectedEvent.node} • PID {selectedEvent.session_pid}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-slate-500">Frame</div>
                  <div className="text-slate-100">{selectedEvent.frame_type}</div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-slate-500">QoS</div>
                  <div className="text-slate-100">{selectedEvent.qos ?? '-'}</div>
                </div>
              </div>
              {selectedEvent.payload_preview && (
                <div>
                  <div className="text-slate-400 mb-1">Decoded Wire Payload</div>
                  <pre className="rounded-xl bg-slate-950 border border-slate-800 p-3 font-mono text-emerald-300 overflow-x-auto">
                    {selectedEvent.payload_preview}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <p className="text-slate-500 py-12 text-center">
              Click any captured MQTT packet or hook frame to inspect Erlang PID and decoded payload bytes.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
