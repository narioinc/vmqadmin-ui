import { VmqMetricEntry } from '../types/vernemq';

function categorizeMetric(name: string): VmqMetricEntry['category'] {
  const clean = name.replace(/^vernemq_/, '');
  if (clean.startsWith('mqtt_')) return 'mqtt';
  if (clean.startsWith('queue_') || clean.includes('queue')) return 'queue';
  if (clean.startsWith('router_') || clean.includes('subscriptions') || clean.includes('matched')) return 'router';
  if (clean.startsWith('retain_')) return 'retain';
  if (clean.startsWith('cluster_') || clean.includes('netsplit')) return 'cluster';
  if (clean.startsWith('socket_') || clean.includes('bytes_')) return 'socket';
  if (clean.includes('webhooks')) return 'webhooks';
  return 'system';
}

export function parsePrometheusMetrics(text: string): VmqMetricEntry[] {
  const lines = text.split('\n');
  const helpMap: Record<string, string> = {};
  const typeMap: Record<string, VmqMetricEntry['type']> = {};
  const entries: VmqMetricEntry[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('# HELP ')) {
      const rest = line.slice(7).trim();
      const firstSpace = rest.indexOf(' ');
      if (firstSpace !== -1) {
        const mName = rest.slice(0, firstSpace);
        helpMap[mName] = rest.slice(firstSpace + 1).trim();
      }
      continue;
    }

    if (line.startsWith('# TYPE ')) {
      const parts = line.slice(7).trim().split(/\s+/);
      if (parts.length >= 2) {
        const t = parts[1] as VmqMetricEntry['type'];
        typeMap[parts[0]] = ['counter', 'gauge', 'summary'].includes(t) ? t : 'untyped';
      }
      continue;
    }

    if (line.startsWith('#')) continue;

    // Match metric_name{label="val",...} 123.45 or metric_name 123.45
    const match = line.match(/^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{([^}]*)\})?\s+([-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?)/);
    if (!match) continue;

    const [, metricName, labelBlock, valueStr] = match;
    const labels: Record<string, string> = {};
    if (labelBlock) {
      const labelRegex = /([a-zA-Z_][a-zA-Z0-9_]*)="([^"]*)"/g;
      let lMatch: RegExpExecArray | null;
      while ((lMatch = labelRegex.exec(labelBlock)) !== null) {
        labels[lMatch[1]] = lMatch[2];
      }
    }

    entries.push({
      name: metricName,
      type: typeMap[metricName] || 'untyped',
      node: labels.node,
      mqtt_version: labels.mqtt_version,
      labels,
      value: Number(valueStr),
      description: helpMap[metricName] || 'VerneMQ broker telemetry metric',
      category: categorizeMetric(metricName),
    });
  }

  return entries;
}

export function formatPrometheusExposition(entries: VmqMetricEntry[]): string {
  const grouped = new Map<string, VmqMetricEntry[]>();
  for (const e of entries) {
    const list = grouped.get(e.name) || [];
    list.push(e);
    grouped.set(e.name, list);
  }

  const out: string[] = [];
  for (const [name, items] of grouped.entries()) {
    const first = items[0];
    if (first.description) {
      out.push(`# HELP ${name} ${first.description}`);
    }
    out.push(`# TYPE ${name} ${first.type}`);
    for (const item of items) {
      const labelPairs = Object.entries(item.labels).map(([k, v]) => `${k}="${v}"`);
      const labelSuffix = labelPairs.length > 0 ? `{${labelPairs.join(',')}}` : '';
      out.push(`${name}${labelSuffix} ${item.value}`);
    }
  }
  return out.join('\n');
}
