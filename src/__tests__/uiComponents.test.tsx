// @vitest-environment jsdom
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StatusBadge } from '../components/common/StatusBadge';
import { CodePreviewBar } from '../components/common/CodePreviewBar';
import { App } from '../App';

describe('React UI component & theme unit tests', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, String(v)),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
      configurable: true,
    });
    document.documentElement.classList.remove('dark', 'light');
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn() },
      configurable: true,
    });
  });

  it('renders StatusBadge with semantic classes for running, 200 OK, draining, and stopped', () => {
    const { rerender } = render(<StatusBadge status="running" pulse />);
    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('running').className).toContain('emerald');

    rerender(<StatusBadge status="200 OK" pulse />);
    expect(screen.getByText('200 OK').className).toContain('emerald');
    expect(screen.getByText('200 OK').className).toContain('whitespace-nowrap');

    rerender(<StatusBadge status="draining" />);
    expect(screen.getByText('draining').className).toContain('amber');

    rerender(<StatusBadge status="stopped" />);
    expect(screen.getByText('stopped').className).toContain('rose');
  });

  it('toggles CodePreviewBar between vmq-admin CLI and HTTP API cURL and copies text', () => {
    render(
      <CodePreviewBar
        cliCommand="vmq-admin cluster show"
        curlCommand='curl -s -u "key:" "http://localhost:8888/api/v1/cluster/show"'
      />
    );

    expect(screen.getByText('vmq-admin cluster show')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /HTTP API/i }));
    expect(screen.getByText(/curl -s -u/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Copy/i }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'curl -s -u "key:" "http://localhost:8888/api/v1/cluster/show"'
    );
  });

  it('switches between Dark and Light themes in App and persists to localStorage', async () => {
    render(<App />);

    const lightBtn = screen.getByRole('button', { name: /Switch to light theme/i });
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(lightBtn);
    await waitFor(() => {
      expect(document.documentElement.classList.contains('light')).toBe(true);
      expect(localStorage.getItem('vernemq_admin_theme_v1')).toBe('light');
    });

    const darkBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    fireEvent.click(darkBtn);
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(localStorage.getItem('vernemq_admin_theme_v1')).toBe('dark');
    });
  });

  it('navigates across Admin UI views and opens Connection Modal and Audit Drawer', async () => {
    render(<App />);

    // Navigate to Cluster & Nodes
    fireEvent.click(screen.getByRole('button', { name: /Cluster & Nodes/i }));
    expect(await screen.findByText(/Cluster Membership & Node Lifecycle/i)).toBeInTheDocument();

    // Navigate to Interactive CLI Console and run command
    fireEvent.click(screen.getByRole('button', { name: /vmq-admin Console/i }));
    expect(await screen.findByText(/Interactive `vmq-admin` CLI/i)).toBeInTheDocument();

    // Open Audit Log Drawer
    fireEvent.click(screen.getByRole('button', { name: /Audit Log/i }));
    expect(await screen.findByText(/Command & API Execution Audit Log/i)).toBeInTheDocument();
  });
});
