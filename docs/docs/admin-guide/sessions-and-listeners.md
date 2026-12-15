---
title: MQTT Client Sessions & Listeners
sidebar_label: Sessions & Listeners
---

# MQTT Client Sessions & Listeners

## Managing MQTT Client Sessions (`vmq_ql`)

The **MQTT Sessions** view queries VerneMQ's internal SQL-like query engine (`vmq_ql`) via `vmq-admin session show` to inspect both online connections and persistent offline queues (`clean_session=false` / MQTT 5 `Session Expiry Interval > 0`).

![MQTT Client Sessions Table & Filters](/img/screenshots/sessions-list.png)

### Filtering & Inspecting Sessions
Filter across thousands of clients using:
- `--client_id=<pattern>` — Client Identifier substring or exact match
- `--user=<username>` — Authenticated MQTT username
- `--mountpoint=<mp>` — Tenant isolation mountpoint (`""` for default)
- `--is_online=true|false` — Isolate disconnected persistent queues accumulating offline messages (`offline_messages > 0`)
- `--limit=50|100|500` — Bound result set size on high-cardinality brokers

Click any session row to open the **Session Inspector Drawer**, displaying:
- Erlang Session PID (`<0.4812.0>`), MQTT protocol version (`3.1`, `3.1.1`, `5.0`), keepalive interval, and peer IP:port
- All active topic subscriptions (`$share/group/...` shared subscriptions included) and granted QoS levels

![Session Inspector Drawer](/img/screenshots/sessions-inspector.png)

### Session Actions
1. **Trace Live Packets** (pulse icon): Jumps directly to **Live Packet Tracer** pre-populated with that `client_id`.
2. **Reauthorize Subscriptions** (shield icon): Runs `vmq-admin session reauthorize client-id=<id> username=<user>` to immediately re-evaluate active subscriptions against updated ACLs or webhooks without disconnecting the device.
3. **Force Disconnect** (plug icon): Runs `vmq-admin session disconnect client-id=<id>`, with an optional **`--cleanup`** checkbox to purge stored subscriptions and queued QoS 1/2 offline messages.

---

## Managing Listeners & TLS / mTLS

The **Listeners & TLS** view wraps `vmq-admin listener` to manage Ranch socket acceptors across `mqtt`, `mqtts`, `mqttws`, `mqttwss`, `http`, `https`, and `vmq` protocols.

![Listeners & TLS Management View](/img/screenshots/listeners-list.png)

### Starting a New Listener
Click **Start New Listener** to configure:
- **Bind Address & Port**: e.g., `0.0.0.0` and `8883`
- **Target Node (`--node`)**, **Mountpoint (`--mountpoint`)**, **Max Connections**, and **Ranch Acceptors (`--nr_of_acceptors`)**
- **Protocol Flags**:
  - `--websocket` (`mqttws` / `mqttwss`)
  - `--ssl` (enables TLS configuration panel)
  - `--http` (management/metrics Cowboy listener)
  - `--proxy_protocol` (preserves client source IPs behind HAProxy / AWS NLB PROXYv2)
- **TLS / mTLS Options** (when `--ssl` is checked):
  - `--tls_version` (`tlsv1.3` or `tlsv1.2`)
  - `--certfile`, `--keyfile`, `--cafile`
  - `--require_certificate` (enforces mutual TLS client X.509 certificates)

![Start New Listener Modal with TLS/mTLS Configuration](/img/screenshots/listeners-create-modal.png)

### Suspending, Restarting & Deleting Listeners
- **Stop Listener** (`listener stop`): Optionally check **`-k` / `--kill_sessions`** to sever existing client sockets immediately; leave unchecked to stop accepting new connections while preserving established sessions.
- **Restart Listener** (`listener restart`): Resumes a stopped listener or reloads certificates.
- **Delete Listener** (`listener delete`): Permanently removes a dynamically added listener.
