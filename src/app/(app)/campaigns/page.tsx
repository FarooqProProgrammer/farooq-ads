'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { CampaignTable } from '@/components/dashboard/CampaignTable';
import { Button } from '@/components/ui/button';
import apiClient from '@/lib/api-client';
import type { CampaignListItem } from '@/lib/types';

const PERIODS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
] as const;

export default function CampaignsPage() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['value']>('7d');
  const [campaigns, setCampaigns] = useState<CampaignListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const rows = await apiClient.get<CampaignListItem[]>(`/api/v1/dashboard/campaigns?period=${period}`);
        setCampaigns(rows);
      } catch (error) {
        console.error('Failed to fetch campaigns:', error);
        setCampaigns([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [period]);

  if (loading && campaigns.length === 0) return <PageLoading label="Loading campaigns..." />;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Campaigns"
        description="All campaigns across ad platforms for the selected period."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Button
            key={p.value}
            size="sm"
            variant={period === p.value ? 'default' : 'outline'}
            onClick={() => setPeriod(p.value)}
          >
            {p.label}
          </Button>
        ))}
      </div>

      <CampaignTable
        title={`All campaigns (${campaigns.length})`}
        campaigns={campaigns}
        showStatus
      />
    </>
  );
}
