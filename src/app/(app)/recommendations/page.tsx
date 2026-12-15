'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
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
    <>
      <PageHeader
        eyebrow="Act"
        title="Action Items"
        description="AI-generated recommendations to optimize your advertising performance."
        actions={
          recommendations.length > 0 ? (
            <p className="num text-sm text-muted-foreground">{recommendations.length} open</p>
          ) : undefined
        }
      />

      {recommendations.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Nothing needs your attention"
          description="No new action items. All campaigns are performing well!"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map((rec, i) => (
            <ActionItemCard
              key={rec.id}
              index={i}
              type={rec.type}
              title={rec.title}
              description={rec.description}
              onArchive={() => handleArchive(rec.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
