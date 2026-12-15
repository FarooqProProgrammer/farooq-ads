'use client';

import { useEffect, useState } from 'react';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';

interface Creative {
  id: string;
  platform: string;
  assetType: string;
  thumbnailUrl?: string | null;
  headline?: string | null;
  fatigueScore?: number;
  metricsSnapshot?: { roas?: number } | null;
}

interface CreativeCollection {
  id: string;
  name: string;
  hypothesis?: string | null;
  status: string;
  goalMetric?: string | null;
}

export default function CreativeWorkbenchPage() {
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [collections, setCollections] = useState<CreativeCollection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [creativesRes, collectionsRes] = await Promise.all([
          apiClient.get<Creative[]>('/api/v1/creative-workbench/creatives'),
          apiClient.get<CreativeCollection[]>('/api/v1/creative-workbench/collections'),
        ]);
        setCreatives(creativesRes);
        setCollections(collectionsRes);
      } catch (error) {
        console.error('Error fetching creative data:', error);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Creative Intelligence Workbench</h1>
        <p className="text-muted-foreground">Analyze and compare creative performance across platforms</p>
      </div>

      <div className="grid gap-6">
        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Creative Gallery</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creatives.length === 0 ? (
              <p className="col-span-full text-muted-foreground">No creatives found</p>
            ) : (
              creatives.slice(0, 12).map((creative) => (
                <div key={creative.id} className="overflow-hidden rounded-lg border">
                  {creative.thumbnailUrl && (
                    <div className="flex aspect-video items-center justify-center bg-muted">
                      <span className="text-muted-foreground">Preview</span>
                    </div>
                  )}
                  <div className="space-y-2 p-4">
                    <div className="flex items-center gap-2">
                      <Badge>{creative.platform}</Badge>
                      <Badge variant="outline">{creative.assetType}</Badge>
                    </div>
                    {creative.headline && <p className="text-sm font-semibold">{creative.headline}</p>}
                    {creative.metricsSnapshot && (
                      <div className="text-sm text-muted-foreground">
                        <p>ROAS: {creative.metricsSnapshot.roas ?? 'N/A'}</p>
                        <p>Fatigue: {creative.fatigueScore}/100</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Experiment Collections</h2>
          <div className="space-y-3">
            {collections.length === 0 ? (
              <p className="text-muted-foreground">No collections yet</p>
            ) : (
              collections.map((collection) => (
                <div key={collection.id} className="rounded-lg border p-4">
                  <h3 className="font-semibold">{collection.name}</h3>
                  {collection.hypothesis && <p className="mt-1 text-sm text-muted-foreground">{collection.hypothesis}</p>}
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="outline">{collection.status}</Badge>
                    {collection.goalMetric && <span className="text-sm">Goal: {collection.goalMetric}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
