---
title: Architecture & Request Flow
sidebar_label: Architecture
---

# Architecture & Request Flow

VerneMQ exposes administrative operations through two native mechanisms:
1. **`vmq-admin` / `vmq-passwd` CLI binaries** executing Erlang RPC commands over Clique.
2. **Cowboy HTTP Listener (default `:8888`)** exposing:
   - `GET /api/v1/<subcommand>/<action>?key=val&--flag=val` (`vmq_mgmt_http`)
   - `GET /status.json` (`vmq_status_http`)
   - `GET /health`, `/health/ping`, `/health/listeners`, `/health/listeners_full_cluster` (`vmq_health_http`)
   - `GET /metrics` (`vmq_metrics_http`)

`vmqadmin-ui` pairs a **React 18 + TypeScript SPA** with a lightweight, zero-dependency **Node.js Bridge & Static Server (`server/index.mjs`)** so browser clients never face CORS blocks or have to expose cluster `mgmt` API keys in public browser storage when deployed in containers.

```mermaid
flowchart LR
  Browser["Administrator Browser\n(React SPA — Light / Dark UI)"]
  Bridge["vmqadmin-ui Server\n(server/index.mjs :8080)"]
  VMQ1["VerneMQ Node 1\n(:8888 HTTP / :1883 MQTT)"]
  VMQ2["VerneMQ Node 2\n(:44053 Clustering)"]
  VMQ3["VerneMQ Node 3\n(:44053 Clustering)"]

  Browser -->|"GET / (Static SPA)\nGET /vmq-bridge/config\nGET /vmq-bridge/proxy/*"| Bridge
  Bridge -->|"Basic Auth (<API_KEY>:)\nHTTP API v1 / status.json / metrics"| VMQ1
  VMQ1 <-->|"Erlang RPC & SWC Metadata"| VMQ2
  VMQ2 <-->|"Erlang RPC & SWC Metadata"| VMQ3
```

---

## Core Components

### 1. CLI ↔ HTTP API v1 Translator (`src/utils/cliTranslator.ts`)
Every VerneMQ HTTP Management API endpoint mirrors the `vmq-admin` CLI grammar:
- Positional subcommands become URL path segments: `vmq-admin session disconnect` → `/api/v1/session/disconnect`
- Key-value parameters become query parameters: `client-id=sensor-01` → `?client-id=sensor-01`
- Long/boolean flags retain their `--` prefix: `--cleanup --mountpoint=plant-a` → `&--cleanup=true&--mountpoint=plant-a`
- Target node routing (`--node=VerneMQ@10.0.1.12`) can be set globally in the Connection Modal or per action, letting you query or mutate any peer node through a single VerneMQ HTTP endpoint.

![Command & API Execution Audit Log Drawer](/img/screenshots/audit-drawer.png)

*Every UI action is recorded in the Audit Log drawer with its exact `vmq-admin` CLI command, HTTP API v1 path, and copyable `cURL` command.*

### 2. Node.js Bridge & SPA Host (`server/index.mjs`)
In production (`Dockerfile`), `server/index.mjs` serves two roles on port `8080`:
- **Static SPA Hosting**: Serves the compiled Vite bundle (`dist/`) with client-side fallback.
- **CORS & Secret-Injecting Reverse Proxy (`/vmq-bridge/proxy/*`)**:
  - Reads `VERNEMQ_URL` and `VERNEMQ_API_KEY` from container environment variables (or Kubernetes Secrets).
  - Automatically attaches `Authorization: Basic base64("<VERNEMQ_API_KEY>:")` when forwarding requests to VerneMQ if no explicit header was supplied by the browser.
  - Exposes `GET /vmq-bridge/config` so the UI auto-connects on first load in Docker Compose and Kubernetes without manual setup.
- **Optional Host CLI & SSE Trace Bridge (`ENABLE_VMQ_CLI_BRIDGE=true`)**:
  - When co-located with a VerneMQ installation, enables `/vmq-bridge/trace` Server-Sent Events (SSE) for live `vmq-admin trace client` wire-frame streaming.
