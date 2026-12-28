'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ConfirmButton } from '@/components/agency/ConfirmButton';
import { ErrorNote, errorText } from '@/components/agency/ErrorNote';
import { InvoiceDocument } from '@/components/agency/InvoiceDocument';
import { InvoiceEditor, type DraftBody } from '@/components/agency/InvoiceEditor';
import { Payments } from '@/components/agency/Payments';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Button } from '@/components/ui/button';
import apiClient from '@/lib/api-client';
import type { InvoiceDetail } from '@/lib/types';

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = `/api/v1/invoices/${id}`;

  useEffect(() => {
    apiClient
      .get<InvoiceDetail>(`/api/v1/invoices/${id}`)
      .then(setInvoice)
      .catch((err) => setError(errorText(err)));
  }, [id]);

  if (!invoice) return error ? <ErrorNote message={error} /> : <PageLoading label="Loading invoice..." />;

  const run = async (action: () => Promise<InvoiceDetail>) => {
    setBusy(true);
    setError(null);
    try {
      setInvoice(await action());
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const voidIt = () => void run(() => apiClient.post<InvoiceDetail>(`${url}/void`));
  const clientLink = (
    <Button asChild variant="outline">
      <Link href={`/clients/${invoice.clientId}`}>Open client</Link>
    </Button>
  );

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          eyebrow="Invoice"
          title={invoice.number}
          description={invoice.billTo.company || invoice.billTo.name}
          actions={
            <div className="flex flex-wrap gap-2">
              {clientLink}
              {invoice.status !== 'DRAFT' && <Button onClick={() => window.print()}>Print or save PDF</Button>}
            </div>
          }
        />
      </div>
      <ErrorNote message={error} />
      {invoice.status === 'DRAFT' ? (
        <InvoiceEditor
          invoice={invoice}
          busy={busy}
          onVoid={voidIt}
          onSave={(body: DraftBody) => void run(() => apiClient.put<InvoiceDetail>(url, body))}
          onSend={(body: DraftBody) =>
            void run(async () => {
              await apiClient.put<InvoiceDetail>(url, body);
              return apiClient.post<InvoiceDetail>(`${url}/send`);
            })
          }
        />
      ) : (
        <>
          <InvoiceDocument invoice={invoice} />
          {invoice.status !== 'VOID' && (
            <Payments
              key={invoice.payments.length}
              invoice={invoice}
              busy={busy}
              onAdd={(body) => void run(() => apiClient.post<InvoiceDetail>(`${url}/payments`, body))}
              onRemove={(paymentId) => void run(() => apiClient.delete<InvoiceDetail>(`${url}/payments/${paymentId}`))}
            />
          )}
          {invoice.status !== 'VOID' && invoice.payments.length === 0 && (
            <div className="print:hidden">
              <ConfirmButton label="Void invoice" variant="outline" question="The number stays used. Make a new invoice to replace it." onConfirm={voidIt} />
            </div>
          )}
        </>
      )}
    </>
  );
}
