---
title: Configuring for VerneMQ in Docker Compose (Multi-Node Cluster)
sidebar_label: Docker Compose Cluster
---

# Configuring for VerneMQ in Docker Compose

The repository includes a ready-to-run [`docker-compose.yml`](https://github.com/narioinc/vmqadmin-ui/blob/main/docker-compose.yml) at the project root that launches a **3-node clustered VerneMQ `2.0.1` deployment** (`vernemq1`, `vernemq2`, `vernemq3`), provisions a shared `mgmt` API key automatically via a one-shot bootstrapper, and exposes `vmqadmin-ui` on `http://localhost:8080`.

```mermaid
flowchart TB
  Admin["Administrator Browser\nhttp://localhost:8080"]
  UI["vmqadmin-ui (:8080)"]
  Init["vernemq-key-init\n(One-Shot API Key Bootstrap)"]

  subgraph Cluster["3-Node VerneMQ Cluster (DOCKER_VERNEMQ_COMPOSE=1)"]
    N1["vernemq1 (Seed Node)\nMQTT :1883 | WS :8083 | HTTP :8888"]
    N2["vernemq2\nDISCOVERY_NODE=vernemq1"]
    N3["vernemq3\nDISCOVERY_NODE=vernemq1"]
  end

  Admin --> UI
  UI -->|"Proxy + Basic Auth"| N1
  Init -.->|"vmq-admin api-key add"| N1
  N2 <-->|"Erlang / SWC (:44053)"| N1
  N3 <-->|"Erlang / SWC (:44053)"| N1
  N2 <-->|"Erlang / SWC (:44053)"| N3
```

---

## 1. Quick Start

From the repository root:

```bash
# Optionally override the shared management API key
export VMQ_MGMT_API_KEY="vmq_compose_mgmt_secret_2026"

# Build vmqadmin-ui and start the 3-node VerneMQ cluster
docker compose up -d --build

# Check container health
docker compose ps
```

Once healthy (~15 seconds), open **`http://localhost:8080`** to manage all three clustered nodes (`VerneMQ@<ip1>`, `VerneMQ@<ip2>`, `VerneMQ@<ip3>`).

![3-Node VerneMQ Cluster Topology in Admin UI](/img/screenshots/cluster-nodes.png)

---

## 2. How Clustering & Key Provisioning Work in `docker-compose.yml`

```yaml title="docker-compose.yml"
services:
  vernemq1:
    image: vernemq/vernemq:2.0.1
    container_name: vernemq1
    environment:
      DOCKER_VERNEMQ_ACCEPT_EULA: "yes"
      DOCKER_VERNEMQ_ALLOW_ANONYMOUS: "on"
      DOCKER_VERNEMQ_COMPOSE: "1"
    ports:
      - "1883:1883"
      - "8083:8080"
    healthcheck:
      test: ["CMD-SHELL", "curl -fsS http://127.0.0.1:8888/health/ping || exit 1"]
      interval: 5s
      timeout: 3s
      retries: 15

  vernemq2:
    image: vernemq/vernemq:2.0.1
    container_name: vernemq2
    depends_on:
      vernemq1:
        condition: service_healthy
    environment:
      DOCKER_VERNEMQ_ACCEPT_EULA: "yes"
      DOCKER_VERNEMQ_ALLOW_ANONYMOUS: "on"
      DOCKER_VERNEMQ_COMPOSE: "1"
      DOCKER_VERNEMQ_DISCOVERY_NODE: "vernemq1"

  vernemq3:
    image: vernemq/vernemq:2.0.1
    container_name: vernemq3
    depends_on:
      vernemq1:
        condition: service_healthy
    environment:
      DOCKER_VERNEMQ_ACCEPT_EULA: "yes"
      DOCKER_VERNEMQ_ALLOW_ANONYMOUS: "on"
      DOCKER_VERNEMQ_COMPOSE: "1"
      DOCKER_VERNEMQ_DISCOVERY_NODE: "vernemq1"

  vernemq-init:
    image: docker:27-cli
    depends_on:
      vernemq1:
        condition: service_healthy
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    environment:
      VMQ_MGMT_API_KEY: "${VMQ_MGMT_API_KEY:-vmq_compose_mgmt_secret_2026}"
    command: >
      sh -c '
        for i in $(seq 1 30); do
          if docker exec vernemq1 vmq-admin cluster show >/dev/null 2>&1; then
            docker exec vernemq1 vmq-admin api-key add key="$$VMQ_MGMT_API_KEY" scope=mgmt
              || docker exec vernemq1 vmq-admin api-key add key="$$VMQ_MGMT_API_KEY"
              || true;
            exit 0;
          fi;
          sleep 2;
        done
      '
    restart: "no"

  vmqadmin-ui:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: vmqadmin-ui
    depends_on:
      vernemq1:
        condition: service_healthy
    ports:
      - "8080:8080"
    environment:
      PORT: "8080"
      DEFAULT_CONNECTION_MODE: "bridge"
      VERNEMQ_CLUSTER_NAME: "compose-3node-cluster"
      VERNEMQ_URL: "http://vernemq1:8888"
      VERNEMQ_API_KEY: "${VMQ_MGMT_API_KEY:-vmq_compose_mgmt_secret_2026}"
```

### Key Configuration Details
- **`DOCKER_VERNEMQ_COMPOSE: "1"`**: Instructs VerneMQ's `/usr/sbin/start_vernemq` script to resolve Docker Compose service hostnames (`vernemq1`) via `getent hosts` before writing `-eval "vmq_server_cmd:node_join('VerneMQ@<ip>')"` into `vm.args`.
- **Alternative Without Mounting `docker.sock`**: Instead of the `vernemq-init` helper service, you can also pass VerneMQ's built-in `API_KEY` environment variable directly on `vernemq1` (`API_KEY: "vmq_compose_mgmt_secret_2026"`—note that VerneMQ's built-in `start_vernemq` waits 60 seconds before registering `API_KEY`), or run `docker exec vernemq1 vmq-admin api-key add key=...` manually after startup.

---

## 3. Scaling or Tearing Down

```bash
# Scale additional worker nodes or inspect logs
docker compose logs -f vernemq1 vmqadmin-ui

# Tear down the stack
docker compose down -v
```
