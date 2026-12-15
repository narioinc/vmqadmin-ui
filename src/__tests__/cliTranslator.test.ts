import { describe, expect, it } from 'vitest';
import { buildCommandArtifacts, parseVmqAdminCli } from '../utils/cliTranslator';
import { ClusterConnectionConfig } from '../types/vernemq';

const baseConn: ClusterConnectionConfig = {
  mode: 'bridge',
  name: 'unit-test',
  baseUrl: 'http://10.0.1.11:8888/',
  bridgeUrl: '',
  apiKey: 'vmq_secret_key_99',
  authMode: 'basic',
  pollIntervalMs: 0,
};

describe('cliTranslator unit tests', () => {
  it('builds Basic Auth curl and strips trailing slashes from baseUrl', () => {
    const res = buildCommandArtifacts(
      ['session', 'disconnect'],
      { 'client-id': 'ev-01' },
      { cleanup: true, mountpoint: 'tenant-1' },
      baseConn
    );

    expect(res.cliString).toBe('vmq-admin session disconnect client-id=ev-01 --cleanup --mountpoint=tenant-1');
    expect(res.httpPath).toBe('/api/v1/session/disconnect?client-id=ev-01&--cleanup=true&--mountpoint=tenant-1');
    expect(res.curlString).toBe(
      'curl -s -u "vmq_secret_key_99:" "http://10.0.1.11:8888/api/v1/session/disconnect?client-id=ev-01&--cleanup=true&--mountpoint=tenant-1"'
    );
  });

  it('supports x-api-key auth header mode and global targetNode injection', () => {
    const res = buildCommandArtifacts(
      ['cluster', 'show'],
      {},
      {},
      { ...baseConn, authMode: 'x-api-key', targetNode: 'VerneMQ@10.0.1.12' }
    );

    expect(res.cliString).toBe('vmq-admin cluster show --node=VerneMQ@10.0.1.12');
    expect(res.httpPath).toContain('--node=VerneMQ%4010.0.1.12');
    expect(res.curlString).toContain('-H "x-api-key: vmq_secret_key_99"');
  });

  it('handles single-char flags, positional arguments, and quoted values with spaces', () => {
    const res = buildCommandArtifacts(
      ['api-key', 'create'],
      { scope: 'mgmt', _positional: 'my_custom_key' },
      { k: true, note: 'ops team key', ignored: false, empty: '' },
      baseConn
    );

    expect(res.cliString).toContain('scope=mgmt');
    expect(res.cliString).toContain('my_custom_key');
    expect(res.cliString).toContain('-k');
    expect(res.cliString).toContain('--note="ops team key"');
    expect(res.cliString).not.toContain('ignored');
    expect(res.params.key).toBe('my_custom_key');
    expect(res.flags).toContain('k');
  });

  it('parses raw vmq-admin CLI commands including 3-level subcommands and quotes', () => {
    const res = parseVmqAdminCli(
      '$ vmq-admin webhooks cache clear hook=auth_on_publish --node=VerneMQ@10.0.1.11',
      baseConn
    );

    expect(res.subcommandPath).toEqual(['webhooks', 'cache', 'clear']);
    expect(res.params.hook).toBe('auth_on_publish');
    expect(res.params.node).toBe('VerneMQ@10.0.1.11');
    expect(res.httpPath).toBe('/api/v1/webhooks/cache/clear?hook=auth_on_publish&--node=VerneMQ%4010.0.1.11');
  });

  it('parses shorthand CLI commands without vmq-admin prefix', () => {
    const res = parseVmqAdminCli('cluster leave node=VerneMQ@10.0.1.13 -k', baseConn);
    expect(res.subcommandPath).toEqual(['cluster', 'leave']);
    expect(res.params.node).toBe('VerneMQ@10.0.1.13');
    expect(res.flags).toContain('k');
  });
});
