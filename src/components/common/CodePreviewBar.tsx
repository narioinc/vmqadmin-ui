import React, { useState } from 'react';
import { Check, Copy, Terminal, Globe } from 'lucide-react';

interface CodePreviewBarProps {
  cliCommand: string;
  curlCommand?: string;
  compact?: boolean;
}

export const CodePreviewBar: React.FC<CodePreviewBarProps> = ({ cliCommand, curlCommand, compact = false }) => {
  const [mode, setMode] = useState<'cli' | 'curl'>('cli');
  const [copied, setCopied] = useState(false);

  const activeText = mode === 'cli' || !curlCommand ? cliCommand : curlCommand;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className={`rounded-lg border border-slate-800 bg-slate-950/90 ${compact ? 'p-2' : 'p-2.5'} text-xs`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {curlCommand ? (
            <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setMode('cli')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  mode === 'cli' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Terminal className="w-3 h-3" />
                vmq-admin
              </button>
              <button
                type="button"
                onClick={() => setMode('curl')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  mode === 'curl' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe className="w-3 h-3" />
                HTTP API
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 text-[11px] font-mono shrink-0">
              <Terminal className="w-3 h-3" /> CLI
            </span>
          )}
          <code className="font-mono text-slate-200 truncate select-all">{activeText}</code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          title="Copy command"
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 shrink-0 transition"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span className="text-[11px]">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
    </div>
  );
};
