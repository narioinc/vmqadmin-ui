---
title: Retained Messages, Plugins, Lua, Webhooks & Bridges
sidebar_label: Extensions, Webhooks & Bridges
---

# Retained Messages, Plugins, Lua, Webhooks & Bridges

## 1. Retained Message Store (`Retained Store`)

VerneMQ replicates retained messages across nodes via `vmq_retain_srv` and SWC metadata gossip.
- Filter retained messages by **Topic** (`--topic`) or **Mountpoint** (`--mountpoint`).
- Click any row to open the **Retained Payload Inspector**, which automatically pretty-prints JSON payloads and displays byte size, QoS, and hosting node.
- Click the trash icon (`vmq-admin retain delete mountpoint="..." topic="..."`) to clear a retained topic across the cluster.

![Retained Message Store & JSON Payload Inspector](/img/screenshots/retained-store.png)

---

## 2. Erlang Plugins & `vmq_diversity` Lua Scripts (`Plugins & Lua`)

### OTP Plugins (`vmq-admin plugin`)
- Toggle **Include `--internal`** to view internal subsystems (`vmq_swc`) alongside standard plugins (`vmq_passwd`, `vmq_acl`, `vmq_webhooks`, `vmq_diversity`, `vmq_bridge`, `vmq_pulse`).
- Click **Enable** / **Disable** on any plugin card to execute `vmq-admin plugin enable --name=<plugin>` or `plugin disable --name=<plugin>` at runtime without restarting VerneMQ.
- Load custom third-party Erlang/Elixir plugins by providing `--name` and `--path` at the bottom of the plugin grid.

### Lua Scripts (`vmq-admin script`)
When `vmq_diversity` is enabled, VerneMQ embeds Luerl (Lua VM) with pooled drivers for **PostgreSQL, MySQL, Redis, MongoDB, Memcached, and HTTP**:
- Load new scripts via `vmq-admin script load path=/path/to/script.lua`.
- Hot-reload updated Lua auth logic with zero broker downtime by clicking **Reload** (`vmq-admin script reload path=...`).

![Erlang Plugins & vmq_diversity Lua Scripts](/img/screenshots/plugins-scripts.png)

---

## 3. HTTP Webhooks & Authorization Cache (`Webhooks & Cache`)

:::info Enable `vmq_webhooks` First
On a fresh VerneMQ node, enable `vmq_webhooks` in **Plugins & Lua** before registering webhook endpoints.
:::

- **Register Endpoints**: Bind external HTTP/HTTPS microservices to any of the 21 MQTT 3.1.1 and MQTT 5.0 hooks (`auth_on_register`, `auth_on_publish_m5`, `auth_on_subscribe_m5`, `on_client_offline`, `on_client_gone`, etc.).
- **Performance Flags**:
  - `--base64payload=true`: Encodes binary payloads safely in JSON webhook bodies.
  - `--no_payload=true`: Strips PUBLISH payload bytes from `auth_on_publish` requests when authorization only inspects client/topic metadata.
- **ETS Auth Cache**: When your webhook endpoint returns `Cache-Control: max-age=<seconds>`, VerneMQ caches auth decisions in Erlang ETS memory. Monitor hit ratios and click **Evict** / **Purge Entire Cache** (`vmq-admin webhooks cache clear`) whenever permissions are revoked externally.

![HTTP Webhooks & ETS Authorization Cache](/img/screenshots/webhooks-cache.png)

---

## 4. MQTT Broker Bridges (`MQTT Bridges`)

Monitor upstream cloud/enterprise broker connections managed by `vmq_bridge` (e.g., AWS IoT Core, Azure Event Grid, or central historian brokers):
- Inspect connection state (`connected` / `stopped`), outbound/inbound message counters, and offline disk/memory ring-buffer utilization (`buffer_size / buffer_max`).
- Review configured topic forwarding patterns (`in`, `out`, `both`), QoS levels, and `local_prefix` / `remote_prefix` topic remapping rules.
- Start, stop, or restart individual or all bridges via `vmq-admin bridge start | stop | restart`.

![MQTT Broker Bridges View](/img/screenshots/bridges-view.png)
