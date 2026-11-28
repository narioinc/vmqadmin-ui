import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'VerneMQ Admin UI',
  tagline: 'Administrator’s Guide for Managing VerneMQ MQTT Clusters via CLI & HTTP API v1',
  favicon: 'img/logo.svg',

  url: 'https://narioinc.github.io',
  baseUrl: '/vmqadmin-ui/',

  organizationName: 'narioinc',
  projectName: 'vmqadmin-ui',

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  markdown: {
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/narioinc/vmqadmin-ui/tree/main/docs/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      defaultMode: 'dark',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'VerneMQ Admin UI',
      logo: {
        alt: 'VerneMQ Admin Logo',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'adminGuideSidebar',
          position: 'left',
          label: 'Administrator Guide',
        },
        {
          to: '/deployment/overview',
          label: 'Deployment (Docker / K8s)',
          position: 'left',
        },
        {
          href: 'https://github.com/narioinc/vmqadmin-ui',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            { label: 'Getting Started', to: '/' },
            { label: 'Connection Modes & Auth', to: '/getting-started/connection-modes' },
            { label: 'Cluster & Sessions', to: '/admin-guide/cluster-and-nodes' },
          ],
        },
        {
          title: 'Deployments',
          items: [
            { label: 'Docker Standalone', to: '/deployment/docker' },
            { label: 'Docker Compose (3-Node Cluster)', to: '/deployment/docker-compose' },
            { label: 'Kubernetes & Helm Chart', to: '/deployment/kubernetes-helm' },
          ],
        },
        {
          title: 'Resources',
          items: [
            { label: 'vmqadmin-ui GitHub', href: 'https://github.com/narioinc/vmqadmin-ui' },
            { label: 'Official VerneMQ Docs', href: 'https://docs.vernemq.com' },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} narioinc. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'yaml', 'json', 'ini', 'lua', 'docker'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
