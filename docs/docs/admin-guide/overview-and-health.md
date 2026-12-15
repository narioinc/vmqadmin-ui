---
title: Cluster Overview & Health Probes
sidebar_label: Overview & Health Probes
---

# Cluster Overview & Health Probes

The **Cluster Overview** tab is your primary operational dashboard, aggregating real-time node telemetry from `GET /status.json` alongside all four HTTP readiness probes (`GET /health/*`).

![Cluster Overview Dashboard (Dark Mode)](/img/screenshots/overview-dark.png)

---

## 1. Key Performance Indicators (KPI Cards)

- **Cluster Topology**: Displays active vs. total Erlang cluster nodes (`running / total`) participating in SWC / Plumtree metadata replication. Clicking navigates directly to **Cluster & Nodes**.
- **MQTT Sessions**: Displays total connected (`online`) clients, disconnected persistent (`offline`) queues, and local vs. remote topic routing matches (`matches_local` / `matches_remote`).
- **Session Queue Throughput**: Displays cumulative `queue_in` and `queue_out` message counters across all cluster nodes, plus `queue_drop` (messages dropped due to `max_online_messages` / `max_offline_messages` overflow) and `queue_unhandled`.
- **Retained & Routing Trie**: Tracks replicated retained topic count (`num_retained`) and total broker network bytes.

---

## 2. HTTP Health & Readiness Probes

VerneMQ exposes four distinct HTTP probe endpoints designed for Kubernetes `readinessProbe` / `livenessProbe` and load-balancer target groups. The Overview tab polls and measures latency for all four:

| Probe Endpoint | HTTP `200 OK` Condition | Typical Use Case |
| :--- | :--- | :--- |
| `GET /health` | Node is running and joined to the cluster | General node health check |
| `GET /health/ping` | Cowboy HTTP listener is responsive | Kubernetes `livenessProbe` / fast startup check |
| `GET /health/listeners` | All configured MQTT/WS listeners on this node are `running` | Ingress / NLB per-node target group health check (auto-drains traffic during `cluster leave`) |
| `GET /health/listeners_full_cluster` | Every node in the cluster is reachable **and** all listeners cluster-wide are `running` | Pre-deployment / rolling-upgrade gate |

---

## 3. Real-Time Message Delta & Node Telemetry Matrix

- **Real-Time Message Delta**: Plots the per-poll delta of `queue_in` (cyan) vs. `queue_out` (emerald) across the last 24 poll intervals so operators can spot subscriber backpressure immediately (when `queue_in` diverges above `queue_out`).
- **Cluster Node Telemetry (`/status.json`)**: Lists every Erlang node (`VerneMQ@<ip-or-fqdn>`), its VerneMQ release version, online/offline session split, queue drops, local/remote routing matches, and BEAM scheduler load.
- **Audit Log Drawer**: Click **Audit Log** in the top bar at any time to inspect the exact `vmq-admin` CLI command, HTTP path, `cURL` snippet, latency, and response summary of every action taken during your session.

![Audit Log Drawer showing executed commands](/img/screenshots/audit-drawer.png)
