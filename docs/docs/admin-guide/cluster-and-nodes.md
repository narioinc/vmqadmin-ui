---
title: Cluster Topology & Node Lifecycle
sidebar_label: Cluster & Nodes
---

# Cluster Topology & Node Lifecycle

The **Cluster & Nodes** view wraps `vmq-admin cluster` and `vmq-admin node` commands to manage Erlang cluster membership, discovery peers, and safe two-stage node decommissioning.

---

## 1. Inspecting Cluster Membership

Clicking **Run `cluster show`** executes:

```bash
# CLI
vmq-admin cluster show

# HTTP API v1
GET /api/v1/cluster/show
```

Each node card displays its readiness flag, online/offline session counts, local vs. remote routing matches, and cumulative queue counters.

![Cluster Membership & Node Lifecycle View](/img/screenshots/cluster-nodes.png)

---

## 2. Joining a Node to a Cluster

To join a standalone VerneMQ node into an existing cluster:
1. Under **Join Node to Cluster**, enter an active peer in **Discovery Peer** (e.g., `VerneMQ@10.0.1.11`).
2. Specify the **Target / Joining Erlang Node** (`--node=VerneMQ@10.0.1.14`) if executing remotely via RPC.
3. Click **Join Cluster**.

```bash
vmq-admin cluster join discovery-node=VerneMQ@10.0.1.11 --node=VerneMQ@10.0.1.14
```

---

## 3. Safe Two-Stage Cluster Leave (Rolling Scale-Down)

Removing a stateful MQTT node requires draining active TCP connections and migrating persistent QoS 1/2 offline queues to surviving peers. Clicking **Leave Cluster** on any node opens the two-stage departure modal:

![Two-Stage Cluster Leave Modal](/img/screenshots/cluster-leave-modal.png)

### Stage 1: Graceful Listener Drain (Default)
Leave **Force session teardown (`-k` / `--kill_sessions`)** **unchecked** and click **Start Graceful Drain**:
```bash
vmq-admin cluster leave node=VerneMQ@10.0.1.13
```
- VerneMQ immediately stops MQTT listeners on `VerneMQ@10.0.1.13` (`/health/listeners` begins returning `503`, removing the node from your load balancer).
- Existing clients that disconnect naturally reconnect to healthy peers and resume their sessions.

### Stage 2: Force Teardown & Queue Migration (`-k`)
Once most sessions have drained—or when you want immediate removal—click **Finalize Leave (`-k`)** and check **`-k` / `--kill_sessions`**:
```bash
vmq-admin cluster leave node=VerneMQ@10.0.1.13 -k
```
- Remaining TCP connections are closed so clients reconnect immediately to peer nodes, offline queues are migrated, and the node is removed from cluster metadata.

---

## 4. Starting & Stopping the Broker Application

Use **Stop Node** (`vmq-admin node stop --node=...`) and **Start Node** (`vmq-admin node start --node=...`) on individual node cards to pause or resume the VerneMQ OTP application without terminating the underlying BEAM VM.
