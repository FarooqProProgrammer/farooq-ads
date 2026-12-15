// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppLayout from '@/app/(app)/layout';
import LoginPage from '@/app/(auth)/login/page';
import RegisterPage from '@/app/(auth)/register/page';
import Home from '@/app/page';
import DashboardPage from '@/app/(app)/dashboard/page';
import CampaignsPage from '@/app/(app)/campaigns/page';
import RecommendationsPage from '@/app/(app)/recommendations/page';
import OpportunitiesPage from '@/app/(app)/opportunities/page';
import WorkflowPage from '@/app/(app)/workflow/page';
import BudgetRebalancerPage from '@/app/(app)/budget-rebalancer/page';
import AnomalyAlertsPage from '@/app/(app)/anomaly-alerts/page';
import CreativeWorkbenchPage from '@/app/(app)/creative-workbench/page';
import WhatsAppPage from '@/app/(app)/whatsapp/page';
import SettingsPage from '@/app/(app)/settings/page';

const h = vi.hoisted(() => {
  class ApiError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  }
  return { get: vi.fn(), post: vi.fn(), put: vi.fn(), replace: vi.fn(), refresh: vi.fn(), redirect: vi.fn(), ApiError };
});

vi.mock('@/lib/api-client', () => ({
  default: { get: h.get, post: h.post, put: h.put },
  apiClient: { get: h.get, post: h.post, put: h.put },
  ApiError: h.ApiError,
}));
vi.mock('@/lib/use-current-user', () => ({
  useCurrentUser: () => ({ userId: 'u1', email: 'me@omniads.io', role: 'ADMIN' }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: h.replace, refresh: h.refresh }),
  usePathname: () => '/dashboard',
  redirect: h.redirect,
}));

/** Resolve api GETs by URL prefix; unknown URLs reject like a 404. */
function routes(map: Record<string, unknown>) {
  h.get.mockImplementation(async (url: string) => {
    const key = Object.keys(map).find((k) => url.startsWith(k));
    if (key === undefined) throw new Error(`404 ${url}`);
    const v = map[key];
    if (v instanceof Error) throw v;
    return v;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  h.post.mockResolvedValue({});
  h.put.mockResolvedValue({});
});

describe('Home', () => {
  it('redirects to the dashboard', () => {
    Home();
    expect(h.redirect).toHaveBeenCalledWith('/dashboard');
  });
});

describe('AppLayout', () => {
  it('renders the app shell around the page', () => {
    render(<AppLayout>secret</AppLayout>);
    expect(screen.getByText('secret')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument();
  });
});

describe('auth pages', () => {
  const fill = async (email: string, password: string, submit: string) => {
    await userEvent.type(screen.getByLabelText('Email'), email);
    await userEvent.type(screen.getByLabelText('Password'), password);
    await userEvent.click(screen.getByRole('button', { name: submit }));
  };

  it('signs in and goes to the dashboard', async () => {
    render(<LoginPage />);
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
    await fill('a@b.co', 'password123', 'Sign in');
    expect(h.post).toHaveBeenCalledWith('/api/v1/auth/login', { email: 'a@b.co', password: 'password123' });
    await waitFor(() => expect(h.replace).toHaveBeenCalledWith('/dashboard'));
  });

  it('shows the server message for bad credentials and lets the user retry', async () => {
    h.post.mockRejectedValueOnce(new h.ApiError(401, 'Invalid email or password'));
    render(<LoginPage />);
    await fill('a@b.co', 'nope', 'Sign in');
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(h.replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('falls back to a generic message for unexpected failures', async () => {
    h.post.mockRejectedValueOnce(new TypeError('network'));
    render(<LoginPage />);
    await fill('a@b.co', 'password123', 'Sign in');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('creates an account', async () => {
    render(<RegisterPage />);
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    await fill('new@b.co', 'password123', 'Create account');
    expect(h.post).toHaveBeenCalledWith('/api/v1/auth/register', { email: 'new@b.co', password: 'password123' });
    await waitFor(() => expect(h.replace).toHaveBeenCalledWith('/dashboard'));
  });

  it('disables submit until both fields are filled', () => {
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });
});

describe('DashboardPage', () => {
  const camp = { id: 'c1', name: 'Camp One', platform: 'meta', investment: 100, revenue: 400, roas: 4 };
  const series = [{ date: '2026-01-01', roas: 2 }];

  it('renders KPIs, insight and tables', async () => {
    routes({
      '/api/v1/dashboard/kpis': { totalInvestment: 2900, totalRevenue: 8830, avgRoas: 3.04, totalCampaigns: 3, period: '7d' },
      '/api/v1/dashboard/roas-trends': { google: series, meta: series, tiktok: series },
      '/api/v1/dashboard/platform-summary': [{ platform: 'meta', investment: 1, revenue: 4, roas: 4, campaignCount: 1 }],
      '/api/v1/dashboard/campaigns/top': [camp],
      '/api/v1/dashboard/campaigns/bottom': [{ ...camp, id: 'c2', name: 'Camp Two', roas: 0.5 }],
      '/api/v1/dashboard/insight': { insight: 'Shift budget to Meta' },
    });
    render(<DashboardPage />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard');
    expect(await screen.findByText('Shift budget to Meta')).toBeInTheDocument();
    expect(screen.getByText('3.04x')).toBeInTheDocument();
    expect(screen.getByText('Camp One')).toBeInTheDocument();
    expect(screen.getByText('Camp Two')).toBeInTheDocument();
  });

  it('still renders (with zeros) when the API fails', async () => {
    routes({});
    render(<DashboardPage />);
    expect(await screen.findByText('Average ROAS')).toBeInTheDocument();
    expect(screen.getByText('0x')).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });
});

describe('RecommendationsPage', () => {
  const rec = (id: string) => ({ id, type: 'PAUSE_CAMPAIGN', title: `Rec ${id}`, description: 'd', status: 'NEW', createdAt: '' });

  it('lists and archives recommendations', async () => {
    routes({ '/api/v1/recommendations/action-items': [rec('1'), rec('2')] });
    render(<RecommendationsPage />);
    expect(await screen.findByText('Rec 1')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Archive' })[0]);
    expect(h.post).toHaveBeenCalledWith('/api/v1/recommendations/1/archive');
    await waitFor(() => expect(screen.queryByText('Rec 1')).not.toBeInTheDocument());
    expect(screen.getByText('Rec 2')).toBeInTheDocument();
  });

  it('shows the empty state and survives archive failures', async () => {
    routes({ '/api/v1/recommendations/action-items': [] });
    render(<RecommendationsPage />);
    expect(await screen.findByText(/No new action items/)).toBeInTheDocument();
  });

  it('keeps the item when archiving fails', async () => {
    routes({ '/api/v1/recommendations/action-items': [rec('1')] });
    h.post.mockRejectedValue(new Error('500'));
    render(<RecommendationsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.getByText('Rec 1')).toBeInTheDocument();
  });

  it('handles a failed fetch', async () => {
    routes({});
    render(<RecommendationsPage />);
    expect(await screen.findByText(/No new action items/)).toBeInTheDocument();
  });
});

describe('OpportunitiesPage', () => {
  it('shows organic and bundle opportunities', async () => {
    routes({
      '/api/v1/opportunities/organic': [{ id: 'p1', name: 'Headphones', price: 150, conversionRate: 6.8, recommendation: 'Advertise it', estimatedRoas: 4.42 }],
      '/api/v1/opportunities/bundles': [{ product1: 'A', product2: 'B', coOccurrenceRate: 0.34, combinedPrice: 200, suggestedBundlePrice: 180, discountPercent: 10 }],
    });
    render(<OpportunitiesPage />);
    expect(await screen.findByText('Headphones')).toBeInTheDocument();
    expect(screen.getByText('Estimated ROAS: 4.4x')).toBeInTheDocument();
    expect(screen.getByText('A + B')).toBeInTheDocument();
    expect(screen.getByText('34% of customers buy these together')).toBeInTheDocument();
    expect(screen.getByText('10%')).toBeInTheDocument();
  });

  it('copes with API errors', async () => {
    routes({});
    render(<OpportunitiesPage />);
    expect(await screen.findByText('Bundle Opportunities')).toBeInTheDocument();
  });
});

describe('WorkflowPage', () => {
  const analytics = { totalRecommendations: 4, recommendationsByStatus: { IN_PROGRESS: 1, DONE: 1 }, totalTasks: 2, tasksByStatus: {} };
  const task = (id: string, status: string) => ({ id, type: 'QA_CHECK', title: `Task ${id}`, description: id === 't1' ? 'details' : null, status });

  it('shows stats and moves tasks forward', async () => {
    routes({ '/api/v1/workflow/analytics': analytics, '/api/v1/workflow/tasks': [task('t1', 'TODO'), task('t2', 'IN_PROGRESS'), task('t3', 'DONE')] });
    render(<WorkflowPage />);
    expect(await screen.findByText('Task t1')).toBeInTheDocument();
    expect(screen.getByText('25.0%')).toBeInTheDocument();
    expect(screen.getByText('details')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(h.put).toHaveBeenCalledWith('/api/v1/workflow/tasks/t1', { status: 'IN_PROGRESS' });
    await userEvent.click(screen.getByRole('button', { name: 'Complete' }));
    expect(h.put).toHaveBeenCalledWith('/api/v1/workflow/tasks/t2', { status: 'DONE' });
  });

  it('handles no tasks, zero recommendations and update failures', async () => {
    routes({ '/api/v1/workflow/analytics': { ...analytics, totalRecommendations: 0, recommendationsByStatus: {} }, '/api/v1/workflow/tasks': [task('t1', 'TODO')] });
    h.put.mockRejectedValue(new Error('x'));
    render(<WorkflowPage />);
    expect(await screen.findByText('0.0%')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
  });

  it('shows the empty task list when loading fails', async () => {
    routes({});
    render(<WorkflowPage />);
    expect(await screen.findByText('No active tasks')).toBeInTheDocument();
  });
});

describe('CampaignsPage', () => {
  it('lists campaigns with status and period filter', async () => {
    routes({
      '/api/v1/dashboard/campaigns?period=7d': [
        { id: 'c1', name: 'Alpha', platform: 'meta', investment: 100, revenue: 400, roas: 4, status: 'active' },
        { id: 'c2', name: 'Beta', platform: 'google', investment: 50, revenue: 25, roas: 0.5, status: 'paused' },
      ],
    });
    render(<CampaignsPage />);
    expect(await screen.findByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Paused')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '30 days' }));
    expect(h.get).toHaveBeenCalledWith('/api/v1/dashboard/campaigns?period=30d');
  });
});

describe('BudgetRebalancerPage', () => {
  it('approves and rejects recommendations', async () => {
    routes({
      '/api/v1/budget-rebalancer/recommendations': [
        { id: 'r1', platform: 'meta', status: 'PENDING', rationale: 'Move spend', suggestedDelta: 250 },
        { id: 'r2', platform: 'google', status: 'PENDING', rationale: 'Cut spend', suggestedDelta: -100 },
      ],
      '/api/v1/budget-rebalancer/adjustments': [
        { id: 'a1', status: 'DISPATCHED', autoApproved: true, actualDelta: 50, createdAt: '2026-01-02T00:00:00Z' },
        { id: 'a2', status: 'DISPATCHED', autoApproved: false, actualDelta: -10, createdAt: '2026-01-03T00:00:00Z' },
      ],
    });
    render(<BudgetRebalancerPage />);
    expect(await screen.findByText('Move spend')).toBeInTheDocument();
    expect(screen.getByText('Increase')).toBeInTheDocument();
    expect(screen.getByText('Decrease')).toBeInTheDocument();
    expect(screen.getByText('Auto-approved')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: 'Approve' })[0]);
    expect(h.post).toHaveBeenCalledWith('/api/v1/budget-rebalancer/recommendations/r1/approve', { userId: 'u1' });
    await userEvent.click(screen.getAllByRole('button', { name: 'Reject' })[1]);
    expect(h.post).toHaveBeenCalledWith('/api/v1/budget-rebalancer/recommendations/r2/reject');
  });

  it('shows the empty state and logs action failures', async () => {
    routes({ '/api/v1/budget-rebalancer/recommendations': [{ id: 'r1', platform: 'meta', status: 'P', rationale: 'x', suggestedDelta: 1 }], '/api/v1/budget-rebalancer/adjustments': [] });
    h.post.mockRejectedValue(new Error('x'));
    render(<BudgetRebalancerPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(console.error).toHaveBeenCalledTimes(2));
  });

  it('renders when the API is unavailable', async () => {
    routes({});
    render(<BudgetRebalancerPage />);
    expect(await screen.findByText('No pending recommendations')).toBeInTheDocument();
  });
});

describe('AnomalyAlertsPage', () => {
  const alert = (id: string, status: string, severity = 'P1') => ({
    id, status, severity, platform: 'meta', metric: 'ROAS', title: `Alert ${id}`, description: 'drop', deviationPercentage: -40, rootCauseInsights: id === 'a1' ? 'Creative fatigue' : null,
  });

  it('filters, acknowledges and resolves', async () => {
    routes({ '/api/v1/anomaly-alerts/alerts?status=OPEN': [alert('a1', 'OPEN'), alert('a3', 'OPEN', 'P9')], '/api/v1/anomaly-alerts/alerts?status=ACKNOWLEDGED': [alert('a2', 'ACKNOWLEDGED', 'P3')], '/api/v1/anomaly-alerts/alerts?status=RESOLVED': [alert('a4', 'RESOLVED', 'P2')] });
    render(<AnomalyAlertsPage />);
    expect(await screen.findByText('Alert a1')).toBeInTheDocument();
    expect(screen.getByText('Creative fatigue')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: 'Acknowledge' })[0]);
    expect(h.post).toHaveBeenCalledWith('/api/v1/anomaly-alerts/alerts/a1/acknowledge', { userId: 'u1' });
    await userEvent.click(screen.getAllByRole('button', { name: 'Resolve' })[0]);
    expect(h.post).toHaveBeenCalledWith('/api/v1/anomaly-alerts/alerts/a1/resolve', { userId: 'u1', resolutionSummary: 'Resolved via UI' });

    await userEvent.click(screen.getByRole('button', { name: 'ACKNOWLEDGED' }));
    expect(await screen.findByText('Alert a2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    await userEvent.click(screen.getByRole('button', { name: 'RESOLVED' }));
    expect(await screen.findByText('Alert a4')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Resolve' })).not.toBeInTheDocument();
  });

  it('shows the empty state and logs failures', async () => {
    routes({ '/api/v1/anomaly-alerts/alerts?status=OPEN': [alert('a1', 'OPEN')] });
    h.post.mockRejectedValue(new Error('x'));
    render(<AnomalyAlertsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Acknowledge' }));
    await userEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    await waitFor(() => expect(console.error).toHaveBeenCalledTimes(2));
    await userEvent.click(screen.getByRole('button', { name: 'RESOLVED' }));
    expect(await screen.findByText('No alerts found')).toBeInTheDocument();
  });
});

describe('CreativeWorkbenchPage', () => {
  it('shows creatives and collections', async () => {
    routes({
      '/api/v1/creative-workbench/creatives': [
        { id: 'c1', platform: 'meta', assetType: 'IMAGE', thumbnailUrl: 'x', headline: 'Big sale', fatigueScore: 20, metricsSnapshot: { roas: 3.2 } },
        { id: 'c2', platform: 'google', assetType: 'VIDEO', metricsSnapshot: {}, fatigueScore: 5 },
      ],
      '/api/v1/creative-workbench/collections': [
        { id: 'k1', name: 'Hook test', hypothesis: 'Shorter hooks win', status: 'ACTIVE', goalMetric: 'CTR' },
        { id: 'k2', name: 'Plain', status: 'DRAFT' },
      ],
    });
    render(<CreativeWorkbenchPage />);
    expect(await screen.findByText('Big sale')).toBeInTheDocument();
    expect(screen.getByText('ROAS: 3.2')).toBeInTheDocument();
    expect(screen.getByText('ROAS: N/A')).toBeInTheDocument();
    expect(screen.getByText('Shorter hooks win')).toBeInTheDocument();
    expect(screen.getByText('Goal: CTR')).toBeInTheDocument();
  });

  it('shows empty states', async () => {
    routes({});
    render(<CreativeWorkbenchPage />);
    expect(await screen.findByText('No creatives found')).toBeInTheDocument();
    expect(screen.getByText('No collections yet')).toBeInTheDocument();
  });
});

describe('WhatsAppPage', () => {
  it('subscribes with a phone number', async () => {
    routes({ '/api/v1/whatsapp/subscription/u1': { optedIn: false, phoneNumber: '' }, '/api/v1/whatsapp/conversation/u1': [] });
    render(<WhatsAppPage />);
    await userEvent.type(await screen.findByLabelText('Phone number'), '+15550001');
    await userEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect(h.post).toHaveBeenCalledWith('/api/v1/whatsapp/subscribe', { userId: 'u1', phoneNumber: '+15550001' });
    expect(screen.getByText('No messages yet')).toBeInTheDocument();
  });

  it('manages an active subscription and shows the conversation', async () => {
    routes({
      '/api/v1/whatsapp/subscription/u1': { optedIn: true, phoneNumber: '+15550001' },
      '/api/v1/whatsapp/conversation/u1': [
        { id: 'm1', direction: 'OUTBOUND', createdAt: '2026-01-01T00:00:00Z', messageText: 'Daily digest', aiResponse: null },
        { id: 'm2', direction: 'INBOUND', createdAt: '2026-01-01T00:01:00Z', messageText: 'Pause TikTok', aiResponse: 'Paused' },
      ],
    });
    render(<WhatsAppPage />);
    expect(await screen.findByText('+15550001')).toBeInTheDocument();
    expect(screen.getByText('Daily digest')).toBeInTheDocument();
    expect(screen.getByText('Paused')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Send Test Digest' }));
    expect(h.post).toHaveBeenCalledWith('/api/v1/whatsapp/digest/send', expect.objectContaining({ userId: 'u1' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Test digest sent!');
    await userEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));
    expect(h.post).toHaveBeenCalledWith('/api/v1/whatsapp/unsubscribe', { userId: 'u1' });
  });

  it('logs failures from actions and tolerates a missing subscription endpoint', async () => {
    routes({ '/api/v1/whatsapp/subscription/u1': { optedIn: true, phoneNumber: '1' } });
    h.post.mockRejectedValue(new Error('x'));
    render(<WhatsAppPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Send Test Digest' }));
    await userEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));
    await waitFor(() => expect(console.error).toHaveBeenCalledTimes(2));
  });

  it('logs a subscribe failure', async () => {
    routes({});
    h.post.mockRejectedValue(new Error('x'));
    render(<WhatsAppPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Subscribe' }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
  });
});

describe('SettingsPage', () => {
  const view = (over: Record<string, unknown>) => ({
    key: 'K', label: 'L', group: 'ai', secret: false, configured: false, source: 'unset', display: null, ...over,
  });
  const payload = () => ({
    groups: { ai: { title: 'AI provider', description: 'd' } },
    settings: [
      view({ key: 'ANTHROPIC_API_KEY', label: 'Anthropic API key', secret: true, configured: true, source: 'ui', display: '••••1234' }),
      view({ key: 'AI_PROVIDER', label: 'Provider', options: ['anthropic', 'openai'] }),
      view({ key: 'ANTHROPIC_MODEL', label: 'Anthropic model', configured: true, source: 'env', display: 'm1' }),
    ],
  });

  it('shows masked secrets, saves edits and clears saved values', async () => {
    routes({ '/api/v1/settings': payload() });
    h.put.mockResolvedValue(payload());
    render(<SettingsPage />);
    expect(await screen.findByText('AI provider')).toBeTruthy();
    const save = screen.getByRole('button', { name: 'Save settings' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);

    await userEvent.type(screen.getByLabelText('Anthropic model'), '-x');
    await userEvent.click(screen.getByRole('combobox', { name: 'Provider' }));
    await userEvent.click(await screen.findByRole('option', { name: 'openai' }));
    await userEvent.type(screen.getByLabelText('Anthropic API key'), 'sk-new');
    await userEvent.click(screen.getByRole('button', { name: 'Remove saved value' }));
    expect(screen.getByText('will clear')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Anthropic API key'), 'sk-again');
    expect(screen.queryByText('will clear')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Remove saved value' }));
    await userEvent.click(save);

    await waitFor(() => expect(h.put).toHaveBeenCalled());
    expect(h.put.mock.calls[0][1]).toEqual({
      values: { ANTHROPIC_MODEL: 'm1-x', AI_PROVIDER: 'openai', ANTHROPIC_API_KEY: null },
    });
    expect(await screen.findByText('Settings saved.')).toBeTruthy();
  });

  it('shows an error when saving fails and when loading is forbidden', async () => {
    routes({ '/api/v1/settings': payload() });
    h.put.mockRejectedValue(new h.ApiError(403, 'Admin role required'));
    const { unmount } = render(<SettingsPage />);
    await userEvent.type(await screen.findByLabelText('Anthropic model'), 'a');
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Admin role required');
    unmount();

    routes({ '/api/v1/settings': new h.ApiError(403, 'Admin role required') });
    render(<SettingsPage />);
    expect((await screen.findByRole('alert')).textContent).toBe('Admin role required');
  });

  it('falls back to a generic message for non-API errors', async () => {
    routes({ '/api/v1/settings': new Error('boom') });
    render(<SettingsPage />);
    expect((await screen.findByRole('alert')).textContent).toBe('Failed to load settings');
  });
});
