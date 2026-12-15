---
title: Troubleshooting & FAQ
sidebar_label: Troubleshooting
---

# Troubleshooting & FAQ

## 1. `HTTP 401` or `403` When Calling `/api/v1/*`

**Symptom**: `/health/ping` and `/status.json` succeed, but **Cluster**, **Sessions**, or **Listeners** return `HTTP 401 Unauthorized` or `403 Forbidden`.

**Resolution**:
1. Confirm the API key exists on the VerneMQ cluster with `mgmt` scope:
   ```bash
   vmq-admin api-key show
   ```
2. If empty or expired, register the key:
   ```bash
   vmq-admin api-key add key=<YOUR_KEY> scope=mgmt
   ```
3. In Kubernetes/Docker Bridge mode, verify `VERNEMQ_API_KEY` on the `vmqadmin-ui` container matches the key shown by `vmq-admin api-key show`.

---

## 2. `eaddrinuse` on Port `8888` in `vernemq/vernemq` Containers

**Symptom**: VerneMQ container exits during startup with `Failed to start Ranch listener ... :8888 (eaddrinuse)`.

**Cause**: Setting `DOCKER_VERNEMQ_LISTENER__HTTP__DEFAULT=0.0.0.0:8888` collides with `listener.http.metrics = <POD_IP>:8888` automatically appended by `/usr/sbin/start_vernemq`.

**Resolution**: Remove `DOCKER_VERNEMQ_LISTENER__HTTP__DEFAULT` (the default `listener.http.metrics` on `<CONTAINER_IP>:8888` already serves `/api/v1`, `/metrics`, `/status.json`, and `/health/*`), or set `DOCKER_VERNEMQ_LISTENER__HTTP__METRICS` to a different port.

---

## 3. VerneMQ Pod Fails on Startup with `403 Forbidden` on StatefulSets API

**Symptom**: Container logs show `Permission error: Cannot access URL apis/apps/v1/namespaces/.../statefulsets/...`.

**Resolution**: Ensure the VerneMQ `StatefulSet` uses the `ServiceAccount` created by `vernemq-rbac.yaml` (`pods` and `statefulsets` `get`/`list` permissions), or set `automountServiceAccountToken: false` if running a standalone single-node test pod without StatefulSet lifecycle hooks.

---

## 4. Browser CORS Errors in Direct Mode

**Symptom**: Browser console reports `Access to fetch at 'http://...:8888/api/v1/...' has been blocked by CORS policy`.

**Resolution**: Switch **Connection Mode** from **Direct Browser HTTP API** to **Live Cluster via CORS/CLI Bridge** so requests route through `/vmq-bridge/proxy/*` on `vmqadmin-ui`. You can also inspect exact failed requests and HTTP error codes in the **Audit Log** drawer or test commands interactively in the **vmq-admin Console**:

![Audit Log Drawer for Debugging API Errors](/img/screenshots/audit-drawer.png)

![Interactive CLI Console for Ad-Hoc Diagnostics](/img/screenshots/cli-console.png)

---

## 5. `kubectl port-forward` Stops Responding After UI Rolling Update

**Symptom**: `error: lost connection to pod` in terminal after running `kubectl rollout restart`.

**Resolution**: `kubectl port-forward svc/...` binds to a single backing Pod IP at connection time. Re-run `kubectl port-forward svc/vmqadmin-vmqadmin-stack-ui 8080:8080 -n vernemq` after the new Pod reaches `1/1 Running`, or access the stable Minikube `NodePort` (`minikube service vmqadmin-vmqadmin-stack-ui -n vernemq --url`).
