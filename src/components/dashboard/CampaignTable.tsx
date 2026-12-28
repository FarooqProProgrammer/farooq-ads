import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RoasValue } from '@/components/common/RoasValue';
import { cn, formatCurrency, formatLabel, formatMoney, platformName } from '@/lib/utils';

interface Campaign {
  id: string;
  name: string;
  platform: string;
  investment: number;
  revenue: number;
  roas: number;
  status?: string;
}

interface CampaignTableProps {
  title: string;
  campaigns: Campaign[];
  showStatus?: boolean;
  /** Show money in this currency (a single client's view). */
  currency?: string;
}

/** Phone layout of a figure cell: left aligned, with its column name above. */
const stackedFigure =
  'max-md:p-0 max-md:pt-3 max-md:text-left max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]';

export function CampaignTable({ title, campaigns, showStatus = false, currency }: CampaignTableProps) {
  const money = (n: number) => (currency ? formatMoney(n, currency) : formatCurrency(n));
  return (
    <Card className="rise overflow-hidden">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle className="display text-lg font-medium">{title}</CardTitle>
      </CardHeader>
      <Table className="max-md:block">
        <TableHeader className="max-md:sr-only">
          <TableRow className="hover:bg-transparent">
            <TableHead className="eyebrow h-10 pl-5">Campaign</TableHead>
            <TableHead className="eyebrow h-10">Platform</TableHead>
            {showStatus ? <TableHead className="eyebrow h-10">Status</TableHead> : null}
            <TableHead className="eyebrow h-10 text-right">Investment</TableHead>
            <TableHead className="eyebrow h-10 text-right">Revenue</TableHead>
            <TableHead className="eyebrow h-10 pr-5 text-right">ROAS</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="max-md:block">
          {campaigns.map((campaign) => (
            <TableRow key={campaign.id} className="max-md:grid max-md:grid-cols-3 max-md:gap-x-3 max-md:px-5 max-md:py-4">
              <TableCell className="pl-5 font-medium max-md:col-span-3 max-md:p-0">{campaign.name}</TableCell>
              <TableCell
                className={cn('text-muted-foreground max-md:p-0 max-md:pt-1', !showStatus && 'max-md:col-span-3')}
              >
                {platformName(campaign.platform)}
              </TableCell>
              {showStatus ? (
                <TableCell className="text-muted-foreground max-md:col-span-2 max-md:p-0 max-md:pt-1">
                  {formatLabel(campaign.status ?? 'unknown')}
                </TableCell>
              ) : null}
              <TableCell data-label="Investment" className={cn('num text-right', stackedFigure)}>
                {money(campaign.investment)}
              </TableCell>
              <TableCell data-label="Revenue" className={cn('num text-right', stackedFigure)}>
                {money(campaign.revenue)}
              </TableCell>
              <TableCell data-label="ROAS" className={cn('pr-5 text-right', stackedFigure)}>
                <RoasValue value={campaign.roas} />
              </TableCell>
            </TableRow>
          ))}
          {campaigns.length === 0 && (
            <TableRow className="max-md:block">
              <TableCell colSpan={showStatus ? 6 : 5} className="py-8 text-center text-sm text-muted-foreground max-md:block">
                No campaigns in this period.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
