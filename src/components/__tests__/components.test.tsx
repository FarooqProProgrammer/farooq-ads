// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DollarSign } from 'lucide-react';
import { ActionItemCard } from '@/components/dashboard/ActionItemCard';
import { CampaignTable } from '@/components/dashboard/CampaignTable';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { PlatformSummary } from '@/components/dashboard/PlatformSummary';
import { RoasTrendChart } from '@/components/dashboard/RoasTrendChart';
import { Layout } from '@/components/layout/Layout';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar, navItems } from '@/components/layout/Sidebar';
import { PageLoading } from '@/components/common/PageLoading';

const nav = vi.hoisted(() => ({ pathname: '/dashboard' }));
vi.mock('@clerk/nextjs', () => ({
  UserButton: () => <div data-testid="user-button" />,
  useUser: () => ({ user: { primaryEmailAddress: { emailAddress: 'me@omniads.io' } } }),
}));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname, useRouter: () => ({ replace: vi.fn() }) }));

describe('ActionItemCard', () => {
  it('renders a known type and archives', async () => {
    const onArchive = vi.fn();
    render(<ActionItemCard type="SCALE_CAMPAIGN" title="Scale it" description="desc" onArchive={onArchive} />);
    expect(screen.getByText('Scale Campaign')).toBeInTheDocument();
    expect(screen.getByText('Scale it')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(onArchive).toHaveBeenCalledOnce();
  });

  it('falls back for unknown types', () => {
    render(<ActionItemCard type="WHATEVER" title="t" description="d" />);
    expect(screen.getByText('Pause Campaign')).toBeInTheDocument();
  });
});

describe('KpiCard / PageLoading', () => {
  it('shows title, value and optional description', () => {
    const { rerender } = render(<KpiCard title="Revenue" value="$10" icon={DollarSign} description="Last 7 days" />);
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('Last 7 days')).toBeInTheDocument();
    rerender(<KpiCard title="Revenue" value="$10" icon={DollarSign} />);
    expect(screen.queryByText('Last 7 days')).not.toBeInTheDocument();
  });

  it('PageLoading is an accessible status', () => {
    render(<PageLoading label="Please wait" />);
    expect(screen.getByRole('status')).toHaveTextContent('Please wait');
  });
});

describe('CampaignTable', () => {
  it('colours ROAS by threshold', () => {
    render(
      <CampaignTable
        title="Top"
        campaigns={[
          { id: '1', name: 'Great', platform: 'meta', investment: 1, revenue: 4, roas: 4 },
          { id: '2', name: 'Okay', platform: 'google', investment: 1, revenue: 2, roas: 2 },
          { id: '3', name: 'Bad', platform: 'tiktok', investment: 1, revenue: 0.5, roas: 0.5 },
        ]}
      />,
    );
    expect(screen.getByText('4.00x')).toHaveClass('text-green-600');
    expect(screen.getByText('2.00x')).toHaveClass('text-yellow-600');
    expect(screen.getByText('0.50x')).toHaveClass('text-red-600');
  });
});

describe('PlatformSummary', () => {
  it('lists each platform with its campaign count', () => {
    render(
      <PlatformSummary
        data={[
          { platform: 'google', investment: 100, revenue: 350, roas: 3.5, campaignCount: 2 },
          { platform: 'meta', investment: 100, revenue: 200, roas: 2, campaignCount: 1 },
          { platform: 'tiktok', investment: 100, revenue: 50, roas: 0.5, campaignCount: 4 },
        ]}
      />,
    );
    expect(screen.getByText('Google Ads')).toBeInTheDocument();
    expect(screen.getByText('4 campaigns')).toBeInTheDocument();
    expect(screen.getByText('3.50x')).toHaveClass('text-green-600');
    expect(screen.getByText('2.00x')).toHaveClass('text-yellow-600');
    expect(screen.getByText('0.50x')).toHaveClass('text-red-600');
  });
});

describe('RoasTrendChart', () => {
  it('renders the chart card', () => {
    const series = [{ date: '2026-01-01', roas: 2 }];
    render(<RoasTrendChart data={{ google: series, meta: series, tiktok: [] }} />);
    expect(screen.getByText('ROAS Trends (30 Days)')).toBeInTheDocument();
  });
});

describe('layout', () => {
  it('Sidebar highlights the active route', () => {
    nav.pathname = '/workflow';
    render(<Sidebar />);
    expect(screen.getAllByRole('link')).toHaveLength(navItems.length);
    expect(screen.getByRole('link', { name: 'Workflow' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('Sidebar opens as a sheet on mobile and closes on navigation', async () => {
    nav.pathname = '/dashboard';
    const onClose = vi.fn();
    render(<Sidebar isOpen onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('link', { name: 'Workflow' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('Sidebar sheet stays closed by default', () => {
    render(<Sidebar />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Navbar shows the Clerk user and opens the menu', async () => {
    const onMenuClick = vi.fn();
    render(<Navbar onMenuClick={onMenuClick} />);
    expect(screen.getByText('me@omniads.io')).toBeInTheDocument();
    expect(screen.getByTestId('user-button')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(onMenuClick).toHaveBeenCalled();
  });

  it('Layout wires the menu button to the sidebar', async () => {
    nav.pathname = '/dashboard';
    render(
      <Layout>
        <p>content</p>
      </Layout>,
    );
    expect(screen.getByText('content')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
