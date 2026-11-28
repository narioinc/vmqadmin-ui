import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { URL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const HOST = process.env.BRIDGE_HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || process.env.BRIDGE_PORT || 8787);
const ALLOW_CLI = process.env.ENABLE_VMQ_CLI_BRIDGE === 'true';
const VMQ_ADMIN_BIN = process.env.VMQ_ADMIN_BIN || 'vmq-admin';
const VMQ_PASSWD_BIN = process.env.VMQ_PASSWD_BIN || 'vmq-passwd';

const DEFAULT_VERNEMQ_URL = process.env.VERNEMQ_URL || 'http://127.0.0.1:8888';
const DEFAULT_API_KEY = process.env.VERNEMQ_API_KEY || '';
const DEFAULT_CLUSTER_NAME = process.env.VERNEMQ_CLUSTER_NAME || '';
const DEFAULT_CONN_MODE = process.env.DEFAULT_CONNECTION_MODE || (process.env.VERNEMQ_URL ? 'bridge' : 'simulator');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, x-api-key, x-vmq-target, x-vmq-auth-mode'
  );
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function serveStaticAsset(pathname, res) {
  if (!fs.existsSync(DIST_DIR)) return false;

  const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
  let candidate = path.join(DIST_DIR, safeRel || 'index.html');

  if (!candidate.startsWith(DIST_DIR)) return false;

  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
    candidate = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(candidate)) return false;

  const ext = path.extname(candidate).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(candidate).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  // 1. Bridge health check
  if (parsedUrl.pathname === '/vmq-bridge/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        cliBridgeEnabled: ALLOW_CLI,
        vmqAdminBin: VMQ_ADMIN_BIN,
        defaultVernemqUrl: DEFAULT_VERNEMQ_URL,
      })
    );
    return;
  }

  // 1b. Runtime cluster configuration discovery for Kubernetes / Docker deployments
  if (parsedUrl.pathname === '/vmq-bridge/config' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        mode: DEFAULT_CONN_MODE,
        name: DEFAULT_CLUSTER_NAME || (DEFAULT_CONN_MODE === 'bridge' ? 'Kubernetes VerneMQ Cluster' : ''),
        baseUrl: DEFAULT_VERNEMQ_URL,
        bridgeUrl: '',
        serverManagedAuth: Boolean(DEFAULT_API_KEY),
      })
    );
    return;
  }

  // 2. Dynamic CORS & Auth proxy to any VerneMQ HTTP API node
  if (parsedUrl.pathname.startsWith('/vmq-bridge/proxy')) {
    const targetBase = req.headers['x-vmq-target'] || DEFAULT_VERNEMQ_URL;
    const subPath = parsedUrl.pathname.replace(/^\/vmq-bridge\/proxy/, '') || '/';
    let upstreamUrl;
    try {
      upstreamUrl = new URL(subPath + parsedUrl.search, String(targetBase));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid x-vmq-target URL' }));
      return;
    }

    const client = upstreamUrl.protocol === 'https:' ? https : http;
    const headers = {};
    if (req.headers.authorization) {
      headers['Authorization'] = req.headers.authorization;
    } else if (req.headers['x-api-key']) {
      headers['x-api-key'] = req.headers['x-api-key'];
    } else if (DEFAULT_API_KEY) {
      headers['Authorization'] = `Basic ${Buffer.from(`${DEFAULT_API_KEY}:`).toString('base64')}`;
    }

    if (req.headers['accept']) headers['Accept'] = req.headers['accept'];

    const proxyReq = client.request(
      upstreamUrl,
      {
        method: req.method,
        headers,
        timeout: 15000,
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, {
          'Content-Type': proxyRes.headers['content-type'] || 'application/json',
        });
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', (err) => {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          type: 'error',
          error: `Failed to reach VerneMQ HTTP listener at ${upstreamUrl.origin}: ${err.message}`,
        })
      );
    });

    req.pipe(proxyReq);
    return;
  }

  // 3. Optional local vmq-admin / vmq-passwd CLI execution (opt-in via ENABLE_VMQ_CLI_BRIDGE=true)
  if (parsedUrl.pathname === '/vmq-bridge/cli' && req.method === 'POST') {
    if (!ALLOW_CLI) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error:
            'Local CLI bridge is disabled. Start bridge with ENABLE_VMQ_CLI_BRIDGE=true node server/index.mjs to run host vmq-admin / vmq-passwd binaries.',
        })
      );
      return;
    }

    try {
      const body = await readJsonBody(req);
      const binary = body.binary === 'vmq-passwd' ? VMQ_PASSWD_BIN : VMQ_ADMIN_BIN;
      const args = Array.isArray(body.args) ? body.args.map(String) : [];

      const child = spawn(binary, args, { shell: false });
      let stdout = '';
      let stderr = '';
      if (body.stdin) {
        child.stdin.write(String(body.stdin));
        child.stdin.end();
      }
      child.stdout.on('data', (d) => (stdout += d.toString()));
      child.stderr.on('data', (d) => (stderr += d.toString()));
      child.on('close', (code) => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code, stdout, stderr }));
      });
      child.on('error', (err) => {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      });
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // 4. Optional SSE stream for `vmq-admin trace client client-id=...`
  if (parsedUrl.pathname === '/vmq-bridge/trace' && req.method === 'GET') {
    if (!ALLOW_CLI) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'ENABLE_VMQ_CLI_BRIDGE=true is required for live CLI trace streaming.' }));
      return;
    }
    const clientId = parsedUrl.searchParams.get('client-id') || '';
    const mountpoint = parsedUrl.searchParams.get('mountpoint') || '';
    if (!clientId) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'client-id query parameter is required' }));
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const args = ['trace', 'client', `client-id=${clientId}`];
    if (mountpoint) args.push(`--mountpoint=${mountpoint}`);

    const child = spawn(VMQ_ADMIN_BIN, args, { shell: false });
    const sendLine = (text) => {
      res.write(`data: ${JSON.stringify({ ts: new Date().toISOString(), line: text })}\n\n`);
    };

    child.stdout.on('data', (chunk) => {
      chunk
        .toString()
        .split('\n')
        .filter(Boolean)
        .forEach(sendLine);
    });
    child.stderr.on('data', (chunk) => {
      sendLine(`[stderr] ${chunk.toString().trim()}`);
    });
    req.on('close', () => {
      child.kill('SIGTERM');
    });
    return;
  }

  // 5. Serve built React SPA assets in production
  if (req.method === 'GET' && serveStaticAsset(parsedUrl.pathname, res)) {
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Route not found' }));
});

server.listen(PORT, HOST, () => {
  console.log(
    `[VerneMQ Admin Server] Listening on http://${HOST}:${PORT} (target: ${DEFAULT_VERNEMQ_URL}, CLI bridge: ${
      ALLOW_CLI ? 'ENABLED' : 'disabled'
    })`
  );
});
