import { describe, expect, it } from 'vitest';
import { formatPrometheusExposition, parsePrometheusMetrics } from '../utils/prometheus';

describe('prometheus parser & formatter unit tests', () => {
  it('categorizes VerneMQ 2.0 vernemq_* prefixed metrics across all 8 categories', () => {
    const sample = [
      '# HELP vernemq_mqtt_publish_received Total PUBLISH packets.',
      '# TYPE vernemq_mqtt_publish_received counter',
      'vernemq_mqtt_publish_received{node="VerneMQ@10.0.1.11",mqtt_version="5"} 1.25e+05',
      '# TYPE vernemq_queue_message_in counter',
      'vernemq_queue_message_in{node="VerneMQ@10.0.1.11"} 500',
      '# TYPE vernemq_router_subscriptions gauge',
      'vernemq_router_subscriptions 42',
      '# TYPE vernemq_retain_messages gauge',
      'vernemq_retain_messages 7',
      '# TYPE vernemq_cluster_bytes_sent counter',
      'vernemq_cluster_bytes_sent 91024',
      '# TYPE vernemq_socket_open counter',
      'vernemq_socket_open 18',
      '# TYPE vernemq_vmq_webhooks_bytes_sent counter',
      'vernemq_vmq_webhooks_bytes_sent 2048',
      '# TYPE vernemq_system_utilization gauge',
      'vernemq_system_utilization 31.5',
      '# random comment line',
      'malformed_line_without_value',
    ].join('\n');

    const entries = parsePrometheusMetrics(sample);
    expect(entries).toHaveLength(8);
    expect(entries.map((e) => e.category)).toEqual([
      'mqtt',
      'queue',
      'router',
      'retain',
      'cluster',
      'socket',
      'webhooks',
      'system',
    ]);
    expect(entries[0].value).toBe(125000);
    expect(entries[0].node).toBe('VerneMQ@10.0.1.11');
    expect(entries[0].mqtt_version).toBe('5');
    expect(entries[7].value).toBe(31.5);
  });

  it('formats metrics back into valid Prometheus 0.0.4 exposition text', () => {
    const text = formatPrometheusExposition([
      {
        name: 'vernemq_socket_open',
        type: 'counter',
        labels: { node: 'VerneMQ@10.0.1.11' },
        value: 12,
        description: 'Open sockets',
        category: 'socket',
      },
      {
        name: 'vernemq_retain_messages',
        type: 'gauge',
        labels: {},
        value: 3,
        description: 'Retained messages',
        category: 'retain',
      },
    ]);

    expect(text).toContain('# HELP vernemq_socket_open Open sockets');
    expect(text).toContain('# TYPE vernemq_socket_open counter');
    expect(text).toContain('vernemq_socket_open{node="VerneMQ@10.0.1.11"} 12');
    expect(text).toContain('vernemq_retain_messages 3');
  });
});
