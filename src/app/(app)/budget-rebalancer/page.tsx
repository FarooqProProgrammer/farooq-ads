'use client';

import { useEffect, useState } from 'react';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';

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
  const userId = useAuthStore((s) => s.user?.userId);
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">AI Budget Rebalancer</h1>
        <p className="text-muted-foreground">Review and approve budget reallocation recommendations</p>
      </div>

      <div className="grid gap-6">
        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Pending Recommendations</h2>
          <div className="space-y-4">
            {recommendations.length === 0 ? (
              <p className="text-muted-foreground">No pending recommendations</p>
            ) : (
              recommendations.map((rec) => (
                <div key={rec.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge>{rec.platform}</Badge>
                        <Badge variant="outline">{rec.status}</Badge>
                      </div>
                      <p className="mt-2 text-sm">{rec.rationale}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">${Math.abs(rec.suggestedDelta)}</p>
                      <p className="text-sm text-muted-foreground">{rec.suggestedDelta > 0 ? 'Increase' : 'Decrease'}</p>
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
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Recent Adjustments</h2>
          <div className="space-y-2">
            {adjustments.slice(0, 10).map((adj) => (
              <div key={adj.id} className="flex items-center justify-between border-b py-2">
                <div>
                  <Badge>{adj.status}</Badge>
                  <span className="ml-2 text-sm">{adj.autoApproved ? 'Auto-approved' : 'Manual approval'}</span>
                </div>
                <div className="text-right">
                  <p className="font-semibold">${adj.actualDelta}</p>
                  <p className="text-xs text-muted-foreground">{new Date(adj.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
