'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Banknote, Receipt, Wallet } from 'lucide-react';
import { AssignCampaignsDialog } from '@/components/agency/AssignCampaignsDialog';
import { ClientFormDialog } from '@/components/agency/ClientFormDialog';
import { ErrorNote, errorText } from '@/components/agency/ErrorNote';
import { InvoiceList } from '@/components/agency/InvoiceList';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { CampaignTable } from '@/components/dashboard/CampaignTable';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { Button } from '@/components/ui/button';
import apiClient from '@/lib/api-client';
import type { ClientDetail, Invoice } from '@/lib/types';
import { formatMoney } from '@/lib/utils';

const OPEN = ['SENT', 'PARTIALLY_PAID', 'OVERDUE'];

export default function ClientPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.all([
      apiClient.get<ClientDetail>(`/api/v1/clients/${id}`),
      apiClient.get<Invoice[]>(`/api/v1/invoices?clientId=${id}`),
    ])
      .then(([c, list]) => {
        setClient(c);
        setInvoices(list);
      })
      .catch((err) => setError(errorText(err)));
  }, [id]);

  if (!client) return error ? <ErrorNote message={error} /> : <PageLoading label="Loading client..." />;

  const money = (n: number) => formatMoney(n, client.currency);
  const owed = invoices.filter((i) => OPEN.includes(i.status)).reduce((s, i) => s + i.totals.balance, 0);

  const save = async (body: Record<string, unknown>) => {
    const updated = await apiClient.put<ClientDetail>(`/api/v1/clients/${id}`, body);
    setClient({ ...client, ...updated });
  };

  const newInvoice = async () => {
    setCreating(true);
    try {
      const created = await apiClient.post<{ id: string }>('/api/v1/invoices', { clientId: id });
      router.push(`/invoices/${created.id}`);
    } catch (err) {
      setError(errorText(err));
      setCreating(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Client"
        title={client.company || client.name}
        description={[client.name, client.phone, client.email].filter(Boolean).join(', ')}
        actions={
          <div className="flex flex-wrap gap-2">
            <ClientFormDialog client={client} trigger={<Button variant="outline">Edit</Button>} onSave={save} />
            <AssignCampaignsDialog clientId={id} onSaved={setClient} />
            <Button onClick={() => void newInvoice()} disabled={creating}>
              New invoice
            </Button>
          </div>
        }
      />
      <ErrorNote message={error} />
      <section aria-label="Key figures" className="grid gap-4 md:grid-cols-3">
        <KpiCard index={1} title="Ad spend recorded" value={money(client.spent)} icon={Banknote} description="Running total of assigned campaigns" />
        <KpiCard
          index={2}
          title="Budget minus recorded spend"
          value={client.monthlyBudget === null ? 'No budget' : money(client.monthlyBudget - client.spent)}
          icon={Wallet}
          description={client.monthlyBudget === null ? undefined : `Monthly budget ${money(client.monthlyBudget)}`}
        />
        <KpiCard index={3} title="Owed to you" value={money(owed)} icon={Receipt} description="Unpaid on sent invoices" />
      </section>
      <InvoiceList title="Invoices" invoices={invoices} />
      <CampaignTable title="Campaigns" campaigns={client.campaigns} showStatus currency={client.currency} />
    </>
  );
}
