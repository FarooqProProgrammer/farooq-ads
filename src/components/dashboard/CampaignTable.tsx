import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RoasValue } from '@/components/common/RoasValue';
import { formatCurrency } from '@/lib/utils';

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
}

const platformNames: Record<string, string> = { google: 'Google', meta: 'Meta', tiktok: 'TikTok' };

function formatStatus(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function CampaignTable({ title, campaigns, showStatus = false }: CampaignTableProps) {
  return (
    <Card className="rise overflow-hidden">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle className="display text-lg font-medium">{title}</CardTitle>
      </CardHeader>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="eyebrow h-10 pl-5">Campaign</TableHead>
            <TableHead className="eyebrow h-10">Platform</TableHead>
            {showStatus ? <TableHead className="eyebrow h-10">Status</TableHead> : null}
            <TableHead className="eyebrow h-10 text-right">Investment</TableHead>
            <TableHead className="eyebrow h-10 text-right">Revenue</TableHead>
            <TableHead className="eyebrow h-10 pr-5 text-right">ROAS</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {campaigns.map((campaign) => (
            <TableRow key={campaign.id}>
              <TableCell className="pl-5 font-medium">{campaign.name}</TableCell>
              <TableCell className="text-muted-foreground">
                {platformNames[campaign.platform] ?? campaign.platform}
              </TableCell>
              {showStatus ? (
                <TableCell className="text-muted-foreground">
                  {formatStatus(campaign.status ?? 'unknown')}
                </TableCell>
              ) : null}
              <TableCell className="num text-right">{formatCurrency(campaign.investment)}</TableCell>
              <TableCell className="num text-right">{formatCurrency(campaign.revenue)}</TableCell>
              <TableCell className="pr-5 text-right">
                <RoasValue value={campaign.roas} />
              </TableCell>
            </TableRow>
          ))}
          {campaigns.length === 0 && (
            <TableRow>
              <TableCell colSpan={showStatus ? 6 : 5} className="py-8 text-center text-sm text-muted-foreground">
                No campaigns in this period.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
