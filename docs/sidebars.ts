import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  adminGuideSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Getting Started',
      collapsed: false,
      items: [
        'getting-started/architecture',
        'getting-started/connection-modes',
        'getting-started/vernemq-prerequisites',
      ],
    },
    {
      type: 'category',
      label: 'Administrator UI Guide',
      collapsed: false,
      items: [
        'admin-guide/overview-and-health',
        'admin-guide/cluster-and-nodes',
        'admin-guide/sessions-and-listeners',
        'admin-guide/retained-plugins-webhooks-bridges',
        'admin-guide/auth-acls-and-security',
        'admin-guide/metrics-tracer-and-cli',
      ],
    },
    {
      type: 'category',
      label: 'Cluster Deployment Guides',
      collapsed: false,
      items: [
        'deployment/overview',
        'deployment/docker',
        'deployment/docker-compose',
        'deployment/kubernetes-helm',
      ],
    },
    'troubleshooting',
  ],
};

export default sidebars;
