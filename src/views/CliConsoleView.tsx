import React, { useState } from 'react';
import { Terminal, Play, Sparkles } from 'lucide-react';
import { useCluster } from '../context/ClusterContext';
import { CliqueResponse } from '../types/vernemq';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { parseVmqAdminCli } from '../utils/cliTranslator';

const PRESET_COMMANDS = [
  'vmq-admin cluster show',
  'vmq-admin node status',
  'vmq-admin session show --limit=25',
  'vmq-admin listener show',
  'vmq-admin retain show --payload',
  'vmq-admin plugin show --internal',
  'vmq-admin script show',
  'vmq-admin webhooks show',
  'vmq-admin webhooks cache show',
  'vmq-admin bridge show',
  'vmq-admin metrics show',
  'vmq-admin api-key show',
  'vmq-admin set max_inflight_messages=30 --all',
];

export const CliConsoleView: React.FC = () => {
  const { client, connection, refreshClusterSummary } = useCluster();
  const [commandInput, setCommandInput] = useState('vmq-admin session show --limit=25');
  const [result, setResult] = useState<CliqueResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const translated = parseVmqAdminCli(commandInput, connection);

  const runCommand = async (cmdToRun?: string) => {
    const targetCmd = cmdToRun ?? commandInput;
    if (!targetCmd.trim()) return;
    setRunning(true);
    setError(null);
    try {
      const out = await client.executeRawCli(targetCmd);
      setResult(out);
      await refreshClusterSummary();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setResult(null);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          <Terminal className="w-5 h-5 text-cyan-400" />
          Interactive `vmq-admin` CLI & HTTP API v1 Workbench
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Execute any `vmq-admin` command directly — automatically translated to `GET /api/v1/&lt;subcommand&gt;` with Clique JSON table rendering
        </p>
      </div>

      {/* Preset Command Chips */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
        <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Quick Command Library
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_COMMANDS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCommandInput(preset);
                runCommand(preset);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-950 hover:border-cyan-500/50 text-xs font-mono text-slate-300 hover:text-cyan-300 transition"
            >
              {preset.replace(/^vmq-admin\s+/, '')}
            </button>
          ))}
        </div>
      </div>

      {/* Command Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand();
        }}
        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 flex items-center rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 focus-within:border-cyan-500">
            <span className="font-mono text-cyan-400 text-sm mr-2 select-none">$</span>
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="vmq-admin session show --client_id=ev-charger-berlin-001"
              className="w-full bg-transparent font-mono text-sm text-slate-100 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-sm font-semibold text-white shrink-0"
          >
            <Play className="w-4 h-4" />
            {running ? 'Executing...' : 'Execute'}
          </button>
        </div>

        <CodePreviewBar cliCommand={translated.cliString} curlCommand={translated.curlString} compact />
      </form>

      {/* Output Viewer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden min-h-[280px]">
        <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between text-xs font-mono text-slate-400">
          <span>HTTP Target: GET {translated.httpPath}</span>
          <span>Mode: {connection.mode.toUpperCase()}</span>
        </div>

        {error && (
          <div className="p-6 font-mono text-xs text-rose-400 whitespace-pre-wrap">{error}</div>
        )}

        {!error && !result && (
          <div className="p-12 text-center text-slate-500 text-xs font-mono">
            Press Execute or click any command chip above to inspect the Clique response payload.
          </div>
        )}

        {result?.type === 'text' && (
          <pre className="p-5 font-mono text-xs text-emerald-300 whitespace-pre-wrap leading-relaxed">
            {result.text}
          </pre>
        )}

        {result?.type === 'table' && (
          <div className="overflow-x-auto">
            {result.table.length === 0 ? (
              <div className="p-8 text-center font-mono text-xs text-slate-400">Empty table (0 rows)</div>
            ) : (
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/50 text-cyan-300">
                    {Object.keys(result.table[0]).map((col) => (
                      <th key={col} className="py-2.5 px-3 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {result.table.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/60">
                      {Object.values(row).map((val, cIdx) => (
                        <td key={cIdx} className="py-2 px-3 text-slate-200 max-w-xs truncate">
                          {typeof val === 'object' ? JSON.stringify(val) : String(val ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
