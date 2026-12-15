---
title: Deployment Overview & Environment Reference
sidebar_label: Overview & Env Vars
---

# Deployment Overview & Environment Reference

`vmqadmin-ui` ships as a lightweight (~65 MB Alpine Node 22) stateless container that serves the compiled React SPA and proxies authenticated management requests to your VerneMQ cluster.

---

## Choosing a Deployment Topology

| Environment | Best Suited For | Guide |
| :--- | :--- | :--- |
| **Docker CLI (`docker run`)** | Connecting to an existing VM/Docker VerneMQ broker or quick single-node evaluation | **[Docker Standalone Guide](./docker)** |
| **Docker Compose (`docker-compose.yml`)** | Multi-node local/edge clusters (3-node clustered VerneMQ + automated `mgmt` API key bootstrap + Admin UI) | **[Docker Compose Cluster Guide](./docker-compose)** |
| **Kubernetes & Helm (`charts/vmqadmin-stack`)** | Production & Minikube deployments with StatefulSet RBAC, headless DNS discovery, Secrets, and `helm test` | **[Kubernetes & Helm Guide](./kubernetes-helm)** |

---

## `vmqadmin-ui` Container Environment Variables

Configure `server/index.mjs` inside the `vmqadmin-ui` container using the following environment variables:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` / `BRIDGE_PORT` | `8080` (Docker) / `8787` (Dev) | TCP port on which the SPA and `/vmq-bridge/*` endpoints listen. |
| `BRIDGE_HOST` | `0.0.0.0` | Network interface bind address inside the container. |
| `VERNEMQ_URL` | `http://127.0.0.1:8888` | Internal HTTP listener URL of a VerneMQ node or internal load balancer (e.g. `http://vernemq1:8888` or `http://vmqadmin-vernemq:8888`). |
| `VERNEMQ_API_KEY` | *(empty)* | Server-managed VerneMQ `mgmt` API key. When set, `/vmq-bridge/proxy/*` injects `Authorization: Basic` upstream automatically so browser users do not need to enter or store the raw secret. |
| `VERNEMQ_CLUSTER_NAME` | `Kubernetes VerneMQ Cluster` | Display label shown in the top-left cluster selector badge. |
| `DEFAULT_CONNECTION_MODE` | `bridge` (if `VERNEMQ_URL` set) | Initial UI mode (`bridge`, `direct`, or `simulator`) served by `GET /vmq-bridge/config`. |
| `ENABLE_VMQ_CLI_BRIDGE` | `false` | Set to `true` **only** when running co-located with `vmq-admin` / `vmq-passwd` binaries to enable `/vmq-bridge/cli` and `/vmq-bridge/trace` SSE. |

![Connection Profile & Bridge Configuration Modal](/img/screenshots/connection-modal.png)
