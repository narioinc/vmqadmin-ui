---
slug: /
title: VerneMQ Admin UI — Administrator's Guide
sidebar_label: Introduction
---

# VerneMQ Admin UI — Administrator's Guide

Welcome to the official Administrator's Guide for **VerneMQ Admin UI (`vmqadmin-ui`)** — a modern, React + TypeScript operational control plane for **VerneMQ MQTT Clusters** (`1.13.x` and `2.x`).

Every view in the UI maps 1-to-1 with VerneMQ's **`vmq-admin` Clique CLI**, the **HTTP Management API (`/api/v1`)**, **Prometheus `/metrics`**, **Cluster Status (`/status.json`)**, and **Readiness Probes (`/health/*`)**, while displaying copy-ready CLI and `cURL` equivalents for every administrative operation.

![VerneMQ Admin UI Cluster Overview in Dark Theme](/img/screenshots/overview-dark.png)

*VerneMQ Admin UI — Cluster Overview dashboard showing live node telemetry, health probes, and real-time queue throughput (Dark Mode).*

![VerneMQ Admin UI Cluster Overview in Light Theme](/img/screenshots/overview-light.png)

*Built-in Light Mode theme switcher available from the top navigation bar.*

---

## Key Capabilities at a Glance

| Operational Domain | Capabilities in Admin UI | Underlying VerneMQ Subsystems |
| :--- | :--- | :--- |
| **Cluster & Node Lifecycle** | Live node matrix, join discovery peers, two-stage graceful/forced node leave, start/stop broker app | `vmq-admin cluster`, `vmq-admin node`, `/status.json`, `/health/*` |
| **MQTT Client Sessions** | Filter sessions via `vmq_ql`, inspect subscriptions & offline queues, force disconnect (`--cleanup`), live ACL reauthorization | `vmq-admin session show \| disconnect \| reauthorize` |
| **Listeners & TLS / mTLS** | Bind TCP, TLS, WebSocket, WSS, and HTTP listeners; configure X.509 certs, acceptors, PROXYv2; suspend/restart/delete | `vmq-admin listener show \| start \| stop \| restart \| delete` |
| **Retained Message Store** | Browse cluster-replicated retained topics, format JSON payloads, purge stale retained messages | `vmq-admin retain show --payload \| delete` |
| **Plugins & Lua (`vmq_diversity`)** | Enable/disable OTP plugin apps, load & hot-reload Luerl scripts for Postgres/Redis/MongoDB/MySQL auth | `vmq-admin plugin`, `vmq-admin script` |
| **Webhooks & ETS Auth Cache** | Register/deregister MQTT 3.1.1 & 5.0 HTTP callbacks, monitor hit ratios, evict authorization caches | `vmq-admin webhooks`, `vmq-admin webhooks cache` |
| **MQTT Broker Bridges** | Monitor upstream TCP/SSL broker bridges, ring buffers, counters, and topic prefix mappings | `vmq-admin bridge show \| start \| stop \| restart` |
| **Auth (`vmq-passwd`) & ACLs** | Manage SHA-512 hashed user credentials, build `%c` / `%u` / `%m` topic rules, export `/etc/vernemq/vmq.acl` | `vmq-passwd`, `vmq_acl` |
| **Observability & CLI Workbench** | Category-filtered Prometheus explorer, live `trace client` packet stream, API key manager, `vmq-admin` console, Light/Dark themes | `/metrics`, `trace client`, `api-key`, `vmq-admin set` |

---

## Choose Your Path

1. **[Architecture & Request Flow](./getting-started/architecture)** — Understand how the React SPA, Node.js CORS/Auth Bridge, and VerneMQ HTTP listeners interact.
2. **[Connection Modes & Credentials](./getting-started/connection-modes)** — Configure Simulator, Bridge Proxy, or Direct Browser HTTP API modes.
3. **[Administrator UI Walkthrough](./admin-guide/overview-and-health)** — Step-by-step operational runbooks for every screen in the Admin UI.
4. **[Deployment Guides](./deployment/overview)** — Production-ready configurations for:
   - **[Docker (Single Container & Standalone Broker)](./deployment/docker)**
   - **[Docker Compose (3-Node Clustered VerneMQ + Admin UI)](./deployment/docker-compose)**
   - **[Kubernetes & Helm (`vmqadmin-stack`)](./deployment/kubernetes-helm)**
