import {
  ApiKeyScope,
  CliqueResponse,
  ClusterConnectionConfig,
  CommandAuditEntry,
  StartListenerParams,
  VmqAclRule,
  VmqApiKey,
  VmqBridge,
  VmqClusterMember,
  VmqHealthReport,
  VmqListener,
  VmqLuaScript,
  VmqMetricEntry,
  VmqNodeStatusJson,
  VmqPasswdUser,
  VmqPlugin,
  VmqRetainedMessage,
  VmqRuntimeSetting,
  VmqSession,
  VmqWebhook,
  VmqWebhookCacheStat,
  WebhookHookName,
} from '../types/vernemq';
import { buildCommandArtifacts, parseVmqAdminCli } from '../utils/cliTranslator';
import { parsePrometheusMetrics } from '../utils/prometheus';
import { mockCluster } from './mockCluster';

type AuditSubscriber = (entry: CommandAuditEntry) => void;

export class VerneMQClient {
  private config: ClusterConnectionConfig;
  private auditListeners = new Set<AuditSubscriber>();

  constructor(config: ClusterConnectionConfig) {
    this.config = config;
  }

  public setConfig(config: ClusterConnectionConfig): void {
    this.config = config;
  }

  public getConfig(): ClusterConnectionConfig {
    return this.config;
  }

  public onAudit(cb: AuditSubscriber): () => void {
    this.auditListeners.add(cb);
    return () => this.auditListeners.delete(cb);
  }

  private emitAudit(entry: CommandAuditEntry): void {
    this.auditListeners.forEach((cb) => cb(entry));
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json, text/plain, */*',
    };
    if (this.config.apiKey) {
      if (this.config.authMode === 'x-api-key') {
        headers['x-api-key'] = this.config.apiKey;
      } else {
        headers['Authorization'] = `Basic ${btoa(`${this.config.apiKey}:`)}`;
      }
    }
    if (this.config.mode === 'bridge') {
      headers['x-vmq-target'] = this.config.baseUrl;
    }
    return headers;
  }

  private resolveUrl(pathAndQuery: string): string {
    if (this.config.mode === 'bridge') {
      const bridgeClean = this.config.bridgeUrl.replace(/\/+$/, '');
      return `${bridgeClean}/vmq-bridge/proxy${pathAndQuery}`;
    }
    const baseClean = this.config.baseUrl.replace(/\/+$/, '');
    return `${baseClean}${pathAndQuery}`;
  }

  private async rawFetch(pathAndQuery: string): Promise<{ status: number; ok: boolean; text: string; latencyMs: number }> {
    const t0 = performance.now();
    const res = await fetch(this.resolveUrl(pathAndQuery), {
      method: 'GET',
      headers: this.buildHeaders(),
    });
    const text = await res.text();
    const latencyMs = Math.round(performance.now() - t0);
    return { status: res.status, ok: res.ok, text, latencyMs };
  }

  public async invokeCommand<T = Record<string, unknown>>(
    subcommandPath: string[],
    keyArgs: Record<string, string | number | boolean | undefined> = {},
    flagArgs: Record<string, string | number | boolean | undefined> = {},
    silentAudit = false
  ): Promise<CliqueResponse<T>> {
    const artifacts = buildCommandArtifacts(subcommandPath, keyArgs, flagArgs, this.config);
    const t0 = performance.now();

    try {
      let response: CliqueResponse<T>;

      if (this.config.mode === 'simulator') {
        response = mockCluster.executeCliqueCommand(
          artifacts.subcommandPath,
          artifacts.params,
          artifacts.flags
        ) as CliqueResponse<T>;
      } else {
        const res = await this.rawFetch(artifacts.httpPath);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.text || 'VerneMQ API request failed'}`);
        }
        try {
          const parsed = JSON.parse(res.text);
          if (parsed && (parsed.type === 'table' || parsed.type === 'text')) {
            response = parsed as CliqueResponse<T>;
          } else if (Array.isArray(parsed)) {
            response = { type: 'table', table: parsed as T[] };
          } else {
            response = { type: 'text', text: typeof parsed === 'string' ? parsed : JSON.stringify(parsed) };
          }
        } catch {
          response = { type: 'text', text: res.text };
        }
      }

      if (!silentAudit) {
        this.emitAudit({
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          cliCommand: artifacts.cliString,
          httpMethod: 'GET',
          httpPath: artifacts.httpPath,
          curlCommand: artifacts.curlString,
          status: 'success',
          durationMs: Math.max(1, Math.round(performance.now() - t0)),
          responsePreview:
            response.type === 'text'
              ? response.text.slice(0, 180)
              : `Table (${response.table.length} row${response.table.length === 1 ? '' : 's'})`,
        });
      }

      return response;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!silentAudit) {
        this.emitAudit({
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          cliCommand: artifacts.cliString,
          httpMethod: 'GET',
          httpPath: artifacts.httpPath,
          curlCommand: artifacts.curlString,
          status: 'error',
          durationMs: Math.max(1, Math.round(performance.now() - t0)),
          responsePreview: msg,
        });
      }
      throw err;
    }
  }

  public async executeRawCli(cliInput: string): Promise<CliqueResponse> {
    const parsed = parseVmqAdminCli(cliInput, this.config);
    const t0 = performance.now();

    try {
      let response: CliqueResponse;
      if (this.config.mode === 'simulator') {
        response = mockCluster.executeCliqueCommand(parsed.subcommandPath, parsed.params, parsed.flags);
      } else {
        const res = await this.rawFetch(parsed.httpPath);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.text}`);
        try {
          const json = JSON.parse(res.text);
          response = json.type ? json : { type: 'text', text: JSON.stringify(json, null, 2) };
        } catch {
          response = { type: 'text', text: res.text };
        }
      }

      this.emitAudit({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        cliCommand: parsed.cliString,
        httpMethod: 'GET',
        httpPath: parsed.httpPath,
        curlCommand: parsed.curlString,
        status: 'success',
        durationMs: Math.max(1, Math.round(performance.now() - t0)),
        responsePreview:
          response.type === 'text' ? response.text.slice(0, 180) : `Table (${response.table.length} rows)`,
      });
      return response;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emitAudit({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        cliCommand: parsed.cliString,
        httpMethod: 'GET',
        httpPath: parsed.httpPath,
        curlCommand: parsed.curlString,
        status: 'error',
        durationMs: Math.max(1, Math.round(performance.now() - t0)),
        responsePreview: msg,
      });
      throw err;
    }
  }

  public async fetchStatusJson(): Promise<VmqNodeStatusJson[]> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getStatusJson();
    }
    const res = await this.rawFetch('/status.json');
    if (!res.ok) throw new Error(`GET /status.json failed (${res.status})`);
    const data = JSON.parse(res.text);
    if (Array.isArray(data)) {
      return data.map((item) => {
        if (item.node) return item as VmqNodeStatusJson;
        const [nodeName, stats] = Object.entries(item)[0] as [string, Record<string, unknown>];
        const myStatusArr = Array.isArray(stats.mystatus) ? (stats.mystatus as Array<Record<string, boolean>>) : [];
        const isMyStatusUp = myStatusArr.some((entry) => entry[nodeName] === true || Object.values(entry)[0] === true);
        const isRunning = stats.status === 'running' || Boolean(stats.is_ready) || isMyStatusUp;
        return {
          node: nodeName,
          status: isRunning ? 'running' : 'stopped',
          version: String(stats.version || ''),
          queue_in: Number(stats.queue_in ?? stats.msg_in ?? 0),
          queue_out: Number(stats.queue_out ?? stats.msg_out ?? 0),
          queue_drop: Number(stats.queue_drop || 0),
          queue_unhandled: Number(stats.queue_unhandled || 0),
          bytes_total: Number(stats.bytes_total || 0),
          active_sessions: Number(stats.active_sessions ?? stats.num_online ?? 0),
          offline_sessions: Number(stats.num_offline || 0),
          matches_local: Number(stats.matches_local || 0),
          matches_remote: Number(stats.matches_remote || 0),
          num_retained: Number(stats.num_retained || 0),
        };
      });
    }
    return [];
  }

  public async fetchHealthReport(): Promise<VmqHealthReport> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getHealthReport();
    }
    const probe = async (path: string) => {
      try {
        const r = await this.rawFetch(path);
        return { ok: r.ok, status: r.status, message: r.text || (r.ok ? 'OK' : 'Degraded'), latencyMs: r.latencyMs };
      } catch (e) {
        return { ok: false, status: 0, message: e instanceof Error ? e.message : 'Unreachable', latencyMs: 0 };
      }
    };
    const [overall, ping, listeners, listenersFullCluster] = await Promise.all([
      probe('/health'),
      probe('/health/ping'),
      probe('/health/listeners'),
      probe('/health/listeners_full_cluster'),
    ]);
    return { overall, ping, listeners, listenersFullCluster };
  }

  public async fetchClusterMembers(silent = true): Promise<VmqClusterMember[]> {
    const res = await this.invokeCommand<VmqClusterMember>(['cluster', 'show'], {}, {}, silent);
    return res.type === 'table' ? res.table : [];
  }

  public async joinCluster(discoveryNode: string, newNode?: string): Promise<string> {
    if (this.config.mode === 'simulator') {
      const artifacts = buildCommandArtifacts(['cluster', 'join'], { 'discovery-node': discoveryNode }, {}, this.config);
      const msg = mockCluster.joinCluster(discoveryNode, newNode);
      this.emitAudit({
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        cliCommand: artifacts.cliString,
        httpMethod: 'GET',
        httpPath: artifacts.httpPath,
        curlCommand: artifacts.curlString,
        status: 'success',
        durationMs: 12,
        responsePreview: msg,
      });
      return msg;
    }
    const res = await this.invokeCommand(['cluster', 'join'], { 'discovery-node': discoveryNode });
    return res.type === 'text' ? res.text : 'Done';
  }

  public async leaveCluster(node: string, killSessions: boolean): Promise<string> {
    const res = await this.invokeCommand(
      ['cluster', 'leave'],
      { node },
      killSessions ? { kill_sessions: true } : {}
    );
    return res.type === 'text' ? res.text : 'Done';
  }

  public async setNodeState(node: string, action: 'start' | 'stop'): Promise<string> {
    const res = await this.invokeCommand(['node', action], {}, { node });
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchSessions(
    filters?: { client_id?: string; mountpoint?: string; user?: string; is_online?: string; node?: string; limit?: number },
    silent = true
  ): Promise<VmqSession[]> {
    if (this.config.mode === 'simulator') {
      if (!silent) {
        await this.invokeCommand(['session', 'show'], {}, filters || {}, false);
      }
      return mockCluster.getSessions(filters);
    }
    const flags: Record<string, string | number | boolean | undefined> = {
      client_id: true,
      is_online: true,
      mountpoint: true,
      peer_host: true,
      peer_port: true,
      user: true,
      protocol: true,
      online_messages: true,
      offline_messages: true,
      waiting_acks: true,
      topic: true,
      qos: true,
    };
    if (filters?.limit) flags.limit = filters.limit;
    const res = await this.invokeCommand<Record<string, unknown>>(['session', 'show'], {}, flags, silent);
    if (res.type !== 'table') return [];
    return res.table.map((row) => ({
      client_id: String(row.client_id || ''),
      is_online: Boolean(row.is_online),
      mountpoint: String(row.mountpoint || ''),
      peer_host: String(row.peer_host || ''),
      peer_port: Number(row.peer_port || 0),
      user: String(row.user || ''),
      node: String(row.node || 'VerneMQ'),
      clean_session: Boolean(row.clean_session),
      protocol: (Number(row.protocol || 4) as 3 | 4 | 5),
      statename: row.is_online ? 'online' : 'offline',
      waiting_acks: Number(row.waiting_acks || 0),
      online_messages: Number(row.online_messages || 0),
      offline_messages: Number(row.offline_messages || 0),
      session_pid: String(row.session_pid || ''),
      connected_at: String(row.connected_at || ''),
      keep_alive: Number(row.keep_alive || 60),
      subscriptions: row.topic
        ? [{ topic: String(row.topic), qos: (Number(row.qos || 0) as 0 | 1 | 2) }]
        : [],
    }));
  }

  public async disconnectSession(clientId: string, mountpoint = '', cleanup = false): Promise<string> {
    const res = await this.invokeCommand(
      ['session', 'disconnect'],
      { 'client-id': clientId },
      { ...(mountpoint ? { mountpoint } : {}), ...(cleanup ? { cleanup: true } : {}) }
    );
    return res.type === 'text' ? res.text : 'Done';
  }

  public async reauthorizeSession(clientId: string, username: string, mountpoint = ''): Promise<string> {
    const res = await this.invokeCommand(
      ['session', 'reauthorize'],
      { 'client-id': clientId, username },
      mountpoint ? { mountpoint } : {}
    );
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchListeners(silent = true): Promise<VmqListener[]> {
    if (this.config.mode === 'simulator') {
      if (!silent) await this.invokeCommand(['listener', 'show'], {}, {}, false);
      return mockCluster.getListeners();
    }
    const res = await this.invokeCommand<Record<string, unknown>>(['listener', 'show'], {}, {}, silent);
    if (res.type !== 'table') return [];
    return res.table.map((r) => ({
      node: String(r.node || this.config.targetNode || 'VerneMQ'),
      type: String(r.type || 'mqtt') as VmqListener['type'],
      status: (r.status === 'running' ? 'running' : r.status === 'suspended' ? 'suspended' : 'stopped'),
      address: String(r.address || r.ip || '0.0.0.0'),
      port: Number(r.port || 1883),
      mountpoint: Array.isArray(r.mountpoint) ? '' : String(r.mountpoint || ''),
      max_conns: r.max_conns === 'infinity' ? 'infinity' : Number(r.max_conns || 10000),
      active_conns: Number(r.active_conns || 0),
      all_conns: Number(r.all_conns || 0),
      tls_version: r.tls_version ? String(r.tls_version) : undefined,
    }));
  }

  public async startListener(params: StartListenerParams): Promise<string> {
    if (this.config.mode === 'simulator') {
      const artifacts = buildCommandArtifacts(
        ['listener', 'start'],
        { address: params.address, port: params.port },
        {
          mountpoint: params.mountpoint,
          max_connections: params.max_connections,
          nr_of_acceptors: params.nr_of_acceptors,
          websocket: params.websocket,
          http: params.http,
          ssl: params.ssl,
          certfile: params.certfile,
          cafile: params.cafile,
          keyfile: params.keyfile,
          require_certificate: params.require_certificate,
          tls_version: params.tls_version,
          proxy_protocol: params.proxy_protocol,
          node: params.node,
        },
        this.config
      );
      const out = mockCluster.startListener(params);
      this.emitAudit({
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        cliCommand: artifacts.cliString,
        httpMethod: 'GET',
        httpPath: artifacts.httpPath,
        curlCommand: artifacts.curlString,
        status: 'success',
        durationMs: 6,
        responsePreview: out,
      });
      return out;
    }
    const { address, port, ...flags } = params;
    const res = await this.invokeCommand(['listener', 'start'], { address, port }, flags);
    return res.type === 'text' ? res.text : 'Done';
  }

  public async mutateListener(
    action: 'stop' | 'restart' | 'delete',
    address: string,
    port: number,
    node?: string,
    killSessions?: boolean
  ): Promise<string> {
    const res = await this.invokeCommand(
      ['listener', action],
      { address, port },
      { ...(node ? { node } : {}), ...(killSessions ? { kill_sessions: true } : {}) }
    );
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchRetained(topic?: string, mountpoint?: string, silent = true): Promise<VmqRetainedMessage[]> {
    if (this.config.mode === 'simulator') {
      if (!silent) await this.invokeCommand(['retain', 'show'], {}, { payload: true, topic, mountpoint }, false);
      return mockCluster.getRetained(topic, mountpoint);
    }
    const res = await this.invokeCommand<Record<string, unknown>>(
      ['retain', 'show'],
      {},
      { payload: true, ...(topic ? { topic } : {}), ...(mountpoint ? { mountpoint } : {}) },
      silent
    );
    if (res.type !== 'table') return [];
    return res.table.map((r) => ({
      node: String(r.node || 'VerneMQ'),
      mountpoint: String(r.mountpoint || ''),
      topic: String(r.topic || ''),
      payload: String(r.payload || ''),
      qos: (Number(r.qos || 0) as 0 | 1 | 2),
      size_bytes: new TextEncoder().encode(String(r.payload || '')).length,
      retained_at: String(r.retained_at || new Date().toISOString()),
    }));
  }

  public async deleteRetained(mountpoint: string, topic: string): Promise<string> {
    const res = await this.invokeCommand(['retain', 'delete'], { mountpoint, topic });
    return res.type === 'text' ? res.text : 'Done';
  }

  public async publishSimulatedRetained(mountpoint: string, topic: string, payload: string, qos: 0 | 1 | 2): Promise<void> {
    mockCluster.upsertRetained(mountpoint, topic, payload, qos);
  }

  public async fetchPlugins(includeInternal = true, silent = true): Promise<VmqPlugin[]> {
    if (this.config.mode === 'simulator') {
      if (!silent) await this.invokeCommand(['plugin', 'show'], {}, includeInternal ? { internal: true } : {}, false);
      return mockCluster.getPlugins(includeInternal);
    }
    const res = await this.invokeCommand<Record<string, unknown>>(
      ['plugin', 'show'],
      {},
      includeInternal ? { internal: true } : {},
      silent
    );
    if (res.type !== 'table') return [];
    return res.table.map((r) => {
      const rawHooks = r.Hooks ?? r['Hook(s)'] ?? '';
      const hooks = Array.isArray(rawHooks)
        ? rawHooks.map(String)
        : String(rawHooks)
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
      return {
        Plugin: String(r.Plugin || r.plugin || ''),
        Type: (r.Type === 'module' ? 'module' : 'application'),
        Hooks: hooks,
        Mfa: r['M:F/A'] ? String(r['M:F/A']) : undefined,
        Status: (r.Status === 'stopped' ? 'stopped' : 'running'),
        Description: String(r.Description || (r['M:F/A'] ? String(r['M:F/A']).split('\n')[0] : 'Enabled VerneMQ OTP plugin')),
      };
    });
  }

  public async togglePlugin(name: string, enable: boolean, path?: string): Promise<string> {
    const res = await this.invokeCommand(
      ['plugin', enable ? 'enable' : 'disable'],
      {},
      { name, ...(path ? { path } : {}) }
    );
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchLuaScripts(silent = true): Promise<VmqLuaScript[]> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getLuaScripts();
    }
    try {
      const res = await this.invokeCommand<VmqLuaScript>(['script', 'show'], {}, {}, silent);
      return res.type === 'table' ? res.table : [];
    } catch {
      return [];
    }
  }

  public async loadOrReloadLuaScript(action: 'load' | 'reload', path: string): Promise<string> {
    const res = await this.invokeCommand(['script', action], { path });
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchWebhooks(silent = true): Promise<VmqWebhook[]> {
    if (this.config.mode === 'simulator') {
      if (!silent) await this.invokeCommand(['webhooks', 'status'], {}, {}, false);
      return mockCluster.getWebhooks();
    }
    try {
      const res = await this.invokeCommand<Record<string, unknown>>(['webhooks', 'status'], {}, {}, silent);
      if (res.type !== 'table') return [];
      return res.table.map((r) => ({
        hook: String(r.hook || 'auth_on_register') as WebhookHookName,
        endpoint: String(r.endpoint || ''),
        base64payload: Boolean(r.base64payload ?? r.base64 ?? false),
        no_payload: Boolean(r.no_payload ?? false),
        response_timeout: Number(r.response_timeout || 5000),
        status: 'up',
      }));
    } catch {
      return [];
    }
  }

  public async registerWebhook(
    hook: WebhookHookName,
    endpoint: string,
    opts: { base64payload?: boolean; no_payload?: boolean; response_timeout?: number }
  ): Promise<string> {
    const res = await this.invokeCommand(['webhooks', 'register'], { hook, endpoint }, opts);
    return res.type === 'text' ? res.text : 'Done';
  }

  public async deregisterWebhook(hook: string, endpoint: string): Promise<string> {
    const res = await this.invokeCommand(['webhooks', 'deregister'], { hook, endpoint });
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchWebhookCacheStats(silent = true): Promise<VmqWebhookCacheStat[]> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getWebhookCacheStats();
    }
    try {
      const res = await this.invokeCommand<VmqWebhookCacheStat>(['webhooks', 'cache', 'status'], {}, {}, silent);
      return res.type === 'table' ? res.table : [];
    } catch {
      return [];
    }
  }

  public async clearWebhookCache(hook?: string): Promise<string> {
    const res = await this.invokeCommand(['webhooks', 'cache', 'clear'], hook ? { hook } : {});
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchBridges(silent = true): Promise<VmqBridge[]> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getBridges();
    }
    try {
      const res = await this.invokeCommand<VmqBridge>(['bridge', 'show'], {}, {}, silent);
      return res.type === 'table' ? res.table : [];
    } catch {
      return [];
    }
  }

  public async controlBridge(action: 'start' | 'stop' | 'restart', name?: string): Promise<string> {
    const res = await this.invokeCommand(['bridge', action], name ? { name } : {});
    return res.type === 'text' ? res.text : 'Done';
  }

  public async fetchMetrics(): Promise<VmqMetricEntry[]> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getMetrics();
    }
    const res = await this.rawFetch('/metrics');
    if (!res.ok) throw new Error(`GET /metrics failed (${res.status})`);
    return parsePrometheusMetrics(res.text);
  }

  public async fetchApiKeys(silent = true): Promise<VmqApiKey[]> {
    if (this.config.mode === 'simulator') {
      return mockCluster.getApiKeys();
    }
    const res = await this.invokeCommand<Record<string, unknown>>(['api-key', 'show'], {}, {}, silent);
    if (res.type !== 'table') return [];
    return res.table.map((r) => ({
      key: String(r.key ?? r.Key ?? ''),
      scope: String(r.scope ?? r.Scope ?? 'mgmt') as ApiKeyScope,
      expires: String(r.expires ?? r['Expires (UTC)'] ?? 'never'),
      created_at: String(r.created_at || new Date().toISOString()),
      note: r['has expired'] === true ? 'Expired' : 'Active VerneMQ HTTP API Key',
    }));
  }

  public async createOrAddApiKey(
    mode: 'create' | 'add',
    key: string,
    scope: ApiKeyScope,
    expires: string,
    note?: string
  ): Promise<string> {
    if (this.config.mode === 'simulator') {
      const kArgs: Record<string, string> = { scope };
      if (expires && expires !== 'never') kArgs.expires = expires;
      if (mode === 'add') kArgs.key = key;
      else if (key) kArgs._positional = key;
      const artifacts = buildCommandArtifacts(['api-key', mode], kArgs, {}, this.config);
      const created = mockCluster.createOrAddApiKey(key, scope, expires, note);
      this.emitAudit({
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        cliCommand: artifacts.cliString,
        httpMethod: 'GET',
        httpPath: artifacts.httpPath,
        curlCommand: artifacts.curlString,
        status: 'success',
        durationMs: 4,
        responsePreview: created,
      });
      return created;
    }
    const kArgs: Record<string, string> = { scope };
    if (expires && expires !== 'never') kArgs.expires = expires;
    if (mode === 'add') kArgs.key = key;
    else if (key) kArgs._positional = key;
    const res = await this.invokeCommand(['api-key', mode], kArgs);
    return res.type === 'text' ? res.text : 'Done';
  }

  public async deleteApiKey(key: string): Promise<string> {
    const res = await this.invokeCommand(['api-key', 'delete'], { key });
    return res.type === 'text' ? res.text : 'Done';
  }

  public getRuntimeSettings(): VmqRuntimeSetting[] {
    return mockCluster.getRuntimeSettings();
  }

  public async setRuntimeParameter(key: string, value: string | number | boolean, allNodes = true, node?: string): Promise<string> {
    const res = await this.invokeCommand(
      ['set'],
      { [key]: value },
      allNodes ? { all: true } : node ? { node } : {}
    );
    return res.type === 'text' ? res.text : 'Done';
  }

  public getPasswdUsers(): VmqPasswdUser[] {
    return mockCluster.getPasswdUsers();
  }

  public upsertPasswdUser(username: string, password: string, mountpoint = ''): void {
    mockCluster.upsertPasswdUser(username, password, mountpoint);
    this.emitAudit({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      cliCommand: `vmq-passwd -c /etc/vernemq/vmq.passwd ${mountpoint ? `[${mountpoint}] ` : ''}${username}`,
      httpMethod: 'CLI',
      httpPath: '/etc/vernemq/vmq.passwd',
      curlCommand: `# File-based auth managed via vmq-passwd utility:\nvmq-passwd -c /etc/vernemq/vmq.passwd ${username}`,
      status: 'success',
      durationMs: 3,
      responsePreview: `Updated SHA-512 crypt entry for ${username}`,
    });
  }

  public deletePasswdUser(username: string, mountpoint = ''): void {
    mockCluster.deletePasswdUser(username, mountpoint);
    this.emitAudit({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      cliCommand: `vmq-passwd -D /etc/vernemq/vmq.passwd ${username}`,
      httpMethod: 'CLI',
      httpPath: '/etc/vernemq/vmq.passwd',
      curlCommand: `vmq-passwd -D /etc/vernemq/vmq.passwd ${username}`,
      status: 'success',
      durationMs: 2,
      responsePreview: `Removed ${username} from vmq.passwd`,
    });
  }

  public getAclRules(): VmqAclRule[] {
    return mockCluster.getAclRules();
  }

  public addAclRule(rule: Omit<VmqAclRule, 'id'>): void {
    mockCluster.addAclRule(rule);
  }

  public deleteAclRule(id: string): void {
    mockCluster.deleteAclRule(id);
  }
}
