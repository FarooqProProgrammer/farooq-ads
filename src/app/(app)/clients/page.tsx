'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ClientFormDialog } from '@/components/agency/ClientFormDialog';
import { ErrorNote, errorText } from '@/components/agency/ErrorNote';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import type { Client } from '@/lib/types';
import { formatLabel, formatMoney } from '@/lib/utils';

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<Client[]>('/api/v1/clients')
      .then(setClients)
      .catch((err) => {
        setError(errorText(err));
        setClients([]);
      });
  }, []);

  if (!clients) return <PageLoading label="Loading clients..." />;

  const add = async (body: Record<string, unknown>) => {
    const created = await apiClient.post<Client>('/api/v1/clients', body);
    setClients((list) => [...(list ?? []), created].sort((a, b) => a.name.localeCompare(b.name)));
  };

  return (
    <>
      <PageHeader
        eyebrow="Agency"
        title="Clients"
        description="The businesses you run ads for."
        actions={<ClientFormDialog trigger={<Button>Add client</Button>} onSave={add} />}
      />
      <ErrorNote message={error} />
      <Card className="rise overflow-hidden">
        <ul className="divide-y">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/clients/${c.id}`} className="grid grid-cols-2 gap-2 px-5 py-4 text-sm hover:bg-secondary/60 md:grid-cols-4 md:items-center">
                <span className="font-medium">{c.company || c.name}</span>
                <span className="text-muted-foreground max-md:text-right">{c.name}</span>
                <span className="num text-muted-foreground">
                  {c.monthlyBudget === null ? 'No budget set' : `${formatMoney(c.monthlyBudget, c.currency)} a month`}
                </span>
                <span className="text-right">
                  <Badge variant={c.status === 'ACTIVE' ? 'default' : 'secondary'}>{formatLabel(c.status)}</Badge>
                </span>
              </Link>
            </li>
          ))}
          {clients.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No clients yet. Add your first one.</li>}
        </ul>
      </Card>
    </>
  );
}
