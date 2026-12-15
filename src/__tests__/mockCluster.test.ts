import { describe, expect, it } from 'vitest';
import { mockCluster } from '../services/mockCluster';

describe('mockCluster stateful simulator unit tests', () => {
  it('supports node start/stop, cluster join, and two-stage graceful + forced leave', () => {
    const joinMsg = mockCluster.joinCluster('VerneMQ@10.0.1.11', 'VerneMQ@10.0.9.50');
    expect(joinMsg).toContain('VerneMQ@10.0.9.50');
    expect(mockCluster.getClusterMembers().some((m) => m.Node === 'VerneMQ@10.0.9.50')).toBe(true);

    // Stage 1 graceful drain
    const drainMsg = mockCluster.leaveCluster('VerneMQ@10.0.9.50', false);
    expect(drainMsg).toContain('Stopped MQTT listeners');
    const healthDuringDrain = mockCluster.getHealthReport();
    expect(healthDuringDrain.listeners.ok).toBe(false);

    // Stage 2 forced removal
    const forceMsg = mockCluster.leaveCluster('VerneMQ@10.0.9.50', true);
    expect(forceMsg).toContain('removed from cluster');
    expect(mockCluster.getClusterMembers().some((m) => m.Node === 'VerneMQ@10.0.9.50')).toBe(false);
  });

  it('filters sessions, reauthorizes, and disconnects with/without cleanup', () => {
    const online = mockCluster.getSessions({ is_online: 'true' });
    expect(online.length).toBeGreaterThan(0);
    expect(online.every((s) => s.is_online)).toBe(true);

    const reauth = mockCluster.reauthorizeSession('ev-charger-berlin-001', 'charger_fleet');
    expect(reauth).toContain('Re-evaluated');

    const disc = mockCluster.disconnectSession('ev-charger-berlin-001', '', false);
    expect(disc).toContain('persistent queue retained');
  });

  it('manages listeners, retained messages, plugins, Lua scripts, webhooks, bridges, and ACLs', () => {
    mockCluster.startListener({ address: '0.0.0.0', port: 1991, ssl: true, websocket: true });
    expect(mockCluster.getListeners().some((l) => l.port === 1991 && l.type === 'mqttwss')).toBe(true);
    mockCluster.mutateListener('stop', '0.0.0.0', 1991);
    expect(mockCluster.getListeners().find((l) => l.port === 1991)?.status).toBe('stopped');
    mockCluster.mutateListener('delete', '0.0.0.0', 1991);
    expect(mockCluster.getListeners().some((l) => l.port === 1991)).toBe(false);

    mockCluster.upsertRetained('', 'test/unit/retained', '{"ok":true}', 1);
    expect(mockCluster.getRetained('test/unit/retained')).toHaveLength(1);
    mockCluster.deleteRetained('', 'test/unit/retained');
    expect(mockCluster.getRetained('test/unit/retained')).toHaveLength(0);

    mockCluster.togglePlugin('vmq_pulse', true);
    expect(mockCluster.getPlugins().find((p) => p.Plugin === 'vmq_pulse')?.Status).toBe('running');

    mockCluster.loadOrReloadScript('load', '/usr/share/vernemq/lua/test.lua');
    expect(mockCluster.getLuaScripts().some((s) => s.path === '/usr/share/vernemq/lua/test.lua')).toBe(true);

    mockCluster.registerWebhook('on_publish_m5', 'https://unit.local/pub', { no_payload: true });
    expect(mockCluster.getWebhooks().some((w) => w.endpoint === 'https://unit.local/pub')).toBe(true);
    mockCluster.deregisterWebhook('on_publish_m5', 'https://unit.local/pub');

    mockCluster.clearWebhookCache('auth_on_register');
    expect(mockCluster.getWebhookCacheStats().find((c) => c.hook === 'auth_on_register')?.entries).toBe(0);

    mockCluster.controlBridge('stop', 'hq_historian_tls');
    expect(mockCluster.getBridges().find((b) => b.name === 'hq_historian_tls')?.status).toBe('stopped');
    mockCluster.controlBridge('start', 'hq_historian_tls');

    const createdKey = mockCluster.createOrAddApiKey('vmq_unit_test_key', 'metrics', 'never');
    expect(createdKey).toBe('vmq_unit_test_key');
    mockCluster.deleteApiKey('vmq_unit_test_key');

    mockCluster.upsertPasswdUser('unit_user', 'secret123', '');
    expect(mockCluster.getPasswdUsers().some((u) => u.username === 'unit_user')).toBe(true);
    mockCluster.deletePasswdUser('unit_user', '');

    const beforeAcl = mockCluster.getAclRules().length;
    mockCluster.addAclRule({ target_type: 'pattern', permission: 'read', topic: 'unit/%c/#' });
    expect(mockCluster.getAclRules().length).toBe(beforeAcl + 1);

    const frame = mockCluster.generateTraceFrame('ev-charger-berlin-001', 'telemetry/test');
    expect(frame.client_id).toBe('ev-charger-berlin-001');

    const unknown = mockCluster.executeCliqueCommand(['nonexistent', 'cmd'], {}, []);
    expect(unknown.type).toBe('text');
    if (unknown.type === 'text') {
      expect(unknown.text).toContain('Unknown vmq-admin command');
    }
  });
});
