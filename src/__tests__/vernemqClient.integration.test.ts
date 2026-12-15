import http from 'node:http';
import net from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { VerneMQClient } from '../services/vernemqClient';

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

describe('VerneMQClient Live HTTP Integration Tests (VerneMQ 2.0.1 wire formats)', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;

    server = http.createServer((req, res) => {
      const url = req.url || '/';

      if (url === '/status.json') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify([
            {
              'VerneMQ@10.244.0.4': {
                num_online: 3,
                num_offline: 1,
                msg_in: 1200,
                msg_out: 1180,
                queue_in: 1200,
                queue_out: 1180,
                queue_drop: 0,
                queue_unhandled: 0,
                num_retained: 2,
                matches_local: 10,
                matches_remote: 4,
                version: '2.0.1',
                mystatus: [{ 'VerneMQ@10.244.0.4': true }],
              },
            },
          ])
        );
        return;
      }

      if (url.startsWith('/health')) {
        const status = url === '/health/listeners_full_cluster' ? 503 : 200;
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: status === 200 ? 'OK' : 'DOWN' }));
        return;
      }

      if (url === '/metrics') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(
          [
            '# HELP vernemq_socket_open Open sockets',
            '# TYPE vernemq_socket_open counter',
            'vernemq_socket_open{node="VerneMQ@10.244.0.4"} 14',
          ].join('\n')
        );
        return;
      }

      if (url.startsWith('/api/v1/listener/show')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            type: 'table',
            table: [
              {
                type: 'mqtt',
                status: 'running',
                address: '10.244.0.4',
                port: '1883',
                mountpoint: '',
                max_conns: 10000,
                active_conns: 5,
                all_conns: 19,
              },
            ],
          })
        );
        return;
      }

      if (url.startsWith('/api/v1/plugin/show')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            type: 'table',
            table: [
              {
                Plugin: 'vmq_acl',
                Type: 'application',
                'Hook(s)': 'auth_on_publish\nauth_on_subscribe\n',
                'M:F/A': 'vmq_acl:auth_on_publish/6\n',
              },
            ],
          })
        );
        return;
      }

      if (url.startsWith('/api/v1/api-key/show')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            type: 'table',
            table: [
              {
                Key: 'vmq_live_key_1',
                Scope: 'mgmt',
                'Expires (UTC)': 'never',
                'has expired': false,
              },
            ],
          })
        );
        return;
      }

      if (url.startsWith('/api/v1/webhooks/status')) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'vmq_webhooks plugin not enabled' }));
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    });

    await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', () => resolve()));
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('normalizes VerneMQ 2.0.1 /status.json, /health/*, listeners, plugins, api-keys, and metrics', async () => {
    const client = new VerneMQClient({
      mode: 'direct',
      name: 'live-2.0.1',
      baseUrl,
      bridgeUrl: '',
      apiKey: 'vmq_live_key_1',
      authMode: 'basic',
      pollIntervalMs: 0,
    });

    const auditEntries: string[] = [];
    client.onAudit((a) => auditEntries.push(`${a.status}:${a.httpPath}`));

    const status = await client.fetchStatusJson();
    expect(status).toHaveLength(1);
    expect(status[0].node).toBe('VerneMQ@10.244.0.4');
    expect(status[0].status).toBe('running');
    expect(status[0].active_sessions).toBe(3);

    const health = await client.fetchHealthReport();
    expect(health.ping.ok).toBe(true);
    expect(health.listenersFullCluster.ok).toBe(false);
    expect(health.listenersFullCluster.status).toBe(503);

    const listeners = await client.fetchListeners(false);
    expect(listeners[0].port).toBe(1883);
    expect(typeof listeners[0].port).toBe('number');

    const plugins = await client.fetchPlugins(true, false);
    expect(plugins[0].Plugin).toBe('vmq_acl');
    expect(plugins[0].Hooks).toEqual(['auth_on_publish', 'auth_on_subscribe']);
    expect(plugins[0].Status).toBe('running');

    const keys = await client.fetchApiKeys(false);
    expect(keys[0].key).toBe('vmq_live_key_1');
    expect(keys[0].scope).toBe('mgmt');
    expect(keys[0].expires).toBe('never');

    // Gracefully handles disabled vmq_webhooks plugin returning HTTP 400
    const webhooks = await client.fetchWebhooks(true);
    expect(webhooks).toEqual([]);

    const metrics = await client.fetchMetrics();
    expect(metrics).toHaveLength(1);
    expect(metrics[0].category).toBe('socket');
    expect(metrics[0].value).toBe(14);

    expect(auditEntries.some((e) => e.startsWith('success:/api/v1/listener/show'))).toBe(true);
  });
});
