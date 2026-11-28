import React from 'react';
import {
  LayoutDashboard,
  GitFork,
  Users,
  Radio,
  Database,
  Puzzle,
  Webhook,
  Waypoints,
  ShieldAlert,
  BarChart3,
  Activity,
  Sliders,
  Terminal,
  Network,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  cliHint: string;
  icon: React.FC<{ className?: string }>;
  group: 'Control Plane' | 'Extensions & Routing' | 'Security & Ops';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Cluster Overview', cliHint: '/status.json & /health', icon: LayoutDashboard, group: 'Control Plane' },
  { id: 'cluster', label: 'Cluster & Nodes', cliHint: 'cluster / node', icon: GitFork, group: 'Control Plane' },
  { id: 'sessions', label: 'MQTT Sessions', cliHint: 'session show', icon: Users, group: 'Control Plane' },
  { id: 'listeners', label: 'Listeners & TLS', cliHint: 'listener', icon: Radio, group: 'Control Plane' },
  { id: 'retain', label: 'Retained Store', cliHint: 'retain', icon: Database, group: 'Extensions & Routing' },
  { id: 'plugins', label: 'Plugins & Lua', cliHint: 'plugin / script', icon: Puzzle, group: 'Extensions & Routing' },
  { id: 'webhooks', label: 'Webhooks & Cache', cliHint: 'webhooks', icon: Webhook, group: 'Extensions & Routing' },
  { id: 'bridges', label: 'MQTT Bridges', cliHint: 'bridge', icon: Waypoints, group: 'Extensions & Routing' },
  { id: 'auth', label: 'Auth & Topic ACLs', cliHint: 'vmq-passwd / acl', icon: ShieldAlert, group: 'Security & Ops' },
  { id: 'metrics', label: 'Metrics Explorer', cliHint: 'metrics / prom', icon: BarChart3, group: 'Security & Ops' },
  { id: 'trace', label: 'Live Packet Tracer', cliHint: 'trace client', icon: Activity, group: 'Security & Ops' },
  { id: 'settings', label: 'API Keys & Config', cliHint: 'api-key / set', icon: Sliders, group: 'Security & Ops' },
  { id: 'console', label: 'vmq-admin Console', cliHint: '/api/v1/*', icon: Terminal, group: 'Security & Ops' },
];

interface SidebarProps {
  activeTab: string;
  onSelect: (tab: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelect, mobileOpen, onCloseMobile }) => {
  const groups: Array<NavItem['group']> = ['Control Plane', 'Extensions & Routing', 'Security & Ops'];

  const content = (
    <aside className="w-64 bg-slate-950 border-r border-slate-800/90 flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-800/90 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-950/60">
          <Network className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="text-sm font-bold tracking-tight text-slate-100">VerneMQ Admin</div>
          <div className="text-[11px] font-mono text-cyan-400">CLI + HTTP API v1</div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      active
                        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">{item.cliHint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Info */}
      <div className="p-3.5 border-t border-slate-800/80 text-[11px] text-slate-500 font-mono">
        VerneMQ 1.13 / 2.0 Compatible
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-screen sticky top-0">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10 h-full">{content}</div>
          <div className="flex-1 bg-slate-950/75 backdrop-blur-sm" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
};
