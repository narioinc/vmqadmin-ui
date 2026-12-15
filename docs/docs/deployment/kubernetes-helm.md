---
title: Configuring for VerneMQ in Kubernetes & Helm
sidebar_label: Kubernetes & Helm
---

# Configuring for VerneMQ in Kubernetes & Helm

This repository ships a complete, production-ready Helm v3 chart in [`charts/vmqadmin-stack`](https://github.com/narioinc/vmqadmin-ui/tree/main/charts/vmqadmin-stack) that deploys:
- A **VerneMQ `2.0.1` `StatefulSet`** with headless DNS service discovery, Kubernetes RBAC (`ServiceAccount` + `Role` + `RoleBinding`), readiness/liveness probes, optional PersistentVolumeClaims, and a non-blocking `postStart` hook that provisions the `mgmt` API key automatically.
- A **`vmqadmin-ui` `Deployment` & `Service`** pre-wired to the VerneMQ HTTP service and shared Kubernetes `Secret`.
- A **`helm test` E2E verification Pod** validating UI availability, `/health/ping`, and authenticated `/api/v1/cluster/show` proxy access.

```mermaid
flowchart LR
  Ingress["Ingress / NodePort / Port-Forward"]
  subgraph K8s["Kubernetes Namespace: vernemq"]
    UISvc["Service: vmqadmin-ui\n(:8080 / NodePort 30880)"]
    UIDep["Deployment: vmqadmin-ui"]
    Secret["Secret: vmqadmin-auth\n(mgmt-api-key)"]
    VMQSvc["Service: vernemq\n(:1883 MQTT / :8080 WS / :8888 HTTP)"]
    Headless["Headless Service\n(:44053 Erlang Clustering)"]
    STS["StatefulSet: vernemq-0..N\n+ ServiceAccount & RBAC Role"]
  end

  Ingress --> UISvc --> UIDep
  UIDep -.->|"secretKeyRef"| Secret
  STS -.->|"secretKeyRef + postStart"| Secret
  UIDep -->|"http://vernemq:8888"| VMQSvc --> STS
  STS <--> Headless
```

---

## 1. Deploying on Minikube or Local Kubernetes

```bash
# 1. Build the UI image and load it into Minikube
docker build -t vmqadmin-ui:latest .
minikube image load vmqadmin-ui:latest

# 2. Lint and install the Helm release
helm lint ./charts/vmqadmin-stack

helm upgrade --install vmqadmin ./charts/vmqadmin-stack \
  --namespace vernemq \
  --create-namespace \
  --wait

# 3. Run the automated end-to-end Helm test suite
helm test vmqadmin -n vernemq --logs
```

### Accessing the UI
```bash
# Via kubectl port-forward:
kubectl port-forward svc/vmqadmin-vmqadmin-stack-ui 8080:8080 -n vernemq
# Open http://localhost:8080

# Or via Minikube NodePort (default 30880):
minikube service vmqadmin-vmqadmin-stack-ui -n vernemq --url
```

![VerneMQ Admin UI Running on Kubernetes (Light Theme)](/img/screenshots/overview-light.png)

![Kubernetes VerneMQ Listeners View](/img/screenshots/listeners-list.png)

---

## 2. Scaling to a Multi-Node Kubernetes VerneMQ Cluster

To deploy a 3-node clustered VerneMQ StatefulSet with persistent storage for QoS 1/2 offline queues:

```yaml title="prod-values.yaml"
clusterName: "k8s-prod-mqtt"

auth:
  # Or reference an externally managed Secret via existingSecret: "my-vmq-secret"
  mgmtApiKey: "replace-with-strong-random-32-byte-token"

vernemq:
  replicaCount: 3
  config:
    allowAnonymous: "off"
    maxOnlineMessages: 25000
    maxOfflineMessages: 10000
    extraEnv:
      DOCKER_VERNEMQ_DISCOVERY_KUBERNETES: "1"
      DOCKER_VERNEMQ_KUBERNETES_LABEL_SELECTOR: "app.kubernetes.io/component=vernemq"
  persistence:
    enabled: true
    size: 20Gi
    storageClass: "gp3"

ui:
  replicaCount: 2
  image:
    repository: ghcr.io/your-org/vmqadmin-ui
    tag: "1.0.0"
  service:
    type: ClusterIP
    port: 8080
```

Apply with Helm:

```bash
helm upgrade --install vmqadmin ./charts/vmqadmin-stack \
  -n vernemq --create-namespace \
  -f prod-values.yaml
```

---

## 3. Why Kubernetes RBAC Is Required for `vernemq/vernemq`

When `/var/run/secrets/kubernetes.io/serviceaccount` is mounted inside `vernemq/vernemq:2.0.1`, VerneMQ's `/usr/sbin/start_vernemq` entrypoint queries the Kubernetes API (`GET pods/<pod>` and `GET statefulsets/<sts>`) both at boot and inside its `SIGTERM` handler to decide whether a terminating pod should gracefully migrate offline queues or remain registered during a rolling restart.

`charts/vmqadmin-stack/templates/vernemq-rbac.yaml` automatically creates a least-privilege namespace-scoped `ServiceAccount`, `Role` (`pods`, `services`, `endpoints`, `statefulsets`: `get`, `list`, `watch`), and `RoleBinding` so VerneMQ boots and drains cleanly without `403 Forbidden` startup errors.

---

## 4. Connecting `vmqadmin-ui` Only to an Existing Kubernetes VerneMQ Cluster

If you already run VerneMQ via another Helm chart or operator, disable the bundled StatefulSet and point `vmqadmin-ui` at your existing VerneMQ HTTP Service:

```bash
helm upgrade --install vmqadmin-ui ./charts/vmqadmin-stack \
  -n vernemq \
  --set vernemq.enabled=false \
  --set auth.mgmtApiKey="<EXISTING_MGMT_API_KEY>" \
  --set fullnameOverride="existing-stack"
```

Or override `VERNEMQ_URL` directly on the UI Deployment to target `http://<your-vernemq-service>.<namespace>.svc.cluster.local:8888`.
