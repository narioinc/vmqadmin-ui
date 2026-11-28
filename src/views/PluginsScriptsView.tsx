import React, { useCallback, useEffect, useState } from 'react';
import { Puzzle, FileCode2, Play, Square, RefreshCw, Plus, RotateCw } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { VmqLuaScript, VmqPlugin } from '../types/vernemq';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { buildCommandArtifacts } from '../utils/cliTranslator';

export const PluginsScriptsView: React.FC = () => {
  const { client, connection, notify } = useCluster();
  const [plugins, setPlugins] = useState<VmqPlugin[]>([]);
  const [scripts, setScripts] = useState<VmqLuaScript[]>([]);
  const [showInternal, setShowInternal] = useState(true);
  const [customPluginName, setCustomPluginName] = useState('');
  const [customPluginPath, setCustomPluginPath] = useState('');
  const [newScriptPath, setNewScriptPath] = useState('/usr/share/vernemq/lua/auth/mongodb_mtls.lua');
  const [selectedScript, setSelectedScript] = useState<VmqLuaScript | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(
    async (silent = true) => {
      try {
        const [pl, sc] = await Promise.all([
          client.fetchPlugins(showInternal, silent),
          client.fetchLuaScripts(silent),
        ]);
        setPlugins(pl);
        setScripts(sc);
        setSelectedScript((prev) => prev || sc[0] || null);
      } catch (e) {
        notify('error', 'Failed to load plugins/scripts', e instanceof Error ? e.message : String(e));
      }
    },
    [client, showInternal, notify]
  );

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  const handleTogglePlugin = async (name: string, enable: boolean, path?: string) => {
    setBusy(true);
    try {
      const out = await client.togglePlugin(name, enable, path);
      notify('success', `Plugin ${name} ${enable ? 'enabled' : 'disabled'}`, out);
      setCustomPluginName('');
      setCustomPluginPath('');
      await loadData(true);
    } catch (e) {
      notify('error', 'Plugin operation failed', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const handleScriptAction = async (action: 'load' | 'reload', path: string) => {
    if (!path.trim()) return;
    setBusy(true);
    try {
      const out = await client.loadOrReloadLuaScript(action, path.trim());
      notify('success', `Lua script ${action}ed`, out);
      await loadData(true);
    } catch (e) {
      notify('error', `Lua script ${action} failed`, e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const pluginShowCmd = buildCommandArtifacts(
    ['plugin', 'show'],
    {},
    showInternal ? { internal: true } : {},
    connection
  );

  return (
    <div className="space-y-6">
      {/* Plugins Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <Puzzle className="w-5 h-5 text-cyan-400" />
              Erlang Plugins & `vmq_diversity` Lua Scripts
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enable/disable OTP plugin applications (`vmq-admin plugin`) and hot-reload Lua auth scripts (`vmq-admin script`)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showInternal}
                onChange={(e) => setShowInternal(e.target.checked)}
              />
              <span>Include `--internal`</span>
            </label>
            <button
              onClick={() => loadData(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>

        <CodePreviewBar cliCommand={pluginShowCmd.cliString} curlCommand={pluginShowCmd.curlString} compact />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plugins.map((p) => {
            const running = p.Status === 'running';
            return (
              <div
                key={p.Plugin}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-semibold text-slate-100">{p.Plugin}</span>
                      <div className="text-[11px] text-slate-500">
                        OTP {p.Type} {p.Internal ? '• core internal' : ''}
                      </div>
                    </div>
                    <StatusBadge status={p.Status} pulse />
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{p.Description}</p>
                  {p.Hooks.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {p.Hooks.map((h) => (
                        <span
                          key={h}
                          className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[10px] text-cyan-300"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {!p.Internal && (
                  <div className="pt-2 border-t border-slate-800 flex justify-end">
                    {running ? (
                      <button
                        disabled={busy}
                        onClick={() => handleTogglePlugin(p.Plugin, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-xs text-amber-300"
                      >
                        <Square className="w-3 h-3" /> Disable (`--name={p.Plugin}`)
                      </button>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() => handleTogglePlugin(p.Plugin, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs text-emerald-300"
                      >
                        <Play className="w-3 h-3" /> Enable (`--name={p.Plugin}`)
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Enable External OTP Plugin */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customPluginName.trim()) {
              handleTogglePlugin(customPluginName.trim(), true, customPluginPath.trim() || undefined);
            }
          }}
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end text-xs"
        >
          <div>
            <label className="block text-slate-400 mb-1">Custom OTP Plugin Name (`--name=...`)</label>
            <input
              type="text"
              required
              value={customPluginName}
              onChange={(e) => setCustomPluginName(e.target.value)}
              placeholder="vmq_custom_kafka"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Compiled Erlang Release Path (`--path=...`, optional)</label>
            <input
              type="text"
              value={customPluginPath}
              onChange={(e) => setCustomPluginPath(e.target.value)}
              placeholder="/opt/vernemq/plugins/vmq_custom_kafka"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Load & Enable Plugin
          </button>
        </form>
      </div>

      {/* Lua Scripts Section (vmq_diversity) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                `vmq_diversity` Lua Scripts (`vmq-admin script show | load | reload`)
              </h3>
              <p className="text-xs text-slate-400">
                Manage Luerl VM scripts for PostgreSQL, MySQL, Redis, MongoDB, and custom Lua auth hooks
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newScriptPath}
            onChange={(e) => setNewScriptPath(e.target.value)}
            placeholder="/usr/share/vernemq/lua/auth/postgres.lua"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-100"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => handleScriptAction('load', newScriptPath)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shrink-0"
          >
            Load Script (`script load`)
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            {scripts.map((sc) => (
              <div
                key={sc.path}
                onClick={() => setSelectedScript(sc)}
                className={`rounded-xl border p-3.5 cursor-pointer transition text-xs ${
                  selectedScript?.path === sc.path
                    ? 'border-cyan-500/60 bg-cyan-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono font-semibold text-slate-100 break-all">{sc.path}</code>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleScriptAction('reload', sc.path);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 shrink-0"
                  >
                    <RotateCw className="w-3 h-3" /> Reload
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {sc.state_providers.map((sp) => (
                    <span key={sp} className="px-2 py-0.5 rounded bg-slate-900 font-mono text-[11px] text-emerald-300">
                      {sp}
                    </span>
                  ))}
                </div>
                <div className="mt-1.5 text-[11px] text-slate-500">
                  Last reloaded: {new Date(sc.last_reloaded).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          {selectedScript && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-cyan-300">{selectedScript.path}</span>
                <StatusBadge status={selectedScript.status} />
              </div>
              <pre className="text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                {selectedScript.content_preview}
              </pre>
              <CodePreviewBar cliCommand={`vmq-admin script reload path=${selectedScript.path}`} compact />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
