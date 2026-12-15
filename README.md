# VerneMQ Admin UI (`vmqadmin-ui`)

[![Administrator's Guide (GitHub Pages)](https://img.shields.io/badge/Docs-GitHub%20Pages-0891b2?style=for-the-badge)](https://narioinc.github.io/vmqadmin-ui/)

A comprehensive, React + TypeScript control plane for **VerneMQ MQTT Clusters** covering **100% of `vmq-admin` CLI capabilities** and the **VerneMQ HTTP Management API (`/api/v1`)**, alongside `/status.json`, `/health/*` readiness probes, `/metrics` Prometheus scraping, `vmq-passwd`, and `vmq.acl`.

- **Live Administrator's Guide & Deployment Docs**: [https://narioinc.github.io/vmqadmin-ui/](https://narioinc.github.io/vmqadmin-ui/)

---

## Capabilities Covered

| Control Area | `vmq-admin` CLI & HTTP API Endpoints |
|---|---|
| **Cluster & Node Lifecycle** | `cluster show`, `cluster join discovery-node=...`, two-stage `cluster leave [-k / --kill_sessions]`, `node status`, `node start`, `node stop`, `/status.json`, `/health`, `/health/ping`, `/health/listeners`, `/health/listeners_full_cluster` |
| **MQTT Client Sessions (`vmq_ql`)** | `session show` (`--client_id`, `--user`, `--mountpoint`, `--is_online`, `--limit`), `session disconnect [--cleanup]`, `session reauthorize` |
| **Listeners & TLS / mTLS** | `listener show`, `listener start` (`mqtt`, `mqtts`, `mqttws`, `mqttwss`, `http`, `--tls_version`, `--certfile`, `--cafile`, `--keyfile`, `--require_certificate`, `--nr_of_acceptors`, `--proxy_protocol`), `listener stop [-k]`, `listener restart`, `listener delete` |
| **Retained Message Store** | `retain show --payload` (`--topic`, `--mountpoint`), JSON payload inspector, `retain delete` |
| **Plugins & `vmq_diversity` Lua** | `plugin show [--internal]`, `plugin enable`, `plugin disable`, `script show`, `script load`, `script reload` |
| **HTTP Webhooks & ETS Cache** | `webhooks show`, `webhooks register` (all MQTT 3.1.1 & MQTT 5.0 hooks, `--base64payload`, `--no_payload`), `webhooks deregister`, `webhooks cache show`, `webhooks cache clear` |
| **MQTT Broker Bridges** | `bridge show`, `bridge start`, `bridge stop`, `bridge restart`, offline buffer utilization & topic prefix mappings |
| **Auth & Topic ACLs** | `vmq-passwd` SHA-512 credential management + `/etc/vernemq/vmq.acl` rule builder (`global`, `user`, `%c` / `%u` / `%m` patterns) with config exporter |
| **Prometheus Metrics** | `metrics show` & `GET /metrics` OpenMetrics parser, category filtering, and raw exposition viewer |
| **Live Packet Tracer** | `trace client client-id=... [--mountpoint=...]` live MQTT frame & hook execution stream |
| **API Keys & Runtime Config** | `api-key show \| create \| add \| delete` (`mgmt`, `status`, `metrics`, `health` scopes + expiry) and `vmq-admin set <param>=<value> --all` |
| **Interactive CLI Workbench** | Run any `vmq-admin` command with instant `GET /api/v1/...` + `cURL` translation and live Command Audit Drawer |

---

## Quick Start

```bash
npm install

# Start the UI (includes built-in 3-node VerneMQ 2.0 Cluster Simulator out of the box)
npm run dev
```

### Connecting to a Live VerneMQ Cluster

1. Create a management API key on any VerneMQ node:
   ```bash
   vmq-admin api-key create scope=mgmt
   ```
2. Start the included lightweight CORS proxy / optional CLI bridge (`server/index.mjs` on port `8787`):
   ```bash
   # HTTP API CORS Proxy only:
   npm run dev:full

   # Or enable local host vmq-admin / vmq-passwd / SSE live trace streaming:
   ENABLE_VMQ_CLI_BRIDGE=true npm run dev:full
   ```
3. Click the cluster selector in the top bar, choose **Live Cluster via CORS/CLI Bridge** (or **Direct Browser HTTP API**), enter your VerneMQ HTTP listener URL (e.g. `http://10.0.1.11:8888`) and management API key.

---

## Deploying on Kubernetes / Minikube (Helm)

A complete Helm chart is included at [`charts/vmqadmin-stack`](./charts/vmqadmin-stack) to deploy a VerneMQ MQTT broker StatefulSet (with RBAC, headless discovery service, and automated `mgmt` API key provisioning) alongside `vmqadmin-ui`:

```bash
# 1. Build the UI container and load it into Minikube
docker build -t vmqadmin-ui:latest .
minikube image load vmqadmin-ui:latest

# 2. Install the stack via Helm
helm upgrade --install vmqadmin ./charts/vmqadmin-stack \
  --namespace vernemq --create-namespace --wait

# 3. Run the end-to-end Helm verification suite
helm test vmqadmin -n vernemq --logs

# 4. Open the UI
minikube service vmqadmin-vmqadmin-stack-ui -n vernemq --url
```

---

## Administrator's Guide (Docusaurus Documentation)

Browse the published Administrator's Guide online at **[https://narioinc.github.io/vmqadmin-ui/](https://narioinc.github.io/vmqadmin-ui/)**.

The Docusaurus v3 source (covering UI workflows with screenshots plus **Docker**, **Docker Compose**, and **Kubernetes / Helm** cluster setups) lives in [`./docs`](./docs):

```bash
cd docs
npm install
npm start       # Local docs dev server (http://localhost:3000/vmqadmin-ui/)
npm run build   # Static production docs build (docs/build/)
```

For a ready-to-run **3-node VerneMQ `2.0.1` cluster + Admin UI** via Docker Compose, see [`docker-compose.yml`](./docker-compose.yml):

```bash
docker compose up -d --build
```

---

## Scripts

- `npm run dev` — Start Vite dev server (`http://localhost:5173`)
- `npm run server` — Start CORS proxy & optional `vmq-admin` CLI / SSE trace bridge (`http://127.0.0.1:8787`)
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`dist/`)
- `npm test` — Run Vitest unit test suite
