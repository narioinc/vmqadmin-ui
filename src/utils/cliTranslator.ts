import { ClusterConnectionConfig } from '../types/vernemq';

export interface TranslatedCommand {
  subcommandPath: string[]; // e.g. ['session', 'show']
  params: Record<string, string>; // key=val and --flag=val
  flags: string[]; // boolean flags like --cleanup, --kill_sessions
  cliString: string;
  httpPath: string; // e.g. /api/v1/session/show?limit=100
  curlString: string;
}

export function buildCommandArtifacts(
  subcommandPath: string[],
  keyArgs: Record<string, string | number | boolean | undefined>,
  flagArgs: Record<string, string | number | boolean | undefined>,
  conn: ClusterConnectionConfig
): TranslatedCommand {
  const cliParts = ['vmq-admin', ...subcommandPath];
  const query = new URLSearchParams();
  const params: Record<string, string> = {};
  const flags: string[] = [];

  for (const [k, v] of Object.entries(keyArgs)) {
    if (v === undefined || v === '') continue;
    const strVal = String(v);
    cliParts.push(k === '_positional' ? strVal : `${k}=${strVal.includes(' ') ? `"${strVal}"` : strVal}`);
    if (k === '_positional') {
      query.set('key', strVal);
      params['key'] = strVal;
    } else {
      query.set(k, strVal);
      params[k] = strVal;
    }
  }

  for (const [f, v] of Object.entries(flagArgs)) {
    if (v === undefined || v === false || v === '') continue;
    if (v === true) {
      cliParts.push(f.length === 1 ? `-${f}` : `--${f}`);
      query.set(`--${f}`, 'true');
      flags.push(f);
    } else {
      const strVal = String(v);
      cliParts.push(`--${f}=${strVal.includes(' ') ? `"${strVal}"` : strVal}`);
      query.set(`--${f}`, strVal);
      params[f] = strVal;
    }
  }

  if (conn.targetNode && !flagArgs.node && !keyArgs.node) {
    cliParts.push(`--node=${conn.targetNode}`);
    query.set('--node', conn.targetNode);
  }

  const queryStr = query.toString();
  const httpPath = `/api/v1/${subcommandPath.join('/')}${queryStr ? `?${queryStr}` : ''}`;
  const cleanBase = conn.baseUrl.replace(/\/+$/, '');
  const maskedKey = conn.apiKey ? conn.apiKey : '<API_KEY>';
  const authSnippet =
    conn.authMode === 'x-api-key'
      ? `-H "x-api-key: ${maskedKey}"`
      : `-u "${maskedKey}:"`;

  const curlString = `curl -s ${authSnippet} "${cleanBase}${httpPath}"`;

  return {
    subcommandPath,
    params,
    flags,
    cliString: cliParts.join(' '),
    httpPath,
    curlString,
  };
}

export function parseVmqAdminCli(rawInput: string, conn: ClusterConnectionConfig): TranslatedCommand {
  const trimmed = rawInput.trim().replace(/^\$\s*/, '');
  const tokens: string[] = [];
  const tokenRegex = /[^\s"']+|"([^"]*)"|'([^']*)'/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(trimmed)) !== null) {
    tokens.push(m[1] ?? m[2] ?? m[0]);
  }

  if (tokens[0] === 'vmq-admin') {
    tokens.shift();
  }

  const subcommandPath: string[] = [];
  const keyArgs: Record<string, string> = {};
  const flagArgs: Record<string, string | boolean> = {};

  for (const tok of tokens) {
    if (tok.startsWith('--')) {
      const eqIdx = tok.indexOf('=');
      if (eqIdx !== -1) {
        flagArgs[tok.slice(2, eqIdx)] = tok.slice(eqIdx + 1);
      } else {
        flagArgs[tok.slice(2)] = true;
      }
    } else if (tok.startsWith('-') && tok.length > 1) {
      flagArgs[tok.slice(1)] = true;
    } else if (tok.includes('=')) {
      const eqIdx = tok.indexOf('=');
      keyArgs[tok.slice(0, eqIdx)] = tok.slice(eqIdx + 1);
    } else if (Object.keys(keyArgs).length === 0 && Object.keys(flagArgs).length === 0 && subcommandPath.length < 3) {
      subcommandPath.push(tok);
    } else {
      keyArgs['_positional'] = tok;
    }
  }

  return buildCommandArtifacts(subcommandPath, keyArgs, flagArgs, conn);
}
