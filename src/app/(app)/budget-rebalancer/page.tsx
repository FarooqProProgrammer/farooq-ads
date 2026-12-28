'use client';

import { useEffect, useState } from 'react';
import { Scale } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import { formatCurrency, formatDate, formatLabel, platformName } from '@/lib/utils';
import { useCurrentUser } from '@/lib/use-current-user';

interface BudgetRecommendation {
  id: string;
  platform: string;
  status: string;
  rationale: string;
  suggestedDelta: number;
}

interface BudgetAdjustment {
  id: string;
  status: string;
  autoApproved: boolean;
  actualDelta: number;
  createdAt: string;
}

export default function BudgetRebalancerPage() {
  const userId = useCurrentUser()?.userId;
  const [recommendations, setRecommendations] = useState<BudgetRecommendation[]>([]);
  const [adjustments, setAdjustments] = useState<BudgetAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [recs, adjs] = await Promise.all([
          apiClient.get<BudgetRecommendation[]>('/api/v1/budget-rebalancer/recommendations'),
          apiClient.get<BudgetAdjustment[]>('/api/v1/budget-rebalancer/adjustments'),
        ]);
        setRecommendations(recs);
        setAdjustments(adjs);
      } catch (error) {
        console.error('Error fetching budget data:', error);
        setRecommendations([]);
        setAdjustments([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [refreshKey]);

  const approve = async (id: string) => {
    try {
      await apiClient.post(`/api/v1/budget-rebalancer/recommendations/${id}/approve`, { userId });
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error('Error approving recommendation:', error);
    }
  };

  const reject = async (id: string) => {
    try {
      await apiClient.post(`/api/v1/budget-rebalancer/recommendations/${id}/reject`);
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error('Error rejecting recommendation:', error);
    }
  };

  if (loading) return <PageLoading />;

  return (
    <>
      <PageHeader
        eyebrow="Automate"
        title="AI Budget Rebalancer"
        description="Review and approve budget reallocation recommendations."
      />

      <section aria-labelledby="pending-h" className="space-y-4">
        <h2 id="pending-h" className="display text-xl font-medium">
          Pending Recommendations
        </h2>
        {recommendations.length === 0 ? (
          <EmptyState
            icon={Scale}
            title="No pending recommendations"
            description="Budgets are balanced. New suggestions appear when ROAS shifts between platforms."
          />
        ) : (
          <ul className="space-y-3">
            {recommendations.map((rec, i) => (
              <li key={rec.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <Card className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="rounded-sm">
                          {platformName(rec.platform)}
                        </Badge>
                        <Badge variant="outline" className="rounded-sm">
                          {formatLabel(rec.status)}
                        </Badge>
                      </div>
                      <p className="max-w-[64ch] text-sm">{rec.rationale}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="display num text-3xl font-medium leading-none">{formatCurrency(Math.abs(rec.suggestedDelta))}</p>
                      <p
                        className={
                          rec.suggestedDelta > 0
                            ? 'mt-1 text-xs font-semibold text-primary'
                            : 'mt-1 text-xs font-semibold text-signal'
                        }
                      >
                        {rec.suggestedDelta > 0 ? 'Increase' : 'Decrease'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => approve(rec.id)}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => reject(rec.id)}>
                      Reject
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="adj-h" className="space-y-4">
        <h2 id="adj-h" className="display text-xl font-medium">
          Recent Adjustments
        </h2>
        <Card className="divide-y">
          {adjustments.slice(0, 10).map((adj) => (
            <div key={adj.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="rounded-sm">
                  {formatLabel(adj.status)}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {adj.autoApproved ? 'Auto-approved' : 'Manual approval'}
                </span>
              </div>
              <div className="num text-right">
                <p className="font-semibold">
                  {adj.actualDelta >= 0 ? '+' : '−'}
                  {formatCurrency(Math.abs(adj.actualDelta))}
                </p>
                <p className="text-xs text-muted-foreground">{formatDate(adj.createdAt)}</p>
              </div>
            </div>
          ))}
          {adjustments.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">No adjustments yet.</p>
          )}
        </Card>
      </section>
    </>
  );
}
