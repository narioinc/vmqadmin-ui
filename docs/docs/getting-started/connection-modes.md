---
title: Connection Modes & Theme Preferences
sidebar_label: Connection Modes
---

# Connection Modes & Theme Preferences

Click the **Cluster Profile selector** in the top-left navigation bar at any time to open the **Cluster Connection & API Credentials** modal.

![Cluster Connection & API Credentials Modal](/img/screenshots/connection-modal.png)

## 1. Three Operating Modes

| Mode | When to Use | How Requests Flow |
| :--- | :--- | :--- |
| **Live Cluster via CORS/CLI Bridge** *(Recommended for Prod)* | Docker, Docker Compose, Kubernetes/Helm, or local dev with `npm run dev:full` | Browser calls `/vmq-bridge/proxy/...` on the `vmqadmin-ui` server, which proxies to `VERNEMQ_URL` and injects server-side or user-supplied API credentials. |
| **Direct Browser HTTP API** | VerneMQ sits behind an API gateway or reverse proxy (NGINX/Traefik/Envoy) already configured with CORS headers | Browser calls `https://vernemq-admin.example.com/api/v1/...` directly with `Authorization: Basic` or `x-api-key`. |
| **Interactive Cluster Simulator** | Demos, training, UI evaluation, or testing `vmq.acl` rules offline without a live broker | Runs an in-browser stateful 3-node VerneMQ 2.0 cluster sandbox supporting all CLI and HTTP API operations. |

---

## 2. Zero-Touch Auto-Discovery in Containers

When `vmqadmin-ui` runs via Docker or Helm with `VERNEMQ_URL` set on the container:
1. On initial load (if no custom profile is saved in `localStorage`), the browser fetches `GET /vmq-bridge/config`.
2. The UI automatically configures itself in **Bridge Mode** pointing at `VERNEMQ_URL`.
3. If `VERNEMQ_API_KEY` is mounted on the `vmqadmin-ui` container (for example from a Kubernetes Secret), the proxy authenticates upstream requests transparently—administrators do **not** need to type or store the raw `mgmt` API key in their browser.

---

## 3. Authentication Schemes

VerneMQ supports two HTTP authentication formats for `/api/v1/*`:
- **HTTP Basic Auth (`Basic <base64(apiKey + ':')>`)** — Default and compatible with all VerneMQ `1.13+` and `2.x` versions. The API key is passed as the Basic Auth username with an empty password.
- **`x-api-key` Header** — Sends `x-api-key: <YOUR_KEY>`.

You can toggle between both schemes in the Connection Modal; all generated `cURL` commands in the UI and Audit Log update immediately to match.

---

## 4. Global Erlang RPC & Polling Settings

- **Default `--node` Target**: Leave blank to execute cluster-wide or connected-node commands, or enter a specific Erlang node name (e.g., `VerneMQ@10.0.1.12`) to append `--node=...` via Erlang RPC.
- **Auto-Poll Interval**: Choose between `2s`, `4s` (default), `10s`, or `Manual refresh only` for `/status.json` and `/health/*` background telemetry.
- **Light & Dark Theme Switcher**: Click the **Light / Dark** toggle button (Sun/Moon icon) in the top-right bar to switch between high-contrast Dark Mode and Light Mode. Your preference is saved in `localStorage` (`vernemq_admin_theme_v1`) and applied prior to first paint.

![VerneMQ Admin UI Light Theme](/img/screenshots/overview-light.png)
