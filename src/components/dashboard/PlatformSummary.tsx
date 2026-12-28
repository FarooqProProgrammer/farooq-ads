import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RoasValue } from '@/components/common/RoasValue';
import { formatCurrency, formatMoney } from '@/lib/utils';

interface PlatformData {
  platform: string;
  investment: number;
  revenue: number;
  roas: number;
  campaignCount: number;
}

const platformNames: Record<string, string> = {
  google: 'Google Ads',
  meta: 'Meta Ads',
  tiktok: 'TikTok Ads',
};

export function PlatformSummary({ data, currency }: { data: PlatformData[]; currency?: string }) {
  const money = (n: number) => (currency ? formatMoney(n, currency) : formatCurrency(n));
  const maxRoas = Math.max(...data.map((p) => p.roas), 5);

  return (
    <Card className="rise overflow-hidden">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle className="display text-lg font-medium">Platform Performance Summary</CardTitle>
      </CardHeader>
      <ul className="divide-y">
        {data.map((platform) => (
          <li key={platform.platform} className="space-y-3 px-5 py-4">
            <div className="flex items-baseline justify-between">
              <p className="font-medium">{platformNames[platform.platform] ?? platform.platform}</p>
              <p className="text-xs text-muted-foreground">{platform.campaignCount} campaigns</p>
            </div>
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="eyebrow">Investment</dt>
                <dd className="num mt-0.5 font-semibold">{money(platform.investment)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Revenue</dt>
                <dd className="num mt-0.5 font-semibold">{money(platform.revenue)}</dd>
              </div>
              <div>
                <dt className="eyebrow">ROAS</dt>
                <dd className="mt-0.5">
                  <RoasValue value={platform.roas} />
                </dd>
              </div>
            </dl>
            <Progress value={(platform.roas / maxRoas) * 100} className="h-1.5" />
          </li>
        ))}
        {data.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No platform data yet.</li>}
      </ul>
    </Card>
  );
}
