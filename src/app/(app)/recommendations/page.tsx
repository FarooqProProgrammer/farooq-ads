'use client';

import { useEffect, useState } from 'react';
import { PageLoading } from '@/components/common/PageLoading';
import { ActionItemCard } from '@/components/dashboard/ActionItemCard';
import apiClient from '@/lib/api-client';
import type { Recommendation } from '@/lib/types';

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setRecommendations(await apiClient.get<Recommendation[]>('/api/v1/recommendations/action-items'));
      } catch (error) {
        console.error('Failed to fetch recommendations:', error);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleArchive = async (id: string) => {
    try {
      await apiClient.post(`/api/v1/recommendations/${id}/archive`);
      setRecommendations((prev) => prev.filter((r) => r.id !== id));
    } catch (error) {
      console.error('Failed to archive recommendation:', error);
    }
  };

  if (loading) return <PageLoading label="Loading recommendations..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Action Items</h1>
        <p className="text-muted-foreground">AI-generated recommendations to optimize your advertising performance</p>
      </div>

      {recommendations.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No new action items. All campaigns are performing well!
        </div>
      ) : (
        <div className="grid gap-4">
          {recommendations.map((rec) => (
            <ActionItemCard
              key={rec.id}
              type={rec.type}
              title={rec.title}
              description={rec.description}
              onArchive={() => handleArchive(rec.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
