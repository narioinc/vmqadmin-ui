export type ConnectionMode = 'simulator' | 'direct' | 'bridge';
export type AuthHeaderMode = 'basic' | 'x-api-key';

export interface ClusterConnectionConfig {
  mode: ConnectionMode;
  name: string;
  baseUrl: string; // e.g. http://localhost:8888
  bridgeUrl: string; // e.g. http://localhost:8787
  apiKey: string;
  authMode: AuthHeaderMode;
  targetNode?: string; // optional --node=<node> RPC target
  rpcTimeout?: number; // optional -rpctimeout=<sec>
  pollIntervalMs: number;
}

export interface CliqueTableResponse<T = Record<string, unknown>> {
  type: 'table';
  table: T[];
}

export interface CliqueTextResponse {
  type: 'text';
  text: string;
}

export type CliqueResponse<T = Record<string, unknown>> =
  | CliqueTableResponse<T>
  | CliqueTextResponse;

// /status.json node item
export interface VmqNodeStatusJson {
  node: string;
  status: 'running' | 'stopped' | 'leaving' | 'netsplit';
  version?: string;
  queue_in: number;
  queue_out: number;
  queue_drop: number;
  queue_unhandled: number;
  bytes_total: number;
  active_sessions: number;
  offline_sessions?: number;
  matches_local: number;
  matches_remote: number;
  num_retained?: number;
  uptime_seconds?: number;
  erlang_otp?: string;
  memory_used_mb?: number;
  cpu_utilization?: number;
}

// vmq-admin cluster show
export interface VmqClusterMember {
  Node: string;
  Running: boolean;
  Ready?: boolean;
  DiscoveryNode?: string;
  State?: 'running' | 'draining' | 'stopped';
}

// vmq-admin health probes
export interface VmqHealthReport {
  overall: { ok: boolean; status: number; message: string; latencyMs: number };
  ping: { ok: boolean; status: number; message: string; latencyMs: number };
  listeners: { ok: boolean; status: number; message: string; latencyMs: number };
  listenersFullCluster: { ok: boolean; status: number; message: string; latencyMs: number };
}

// vmq-admin session show
export interface VmqSessionSubscription {
  topic: string;
  qos: 0 | 1 | 2;
}

export interface VmqSession {
  client_id: string;
  is_online: boolean;
  mountpoint: string;
  peer_host: string;
  peer_port: number;
  user: string;
  node: string;
  clean_session: boolean;
  protocol: 3 | 4 | 5; // 3=3.1, 4=3.1.1, 5=5.0
  statename: 'online' | 'offline' | 'wait_for_connack';
  waiting_acks: number;
  online_messages: number;
  offline_messages: number;
  session_pid: string;
  connected_at: string;
  keep_alive: number;
  subscriptions: VmqSessionSubscription[];
}

export interface SessionFilterParams {
  client_id?: string;
  mountpoint?: string;
  user?: string;
  is_online?: 'all' | 'true' | 'false';
  node?: string;
  limit?: number;
}

// vmq-admin listener show
export type ListenerProtocol = 'mqtt' | 'mqtts' | 'mqttws' | 'mqttwss' | 'vmq' | 'http' | 'https';

export interface VmqListener {
  node: string;
  type: ListenerProtocol;
  status: 'running' | 'stopped' | 'suspended';
  address: string;
  port: number;
  mountpoint: string;
  max_conns: number | 'infinity';
  active_conns: number;
  all_conns: number;
  tls_version?: string;
  certfile?: string;
  cafile?: string;
  keyfile?: string;
  require_certificate?: boolean;
  nr_of_acceptors?: number;
  proxy_protocol?: boolean;
}

export interface StartListenerParams {
  address: string;
  port: number;
  mountpoint?: string;
  max_connections?: number | 'infinity';
  nr_of_acceptors?: number;
  websocket?: boolean;
  http?: boolean;
  ssl?: boolean;
  cafile?: string;
  certfile?: string;
  keyfile?: string;
  require_certificate?: boolean;
  tls_version?: string;
  proxy_protocol?: boolean;
  node?: string;
}

// vmq-admin retain show
export interface VmqRetainedMessage {
  node: string;
  mountpoint: string;
  topic: string;
  payload: string;
  qos: 0 | 1 | 2;
  size_bytes: number;
  retained_at: string;
}

// vmq-admin plugin show
export interface VmqPlugin {
  Plugin: string;
  Type: 'application' | 'module';
  Hooks: string[];
  Mfa?: string;
  Status: 'running' | 'stopped';
  Description: string;
  Internal?: boolean;
}

// vmq-admin script (vmq_diversity Lua scripts)
export interface VmqLuaScript {
  node: string;
  path: string;
  status: 'loaded' | 'error';
  hooks: string[];
  state_providers: string[];
  last_reloaded: string;
  content_preview: string;
}

// vmq-admin webhooks
export type WebhookHookName =
  | 'auth_on_register'
  | 'auth_on_publish'
  | 'auth_on_subscribe'
  | 'on_register'
  | 'on_publish'
  | 'on_subscribe'
  | 'on_unsubscribe'
  | 'on_deliver'
  | 'on_offline_message'
  | 'on_client_wakeup'
  | 'on_client_offline'
  | 'on_client_gone'
  | 'auth_on_register_m5'
  | 'auth_on_publish_m5'
  | 'auth_on_subscribe_m5'
  | 'on_register_m5'
  | 'on_publish_m5'
  | 'on_subscribe_m5'
  | 'on_unsubscribe_m5'
  | 'on_deliver_m5'
  | 'on_auth_m5';

export interface VmqWebhook {
  hook: WebhookHookName;
  endpoint: string;
  base64payload: boolean;
  no_payload: boolean;
  response_timeout: number;
  status?: 'up' | 'degraded';
  calls_total?: number;
  avg_latency_ms?: number;
}

export interface VmqWebhookCacheStat {
  hook: string;
  entries: number;
  hits: number;
  misses: number;
  memory_bytes: number;
}

// vmq-admin bridge show
export interface VmqBridgeTopicRule {
  pattern: string;
  direction: 'out' | 'in' | 'both';
  qos: 0 | 1 | 2;
  local_prefix?: string;
  remote_prefix?: string;
}

export interface VmqBridge {
  name: string;
  node: string;
  endpoint: string;
  protocol: 'tcp' | 'ssl';
  status: 'connected' | 'connecting' | 'stopped';
  client_id: string;
  buffer_size: number;
  buffer_max: number;
  buffer_dropped_msgs: number;
  out_counter: number;
  in_counter: number;
  topics: VmqBridgeTopicRule[];
}

// vmq-admin metrics show & /metrics
export interface VmqMetricEntry {
  name: string;
  type: 'counter' | 'gauge' | 'summary' | 'untyped';
  node?: string;
  mqtt_version?: string;
  labels: Record<string, string>;
  value: number;
  description: string;
  category: 'mqtt' | 'queue' | 'router' | 'retain' | 'cluster' | 'system' | 'socket' | 'webhooks';
}

// vmq-admin api-key
export type ApiKeyScope = 'mgmt' | 'status' | 'metrics' | 'health';

export interface VmqApiKey {
  key: string;
  scope: ApiKeyScope;
  expires: string | 'never';
  created_at: string;
  note?: string;
}

// vmq-admin set (runtime broker config)
export interface VmqRuntimeSetting {
  key: string;
  value: string | number | boolean;
  default_value: string | number | boolean;
  type: 'boolean' | 'integer' | 'string' | 'enum';
  options?: string[];
  category: 'auth' | 'limits' | 'queues' | 'mqtt' | 'cluster';
  description: string;
  scope_applied: string; // 'all-nodes' or specific node
}

// vmq-passwd & vmq.acl file entries
export interface VmqPasswdUser {
  username: string;
  mountpoint: string;
  password_hash: string;
  updated_at: string;
}

export interface VmqAclRule {
  id: string;
  target_type: 'global' | 'user' | 'pattern';
  user?: string;
  permission: 'read' | 'write' | 'readwrite';
  topic: string;
}

// vmq-admin trace client
export interface VmqTraceEvent {
  id: string;
  timestamp: string;
  node: string;
  client_id: string;
  mountpoint: string;
  session_pid: string;
  direction: 'MQTT RECV' | 'MQTT SEND' | 'HOOK' | 'SESSION';
  frame_type:
    | 'CONNECT'
    | 'CONNACK'
    | 'PUBLISH'
    | 'PUBACK'
    | 'PUBREC'
    | 'PUBREL'
    | 'PUBCOMP'
    | 'SUBSCRIBE'
    | 'SUBACK'
    | 'UNSUBSCRIBE'
    | 'UNSUBACK'
    | 'PINGREQ'
    | 'PINGRESP'
    | 'DISCONNECT'
    | 'AUTH'
    | 'HOOK_EXEC';
  topic?: string;
  qos?: 0 | 1 | 2;
  dup?: boolean;
  retain?: boolean;
  payload_preview?: string;
  details: string;
}

// Command Audit Log Entry
export interface CommandAuditEntry {
  id: string;
  timestamp: string;
  cliCommand: string;
  httpMethod: string;
  httpPath: string;
  curlCommand: string;
  status: 'success' | 'error';
  durationMs: number;
  responsePreview: string;
}
