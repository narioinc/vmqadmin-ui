import React, { useCallback, useEffect, useState } from 'react';
import { Key, Sliders, Plus, Trash2, Save, RefreshCw } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { ApiKeyScope, VmqApiKey, VmqRuntimeSetting } from '../types/vernemq';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

export const SettingsApiKeysView: React.FC = () => {
  const { client, connection, nodesStatus, notify } = useCluster();
  const [apiKeys, setApiKeys] = useState<VmqApiKey[]>([]);
  const [settings, setSettings] = useState<VmqRuntimeSetting[]>(() => client.getRuntimeSettings());
  const [draftValues, setDraftValues] = useState<Record<string, string | number | boolean>>({});
  const [applyAllNodes, setApplyAllNodes] = useState(true);
  const [targetNode, setTargetNode] = useState('');

  const [keyMode, setKeyMode] = useState<'create' | 'add'>('create');
  const [customKeyValue, setCustomKeyValue] = useState('');
  const [scope, setScope] = useState<ApiKeyScope>('mgmt');
  const [expires, setExpires] = useState('');
  const [note, setNote] = useState('');

  const loadKeys = useCallback(
    async (silent = true) => {
      try {
        const list = await client.fetchApiKeys(silent);
        setApiKeys(list);
      } catch (e) {
        notify('error', 'Failed to fetch API keys', e instanceof Error ? e.message : String(e));
      }
    },
    [client, notify]
  );

  useEffect(() => {
    loadKeys(true);
  }, [loadKeys]);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const out = await client.createOrAddApiKey(
        keyMode,
        customKeyValue.trim(),
        scope,
        expires.trim() || 'never',
        note.trim() || undefined
      );
      notify('success', `API key (${scope}) ready`, out);
      setCustomKeyValue('');
      setNote('');
      await loadKeys(true);
    } catch (err) {
      notify('error', 'API key creation failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteKey = async (key: string) => {
    try {
      await client.deleteApiKey(key);
      notify('info', 'Deleted HTTP API key');
      await loadKeys(true);
    } catch (err) {
      notify('error', 'Failed to delete API key', err instanceof Error ? err.message : String(err));
    }
  };

  const handleApplySetting = async (s: VmqRuntimeSetting) => {
    const val = draftValues[s.key] !== undefined ? draftValues[s.key] : s.value;
    try {
      const out = await client.setRuntimeParameter(s.key, val, applyAllNodes, targetNode || undefined);
      setSettings(client.getRuntimeSettings());
      notify('success', `Applied ${s.key}=${String(val)}`, out);
    } catch (err) {
      notify('error', `Failed to set ${s.key}`, err instanceof Error ? err.message : String(err));
    }
  };

  const keyPreview = buildCommandArtifacts(
    ['api-key', keyMode],
    {
      scope,
      ...(keyMode === 'add' ? { key: customKeyValue || '<SECRET_KEY>' } : {}),
      ...(expires ? { expires } : {}),
    },
    {},
    connection
  );

  return (
    <div className="space-y-6">
      {/* HTTP API Keys Management */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                HTTP Management API Keys (`vmq-admin api-key`)
              </h2>
              <p className="text-xs text-slate-400">
                Create scoped keys (`mgmt`, `status`, `metrics`, `health`) with optional UTC expiration timestamps
              </p>
            </div>
          </div>
          <button
            onClick={() => loadKeys(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" /> `api-key show`
          </button>
        </div>

        <form onSubmit={handleCreateKey} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end text-xs">
          <div>
            <label className="block text-slate-400 mb-1">Action</label>
            <select
              value={keyMode}
              onChange={(e) => setKeyMode(e.target.value as 'create' | 'add')}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            >
              <option value="create">create (Generate / Optional)</option>
              <option value="add">add (Explicit `key=...`)</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Scope (`scope=...`)</label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as ApiKeyScope)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
            >
              <option value="mgmt">mgmt (/api/v1/*)</option>
              <option value="metrics">metrics (/metrics)</option>
              <option value="status">status (/status.json)</option>
              <option value="health">health (/health/*)</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Custom Key Value {keyMode === 'create' ? '(optional)' : ''}</label>
            <input
              type="text"
              required={keyMode === 'add'}
              value={customKeyValue}
              onChange={(e) => setCustomKeyValue(e.target.value)}
              placeholder="Auto-generate random secret"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Expires (`YYYY-MM-DDTHH:MM:SSZ`)</label>
            <input
              type="text"
              value={expires}
              onChange={(e) => setExpires(e.target.value)}
              placeholder="never"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" /> {keyMode === 'create' ? 'Create Key' : 'Add Key'}
          </button>
        </form>

        <CodePreviewBar cliCommand={keyPreview.cliString} curlCommand={keyPreview.curlString} compact />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase text-[11px]">
                <th className="py-2.5 px-3">API Key Token</th>
                <th className="py-2.5 px-3">Scope</th>
                <th className="py-2.5 px-3">Expires</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3 text-right">Revoke</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {apiKeys.map((k) => (
                <tr key={k.key} className="hover:bg-slate-800/35">
                  <td className="py-2.5 px-3 font-mono text-slate-100">{k.key}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 font-mono text-cyan-300">
                      {k.scope}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-300">{k.expires}</td>
                  <td className="py-2.5 px-3 text-slate-400">{k.note || '—'}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => handleDeleteKey(k.key)}
                      title="vmq-admin api-key delete"
                      className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Runtime Broker Config (vmq-admin set) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Runtime Broker Configuration (`vmq-admin set`)
              </h2>
              <p className="text-xs text-slate-400">
                Hot-update Erlang application environment parameters across the entire cluster (`--all`) or a target node
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200">
              <input
                type="checkbox"
                checked={applyAllNodes}
                onChange={(e) => setApplyAllNodes(e.target.checked)}
              />
              <span>Broadcast `--all` cluster nodes</span>
            </label>
            {!applyAllNodes && (
              <select
                value={targetNode}
                onChange={(e) => setTargetNode(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-100"
              >
                {nodesStatus.map((n) => (
                  <option key={n.node} value={n.node}>
                    {n.node}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {settings.map((s) => {
            const currentVal = draftValues[s.key] !== undefined ? draftValues[s.key] : s.value;
            return (
              <div
                key={s.key}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex flex-col justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono font-semibold text-cyan-300">{s.key}</code>
                    <span className="text-[11px] font-mono text-slate-500">default: {String(s.default_value)}</span>
                  </div>
                  <p className="text-slate-400 mt-1 leading-relaxed">{s.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  {s.type === 'boolean' ? (
                    <select
                      value={String(currentVal)}
                      onChange={(e) => setDraftValues({ ...draftValues, [s.key]: e.target.value === 'true' })}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-slate-100"
                    >
                      <option value="true">true (on)</option>
                      <option value="false">false (off)</option>
                    </select>
                  ) : (
                    <input
                      type={s.type === 'integer' ? 'number' : 'text'}
                      value={String(currentVal)}
                      onChange={(e) =>
                        setDraftValues({
                          ...draftValues,
                          [s.key]: s.type === 'integer' ? Number(e.target.value) : e.target.value,
                        })
                      }
                      className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-slate-100"
                    />
                  )}

                  <button
                    onClick={() => handleApplySetting(s)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 font-medium text-white"
                  >
                    <Save className="w-3.5 h-3.5" /> Apply (`set`)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
