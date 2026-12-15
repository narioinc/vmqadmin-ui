---
title: Authentication, Topic ACLs & API Security
sidebar_label: Auth, ACLs & API Keys
---

# Authentication, Topic ACLs & API Security

## 1. Password File Credentials (`Auth & Topic ACLs`)

When `vmq_passwd` is enabled, VerneMQ authenticates clients against `/etc/vernemq/vmq.passwd` (reloaded automatically every `acl_reload_interval` seconds):
- **Upsert User**: Enter an MQTT username, password, and optional mountpoint to generate salted SHA-512 entries and copy the exact `vmq-passwd /etc/vernemq/vmq.passwd <user>` command.
- **Remove User**: Delete stale credentials (`vmq-passwd -D /etc/vernemq/vmq.passwd <user>`).

---

## 2. Topic ACL Rule Builder & Config Exporter (`vmq.acl`)

Build and validate VerneMQ's three ACL scopes visually:
1. **Global Rules**: Apply to all connected clients (e.g., `topic read sys/cluster/#`).
2. **Per-User Rules**: Scoped under `user <username>` blocks (`read`, `write`, or `readwrite`).
3. **Dynamic Substitution Patterns**: Use VerneMQ's built-in variables so a single rule isolates millions of IoT devices:
   - `%c` — Substituted with the client's MQTT **Client ID** (e.g., `pattern write telemetry/%c/metrics`)
   - `%u` — Substituted with the client's **Username** (e.g., `pattern readwrite users/%u/inbox/#`)
   - `%m` — Substituted with the listener **Mountpoint**

Click **Copy vmq.acl** in the right-hand preview pane to copy the complete, formatted `/etc/vernemq/vmq.acl` file for ConfigMap or host deployment.

![vmq-passwd & Topic ACL Rule Builder](/img/screenshots/auth-acls.png)

---

## 3. Scoped HTTP API Keys (`API Keys & Config`)

Under **API Keys & Config**, manage keys for VerneMQ's HTTP listener (`vmq-admin api-key`):

| Scope | Permitted HTTP Endpoints | Recommended Consumer |
| :--- | :--- | :--- |
| `mgmt` | `/api/v1/*` (full administrative control) | `vmqadmin-ui` backend proxy Secret |
| `metrics` | `GET /metrics` | Prometheus / OpenTelemetry scraper |
| `status` | `GET /status`, `GET /status.json` | Read-only wallboard monitors |
| `health` | `GET /health/*` | Load balancer / Ingress probes |

Set an optional ISO-8601 UTC expiration (`YYYY-MM-DDTHH:MM:SSZ`) when issuing temporary operator or CI keys, and revoke compromised keys immediately with the trash icon (`api-key delete`).

---

## 4. Hot Runtime Broker Parameters (`vmq-admin set`)

Modify live Erlang environment parameters across all cluster nodes (`--all`) or a specific target node without restarting brokers, including:
- `allow_anonymous`, `acl_reload_interval`
- `max_client_id_size`, `max_message_size`
- `max_inflight_messages`, `max_online_messages`, `max_offline_messages`
- `upgrade_qos`, `retry_interval`
- `allow_register_during_netsplit`, `allow_publish_during_netsplit`

![HTTP API Keys & Runtime Broker Configuration](/img/screenshots/settings-apikeys.png)
