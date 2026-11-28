import { describe, expect, it } from 'vitest';
import { buildCommandArtifacts, parseVmqAdminCli } from '../utils/cliTranslator';
import { formatPrometheusExposition, parsePrometheusMetrics } from '../utils/prometheus';
import { VerneMQClient } from '../services/vernemqClient';
import { ClusterConnectionConfig } from '../types/vernemq';

const testConn: ClusterConnectionConfig = {
  mode: 'simulator',
  name: 'test-cluster',
  baseUrl: 'http://localhost:8888',
  bridgeUrl: 'http://127.0.0.1:8787',
  apiKey: 'vmq_test_key_123',
  authMode: 'basic',
  pollIntervalMs: 0,
};

describe('VerneMQ CLI <-> HTTP API v1 Translator', () => {
  it('translates vmq-admin key=value and --flags into /api/v1 query URLs and curl commands', () => {
    const out = buildCommandArtifacts(
      ['session', 'disconnect'],
      { 'client-id': 'sensor-01' },
      { cleanup: true, mountpoint: 'tenant-a' },
      testConn
    );

    expect(out.cliString).toBe('vmq-admin session disconnect client-id=sensor-01 --cleanup --mountpoint=tenant-a');
    expect(out.httpPath).toBe('/api/v1/session/disconnect?client-id=sensor-01&--cleanup=true&--mountpoint=tenant-a');
    expect(out.curlString).toContain('curl -s -u "vmq_test_key_123:" "http://localhost:8888/api/v1/session/disconnect');
  });

  it('parses raw vmq-admin CLI strings accurately', () => {
    const parsed = parseVmqAdminCli(
      'vmq-admin webhooks register hook=auth_on_publish endpoint=https://auth.local/pub --no_payload=true',
      { ...testConn, authMode: 'x-api-key' }
    );

    expect(parsed.subcommandPath).toEqual(['webhooks', 'register']);
    expect(parsed.params.hook).toBe('auth_on_publish');
    expect(parsed.params.endpoint).toBe('https://auth.local/pub');
    expect(parsed.params.no_payload).toBe('true');
    expect(parsed.curlString).toContain('-H "x-api-key: vmq_test_key_123"');
  });
});

describe('Prometheus /metrics Parser & Formatter', () => {
  it('parses HELP, TYPE, labels, and numeric values from VerneMQ Prometheus exposition', () => {
    const sample = [
      '# HELP mqtt_publish_received Total PUBLISH packets received.',
      '# TYPE mqtt_publish_received counter',
      'mqtt_publish_received{node="VerneMQ@10.0.1.11",mqtt_version="5"} 48210',
      '# TYPE retain_messages gauge',
      'retain_messages 12',
    ].join('\n');

    const entries = parsePrometheusMetrics(sample);
    expect(entries).toHaveLength(2);
    expect(entries[0].name).toBe('mqtt_publish_received');
    expect(entries[0].type).toBe('counter');
    expect(entries[0].category).toBe('mqtt');
    expect(entries[0].value).toBe(48210);
    expect(entries[0].mqtt_version).toBe('5');

    const formatted = formatPrometheusExposition(entries);
    expect(formatted).toContain('# TYPE mqtt_publish_received counter');
    expect(formatted).toContain('retain_messages 12');
  });
});

describe('VerneMQClient & Stateful Cluster Simulator', () => {
  it('supports cluster join, listener lifecycle, session disconnect, webhooks, and runtime settings', async () => {
    const client = new VerneMQClient(testConn);
    const audits: string[] = [];
    client.onAudit((a) => audits.push(a.cliCommand));

    const initialNodes = await client.fetchClusterMembers();
    expect(initialNodes.length).toBeGreaterThanOrEqual(3);

    await client.joinCluster('VerneMQ@10.0.1.11', 'VerneMQ@10.0.1.99');
    const afterJoin = await client.fetchClusterMembers();
    expect(afterJoin.some((n) => n.Node === 'VerneMQ@10.0.1.99')).toBe(true);

    await client.startListener({ address: '0.0.0.0', port: 1889, websocket: true });
    const listeners = await client.fetchListeners();
    expect(listeners.some((l) => l.port === 1889 && l.type === 'mqttws')).toBe(true);

    await client.registerWebhook('on_client_gone', 'https://hooks.local/gone', { no_payload: true });
    const webhooks = await client.fetchWebhooks();
    expect(webhooks.some((w) => w.hook === 'on_client_gone')).toBe(true);

    await client.setRuntimeParameter('max_inflight_messages', 64, true);
    expect(client.getRuntimeSettings().find((s) => s.key === 'max_inflight_messages')?.value).toBe(64);

    const cliOut = await client.executeRawCli('vmq-admin api-key show');
    expect(cliOut.type).toBe('table');
    expect(audits.length).toBeGreaterThan(0);
  });
});
