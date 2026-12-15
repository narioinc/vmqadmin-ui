---
title: VerneMQ Broker Prerequisites
sidebar_label: VerneMQ Prerequisites
---

# VerneMQ Broker Prerequisites

Before connecting `vmqadmin-ui` to an existing VerneMQ node or cluster, verify two broker prerequisites: an accessible **HTTP Listener** and a **`mgmt`-scoped API Key**.

---

## 1. Enable the HTTP Listener (`vernemq.conf`)

By default in bare-metal packages, VerneMQ binds its HTTP listener to `127.0.0.1:8888`. To allow the `vmqadmin-ui` container or host to reach it over your internal network, bind the HTTP listener to the node's private IP or `0.0.0.0`:

```ini title="/etc/vernemq/vernemq.conf"
listener.http.default = 0.0.0.0:8888
```

:::tip Official `vernemq/vernemq` Docker Image Behavior
In the official `vernemq/vernemq:2.0.1` image, the startup script (`/usr/sbin/start_vernemq`) automatically configures `listener.http.metrics = <CONTAINER_IP>:8888` alongside `listener.http.default = 127.0.0.1:8888`. Avoid setting `DOCKER_VERNEMQ_LISTENER__HTTP__DEFAULT=0.0.0.0:8888` unless you also override `DOCKER_VERNEMQ_LISTENER__HTTP__METRICS`, otherwise both listeners will attempt to bind port `8888`.
:::

### Verify HTTP Listener Reachability

```bash
curl -i http://<VERNEMQ_HOST>:8888/health/ping
# Expected: HTTP/1.1 200 OK — {"status":"OK"}
```

---

## 2. Provision a Management API Key

The `/api/v1/*` management endpoints require an API key with `mgmt` scope. Run one of the following commands on any node in the VerneMQ cluster:

```bash
# Option A: Generate a random management key
vmq-admin api-key create scope=mgmt

# Option B: Register a pre-shared secret (ideal for Secrets / CI automation)
vmq-admin api-key add key=vmq_prod_mgmt_9f82a71c44b0e19d scope=mgmt

# Verify active keys
vmq-admin api-key show
```

Once connected, you can create, rotate, and revoke scoped keys directly from the **API Keys & Config** view:

![HTTP Management API Keys Management](/img/screenshots/settings-apikeys.png)

### Verify Authenticated `/api/v1` Access

```bash
curl -u "vmq_prod_mgmt_9f82a71c44b0e19d:" \
  "http://<VERNEMQ_HOST>:8888/api/v1/cluster/show"
```

Expected response:
```json
{
  "type": "table",
  "table": [
    { "Node": "VerneMQ@10.0.1.11", "Running": true }
  ]
}
```

:::warning Network Security Best Practice
Never expose VerneMQ's port `8888` directly to the public internet. Keep `:8888` on a private VPC/Docker/Kubernetes ClusterIP network, and expose `vmqadmin-ui` behind TLS and your organization's SSO/OAuth2 proxy or VPN.
:::
