import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn, ChildProcess } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') return reject(new Error('No port'));
      const port = addr.port;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForReady(url: string, timeoutMs = 10000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Bridge server did not start at ${url}`);
}

describe('server/index.mjs HTTP Bridge Integration Tests', () => {
  let mockVmqServer: http.Server;
  let mockVmqPort: number;
  let bridgeProc: ChildProcess;
  let bridgePort: number;
  let bridgeBase: string;
  let lastAuthHeader: string | undefined;
  let lastApiKeyHeader: string | undefined;

  const SERVER_API_KEY = 'vmq_integration_secret_2026';

  beforeAll(async () => {
    mockVmqPort = await getFreePort();
    bridgePort = await getFreePort();
    bridgeBase = `http://127.0.0.1:${bridgePort}`;

    mockVmqServer = http.createServer((req, res) => {
      lastAuthHeader = req.headers.authorization;
      lastApiKeyHeader = req.headers['x-api-key'] as string | undefined;

      if (req.url === '/health/ping') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'OK' }));
        return;
      }

      if (req.url === '/api/v1/cluster/show') {
        const expectedBasic = `Basic ${Buffer.from(`${SERVER_API_KEY}:`).toString('base64')}`;
        if (req.headers.authorization !== expectedBasic && req.headers['x-api-key'] !== 'custom-override-key') {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ type: 'table', table: [{ Node: 'VerneMQ@10.244.0.4', Running: true }] }));
        return;
      }

      res.writeHead(404);
      res.end('Not Found');
    });

    await new Promise<void>((resolve) => mockVmqServer.listen(mockVmqPort, '127.0.0.1', () => resolve()));

    bridgeProc = spawn(process.execPath, [path.resolve('server/index.mjs')], {
      env: {
        ...process.env,
        PORT: String(bridgePort),
        BRIDGE_HOST: '127.0.0.1',
        VERNEMQ_URL: `http://127.0.0.1:${mockVmqPort}`,
        VERNEMQ_API_KEY: SERVER_API_KEY,
        VERNEMQ_CLUSTER_NAME: 'integration-test-cluster',
        DEFAULT_CONNECTION_MODE: 'bridge',
        ENABLE_VMQ_CLI_BRIDGE: 'false',
      },
      stdio: 'pipe',
    });

    await waitForReady(`${bridgeBase}/vmq-bridge/ping`);
  });

  afterAll(async () => {
    bridgeProc?.kill('SIGTERM');
    await new Promise<void>((resolve) => mockVmqServer?.close(() => resolve()));
  });

  it('responds to /vmq-bridge/ping and /vmq-bridge/config with runtime discovery info', async () => {
    const ping = await fetch(`${bridgeBase}/vmq-bridge/ping`).then((r) => r.json());
    expect(ping.ok).toBe(true);
    expect(ping.cliBridgeEnabled).toBe(false);

    const cfg = await fetch(`${bridgeBase}/vmq-bridge/config`).then((r) => r.json());
    expect(cfg.mode).toBe('bridge');
    expect(cfg.name).toBe('integration-test-cluster');
    expect(cfg.serverManagedAuth).toBe(true);
    expect(cfg.baseUrl).toBe(`http://127.0.0.1:${mockVmqPort}`);
  });

  it('proxies /vmq-bridge/proxy/* with CORS headers and automatic server-managed Basic Auth', async () => {
    const res = await fetch(`${bridgeBase}/vmq-bridge/proxy/api/v1/cluster/show`);
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const json = await res.json();
    expect(json.type).toBe('table');
    expect(json.table[0].Node).toBe('VerneMQ@10.244.0.4');
    expect(lastAuthHeader).toBe(`Basic ${Buffer.from(`${SERVER_API_KEY}:`).toString('base64')}`);
  });

  it('forwards explicit x-api-key header when supplied by client', async () => {
    const res = await fetch(`${bridgeBase}/vmq-bridge/proxy/api/v1/cluster/show`, {
      headers: { 'x-api-key': 'custom-override-key' },
    });
    expect(res.status).toBe(200);
    expect(lastApiKeyHeader).toBe('custom-override-key');
  });

  it('handles CORS OPTIONS preflight and rejects invalid x-vmq-target with 400', async () => {
    const opt = await fetch(`${bridgeBase}/vmq-bridge/proxy/health/ping`, { method: 'OPTIONS' });
    expect(opt.status).toBe(204);

    const bad = await fetch(`${bridgeBase}/vmq-bridge/proxy/health/ping`, {
      headers: { 'x-vmq-target': 'not-a-valid-url' },
    });
    expect(bad.status).toBe(400);
  });

  it('blocks /vmq-bridge/cli and /vmq-bridge/trace with 403 when CLI bridge is disabled', async () => {
    const cliRes = await fetch(`${bridgeBase}/vmq-bridge/cli`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ args: ['cluster', 'show'] }),
    });
    expect(cliRes.status).toBe(403);

    const traceRes = await fetch(`${bridgeBase}/vmq-bridge/trace?client-id=c1`);
    expect(traceRes.status).toBe(403);
  });

  it('serves the built production React SPA from dist/index.html', async () => {
    const res = await fetch(`${bridgeBase}/`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('VerneMQ Cluster Control');
  });
});
