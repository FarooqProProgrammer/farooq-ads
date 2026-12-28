'use client';

import { useEffect, useState } from 'react';
import { ErrorNote, errorText } from '@/components/agency/ErrorNote';
import { InvoiceList } from '@/components/agency/InvoiceList';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import apiClient from '@/lib/api-client';
import type { Invoice } from '@/lib/types';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<Invoice[]>('/api/v1/invoices')
      .then(setInvoices)
      .catch((err) => {
        setError(errorText(err));
        setInvoices([]);
      });
  }, []);

  if (!invoices) return <PageLoading label="Loading invoices..." />;

  return (
    <>
      <PageHeader eyebrow="Agency" title="Invoices" description="To make a new one, open a client and choose New invoice." />
      <ErrorNote message={error} />
      <InvoiceList title={`All invoices (${invoices.length})`} invoices={invoices} />
    </>
  );
}
