'use client';

import { useEffect, useState } from 'react';
import { ImageOff, FlaskConical } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import { formatLabel, platformName } from '@/lib/utils';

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
    <>
      <PageHeader eyebrow="Automate" title="Creative Intelligence Workbench" description="Analyze and compare creative performance across platforms." />

      <section aria-labelledby="gallery-h" className="space-y-4">
        <h2 id="gallery-h" className="display text-xl font-medium">
          Creative Gallery
        </h2>
        {creatives.length === 0 ? (
          <EmptyState icon={ImageOff} title="No creatives found" description="Connect an ad account in Settings and creatives will be listed here with their fatigue score." />
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creatives.slice(0, 12).map((creative, i) => (
              <li key={creative.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <Card className="overflow-hidden">
                  {creative.thumbnailUrl && (
                    <div className="flex aspect-video items-center justify-center bg-muted">
                      <span className="text-sm text-muted-foreground">Preview</span>
                    </div>
                  )}
                  <div className="space-y-2 p-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="rounded-sm">{platformName(creative.platform)}</Badge>
                      <Badge variant="outline" className="rounded-sm">{formatLabel(creative.assetType)}</Badge>
                    </div>
                    {creative.headline && <p className="text-sm font-semibold">{creative.headline}</p>}
                    {creative.metricsSnapshot && (
                      <div className="num text-sm text-muted-foreground">
                        <p>ROAS: {creative.metricsSnapshot.roas ?? 'N/A'}</p>
                        <p>Fatigue: {creative.fatigueScore}/100</p>
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="coll-h" className="space-y-4">
        <h2 id="coll-h" className="display text-xl font-medium">
          Experiment Collections
        </h2>
        {collections.length === 0 ? (
          <EmptyState icon={FlaskConical} title="No collections yet" description="Group creatives under a hypothesis to compare them side by side." />
        ) : (
          <ul className="space-y-3">
            {collections.map((collection, i) => (
              <li key={collection.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <Card className="p-5">
                  <h3 className="font-semibold">{collection.name}</h3>
                  {collection.hypothesis && <p className="mt-1 max-w-[64ch] text-sm text-muted-foreground">{collection.hypothesis}</p>}
                  <div className="mt-3 flex items-center gap-3">
                    <Badge variant="outline" className="rounded-sm">{formatLabel(collection.status)}</Badge>
                    {collection.goalMetric && <span className="text-sm text-muted-foreground">Goal: {collection.goalMetric}</span>}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
