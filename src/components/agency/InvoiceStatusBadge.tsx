import { Badge } from '@/components/ui/badge';
import { formatLabel } from '@/lib/utils';
import type { Invoice } from '@/lib/types';

export function InvoiceStatusBadge({ status }: { status: Invoice['status'] }) {
  const variant = status === 'PAID' ? 'default' : status === 'OVERDUE' ? 'destructive' : status === 'VOID' ? 'outline' : 'secondary';
  return <Badge variant={variant}>{formatLabel(status)}</Badge>;
}
