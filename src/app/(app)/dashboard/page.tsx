'use client';

import { useEffect, useState } from 'react';
import { DollarSign, Target, TrendingUp } from 'lucide-react';
import { PageLoading } from '@/components/common/PageLoading';
import { CampaignTable } from '@/components/dashboard/CampaignTable';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { PlatformSummary } from '@/components/dashboard/PlatformSummary';
import { RoasTrendChart } from '@/components/dashboard/RoasTrendChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import type { CampaignSummary, Kpis, PlatformSummaryItem, RoasTrends } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

interface DashboardData {
  kpis: Kpis;
  roasTrends: RoasTrends;
  platformSummary: PlatformSummaryItem[];
  topCampaigns: CampaignSummary[];
  bottomCampaigns: CampaignSummary[];
  insight: string;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [kpis, roasTrends, platformSummary, topCampaigns, bottomCampaigns, insight] = await Promise.all([
          apiClient.get<Kpis>('/api/v1/dashboard/kpis?period=7d'),
          apiClient.get<RoasTrends>('/api/v1/dashboard/roas-trends?period=30d'),
          apiClient.get<PlatformSummaryItem[]>('/api/v1/dashboard/platform-summary?period=7d'),
          apiClient.get<CampaignSummary[]>('/api/v1/dashboard/campaigns/top?period=7d'),
          apiClient.get<CampaignSummary[]>('/api/v1/dashboard/campaigns/bottom?period=7d'),
          apiClient.get<{ insight: string }>('/api/v1/dashboard/insight'),
        ]);
        setData({ kpis, roasTrends, platformSummary, topCampaigns, bottomCampaigns, insight: insight.insight });
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <PageLoading label="Loading dashboard..." />;

  const { kpis, roasTrends, platformSummary, topCampaigns, bottomCampaigns, insight } = data ?? {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">AI-Powered insights across all your advertising platforms</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <KpiCard title="Total Investment" value={formatCurrency(kpis?.totalInvestment ?? 0)} icon={DollarSign} description="Last 7 days" />
        <KpiCard title="Total Revenue" value={formatCurrency(kpis?.totalRevenue ?? 0)} icon={TrendingUp} description="Last 7 days" />
        <KpiCard title="Average ROAS" value={`${kpis?.avgRoas ?? 0}x`} icon={Target} description="Last 7 days" />
      </div>

      {insight && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">AI Global Insight</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{insight}</p>
          </CardContent>
        </Card>
      )}

      {roasTrends && <RoasTrendChart data={roasTrends} />}

      <div className="grid gap-6 md:grid-cols-2">
        <PlatformSummary data={platformSummary ?? []} />
        <CampaignTable title="Top 5 Campaigns" campaigns={(topCampaigns ?? []).slice(0, 5)} />
      </div>

      <CampaignTable title="Bottom 5 Campaigns (Needs Review)" campaigns={(bottomCampaigns ?? []).slice(0, 5)} />
    </div>
  );
}
