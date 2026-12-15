'use client';

import { useEffect, useState } from 'react';
import { DollarSign, Sparkles, Target, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { CampaignTable } from '@/components/dashboard/CampaignTable';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { PlatformSummary } from '@/components/dashboard/PlatformSummary';
import { RoasTrendChart } from '@/components/dashboard/RoasTrendChart';
import { Card } from '@/components/ui/card';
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
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="AI-powered insights across all your advertising platforms."
      />

      <section aria-label="Key figures" className="grid gap-4 md:grid-cols-3">
        <KpiCard index={1} title="Total Investment" value={formatCurrency(kpis?.totalInvestment ?? 0)} icon={DollarSign} description="Last 7 days" />
        <KpiCard index={2} title="Total Revenue" value={formatCurrency(kpis?.totalRevenue ?? 0)} icon={TrendingUp} description="Last 7 days" />
        <KpiCard index={3} title="Average ROAS" value={`${kpis?.avgRoas ?? 0}x`} icon={Target} description="Last 7 days" />
      </section>

      {insight && (
        <Card className="rise flex gap-4 border-l-4 border-l-primary bg-secondary/60 p-5" style={{ '--i': 4 } as React.CSSProperties}>
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div className="space-y-1">
            <h2 className="eyebrow text-primary">AI Global Insight</h2>
            <p className="max-w-[72ch] text-[15px] leading-relaxed">{insight}</p>
          </div>
        </Card>
      )}

      {roasTrends && <RoasTrendChart data={roasTrends} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformSummary data={platformSummary ?? []} />
        <CampaignTable title="Top 5 Campaigns" campaigns={(topCampaigns ?? []).slice(0, 5)} />
      </div>

      <CampaignTable title="Bottom 5 Campaigns (Needs Review)" campaigns={(bottomCampaigns ?? []).slice(0, 5)} />
    </>
  );
}
