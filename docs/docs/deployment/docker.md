---
title: Configuring for VerneMQ in Docker
sidebar_label: Docker Standalone
---

# Configuring for VerneMQ in Docker

This guide walks through running a VerneMQ broker and `vmqadmin-ui` over a shared user-defined Docker bridge network, as well as connecting `vmqadmin-ui` in Docker to an external VerneMQ cluster.

```mermaid
flowchart LR
  Host["Admin Browser\nhttp://localhost:8080"]
  subgraph DockerNet["Docker Network: vernemq-net"]
    UI["vmqadmin-ui\n(:8080)"]
    Broker["vernemq/vernemq:2.0.1\n(:1883 MQTT / :8888 HTTP)"]
  end
  Host --> UI
  UI -->|"http://vernemq:8888\n+ VERNEMQ_API_KEY"| Broker
```

---

## Step 1: Create an Isolated Docker Network

```bash
docker network create vernemq-net
```

---

## Step 2: Start the VerneMQ Container

Start `vernemq/vernemq:2.0.1` attached to `vernemq-net`, publishing MQTT (`1883`) to clients while keeping the management HTTP listener (`8888`) internal to `vernemq-net`:

```bash
docker run -d \
  --name vernemq \
  --network vernemq-net \
  -p 1883:1883 \
  -p 8083:8080 \
  -e DOCKER_VERNEMQ_ACCEPT_EULA=yes \
  -e DOCKER_VERNEMQ_ALLOW_ANONYMOUS=on \
  vernemq/vernemq:2.0.1
```

---

## Step 3: Provision the Management API Key

Wait a few seconds for VerneMQ to boot, then register a `mgmt` API key inside the broker container:

```bash
# Verify the broker is ready
docker exec vernemq vmq-admin cluster show

# Add a dedicated management API key
docker exec vernemq vmq-admin api-key add key=vmq_docker_mgmt_secret_2026 scope=mgmt
```

*(Note: On older VerneMQ releases where `scope=mgmt` is implied on `add`, run `docker exec vernemq vmq-admin api-key add key=vmq_docker_mgmt_secret_2026`.)*

---

## Step 4: Build & Run `vmqadmin-ui`

From the root of the `vmqadmin-ui` repository:

```bash
# Build the production container image
docker build -t vmqadmin-ui:latest .

# Start the Admin UI wired to VerneMQ over vernemq-net
docker run -d \
  --name vmqadmin-ui \
  --network vernemq-net \
  -p 8080:8080 \
  -e DEFAULT_CONNECTION_MODE=bridge \
  -e VERNEMQ_CLUSTER_NAME="docker-vernemq" \
  -e VERNEMQ_URL="http://vernemq:8888" \
  -e VERNEMQ_API_KEY="vmq_docker_mgmt_secret_2026" \
  vmqadmin-ui:latest
```

Open **`http://localhost:8080`** in your browser. `vmqadmin-ui` will auto-discover `docker-vernemq` via `/vmq-bridge/config` and display live telemetry immediately.

![VerneMQ Admin UI Connected to Docker Broker](/img/screenshots/overview-dark.png)

---

## Connecting to an Existing Multi-Node VerneMQ Cluster on Host/VPC

If your VerneMQ cluster already runs on dedicated VMs or hosts (for example `10.0.1.11:8888`, `10.0.1.12:8888`, `10.0.1.13:8888`):

1. Point `VERNEMQ_URL` at any node's HTTP listener (or an internal HTTP load balancer fronting port `8888` across all nodes):
   ```bash
   docker run -d \
     --name vmqadmin-ui \
     -p 8080:8080 \
     -e VERNEMQ_CLUSTER_NAME="prod-mqtt-cluster" \
     -e VERNEMQ_URL="http://10.0.1.11:8888" \
     -e VERNEMQ_API_KEY="<YOUR_CLUSTER_MGMT_KEY>" \
     vmqadmin-ui:latest
   ```
2. Because VerneMQ replicates API keys across cluster metadata (or you can add the same key on each node behind an HTTP load balancer), a single `vmqadmin-ui` instance can inspect cluster-wide sessions, retained messages, and target specific peer nodes via `--node=<PeerNode>` in the UI.
