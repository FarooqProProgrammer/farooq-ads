// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ClientsPage from '@/app/(app)/clients/page';
import ClientPage from '@/app/(app)/clients/[id]/page';
import InvoicesPage from '@/app/(app)/invoices/page';
import InvoicePage from '@/app/(app)/invoices/[id]/page';
import DashboardPage from '@/app/(app)/dashboard/page';

const h = vi.hoisted(() => {
  class ApiError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  }
  return { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), push: vi.fn(), ApiError };
});
vi.mock('@/lib/api-client', () => ({ default: { get: h.get, post: h.post, put: h.put, delete: h.delete }, ApiError: h.ApiError }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: h.push }), useParams: () => ({ id: 'x1' }) }));

const client = {
  id: 'x1', name: 'Ali Khan', company: 'Acme Foods', phone: null, email: null, address: null, currency: 'PKR',
  monthlyBudget: 50000, status: 'ACTIVE', billingMode: 'AGENCY_PAYS', feeFixed: 1000, feePercent: 10,
};
const detail = { ...client, spent: 5000, revenue: 9000, campaigns: [{ id: 'c1', name: 'Eid Sale', platform: 'meta', investment: 5000, revenue: 9000, roas: 1.8, status: 'active' }] };
const totals = { subtotal: 6500, discount: 0, tax: 0, total: 6500, paid: 0, balance: 6500 };
const invoice = {
  id: 'i1', number: 'INV-2026-0001', clientId: 'x1', currency: 'PKR', status: 'DRAFT', issueDate: '2026-05-01',
  dueDate: '2026-05-08', discount: 0, taxPercent: 0, notes: null, billTo: { name: 'Ali Khan', company: 'Acme Foods' },
  agency: { name: 'Farooq Ads', paymentInstructions: 'Bank 123' }, totals, payments: [],
  items: [
    { id: 'a', kind: 'SPEND', description: 'Meta ad spend', quantity: 1, unitAmount: 5000, billable: true, percent: null },
    { id: 'b', kind: 'FEE', description: 'Agency fee (10% of ad spend)', quantity: 1, unitAmount: 500, billable: true, percent: 10 },
  ],
};

function routes(map: Record<string, unknown>) {
  h.get.mockImplementation(async (url: string) => {
    const key = Object.keys(map).find((k) => url === k || url.startsWith(`${k}?`));
    if (!key) throw new h.ApiError(404, `404 ${url}`);
    return map[key];
  });
}
const clientRoutes = {
  '/api/v1/clients/x1': detail,
  '/api/v1/invoices': [{ ...invoice, status: 'OVERDUE' }],
  '/api/v1/clients/x1/campaigns': [{ id: 'c1', name: 'Eid Sale', platform: 'meta', clientId: 'x1' }, { id: 'c2', name: 'Winter', platform: 'google', clientId: null }],
};

beforeEach(() => vi.clearAllMocks());

describe('clients', () => {
  it('lists clients and adds one', async () => {
    routes({ '/api/v1/clients': [client] });
    h.post.mockResolvedValue({ ...client, id: 'new' });
    const user = userEvent.setup();
    render(<ClientsPage />);
    expect(await screen.findByRole('link', { name: /Acme Foods/ })).toHaveAttribute('href', '/clients/x1');

    await user.click(screen.getByRole('button', { name: 'Add client' }));
    await user.type(screen.getByLabelText('Contact name'), 'Sara');
    await user.type(screen.getByLabelText('Fixed fee per invoice'), '2500');
    await user.click(screen.getByRole('button', { name: 'Save client' }));
    expect(h.post).toHaveBeenCalledWith('/api/v1/clients', expect.objectContaining({ name: 'Sara', currency: 'PKR', feeFixed: 2500, monthlyBudget: null }));
  });

  it('shows the money owed, assigns campaigns and starts an invoice', async () => {
    routes(clientRoutes);
    h.put.mockResolvedValue(detail);
    h.post.mockResolvedValue({ id: 'i2' });
    const user = userEvent.setup();
    render(<ClientPage />);
    expect(await screen.findByRole('heading', { name: 'Acme Foods' })).toBeInTheDocument();
    expect(screen.getByText('Owed to you').parentElement?.parentElement).toHaveTextContent('6,500.00');
    expect(screen.getByText('Budget minus recorded spend').parentElement?.parentElement).toHaveTextContent('45,000.00');

    await user.click(screen.getByRole('button', { name: 'Choose campaigns' }));
    await user.click(await screen.findByRole('checkbox', { name: /Winter/ }));
    await user.click(screen.getByRole('button', { name: 'Save campaigns' }));
    expect(h.put).toHaveBeenCalledWith('/api/v1/clients/x1/campaigns', { campaignIds: ['c1', 'c2'] });

    await user.click(screen.getByRole('button', { name: 'New invoice' }));
    expect(h.post).toHaveBeenCalledWith('/api/v1/invoices', { clientId: 'x1' });
    await waitFor(() => expect(h.push).toHaveBeenCalledWith('/invoices/i2'));
  });
});

describe('invoices', () => {
  it('lists invoices with what is still owed', async () => {
    routes({ '/api/v1/invoices': [{ ...invoice, status: 'PARTIALLY_PAID' }] });
    render(<InvoicesPage />);
    const row = await screen.findByRole('link', { name: /INV-2026-0001/ });
    expect(row).toHaveTextContent('Partially paid');
    expect(row).toHaveTextContent('6,500.00');
  });

  it('edits a draft with a live total, then marks it sent', async () => {
    routes({ '/api/v1/invoices/x1': invoice });
    h.put.mockResolvedValue(invoice);
    h.post.mockResolvedValue({ ...invoice, status: 'SENT' });
    const user = userEvent.setup();
    render(<InvoicePage />);
    const amount = await screen.findByLabelText('Amount, line 1');
    await user.clear(amount);
    await user.type(amount, '8000');
    expect(screen.getByLabelText('Amount, line 2')).toHaveValue(800);
    expect(screen.getByText('Total').parentElement).toHaveTextContent('8,800.00');

    await user.click(screen.getByRole('button', { name: 'Add line' }));
    await user.click(screen.getByRole('button', { name: 'Remove line 3' }));

    await user.click(screen.getByRole('button', { name: 'Mark as sent' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Mark as sent' }));
    await waitFor(() => expect(h.post).toHaveBeenCalledWith('/api/v1/invoices/x1/send'));
    expect(h.put).toHaveBeenCalledWith('/api/v1/invoices/x1', expect.objectContaining({ items: expect.arrayContaining([expect.objectContaining({ unitAmount: 8000 })]) }));
    expect(await screen.findByRole('button', { name: 'Print or save PDF' })).toBeInTheDocument();
  });

  it('records and removes payments on a sent invoice and shows server errors', async () => {
    const payment = { id: 'p1', amount: 500, paidOn: '2026-05-02', method: 'CASH', reference: 'R1' };
    routes({ '/api/v1/invoices/x1': { ...invoice, status: 'SENT', payments: [payment] } });
    h.post.mockRejectedValueOnce(new h.ApiError(422, 'Amount is more than the balance of 6500'));
    h.delete.mockResolvedValue({ ...invoice, status: 'SENT' });
    const print = vi.fn();
    window.print = print;
    const user = userEvent.setup();
    render(<InvoicePage />);
    await user.click(await screen.findByRole('button', { name: 'Print or save PDF' }));
    expect(print).toHaveBeenCalled();
    expect(screen.getByText('Bank 123')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Payment amount'), '9999');
    await user.click(screen.getByRole('button', { name: 'Record payment' }));
    expect(await screen.findByText(/more than the balance/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Remove payment/ }));
    expect(h.delete).toHaveBeenCalledWith('/api/v1/invoices/x1/payments/p1');
  });

  it('says when an invoice cannot be loaded', async () => {
    routes({});
    render(<InvoicePage />);
    expect(await screen.findByText(/404/)).toBeInTheDocument();
  });
});

describe('dashboard client filter', () => {
  it('reloads figures for the chosen client in their currency', async () => {
    routes({
      '/api/v1/clients': [client],
      '/api/v1/dashboard/kpis': { totalInvestment: 40, totalRevenue: 80, avgRoas: 2, totalCampaigns: 1 },
      '/api/v1/dashboard/roas-trends': { google: [], meta: [], tiktok: [] },
      '/api/v1/dashboard/platform-summary': [],
      '/api/v1/dashboard/campaigns/top': [],
      '/api/v1/dashboard/campaigns/bottom': [],
      '/api/v1/dashboard/insight': { insight: '' },
    });
    const user = userEvent.setup();
    render(<DashboardPage />);
    await user.click(await screen.findByRole('combobox', { name: 'Client' }));
    await user.click(await screen.findByRole('option', { name: 'Acme Foods' }));
    await waitFor(() => expect(h.get).toHaveBeenCalledWith('/api/v1/dashboard/kpis?period=7d&clientId=x1'));
    expect(await screen.findByText(/PKR\s40\.00/)).toBeInTheDocument();
  });
});
