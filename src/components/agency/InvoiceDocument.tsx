/* eslint-disable @next/next/no-img-element -- the logo is a user-supplied remote URL printed on paper */
import { InvoiceStatusBadge } from '@/components/agency/InvoiceStatusBadge';
import { InvoiceTotals } from '@/components/agency/InvoiceTotals';
import { Card } from '@/components/ui/card';
import { lineAmount } from '@/lib/invoice-math';
import type { InvoiceDetail, InvoiceParty } from '@/lib/types';
import { formatDate, formatMoney } from '@/lib/utils';

function Contact({ party }: { party: InvoiceParty }) {
  return (
    <div className="space-y-0.5 text-sm">
      {party.company && <p className="font-semibold">{party.company}</p>}
      <p className={party.company ? undefined : 'font-semibold'}>{party.name}</p>
      {[party.address, party.phone, party.email].filter(Boolean).map((line) => (
        <p key={line} className="text-muted-foreground">
          {line}
        </p>
      ))}
    </div>
  );
}

/** The invoice as the client sees it, on screen and on paper. */
export function InvoiceDocument({ invoice }: { invoice: InvoiceDetail }) {
  const { agency, currency } = invoice;
  return (
    <Card className="space-y-8 p-5 md:p-8 print:border-0 print:p-0">
      <div className="flex flex-wrap justify-between gap-6">
        <div className="space-y-3">
          {agency.logoUrl && <img src={agency.logoUrl} alt="" className="max-h-16 max-w-48 object-contain" />}
          <Contact party={agency} />
        </div>
        <div className="space-y-1 text-sm md:text-right">
          <p className="display text-2xl font-semibold">Invoice {invoice.number}</p>
          <p>Issued {formatDate(invoice.issueDate)}</p>
          <p>Due {formatDate(invoice.dueDate)}</p>
          <InvoiceStatusBadge status={invoice.status} />
        </div>
      </div>

      <div>
        <h2 className="mb-1 text-sm text-muted-foreground">Billed to</h2>
        <Contact party={invoice.billTo} />
      </div>

      <ul className="divide-y border-y text-sm">
        {invoice.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-3">
            <div>
              <p>{item.description}</p>
              {item.quantity !== 1 && (
                <p className="num text-muted-foreground">
                  {item.quantity} x {formatMoney(item.unitAmount, currency)}
                </p>
              )}
              {!item.billable && <p className="text-muted-foreground">For your information, not charged</p>}
            </div>
            <p className={item.billable ? 'num shrink-0' : 'num shrink-0 text-muted-foreground'}>
              {formatMoney(lineAmount(item.quantity, item.unitAmount), currency)}
            </p>
          </li>
        ))}
      </ul>

      <InvoiceTotals totals={invoice.totals} currency={currency} taxPercent={invoice.taxPercent} />

      {agency.paymentInstructions && (
        <div className="text-sm">
          <h2 className="mb-1 text-muted-foreground">How to pay</h2>
          <p>{agency.paymentInstructions}</p>
        </div>
      )}
      {invoice.notes && <p className="whitespace-pre-line text-sm">{invoice.notes}</p>}
    </Card>
  );
}
