---
title: Metrics Explorer, Live Packet Tracer & CLI Workbench
sidebar_label: Metrics, Tracer & CLI Console
---

# Metrics Explorer, Live Packet Tracer & CLI Workbench

## 1. Prometheus Metrics Explorer (`Metrics Explorer`)

Scrapes and parses VerneMQ's `GET /metrics` endpoint (`vmq-admin metrics show`), automatically organizing hundreds of `vernemq_*` counters and gauges into 8 operational categories:
- **MQTT Packets**: `CONNECT`, `CONNACK`, `PUBLISH`, `PUBACK`, `SUBSCRIBE`, `mqtt_subscribe_auth_error`, `PINGREQ`
- **Session Queues**: `queue_processes`, `queue_message_in`, `queue_message_out`, `queue_message_drop`
- **Routing Trie**: `router_subscriptions`, `router_memory`
- **Retain Store**: `retain_messages`, `retain_memory`
- **Cluster Comms**: `cluster_bytes_received`, `cluster_bytes_sent`, `netsplit_detected`
- **Sockets & Bytes**: `socket_open`, `socket_close`, `bytes_received`, `bytes_sent`
- **Webhooks**: `vmq_webhooks_bytes_sent`
- **BEAM VM**: `system_utilization`, `vm_memory_processes`

Click **View `/metrics` Exposition** to inspect or copy the raw OpenMetrics / Prometheus 0.0.4 text output.

![Prometheus Metrics Explorer](/img/screenshots/metrics-explorer.png)

---

## 2. Live MQTT Packet Tracer (`Live Packet Tracer`)

Wraps VerneMQ's `recon`-based session tracer (`vmq-admin trace client client-id=<id> [--mountpoint=<mp>]`):
- Filter captured frames in real time by direction: **`MQTT RECV`** (inbound from device), **`MQTT SEND`** (outbound from broker), or **`HOOK`** (`auth_on_publish` / `auth_on_subscribe` plugin execution and cache latency).
- Click any frame in the stream buffer to inspect the hosting Erlang node, Session PID, QoS flags, and decoded payload preview.
- **Live SSE Streaming Mode**: When `server/index.mjs` runs on a host with `ENABLE_VMQ_CLI_BRIDGE=true` and access to the `vmq-admin` binary, the UI connects over Server-Sent Events (`/vmq-bridge/trace`) to stream real wire frames directly from the broker.

![Live MQTT Client Packet Tracer](/img/screenshots/trace-live.png)

---

## 3. Interactive `vmq-admin` CLI Workbench (`vmq-admin Console`)

For power users and ad-hoc operations not covered by preset forms, the **vmq-admin Console** provides an interactive command bar:
1. Click any chip in the **Quick Command Library** or type any valid `vmq-admin` command (e.g., `vmq-admin session show --client_id=ev-charger-berlin-001 --topic --qos`).
2. Review the live-translated `GET /api/v1/...` path and copyable `cURL` command directly below the prompt.
3. Press **Execute** to render Clique tabular responses as interactive data tables or plain-text responses in the console output pane.

![Interactive vmq-admin CLI & HTTP API v1 Workbench](/img/screenshots/cli-console.png)
