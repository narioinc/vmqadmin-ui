import React, { useState } from 'react';
import { ClusterProvider } from './context/ClusterContext';
import { ThemeProvider } from './context/ThemeContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ConnectionModal } from './components/layout/ConnectionModal';
import { AuditDrawer } from './components/layout/AuditDrawer';
import { ToastContainer } from './components/common/ToastContainer';
import { OverviewView } from './views/OverviewView';
import { ClusterView } from './views/ClusterView';
import { SessionsView } from './views/SessionsView';
import { ListenersView } from './views/ListenersView';
import { RetainedView } from './views/RetainedView';
import { PluginsScriptsView } from './views/PluginsScriptsView';
import { WebhooksView } from './views/WebhooksView';
import { BridgesView } from './views/BridgesView';
import { AuthAclView } from './views/AuthAclView';
import { MetricsView } from './views/MetricsView';
import { TraceView } from './views/TraceView';
import { SettingsApiKeysView } from './views/SettingsApiKeysView';
import { CliConsoleView } from './views/CliConsoleView';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [connectionModalOpen, setConnectionModalOpen] = useState(false);
  const [auditDrawerOpen, setAuditDrawerOpen] = useState(false);
  const [traceTargetClient, setTraceTargetClient] = useState<string | undefined>(undefined);

  const handleTraceClient = (clientId: string) => {
    setTraceTargetClient(clientId);
    setActiveTab('trace');
  };

  const renderView = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewView onNavigate={setActiveTab} />;
      case 'cluster':
        return <ClusterView />;
      case 'sessions':
        return <SessionsView onTraceClient={handleTraceClient} />;
      case 'listeners':
        return <ListenersView />;
      case 'retain':
        return <RetainedView />;
      case 'plugins':
        return <PluginsScriptsView />;
      case 'webhooks':
        return <WebhooksView />;
      case 'bridges':
        return <BridgesView />;
      case 'auth':
        return <AuthAclView />;
      case 'metrics':
        return <MetricsView />;
      case 'trace':
        return <TraceView initialClientId={traceTargetClient} />;
      case 'settings':
        return <SettingsApiKeysView />;
      case 'console':
        return <CliConsoleView />;
      default:
        return <OverviewView onNavigate={setActiveTab} />;
    }
  };

  return (
    <ThemeProvider>
      <ClusterProvider>
        <div className="min-h-screen bg-slate-950 text-slate-100 flex transition-colors duration-150">
        <Sidebar
          activeTab={activeTab}
          onSelect={setActiveTab}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopBar
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenConnection={() => setConnectionModalOpen(true)}
            onOpenAudit={() => setAuditDrawerOpen(true)}
          />

          <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{renderView()}</main>
        </div>

        <ConnectionModal
          key={String(connectionModalOpen)}
          open={connectionModalOpen}
          onClose={() => setConnectionModalOpen(false)}
        />
        <AuditDrawer open={auditDrawerOpen} onClose={() => setAuditDrawerOpen(false)} />
        <ToastContainer />
      </div>
      </ClusterProvider>
    </ThemeProvider>
  );
};

export default App;
