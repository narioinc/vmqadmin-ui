import {
  ApiKeyScope,
  CliqueResponse,
  ListenerProtocol,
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
  VmqTraceEvent,
  VmqWebhook,
  VmqWebhookCacheStat,
  WebhookHookName,
} from '../types/vernemq';

class MockVerneMQCluster {
  private nodes: VmqNodeStatusJson[] = [
    {
      node: 'VerneMQ@10.0.1.11',
      status: 'running',
      version: '2.0.1',
      erlang_otp: 'OTP-26.2.5',
      queue_in: 1482940,
      queue_out: 1481812,
      queue_drop: 18,
      queue_unhandled: 42,
      bytes_total: 894120448,
      active_sessions: 4,
      offline_sessions: 1,
      matches_local: 1842,
      matches_remote: 614,
      num_retained: 6,
      uptime_seconds: 1284920,
      memory_used_mb: 612,
      cpu_utilization: 24,
    },
    {
      node: 'VerneMQ@10.0.1.12',
      status: 'running',
      version: '2.0.1',
      erlang_otp: 'OTP-26.2.5',
      queue_in: 1391024,
      queue_out: 1390450,
      queue_drop: 9,
      queue_unhandled: 19,
      bytes_total: 781492100,
      active_sessions: 2,
      offline_sessions: 1,
      matches_local: 1590,
      matches_remote: 588,
      num_retained: 6,
      uptime_seconds: 1284895,
      memory_used_mb: 574,
      cpu_utilization: 21,
    },
    {
      node: 'VerneMQ@10.0.1.13',
      status: 'running',
      version: '2.0.1',
      erlang_otp: 'OTP-26.2.5',
      queue_in: 1120884,
      queue_out: 1120501,
      queue_drop: 4,
      queue_unhandled: 11,
      bytes_total: 642910884,
      active_sessions: 2,
      offline_sessions: 0,
      matches_local: 1320,
      matches_remote: 492,
      num_retained: 6,
      uptime_seconds: 941200,
      memory_used_mb: 518,
      cpu_utilization: 17,
    },
  ];

  private sessions: VmqSession[] = [
    {
      client_id: 'ev-charger-berlin-001',
      is_online: true,
      mountpoint: '',
      peer_host: '192.168.40.104',
      peer_port: 54218,
      user: 'charger_fleet',
      node: 'VerneMQ@10.0.1.11',
      clean_session: false,
      protocol: 5,
      statename: 'online',
      waiting_acks: 1,
      online_messages: 3,
      offline_messages: 0,
      session_pid: '<0.4812.0>',
      connected_at: '2026-11-28T06:14:22Z',
      keep_alive: 60,
      subscriptions: [
        { topic: 'grid/commands/ev-charger-berlin-001/#', qos: 1 },
        { topic: 'grid/tariffs/eu-central', qos: 1 },
      ],
    },
    {
      client_id: 'ev-charger-munich-019',
      is_online: true,
      mountpoint: '',
      peer_host: '192.168.40.219',
      peer_port: 51904,
      user: 'charger_fleet',
      node: 'VerneMQ@10.0.1.12',
      clean_session: false,
      protocol: 5,
      statename: 'online',
      waiting_acks: 0,
      online_messages: 0,
      offline_messages: 0,
      session_pid: '<0.5192.0>',
      connected_at: '2026-11-28T07:02:11Z',
      keep_alive: 60,
      subscriptions: [
        { topic: 'grid/commands/ev-charger-munich-019/#', qos: 2 },
        { topic: 'grid/tariffs/eu-central', qos: 1 },
      ],
    },
    {
      client_id: 'scada-ingestor-primary',
      is_online: true,
      mountpoint: '',
      peer_host: '10.0.8.41',
      peer_port: 44890,
      user: 'telemetry_svc',
      node: 'VerneMQ@10.0.1.11',
      clean_session: false,
      protocol: 5,
      statename: 'online',
      waiting_acks: 4,
      online_messages: 18,
      offline_messages: 0,
      session_pid: '<0.3910.0>',
      connected_at: '2026-11-25T11:30:00Z',
      keep_alive: 30,
      subscriptions: [
        { topic: '$share/ingestors/telemetry/+/metrics', qos: 1 },
        { topic: '$share/ingestors/alerts/#', qos: 2 },
      ],
    },
    {
      client_id: 'scada-ingestor-replica',
      is_online: true,
      mountpoint: '',
      peer_host: '10.0.8.42',
      peer_port: 49210,
      user: 'telemetry_svc',
      node: 'VerneMQ@10.0.1.13',
      clean_session: false,
      protocol: 5,
      statename: 'online',
      waiting_acks: 2,
      online_messages: 9,
      offline_messages: 0,
      session_pid: '<0.4102.0>',
      connected_at: '2026-11-25T11:30:04Z',
      keep_alive: 30,
      subscriptions: [
        { topic: '$share/ingestors/telemetry/+/metrics', qos: 1 },
        { topic: '$share/ingestors/alerts/#', qos: 2 },
      ],
    },
    {
      client_id: 'coldchain-truck-884',
      is_online: false,
      mountpoint: 'logistics',
      peer_host: '172.24.19.88',
      peer_port: 61022,
      user: 'reefer_unit',
      node: 'VerneMQ@10.0.1.11',
      clean_session: false,
      protocol: 4,
      statename: 'offline',
      waiting_acks: 0,
      online_messages: 0,
      offline_messages: 47,
      session_pid: '<0.6290.0>',
      connected_at: '2026-11-28T03:45:09Z',
      keep_alive: 120,
      subscriptions: [{ topic: 'fleet/dispatch/truck-884', qos: 1 }],
    },
    {
      client_id: 'factory-plc-line-4',
      is_online: true,
      mountpoint: 'plant-a',
      peer_host: '10.12.4.18',
      peer_port: 38291,
      user: 'siemens_gw',
      node: 'VerneMQ@10.0.1.12',
      clean_session: true,
      protocol: 4,
      statename: 'online',
      waiting_acks: 0,
      online_messages: 1,
      offline_messages: 0,
      session_pid: '<0.5881.0>',
      connected_at: '2026-11-27T19:12:55Z',
      keep_alive: 45,
      subscriptions: [
        { topic: 'plc/line-4/setpoints/#', qos: 2 },
        { topic: 'plc/emergency/stop', qos: 2 },
      ],
    },
    {
      client_id: 'web-dashboard-ops-12',
      is_online: true,
      mountpoint: '',
      peer_host: '10.0.99.14',
      peer_port: 58312,
      user: 'ops_viewer',
      node: 'VerneMQ@10.0.1.13',
      clean_session: true,
      protocol: 5,
      statename: 'online',
      waiting_acks: 0,
      online_messages: 0,
      offline_messages: 0,
      session_pid: '<0.7712.0>',
      connected_at: '2026-11-28T05:50:18Z',
      keep_alive: 60,
      subscriptions: [{ topic: 'telemetry/+/summary', qos: 0 }],
    },
    {
      client_id: 'solar-inverter-west-09',
      is_online: false,
      mountpoint: '',
      peer_host: '192.168.88.9',
      peer_port: 49901,
      user: 'solar_edge',
      node: 'VerneMQ@10.0.1.12',
      clean_session: false,
      protocol: 4,
      statename: 'offline',
      waiting_acks: 0,
      online_messages: 0,
      offline_messages: 14,
      session_pid: '<0.6904.0>',
      connected_at: '2026-11-28T01:19:40Z',
      keep_alive: 90,
      subscriptions: [{ topic: 'inverters/west-09/curtailment', qos: 1 }],
    },
  ];

  private listeners: VmqListener[] = [
    {
      node: 'VerneMQ@10.0.1.11',
      type: 'mqtt',
      status: 'running',
      address: '0.0.0.0',
      port: 1883,
      mountpoint: '',
      max_conns: 100000,
      active_conns: 412,
      all_conns: 18924,
      nr_of_acceptors: 10,
    },
    {
      node: 'VerneMQ@10.0.1.11',
      type: 'mqtts',
      status: 'running',
      address: '0.0.0.0',
      port: 8883,
      mountpoint: '',
      max_conns: 100000,
      active_conns: 1280,
      all_conns: 64112,
      tls_version: 'tlsv1.3',
      certfile: '/etc/vernemq/certs/broker.crt',
      cafile: '/etc/vernemq/certs/ca.crt',
      keyfile: '/etc/vernemq/certs/broker.key',
      require_certificate: true,
      nr_of_acceptors: 20,
    },
    {
      node: 'VerneMQ@10.0.1.11',
      type: 'mqttwss',
      status: 'running',
      address: '0.0.0.0',
      port: 8084,
      mountpoint: '',
      max_conns: 25000,
      active_conns: 146,
      all_conns: 8320,
      tls_version: 'tlsv1.3',
      certfile: '/etc/vernemq/certs/ws.crt',
      nr_of_acceptors: 10,
    },
    {
      node: 'VerneMQ@10.0.1.11',
      type: 'vmq',
      status: 'running',
      address: '10.0.1.11',
      port: 44053,
      mountpoint: '',
      max_conns: 1000,
      active_conns: 2,
      all_conns: 8,
      nr_of_acceptors: 10,
    },
    {
      node: 'VerneMQ@10.0.1.11',
      type: 'http',
      status: 'running',
      address: '0.0.0.0',
      port: 8888,
      mountpoint: '',
      max_conns: 2048,
      active_conns: 4,
      all_conns: 9410,
      nr_of_acceptors: 5,
    },
    {
      node: 'VerneMQ@10.0.1.12',
      type: 'mqtts',
      status: 'running',
      address: '0.0.0.0',
      port: 8883,
      mountpoint: '',
      max_conns: 100000,
      active_conns: 1190,
      all_conns: 58302,
      tls_version: 'tlsv1.3',
      certfile: '/etc/vernemq/certs/broker.crt',
      require_certificate: true,
      nr_of_acceptors: 20,
    },
    {
      node: 'VerneMQ@10.0.1.12',
      type: 'mqtt',
      status: 'running',
      address: '0.0.0.0',
      port: 1884,
      mountpoint: 'plant-a',
      max_conns: 10000,
      active_conns: 84,
      all_conns: 1290,
      nr_of_acceptors: 10,
    },
    {
      node: 'VerneMQ@10.0.1.13',
      type: 'mqtts',
      status: 'running',
      address: '0.0.0.0',
      port: 8883,
      mountpoint: '',
      max_conns: 100000,
      active_conns: 978,
      all_conns: 49211,
      tls_version: 'tlsv1.3',
      certfile: '/etc/vernemq/certs/broker.crt',
      require_certificate: true,
      nr_of_acceptors: 20,
    },
  ];

  private retained: VmqRetainedMessage[] = [
    {
      node: 'VerneMQ@10.0.1.11',
      mountpoint: '',
      topic: 'grid/tariffs/eu-central',
      payload: JSON.stringify({ currency: 'EUR', kwh_rate: 0.284, tier: 'off-peak', valid_until: '2026-11-28T22:00:00Z' }),
      qos: 1,
      size_bytes: 96,
      retained_at: '2026-11-28T06:00:00Z',
    },
    {
      node: 'VerneMQ@10.0.1.11',
      mountpoint: '',
      topic: 'telemetry/ev-charger-berlin-001/status',
      payload: JSON.stringify({ state: 'charging', kw: 22.1, soc_pct: 74, connector: 'CCS2' }),
      qos: 1,
      size_bytes: 72,
      retained_at: '2026-11-28T06:28:12Z',
    },
    {
      node: 'VerneMQ@10.0.1.12',
      mountpoint: 'plant-a',
      topic: 'plc/line-4/setpoints/target_rpm',
      payload: JSON.stringify({ rpm: 1450, tolerance: 15, operator: 'shift_b' }),
      qos: 2,
      size_bytes: 58,
      retained_at: '2026-11-28T04:15:00Z',
    },
    {
      node: 'VerneMQ@10.0.1.12',
      mountpoint: 'logistics',
      topic: 'fleet/truck-884/last_known_temp',
      payload: JSON.stringify({ temp_c: -18.4, humidity_pct: 62, door_closed: true }),
      qos: 1,
      size_bytes: 63,
      retained_at: '2026-11-28T03:44:58Z',
    },
    {
      node: 'VerneMQ@10.0.1.13',
      mountpoint: '',
      topic: 'sys/cluster/maintenance_banner',
      payload: 'No scheduled maintenance windows active.',
      qos: 1,
      size_bytes: 40,
      retained_at: '2026-11-20T09:00:00Z',
    },
    {
      node: 'VerneMQ@10.0.1.13',
      mountpoint: '',
      topic: 'inverters/west-09/firmware',
      payload: JSON.stringify({ version: '4.18.2-rc1', sha256: '9f86d081884c7d659a2feaa0c55ad015' }),
      qos: 1,
      size_bytes: 79,
      retained_at: '2026-11-26T16:40:10Z',
    },
  ];

  private plugins: VmqPlugin[] = [
    {
      Plugin: 'vmq_passwd',
      Type: 'application',
      Hooks: ['auth_on_register', 'auth_on_register_m5'],
      Status: 'running',
      Description: 'Local hashed password file authentication plugin (/etc/vernemq/vmq.passwd)',
    },
    {
      Plugin: 'vmq_acl',
      Type: 'application',
      Hooks: ['auth_on_publish', 'auth_on_subscribe', 'auth_on_publish_m5', 'auth_on_subscribe_m5'],
      Status: 'running',
      Description: 'Topic pattern Access Control List plugin (/etc/vernemq/vmq.acl)',
    },
    {
      Plugin: 'vmq_webhooks',
      Type: 'application',
      Hooks: ['auth_on_register', 'auth_on_publish', 'auth_on_subscribe', 'on_client_offline', 'on_client_gone'],
      Status: 'running',
      Description: 'HTTP/HTTPS webhook callbacks for MQTT auth and session lifecycle hooks',
    },
    {
      Plugin: 'vmq_diversity',
      Type: 'application',
      Hooks: ['auth_on_register', 'auth_on_publish', 'auth_on_subscribe'],
      Status: 'running',
      Description: 'Lua scripting VM with built-in PostgreSQL, MySQL, Redis, MongoDB & HTTP adapters',
    },
    {
      Plugin: 'vmq_bridge',
      Type: 'application',
      Hooks: ['on_publish'],
      Status: 'running',
      Description: 'MQTT-to-MQTT broker bridge supporting bidirectional topic trees over TCP/TLS',
    },
    {
      Plugin: 'vmq_pulse',
      Type: 'application',
      Hooks: [],
      Status: 'stopped',
      Description: 'Cluster telemetry exporter pushing cluster snapshots over HTTP',
    },
    {
      Plugin: 'vmq_swc',
      Type: 'application',
      Hooks: ['retain_msg', 'delete_retain'],
      Status: 'running',
      Description: 'Server-Wide Clocks (SWC) distributed metadata store backend',
      Internal: true,
    },
  ];

  private scripts: VmqLuaScript[] = [
    {
      node: 'VerneMQ@10.0.1.11',
      path: '/usr/share/vernemq/lua/auth/postgres_cockroach.lua',
      status: 'loaded',
      hooks: ['auth_on_register', 'auth_on_publish', 'auth_on_subscribe'],
      state_providers: ['postgres.ensure_pool(pool_id="auth_pg", size=10)'],
      last_reloaded: '2026-11-27T14:22:08Z',
      content_preview: `require "auth/auth_commons"\npool = "auth_pg"\npostgres.ensure_pool({pool_id = pool, size = 10, host = "10.0.4.20", database = "iot_auth"})\n\nfunction auth_on_register(reg)\n  if reg.username ~= nil and reg.password ~= nil then\n    local res = postgres.execute(pool, "SELECT passhash FROM vmq_auth_acl WHERE mountpoint=$1 AND client_id=$2", reg.mountpoint, reg.client_id)\n    return cache_result(res, reg)\n  end\n  return false\nend`,
    },
    {
      node: 'VerneMQ@10.0.1.11',
      path: '/usr/share/vernemq/lua/auth/redis_rate_guard.lua',
      status: 'loaded',
      hooks: ['auth_on_publish_m5'],
      state_providers: ['redis.ensure_pool(pool_id="ratelimit_redis", size=8)'],
      last_reloaded: '2026-11-28T02:10:44Z',
      content_preview: `pool = "ratelimit_redis"\nredis.ensure_pool({pool_id = pool, host = "10.0.4.55", port = 6379})\n\nfunction auth_on_publish_m5(pub)\n  local key = "quota:" .. pub.client_id\n  local count = tonumber(redis.cmd(pool, "INCR " .. key))\n  if count == 1 then redis.cmd(pool, "EXPIRE " .. key .. " 60") end\n  return count <= 1200\nend`,
    },
  ];

  private webhooks: VmqWebhook[] = [
    {
      hook: 'auth_on_register',
      endpoint: 'https://auth-gateway.internal.corp/vmq/register',
      base64payload: false,
      no_payload: false,
      response_timeout: 5000,
      status: 'up',
      calls_total: 48291,
      avg_latency_ms: 8.4,
    },
    {
      hook: 'auth_on_publish',
      endpoint: 'https://auth-gateway.internal.corp/vmq/publish',
      base64payload: true,
      no_payload: true,
      response_timeout: 3000,
      status: 'up',
      calls_total: 294810,
      avg_latency_ms: 3.1,
    },
    {
      hook: 'on_client_offline',
      endpoint: 'https://events-bus.internal.corp/mqtt/presence',
      base64payload: false,
      no_payload: false,
      response_timeout: 5000,
      status: 'up',
      calls_total: 6102,
      avg_latency_ms: 14.7,
    },
  ];

  private webhookCache: VmqWebhookCacheStat[] = [
    { hook: 'auth_on_register', entries: 1842, hits: 194210, misses: 4102, memory_bytes: 541280 },
    { hook: 'auth_on_publish', entries: 4920, hits: 3891044, misses: 12910, memory_bytes: 1482912 },
    { hook: 'auth_on_subscribe', entries: 2105, hits: 94120, misses: 2150, memory_bytes: 618400 },
  ];

  private bridges: VmqBridge[] = [
    {
      name: 'aws_iot_eu_central',
      node: 'VerneMQ@10.0.1.11',
      endpoint: 'a3xyz991.iot.eu-central-1.amazonaws.com:8883',
      protocol: 'ssl',
      status: 'connected',
      client_id: 'vmq-edge-bridge-eu1',
      buffer_size: 14,
      buffer_max: 50000,
      buffer_dropped_msgs: 0,
      out_counter: 842910,
      in_counter: 41920,
      topics: [
        { pattern: 'telemetry/+/summary', direction: 'out', qos: 1, remote_prefix: 'edge/eu1/' },
        { pattern: 'cloud/commands/#', direction: 'in', qos: 1, local_prefix: 'grid/' },
      ],
    },
    {
      name: 'hq_historian_tls',
      node: 'VerneMQ@10.0.1.12',
      endpoint: 'mqtt-historian.corp.internal:8883',
      protocol: 'ssl',
      status: 'connected',
      client_id: 'vmq-plant-a-sync',
      buffer_size: 0,
      buffer_max: 100000,
      buffer_dropped_msgs: 0,
      out_counter: 519204,
      in_counter: 1208,
      topics: [{ pattern: 'plc/#', direction: 'out', qos: 2 }],
    },
  ];

  private apiKeys: VmqApiKey[] = [
    {
      key: 'vmq_mgmt_prod_9f82a71c44b0e19d',
      scope: 'mgmt',
      expires: 'never',
      created_at: '2026-09-01T08:00:00Z',
      note: 'Primary Cluster Control Plane Admin Key',
    },
    {
      key: 'vmq_prom_scrape_31c8b02e7a',
      scope: 'metrics',
      expires: '2027-06-01T00:00:00Z',
      created_at: '2026-10-12T10:15:00Z',
      note: 'Prometheus Scraper Read-Only Key',
    },
    {
      key: 'vmq_k8s_probe_77d19e04f2',
      scope: 'health',
      expires: 'never',
      created_at: '2026-10-12T10:18:00Z',
      note: 'Ingress Load Balancer Health Probe',
    },
  ];

  private runtimeSettings: VmqRuntimeSetting[] = [
    {
      key: 'allow_anonymous',
      value: false,
      default_value: false,
      type: 'boolean',
      category: 'auth',
      description: 'Allow MQTT clients to connect without credentials (override auth plugins)',
      scope_applied: 'all-nodes',
    },
    {
      key: 'acl_reload_interval',
      value: 10,
      default_value: 10,
      type: 'integer',
      category: 'auth',
      description: 'Interval in seconds to automatically reload vmq.acl and vmq.passwd files',
      scope_applied: 'all-nodes',
    },
    {
      key: 'max_client_id_size',
      value: 128,
      default_value: 23,
      type: 'integer',
      category: 'limits',
      description: 'Maximum allowed byte length of MQTT Client Identifier',
      scope_applied: 'all-nodes',
    },
    {
      key: 'max_inflight_messages',
      value: 20,
      default_value: 20,
      type: 'integer',
      category: 'queues',
      description: 'Max unacknowledged QoS 1/2 messages in flight per client session (0 = unlimited)',
      scope_applied: 'all-nodes',
    },
    {
      key: 'max_online_messages',
      value: 10000,
      default_value: 1000,
      type: 'integer',
      category: 'queues',
      description: 'Maximum messages buffered in Erlang session queue while client is online (-1 = unlimited)',
      scope_applied: 'all-nodes',
    },
    {
      key: 'max_offline_messages',
      value: 5000,
      default_value: 1000,
      type: 'integer',
      category: 'queues',
      description: 'Maximum QoS 1/2 messages persisted for disconnected persistent sessions (-1 = unlimited)',
      scope_applied: 'all-nodes',
    },
    {
      key: 'max_message_size',
      value: 1048576,
      default_value: 0,
      type: 'integer',
      category: 'limits',
      description: 'Maximum MQTT PUBLISH payload size in bytes (0 = 256MB protocol max)',
      scope_applied: 'all-nodes',
    },
    {
      key: 'upgrade_qos',
      value: false,
      default_value: false,
      type: 'boolean',
      category: 'mqtt',
      description: 'Allow broker to upgrade outgoing QoS to match subscriber grant instead of publisher QoS',
      scope_applied: 'all-nodes',
    },
    {
      key: 'allow_register_during_netsplit',
      value: false,
      default_value: false,
      type: 'boolean',
      category: 'cluster',
      description: 'Permit new client registrations when a cluster network partition is detected',
      scope_applied: 'all-nodes',
    },
    {
      key: 'allow_publish_during_netsplit',
      value: false,
      default_value: false,
      type: 'boolean',
      category: 'cluster',
      description: 'Permit MQTT PUBLISH routing during a cluster network partition',
      scope_applied: 'all-nodes',
    },
    {
      key: 'retry_interval',
      value: 20,
      default_value: 20,
      type: 'integer',
      category: 'mqtt',
      description: 'Seconds before retrying unacknowledged MQTT 3.1/3.1.1 QoS 1/2 packets',
      scope_applied: 'all-nodes',
    },
  ];

  private passwdUsers: VmqPasswdUser[] = [
    {
      username: 'charger_fleet',
      mountpoint: '',
      password_hash: '$6$rounds=5000$K9v2xQpL$8fA2c910eBb31f92d771a44c82e1099f33a812...',
      updated_at: '2026-10-14T09:10:00Z',
    },
    {
      username: 'telemetry_svc',
      mountpoint: '',
      password_hash: '$6$rounds=5000$m4Tz8WnR$1c77d94a0f88e12b66c5541a90e21b77c4501...',
      updated_at: '2026-10-02T16:45:00Z',
    },
    {
      username: 'siemens_gw',
      mountpoint: 'plant-a',
      password_hash: '$6$rounds=5000$P0qL7sVx$99e1a30b84d22c71f60a119d8843e012b77c2...',
      updated_at: '2026-11-01T11:20:00Z',
    },
    {
      username: 'ops_viewer',
      mountpoint: '',
      password_hash: '$6$rounds=5000$H2nB5kYz$44b8f19c20a77d31e55c098a7123d901e66f4...',
      updated_at: '2026-11-18T14:00:00Z',
    },
  ];

  private aclRules: VmqAclRule[] = [
    { id: 'acl-1', target_type: 'global', permission: 'read', topic: 'sys/cluster/maintenance_banner' },
    { id: 'acl-2', target_type: 'global', permission: 'read', topic: 'grid/tariffs/#' },
    { id: 'acl-3', target_type: 'user', user: 'telemetry_svc', permission: 'readwrite', topic: 'telemetry/#' },
    { id: 'acl-4', target_type: 'user', user: 'telemetry_svc', permission: 'read', topic: '$share/ingestors/#' },
    { id: 'acl-5', target_type: 'user', user: 'ops_viewer', permission: 'read', topic: 'telemetry/+/summary' },
    { id: 'acl-6', target_type: 'pattern', permission: 'write', topic: 'telemetry/%c/status' },
    { id: 'acl-7', target_type: 'pattern', permission: 'read', topic: 'grid/commands/%c/#' },
    { id: 'acl-8', target_type: 'pattern', permission: 'readwrite', topic: 'users/%u/inbox/#' },
  ];

  private tickCounter = 0;

  public tickSimulation(): void {
    this.tickCounter += 1;
    for (const n of this.nodes) {
      if (n.status !== 'running') continue;
      const deltaIn = Math.floor(40 + Math.random() * 140);
      const deltaOut = Math.floor(deltaIn * (0.95 + Math.random() * 0.08));
      n.queue_in += deltaIn;
      n.queue_out += deltaOut;
      n.bytes_total += deltaIn * 128;
      n.uptime_seconds = (n.uptime_seconds || 100000) + 3;
      n.cpu_utilization = Math.max(8, Math.min(89, (n.cpu_utilization || 20) + Math.round((Math.random() - 0.48) * 4)));
    }
    for (const b of this.bridges) {
      if (b.status === 'connected') {
        b.out_counter += Math.floor(10 + Math.random() * 35);
        b.in_counter += Math.floor(Math.random() * 6);
      }
    }
  }

  public getStatusJson(): VmqNodeStatusJson[] {
    this.tickSimulation();
    return this.nodes.map((n) => ({
      ...n,
      active_sessions: this.sessions.filter((s) => s.node === n.node && s.is_online).length,
      offline_sessions: this.sessions.filter((s) => s.node === n.node && !s.is_online).length,
      num_retained: this.retained.length,
    }));
  }

  public getHealthReport(): VmqHealthReport {
    const runningNodes = this.nodes.filter((n) => n.status === 'running');
    const stoppedListeners = this.listeners.filter((l) => l.status !== 'running');
    const allNodesOk = runningNodes.length === this.nodes.length && runningNodes.length > 0;
    const listenersOk = stoppedListeners.length === 0;

    return {
      overall: {
        ok: runningNodes.length > 0,
        status: runningNodes.length > 0 ? 200 : 503,
        message: runningNodes.length > 0 ? 'OK' : 'Cluster unavailable',
        latencyMs: 3,
      },
      ping: {
        ok: true,
        status: 200,
        message: 'OK (Cowboy HTTP listener responsive)',
        latencyMs: 1,
      },
      listeners: {
        ok: listenersOk,
        status: listenersOk ? 200 : 503,
        message: listenersOk
          ? `All ${this.listeners.length} listeners accepting connections`
          : `${stoppedListeners.length} listener(s) stopped/suspended`,
        latencyMs: 2,
      },
      listenersFullCluster: {
        ok: listenersOk && allNodesOk,
        status: listenersOk && allNodesOk ? 200 : 503,
        message:
          listenersOk && allNodesOk
            ? `All ${this.nodes.length} cluster nodes & ${this.listeners.length} listeners healthy`
            : !allNodesOk
            ? `Degraded cluster (${runningNodes.length}/${this.nodes.length} nodes running)`
            : `${stoppedListeners.length} listener(s) not running`,
        latencyMs: 4,
      },
    };
  }

  public getClusterMembers(): VmqClusterMember[] {
    return this.nodes.map((n) => ({
      Node: n.node,
      Running: n.status === 'running',
      Ready: n.status === 'running',
      State: n.status === 'running' ? 'running' : n.status === 'leaving' ? 'draining' : 'stopped',
    }));
  }

  public joinCluster(discoveryNode: string, newNodeName?: string): string {
    const candidate = newNodeName?.trim() || `VerneMQ@10.0.1.${11 + this.nodes.length}`;
    if (this.nodes.some((n) => n.node === candidate)) {
      return `Node ${candidate} is already a member of cluster discovered via ${discoveryNode}`;
    }
    this.nodes.push({
      node: candidate,
      status: 'running',
      version: '2.0.1',
      erlang_otp: 'OTP-26.2.5',
      queue_in: 120,
      queue_out: 118,
      queue_drop: 0,
      queue_unhandled: 0,
      bytes_total: 24576,
      active_sessions: 0,
      offline_sessions: 0,
      matches_local: 12,
      matches_remote: 1842,
      num_retained: this.retained.length,
      uptime_seconds: 15,
      memory_used_mb: 392,
      cpu_utilization: 9,
    });
    this.listeners.push({
      node: candidate,
      type: 'mqtts',
      status: 'running',
      address: '0.0.0.0',
      port: 8883,
      mountpoint: '',
      max_conns: 100000,
      active_conns: 0,
      all_conns: 0,
      tls_version: 'tlsv1.3',
      certfile: '/etc/vernemq/certs/broker.crt',
      require_certificate: true,
      nr_of_acceptors: 20,
    });
    return `Done. Joined ${candidate} via discovery-node=${discoveryNode}`;
  }

  public leaveCluster(nodeName: string, killSessions: boolean): string {
    const idx = this.nodes.findIndex((n) => n.node === nodeName);
    if (idx === -1) throw new Error(`Node ${nodeName} not found in cluster`);
    if (this.nodes.length <= 1) {
      throw new Error('Cannot remove the last remaining node in the cluster');
    }

    if (!killSessions) {
      this.nodes[idx].status = 'leaving';
      this.listeners
        .filter((l) => l.node === nodeName && l.type.startsWith('mqtt'))
        .forEach((l) => (l.status = 'stopped'));
      return `Stopped MQTT listeners on ${nodeName}. Waiting for active sessions to migrate (re-run with -k / --kill_sessions to force teardown and finalize leave).`;
    }

    const fallbackNode = this.nodes.find((n) => n.node !== nodeName && n.status === 'running')?.node || this.nodes[0].node;
    this.sessions.forEach((s) => {
      if (s.node === nodeName) {
        s.node = fallbackNode;
        s.is_online = false;
        s.statename = 'offline';
      }
    });
    this.listeners = this.listeners.filter((l) => l.node !== nodeName);
    this.nodes.splice(idx, 1);
    return `Done. Node ${nodeName} forcefully drained and removed from cluster.`;
  }

  public setNodeState(nodeName: string, action: 'start' | 'stop'): string {
    const target = this.nodes.find((n) => n.node === nodeName);
    if (!target) throw new Error(`Node ${nodeName} not found`);
    target.status = action === 'start' ? 'running' : 'stopped';
    return `Done (${nodeName} -> ${target.status})`;
  }

  public getSessions(filters?: {
    client_id?: string;
    mountpoint?: string;
    user?: string;
    is_online?: string;
    node?: string;
    limit?: number;
  }): VmqSession[] {
    let list = [...this.sessions];
    if (filters?.client_id) {
      const q = filters.client_id.toLowerCase();
      list = list.filter((s) => s.client_id.toLowerCase().includes(q));
    }
    if (filters?.mountpoint !== undefined && filters.mountpoint !== '') {
      list = list.filter((s) => s.mountpoint === filters.mountpoint);
    }
    if (filters?.user) {
      const u = filters.user.toLowerCase();
      list = list.filter((s) => s.user.toLowerCase().includes(u));
    }
    if (filters?.is_online === 'true') {
      list = list.filter((s) => s.is_online);
    } else if (filters?.is_online === 'false') {
      list = list.filter((s) => !s.is_online);
    }
    if (filters?.node) {
      list = list.filter((s) => s.node === filters.node);
    }
    if (filters?.limit && filters.limit > 0) {
      list = list.slice(0, filters.limit);
    }
    return list;
  }

  public disconnectSession(clientId: string, mountpoint = '', cleanup = false): string {
    const idx = this.sessions.findIndex(
      (s) => s.client_id === clientId && (mountpoint === '' || s.mountpoint === mountpoint)
    );
    if (idx === -1) throw new Error(`Session ${clientId} not found`);
    if (cleanup || this.sessions[idx].clean_session) {
      this.sessions.splice(idx, 1);
      return `Done (session ${clientId} disconnected and state cleaned up)`;
    }
    this.sessions[idx].is_online = false;
    this.sessions[idx].statename = 'offline';
    this.sessions[idx].waiting_acks = 0;
    return `Done (session ${clientId} disconnected; persistent queue retained)`;
  }

  public reauthorizeSession(clientId: string, username: string, mountpoint = ''): string {
    const sess = this.sessions.find(
      (s) => s.client_id === clientId && (mountpoint === '' || s.mountpoint === mountpoint)
    );
    if (!sess) throw new Error(`Session ${clientId} not found`);
    return `Done. Re-evaluated ${sess.subscriptions.length} subscription(s) for client-id=${clientId} username=${username} against auth_on_subscribe hooks.`;
  }

  public getListeners(): VmqListener[] {
    return [...this.listeners];
  }

  public startListener(params: StartListenerParams): string {
    const targetNode = params.node || this.nodes[0].node;
    const exists = this.listeners.find(
      (l) => l.node === targetNode && l.address === params.address && l.port === Number(params.port)
    );
    if (exists) {
      exists.status = 'running';
      return `Done (existing listener ${params.address}:${params.port} set to running)`;
    }

    let proto: ListenerProtocol = 'mqtt';
    if (params.http) proto = params.ssl ? 'https' : 'http';
    else if (params.websocket) proto = params.ssl ? 'mqttwss' : 'mqttws';
    else if (params.ssl) proto = 'mqtts';

    this.listeners.push({
      node: targetNode,
      type: proto,
      status: 'running',
      address: params.address,
      port: Number(params.port),
      mountpoint: params.mountpoint || '',
      max_conns: params.max_connections || 10000,
      active_conns: 0,
      all_conns: 0,
      tls_version: params.ssl ? params.tls_version || 'tlsv1.3' : undefined,
      certfile: params.certfile,
      cafile: params.cafile,
      keyfile: params.keyfile,
      require_certificate: params.require_certificate,
      nr_of_acceptors: params.nr_of_acceptors || 10,
      proxy_protocol: params.proxy_protocol,
    });
    return 'Done';
  }

  public mutateListener(
    action: 'stop' | 'restart' | 'delete',
    address: string,
    port: number,
    node?: string,
    killSessions?: boolean
  ): string {
    const matches = this.listeners.filter(
      (l) => l.address === address && l.port === Number(port) && (!node || l.node === node)
    );
    if (matches.length === 0) {
      throw new Error(`Listener ${address}:${port} not found`);
    }
    if (action === 'delete') {
      this.listeners = this.listeners.filter(
        (l) => !(l.address === address && l.port === Number(port) && (!node || l.node === node))
      );
      return 'Done';
    }
    for (const m of matches) {
      if (action === 'stop') {
        m.status = 'stopped';
        if (killSessions) m.active_conns = 0;
      } else if (action === 'restart') {
        m.status = 'running';
      }
    }
    return 'Done';
  }

  public getRetained(topicFilter?: string, mountpoint?: string): VmqRetainedMessage[] {
    return this.retained.filter((r) => {
      if (mountpoint !== undefined && mountpoint !== '' && r.mountpoint !== mountpoint) return false;
      if (topicFilter && !r.topic.toLowerCase().includes(topicFilter.toLowerCase())) return false;
      return true;
    });
  }

  public upsertRetained(mountpoint: string, topic: string, payload: string, qos: 0 | 1 | 2 = 1): string {
    const existing = this.retained.find((r) => r.mountpoint === mountpoint && r.topic === topic);
    const bytes = new TextEncoder().encode(payload).length;
    if (existing) {
      existing.payload = payload;
      existing.qos = qos;
      existing.size_bytes = bytes;
      existing.retained_at = new Date().toISOString();
    } else {
      this.retained.unshift({
        node: this.nodes[0].node,
        mountpoint,
        topic,
        payload,
        qos,
        size_bytes: bytes,
        retained_at: new Date().toISOString(),
      });
    }
    return 'Done';
  }

  public deleteRetained(mountpoint: string, topic: string): string {
    this.retained = this.retained.filter((r) => !(r.mountpoint === mountpoint && r.topic === topic));
    return 'Done';
  }

  public getPlugins(includeInternal = true): VmqPlugin[] {
    return includeInternal ? [...this.plugins] : this.plugins.filter((p) => !p.Internal);
  }

  public togglePlugin(name: string, enable: boolean, path?: string): string {
    let plugin = this.plugins.find((p) => p.Plugin === name);
    if (!plugin && enable) {
      plugin = {
        Plugin: name,
        Type: 'application',
        Hooks: ['custom_hook'],
        Status: 'running',
        Description: path ? `External plugin loaded from ${path}` : 'Custom VerneMQ Erlang/Elixir plugin',
      };
      this.plugins.push(plugin);
      return 'Done';
    }
    if (!plugin) throw new Error(`Plugin ${name} not found`);
    plugin.Status = enable ? 'running' : 'stopped';
    return 'Done';
  }

  public getLuaScripts(): VmqLuaScript[] {
    return [...this.scripts];
  }

  public loadOrReloadScript(action: 'load' | 'reload', path: string): string {
    const existing = this.scripts.find((s) => s.path === path);
    if (existing) {
      existing.last_reloaded = new Date().toISOString();
      existing.status = 'loaded';
      return `Done (${action}ed ${path})`;
    }
    this.scripts.push({
      node: this.nodes[0].node,
      path,
      status: 'loaded',
      hooks: ['auth_on_register', 'auth_on_publish', 'auth_on_subscribe'],
      state_providers: ['kv.ensure_table(name="custom_lua_cache")'],
      last_reloaded: new Date().toISOString(),
      content_preview: `-- Loaded dynamically via vmq-admin script load\nfunction auth_on_register(reg)\n  return true\nend`,
    });
    return `Done (loaded ${path})`;
  }

  public getWebhooks(): VmqWebhook[] {
    return [...this.webhooks];
  }

  public registerWebhook(
    hook: WebhookHookName,
    endpoint: string,
    opts?: { base64payload?: boolean; no_payload?: boolean; response_timeout?: number }
  ): string {
    const existing = this.webhooks.find((w) => w.hook === hook && w.endpoint === endpoint);
    if (existing) {
      existing.base64payload = opts?.base64payload ?? existing.base64payload;
      existing.no_payload = opts?.no_payload ?? existing.no_payload;
      existing.response_timeout = opts?.response_timeout ?? existing.response_timeout;
      return 'Done';
    }
    this.webhooks.push({
      hook,
      endpoint,
      base64payload: Boolean(opts?.base64payload),
      no_payload: Boolean(opts?.no_payload),
      response_timeout: opts?.response_timeout || 5000,
      status: 'up',
      calls_total: 0,
      avg_latency_ms: 4.2,
    });
    return 'Done';
  }

  public deregisterWebhook(hook: string, endpoint: string): string {
    this.webhooks = this.webhooks.filter((w) => !(w.hook === hook && w.endpoint === endpoint));
    return 'Done';
  }

  public getWebhookCacheStats(): VmqWebhookCacheStat[] {
    return [...this.webhookCache];
  }

  public clearWebhookCache(hook?: string): string {
    this.webhookCache = this.webhookCache.map((c) =>
      !hook || c.hook === hook ? { ...c, entries: 0, memory_bytes: 2048 } : c
    );
    return 'Done (evicted ETS webhook auth cache)';
  }

  public getBridges(): VmqBridge[] {
    return [...this.bridges];
  }

  public controlBridge(action: 'start' | 'stop' | 'restart', name?: string): string {
    for (const b of this.bridges) {
      if (!name || b.name === name) {
        b.status = action === 'stop' ? 'stopped' : 'connected';
      }
    }
    return 'Done';
  }

  public getApiKeys(): VmqApiKey[] {
    return [...this.apiKeys];
  }

  public createOrAddApiKey(key: string, scope: ApiKeyScope = 'mgmt', expires: string = 'never', note?: string): string {
    const finalKey =
      key || `vmq_${scope}_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`;
    const existing = this.apiKeys.find((k) => k.key === finalKey);
    if (existing) {
      existing.scope = scope;
      existing.expires = expires || 'never';
      return finalKey;
    }
    this.apiKeys.unshift({
      key: finalKey,
      scope,
      expires: expires || 'never',
      created_at: new Date().toISOString(),
      note: note || `Created via vmq-admin api-key`,
    });
    return finalKey;
  }

  public deleteApiKey(key: string): string {
    this.apiKeys = this.apiKeys.filter((k) => k.key !== key);
    return 'Done';
  }

  public getRuntimeSettings(): VmqRuntimeSetting[] {
    return [...this.runtimeSettings];
  }

  public updateRuntimeSetting(key: string, rawValue: string | number | boolean, targetScope = 'all-nodes'): string {
    const setting = this.runtimeSettings.find((s) => s.key === key);
    if (setting) {
      if (setting.type === 'boolean') {
        setting.value = rawValue === true || rawValue === 'true' || rawValue === 'on';
      } else if (setting.type === 'integer') {
        setting.value = Number(rawValue);
      } else {
        setting.value = String(rawValue);
      }
      setting.scope_applied = targetScope;
      return 'Done';
    }
    this.runtimeSettings.push({
      key,
      value: rawValue,
      default_value: rawValue,
      type: typeof rawValue === 'boolean' ? 'boolean' : typeof rawValue === 'number' ? 'integer' : 'string',
      category: 'mqtt',
      description: 'Custom runtime parameter applied via vmq-admin set',
      scope_applied: targetScope,
    });
    return 'Done';
  }

  public getPasswdUsers(): VmqPasswdUser[] {
    return [...this.passwdUsers];
  }

  public upsertPasswdUser(username: string, password: string, mountpoint = ''): void {
    const salt = Math.random().toString(36).slice(2, 10);
    const pseudoHash = `$6$rounds=5000$${salt}$${btoa(`${username}:${password}`).slice(0, 32)}...`;
    const existing = this.passwdUsers.find((u) => u.username === username && u.mountpoint === mountpoint);
    if (existing) {
      existing.password_hash = pseudoHash;
      existing.updated_at = new Date().toISOString();
    } else {
      this.passwdUsers.push({
        username,
        mountpoint,
        password_hash: pseudoHash,
        updated_at: new Date().toISOString(),
      });
    }
  }

  public deletePasswdUser(username: string, mountpoint = ''): void {
    this.passwdUsers = this.passwdUsers.filter((u) => !(u.username === username && u.mountpoint === mountpoint));
  }

  public getAclRules(): VmqAclRule[] {
    return [...this.aclRules];
  }

  public addAclRule(rule: Omit<VmqAclRule, 'id'>): void {
    this.aclRules.push({ ...rule, id: `acl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });
  }

  public deleteAclRule(id: string): void {
    this.aclRules = this.aclRules.filter((r) => r.id !== id);
  }

  public getMetrics(): VmqMetricEntry[] {
    const totalIn = this.nodes.reduce((a, b) => a + b.queue_in, 0);
    const totalOut = this.nodes.reduce((a, b) => a + b.queue_out, 0);
    const totalDrop = this.nodes.reduce((a, b) => a + b.queue_drop, 0);
    const totalBytes = this.nodes.reduce((a, b) => a + b.bytes_total, 0);
    const onlineCount = this.sessions.filter((s) => s.is_online).length;
    const offlineCount = this.sessions.filter((s) => !s.is_online).length;

    return [
      {
        name: 'mqtt_connect_received',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: 89412 + this.tickCounter * 2,
        description: 'The number of CONNECT packets received.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_connack_sent',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: 89390 + this.tickCounter * 2,
        description: 'The number of CONNACK packets sent.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_publish_received',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: totalIn,
        description: 'The number of QoS 0/1/2 PUBLISH packets received from clients.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_publish_sent',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: totalOut,
        description: 'The number of QoS 0/1/2 PUBLISH packets delivered to subscribers.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_puback_sent',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: Math.floor(totalIn * 0.72),
        description: 'The number of PUBACK packets sent.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_subscribe_received',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: 142810 + this.tickCounter,
        description: 'The number of SUBSCRIBE packets received.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_subscribe_auth_error',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: 37,
        description: 'The number of unauthorized subscription attempts rejected by ACL/webhooks.',
        category: 'mqtt',
      },
      {
        name: 'mqtt_pingreq_received',
        type: 'counter',
        mqtt_version: '5',
        labels: { mqtt_version: '5' },
        value: 1942100 + this.tickCounter * 8,
        description: 'The number of PINGREQ keepalive packets received.',
        category: 'mqtt',
      },
      {
        name: 'queue_processes',
        type: 'gauge',
        labels: {},
        value: onlineCount + offlineCount,
        description: 'Total active and persistent Erlang MQTT session queue processes.',
        category: 'queue',
      },
      {
        name: 'queue_message_in',
        type: 'counter',
        labels: {},
        value: totalIn,
        description: 'Total MQTT messages enqueued into session queues.',
        category: 'queue',
      },
      {
        name: 'queue_message_out',
        type: 'counter',
        labels: {},
        value: totalOut,
        description: 'Total MQTT messages dequeued and delivered from session queues.',
        category: 'queue',
      },
      {
        name: 'queue_message_drop',
        type: 'counter',
        labels: {},
        value: totalDrop,
        description: 'Messages dropped due to full queues (max_online_messages / max_offline_messages).',
        category: 'queue',
      },
      {
        name: 'router_subscriptions',
        type: 'gauge',
        labels: {},
        value: this.nodes.reduce((a, b) => a + b.matches_local, 0),
        description: 'Number of subscriptions registered in the VerneMQ routing table.',
        category: 'router',
      },
      {
        name: 'router_memory',
        type: 'gauge',
        labels: {},
        value: 18492160,
        description: 'Bytes of Erlang ETS memory used by the topic routing trie.',
        category: 'router',
      },
      {
        name: 'retain_messages',
        type: 'gauge',
        labels: {},
        value: this.retained.length,
        description: 'The number of currently stored retained messages.',
        category: 'retain',
      },
      {
        name: 'retain_memory',
        type: 'gauge',
        labels: {},
        value: this.retained.reduce((a, b) => a + b.size_bytes + 256, 24576),
        description: 'The number of bytes used for storing retained messages.',
        category: 'retain',
      },
      {
        name: 'cluster_bytes_received',
        type: 'counter',
        labels: {},
        value: Math.floor(totalBytes * 0.34),
        description: 'Bytes received from peer VerneMQ cluster nodes over vmq_cluster_com.',
        category: 'cluster',
      },
      {
        name: 'cluster_bytes_sent',
        type: 'counter',
        labels: {},
        value: Math.floor(totalBytes * 0.36),
        description: 'Bytes sent to peer VerneMQ cluster nodes over vmq_cluster_com.',
        category: 'cluster',
      },
      {
        name: 'netsplit_detected',
        type: 'counter',
        labels: {},
        value: 0,
        description: 'Number of Erlang/SWC cluster network partitions detected.',
        category: 'cluster',
      },
      {
        name: 'socket_open',
        type: 'counter',
        labels: {},
        value: 198420 + this.tickCounter,
        description: 'Total client TCP/TLS/WS sockets opened.',
        category: 'socket',
      },
      {
        name: 'bytes_received',
        type: 'counter',
        labels: {},
        value: totalBytes,
        description: 'Total network bytes received across all MQTT listeners.',
        category: 'socket',
      },
      {
        name: 'bytes_sent',
        type: 'counter',
        labels: {},
        value: Math.floor(totalBytes * 1.18),
        description: 'Total network bytes transmitted across all MQTT listeners.',
        category: 'socket',
      },
      {
        name: 'vmq_webhooks_bytes_sent',
        type: 'counter',
        labels: {},
        value: 49210884 + this.tickCounter * 512,
        description: 'Total HTTP payload bytes dispatched to registered webhook endpoints.',
        category: 'webhooks',
      },
      {
        name: 'system_utilization',
        type: 'gauge',
        labels: {},
        value: Math.round(
          this.nodes.reduce((a, b) => a + (b.cpu_utilization || 20), 0) / Math.max(1, this.nodes.length)
        ),
        description: 'Average Erlang scheduler utilization percentage.',
        category: 'system',
      },
      {
        name: 'vm_memory_processes',
        type: 'gauge',
        labels: {},
        value: 318767104,
        description: 'Bytes of BEAM VM memory allocated to Erlang processes.',
        category: 'system',
      },
    ];
  }

  public generateTraceFrame(clientIdFilter: string, topicFilter?: string): VmqTraceEvent {
    const matchingSession =
      this.sessions.find((s) => s.client_id.includes(clientIdFilter)) || this.sessions[0];
    const cid = clientIdFilter || matchingSession.client_id;
    const node = matchingSession?.node || 'VerneMQ@10.0.1.11';
    const pid = matchingSession?.session_pid || '<0.4812.0>';
    const mp = matchingSession?.mountpoint || '';

    const templates: Array<Omit<VmqTraceEvent, 'id' | 'timestamp' | 'node' | 'client_id' | 'mountpoint' | 'session_pid'>> = [
      {
        direction: 'MQTT RECV',
        frame_type: 'PUBLISH',
        topic: topicFilter || `telemetry/${cid}/metrics`,
        qos: 1,
        dup: false,
        retain: false,
        payload_preview: JSON.stringify({ kw: +(18 + Math.random() * 6).toFixed(2), voltage: 398.4, temp_c: 34.1 }),
        details: `MQTT RECV: CID: "${cid}" PUBLISH(d0, q1, r0, m${1020 + this.tickCounter}) with topic "${
          topicFilter || `telemetry/${cid}/metrics`
        }"`,
      },
      {
        direction: 'HOOK',
        frame_type: 'HOOK_EXEC',
        topic: topicFilter || `telemetry/${cid}/metrics`,
        qos: 1,
        details: `Calling auth_on_publish_m5(${pid}, "${mp}", "${cid}", 1, "${
          topicFilter || `telemetry/${cid}/metrics`
        }", payload, false) -> ok (cache hit 0.2ms)`,
      },
      {
        direction: 'MQTT SEND',
        frame_type: 'PUBACK',
        qos: 1,
        details: `MQTT SEND: CID: "${cid}" PUBACK(m${1020 + this.tickCounter}, rc=0x00)`,
      },
      {
        direction: 'MQTT RECV',
        frame_type: 'PINGREQ',
        details: `MQTT RECV: CID: "${cid}" PINGREQ()`,
      },
      {
        direction: 'MQTT SEND',
        frame_type: 'PINGRESP',
        details: `MQTT SEND: CID: "${cid}" PINGRESP()`,
      },
      {
        direction: 'MQTT SEND',
        frame_type: 'PUBLISH',
        topic: topicFilter || `grid/commands/${cid}/limit`,
        qos: 1,
        dup: false,
        retain: false,
        payload_preview: JSON.stringify({ max_amps: 32, profile: 'dynamic_load_balance' }),
        details: `MQTT SEND: CID: "${cid}" PUBLISH(d0, q1, r0, m${440 + this.tickCounter}) on "${
          topicFilter || `grid/commands/${cid}/limit`
        }"`,
      },
    ];

    const pick = templates[Math.floor(Math.random() * templates.length)];
    this.tickCounter += 1;

    return {
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      node,
      client_id: cid,
      mountpoint: mp,
      session_pid: pid,
      ...pick,
    };
  }

  public executeCliqueCommand(
    subcommandPath: string[],
    params: Record<string, string>,
    flags: string[]
  ): CliqueResponse {
    const [ns, action, sub] = subcommandPath;

    if (ns === 'cluster') {
      if (action === 'show' || !action) {
        return { type: 'table', table: this.getClusterMembers() as unknown as Record<string, unknown>[] };
      }
      if (action === 'join') {
        const dNode = params['discovery-node'] || params['discovery_node'] || 'VerneMQ@10.0.1.11';
        return { type: 'text', text: this.joinCluster(dNode, params['node']) };
      }
      if (action === 'leave') {
        const target = params['node'] || this.nodes[this.nodes.length - 1].node;
        const kill = flags.includes('k') || flags.includes('kill_sessions') || params['kill_sessions'] === 'true';
        return { type: 'text', text: this.leaveCluster(target, kill) };
      }
    }

    if (ns === 'node') {
      if (action === 'status' || !action) {
        return { type: 'table', table: this.getStatusJson() as unknown as Record<string, unknown>[] };
      }
      if (action === 'start' || action === 'stop') {
        const target = params['node'] || this.nodes[0].node;
        return { type: 'text', text: this.setNodeState(target, action) };
      }
    }

    if (ns === 'session') {
      if (action === 'show' || !action) {
        const rows = this.getSessions({
          client_id: params['client_id'] || params['client-id'],
          mountpoint: params['mountpoint'],
          user: params['user'],
          limit: params['limit'] ? Number(params['limit']) : undefined,
        }).map((s) => ({
          client_id: s.client_id,
          is_online: s.is_online,
          mountpoint: s.mountpoint,
          peer_host: s.peer_host,
          peer_port: s.peer_port,
          user: s.user,
          node: s.node,
          protocol: s.protocol,
          online_messages: s.online_messages,
          offline_messages: s.offline_messages,
        }));
        return { type: 'table', table: rows };
      }
      if (action === 'disconnect') {
        const cid = params['client-id'] || params['client_id'] || '';
        return {
          type: 'text',
          text: this.disconnectSession(cid, params['mountpoint'] || '', flags.includes('cleanup')),
        };
      }
      if (action === 'reauthorize') {
        const cid = params['client-id'] || params['client_id'] || '';
        const usr = params['username'] || params['user'] || '';
        return { type: 'text', text: this.reauthorizeSession(cid, usr, params['mountpoint'] || '') };
      }
    }

    if (ns === 'listener') {
      if (action === 'show' || !action) {
        return { type: 'table', table: this.getListeners() as unknown as Record<string, unknown>[] };
      }
      if (action === 'start') {
        return {
          type: 'text',
          text: this.startListener({
            address: params['address'] || '0.0.0.0',
            port: Number(params['port'] || 1885),
            mountpoint: params['mountpoint'],
            websocket: flags.includes('websocket') || params['websocket'] === 'true',
            ssl: flags.includes('ssl') || params['ssl'] === 'true',
            http: flags.includes('http') || params['http'] === 'true',
          }),
        };
      }
      if (action === 'stop' || action === 'restart' || action === 'delete') {
        return {
          type: 'text',
          text: this.mutateListener(
            action,
            params['address'] || '0.0.0.0',
            Number(params['port'] || 1883),
            params['node'],
            flags.includes('kill_sessions') || flags.includes('k')
          ),
        };
      }
    }

    if (ns === 'retain') {
      if (action === 'show' || !action) {
        return {
          type: 'table',
          table: this.getRetained(params['topic'], params['mountpoint']) as unknown as Record<string, unknown>[],
        };
      }
      if (action === 'delete') {
        return { type: 'text', text: this.deleteRetained(params['mountpoint'] || '', params['topic'] || '') };
      }
    }

    if (ns === 'plugin') {
      if (action === 'show' || !action) {
        return {
          type: 'table',
          table: this.getPlugins(flags.includes('internal')) as unknown as Record<string, unknown>[],
        };
      }
      if (action === 'enable' || action === 'disable') {
        const pName = params['name'] || params['plugin'] || params['key'] || '';
        return { type: 'text', text: this.togglePlugin(pName, action === 'enable', params['path']) };
      }
    }

    if (ns === 'script') {
      if (action === 'show' || !action) {
        return { type: 'table', table: this.getLuaScripts() as unknown as Record<string, unknown>[] };
      }
      if (action === 'load' || action === 'reload') {
        return { type: 'text', text: this.loadOrReloadScript(action, params['path'] || '/usr/share/vernemq/lua/custom.lua') };
      }
    }

    if (ns === 'webhooks') {
      if (action === 'cache') {
        if (sub === 'clear') {
          return { type: 'text', text: this.clearWebhookCache(params['hook']) };
        }
        return { type: 'table', table: this.getWebhookCacheStats() as unknown as Record<string, unknown>[] };
      }
      if (action === 'show' || action === 'status' || !action) {
        return { type: 'table', table: this.getWebhooks() as unknown as Record<string, unknown>[] };
      }
      if (action === 'register') {
        return {
          type: 'text',
          text: this.registerWebhook(
            (params['hook'] as WebhookHookName) || 'auth_on_register',
            params['endpoint'] || 'http://localhost:8080/hook',
            {
              base64payload: params['base64payload'] === 'true' || flags.includes('base64payload'),
              no_payload: params['no_payload'] === 'true' || flags.includes('no_payload'),
            }
          ),
        };
      }
      if (action === 'deregister') {
        return { type: 'text', text: this.deregisterWebhook(params['hook'] || '', params['endpoint'] || '') };
      }
    }

    if (ns === 'bridge') {
      if (action === 'show' || !action) {
        return { type: 'table', table: this.getBridges() as unknown as Record<string, unknown>[] };
      }
      if (action === 'start' || action === 'stop' || action === 'restart') {
        return { type: 'text', text: this.controlBridge(action, params['name']) };
      }
    }

    if (ns === 'metrics') {
      return {
        type: 'table',
        table: this.getMetrics().map((m) => ({
          metric: m.name,
          type: m.type,
          value: m.value,
          description: m.description,
        })),
      };
    }

    if (ns === 'api-key') {
      if (action === 'show' || !action) {
        return { type: 'table', table: this.getApiKeys() as unknown as Record<string, unknown>[] };
      }
      if (action === 'create' || action === 'add') {
        const created = this.createOrAddApiKey(
          params['key'] || '',
          (params['scope'] as ApiKeyScope) || 'mgmt',
          params['expires'] || 'never'
        );
        return { type: 'text', text: created };
      }
      if (action === 'delete') {
        return { type: 'text', text: this.deleteApiKey(params['key'] || '') };
      }
    }

    if (ns === 'set') {
      const entries = Object.entries(params).filter(([k]) => k !== 'node');
      if (entries.length === 0) {
        return { type: 'table', table: this.getRuntimeSettings() as unknown as Record<string, unknown>[] };
      }
      for (const [k, v] of entries) {
        this.updateRuntimeSetting(k, v, flags.includes('all') ? 'all-nodes' : params['node'] || 'local-node');
      }
      return { type: 'text', text: 'Done' };
    }

    if (ns === 'trace') {
      const cid = params['client-id'] || params['client_id'] || 'ev-charger-berlin-001';
      const ev = this.generateTraceFrame(cid, params['topic']);
      return {
        type: 'text',
        text: `[Trace preview] ${ev.details}\nTip: Open the Live Tracer tab for continuous real-time MQTT frame streaming.`,
      };
    }

    return {
      type: 'text',
      text: `Unknown vmq-admin command: "${subcommandPath.join(' ')}". Supported namespaces: cluster, node, session, listener, retain, plugin, script, webhooks, bridge, metrics, api-key, set, trace.`,
    };
  }
}

export const mockCluster = new MockVerneMQCluster();
