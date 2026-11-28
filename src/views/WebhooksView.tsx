import React, { useCallback, useEffect, useState } from 'react';
import { Webhook, Plus, Trash2, RefreshCw, DatabaseZap, Zap } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqWebhook, VmqWebhookCacheStat, WebhookHookName } from '../types/vernemq';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

const ALL_WEBHOOK_HOOKS: WebhookHookName[] = [
  'auth_on_register',
  'auth_on_publish',
  'auth_on_subscribe',
  'on_register',
  'on_publish',
  'on_subscribe',
  'on_unsubscribe',
  'on_deliver',
  'on_offline_message',
  'on_client_wakeup',
  'on_client_offline',
  'on_client_gone',
  'auth_on_register_m5',
  'auth_on_publish_m5',
  'auth_on_subscribe_m5',
  'on_register_m5',
  'on_publish_m5',
  'on_subscribe_m5',
  'on_unsubscribe_m5',
  'on_deliver_m5',
  'on_auth_m5',
];

export const WebhooksView: React.FC = () => {
  const { client, connection, notify } = useCluster();
  const [webhooks, setWebhooks] = useState<VmqWebhook[]>([]);
  const [cacheStats, setCacheStats] = useState<VmqWebhookCacheStat[]>([]);
  const [hook, setHook] = useState<WebhookHookName>('auth_on_register_m5');
  const [endpoint, setEndpoint] = useState('https://auth-gateway.internal.corp/vmq/m5/register');
  const [base64payload, setBase64payload] = useState(false);
  const [noPayload, setNoPayload] = useState(false);
  const [timeoutMs, setTimeoutMs] = useState(5000);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(
    async (silent = true) => {
      try {
        const [wh, cs] = await Promise.all([
          client.fetchWebhooks(silent),
          client.fetchWebhookCacheStats(silent),
        ]);
        setWebhooks(wh);
        setCacheStats(cs);
      } catch (e) {
        notify('error', 'Failed to fetch webhooks', e instanceof Error ? e.message : String(e));
      }
    },
    [client, notify]
  );

  useEffect(() => {
    loadAll(true);
  }, [loadAll]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!endpoint.trim()) return;
    setBusy(true);
    try {
      const out = await client.registerWebhook(hook, endpoint.trim(), {
        base64payload: base64payload || undefined,
        no_payload: noPayload || undefined,
        response_timeout: timeoutMs,
      });
      notify('success', `Registered webhook on ${hook}`, out);
      await loadAll(true);
    } catch (err) {
      notify('error', 'Webhook registration failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeregister = async (w: VmqWebhook) => {
    setBusy(true);
    try {
      const out = await client.deregisterWebhook(w.hook, w.endpoint);
      notify('success', `Deregistered ${w.hook}`, out);
      await loadAll(true);
    } catch (err) {
      notify('error', 'Deregister failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleClearCache = async (targetHook?: string) => {
    setBusy(true);
    try {
      const out = await client.clearWebhookCache(targetHook);
      notify('success', targetHook ? `Cleared cache for ${targetHook}` : 'Cleared all webhook caches', out);
      await loadAll(true);
    } catch (err) {
      notify('error', 'Cache eviction failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const registerPreview = buildCommandArtifacts(
    ['webhooks', 'register'],
    { hook, endpoint },
    {
      base64payload: base64payload || undefined,
      no_payload: noPayload || undefined,
    },
    connection
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Webhook className="w-5 h-5 text-cyan-400" />
            HTTP Webhooks & Auth ETS Cache (`vmq_webhooks`)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Register external HTTP/HTTPS auth & lifecycle callbacks for MQTT 3.1.1 and MQTT 5.0 hooks
          </p>
        </div>
        <button
          onClick={() => loadAll(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Run `webhooks show`
        </button>
      </div>

      {/* Registered Webhooks Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">VerneMQ Lifecycle Hook</th>
                <th className="py-3 px-3">Callback Endpoint URL</th>
                <th className="py-3 px-3">Payload Flags</th>
                <th className="py-3 px-3">Health & Latency</th>
                <th className="py-3 px-4 text-right">Deregister</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {webhooks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No HTTP webhooks currently registered.
                  </td>
                </tr>
              ) : (
                webhooks.map((w) => (
                  <tr key={`${w.hook}-${w.endpoint}`} className="hover:bg-slate-800/35">
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/25 font-mono font-semibold text-cyan-300">
                        <Zap className="w-3 h-3" /> {w.hook}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-200">{w.endpoint}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-300">
                      base64={String(w.base64payload)} • no_payload={String(w.no_payload)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={w.status || 'up'} pulse />
                        {w.avg_latency_ms !== undefined && (
                          <span className="font-mono text-slate-400">{w.avg_latency_ms} ms</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        disabled={busy}
                        onClick={() => handleDeregister(w)}
                        title="vmq-admin webhooks deregister"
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

      {/* Register Webhook Form */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-slate-100">Register Webhook (`vmq-admin webhooks register`)</h3>
        </div>

        <form onSubmit={handleRegister} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Hook (`hook=...`)</label>
              <select
                value={hook}
                onChange={(e) => setHook(e.target.value as WebhookHookName)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
              >
                {ALL_WEBHOOK_HOOKS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 mb-1">HTTPS / HTTP Endpoint (`endpoint=...`)</label>
              <input
                type="url"
                required
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={base64payload}
                  onChange={(e) => setBase64payload(e.target.checked)}
                />
                <span>Base64 Encode Payload (`--base64payload=true`)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={noPayload}
                  onChange={(e) => setNoPayload(e.target.checked)}
                />
                <span>Omit PUBLISH Payload (`--no_payload=true`)</span>
              </label>
              <div className="inline-flex items-center gap-2">
                <span className="text-slate-400">Timeout (ms):</span>
                <input
                  type="number"
                  min={250}
                  value={timeoutMs}
                  onChange={(e) => setTimeoutMs(Number(e.target.value))}
                  className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold text-white"
            >
              Register Endpoint
            </button>
          </div>
        </form>

        <CodePreviewBar cliCommand={registerPreview.cliString} curlCommand={registerPreview.curlString} compact />
      </div>

      {/* Webhook ETS Cache Stats */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <DatabaseZap className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Webhook Authorization Cache (`vmq-admin webhooks cache show`)
              </h3>
              <p className="text-xs text-slate-400">
                In-memory ETS cache keyed by client/mountpoint/topic from `cache-control: max-age=...` responses
              </p>
            </div>
          </div>
          <button
            disabled={busy}
            onClick={() => handleClearCache()}
            className="px-3 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-medium text-amber-300"
          >
            Purge Entire Cache
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cacheStats.map((c) => {
            const totalLookups = c.hits + c.misses;
            const hitRatio = totalLookups > 0 ? ((c.hits / totalLookups) * 100).toFixed(1) : '100.0';
            return (
              <div key={c.hook} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <code className="font-mono font-semibold text-cyan-300">{c.hook}</code>
                  <button
                    onClick={() => handleClearCache(c.hook)}
                    className="text-[11px] text-rose-300 hover:underline"
                  >
                    Evict
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-slate-500">Cached Entries</div>
                    <div className="font-mono text-sm font-semibold text-slate-100">{c.entries.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Hit Ratio</div>
                    <div className="font-mono text-sm font-semibold text-emerald-400">{hitRatio}%</div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  hits: {c.hits.toLocaleString()} • misses: {c.misses.toLocaleString()} • {(c.memory_bytes / 1024).toFixed(1)} KB
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
