'use client';

import { useEffect, useState } from 'react';
import { Lightbulb, Package } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import type { BundleOpportunity, OrganicOpportunity } from '@/lib/types';
import { formatCurrency, formatPercentage } from '@/lib/utils';

export default function OpportunitiesPage() {
  const [organic, setOrganic] = useState<OrganicOpportunity[]>([]);
  const [bundles, setBundles] = useState<BundleOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [organicRes, bundleRes] = await Promise.all([
          apiClient.get<OrganicOpportunity[]>('/api/v1/opportunities/organic'),
          apiClient.get<BundleOpportunity[]>('/api/v1/opportunities/bundles'),
        ]);
        setOrganic(organicRes);
        setBundles(bundleRes);
      } catch (error) {
        console.error('Failed to fetch opportunities:', error);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <PageLoading label="Loading opportunities..." />;

  return (
    <>
      <PageHeader
        eyebrow="Act"
        title="Opportunities"
        description="Discover high-potential products and bundle opportunities."
      />

      <section aria-labelledby="organic-h" className="space-y-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-primary" aria-hidden />
          <h2 id="organic-h" className="display text-xl font-medium">High-Converting Organic Products</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {organic.map((opp, i) => (
            <Card key={opp.id} className="rise flex flex-col gap-3 p-5" style={{ '--i': i } as React.CSSProperties}>
              <div className="space-y-1">
                <h3 className="font-semibold">{opp.name}</h3>
                <p className="num text-sm text-muted-foreground">
                  {formatCurrency(opp.price)} · {formatPercentage(opp.conversionRate)} conversion rate
                </p>
              </div>
              <p className="text-sm text-muted-foreground">{opp.recommendation}</p>
              <Badge variant="secondary" className="num w-fit rounded-sm">
                Estimated ROAS: {opp.estimatedRoas.toFixed(1)}x
              </Badge>
            </Card>
          ))}
          {organic.length === 0 && (
            <p className="rounded-md border border-dashed p-6 text-sm text-muted-foreground md:col-span-2">
              No organic standouts yet. They appear once products have enough sales history.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="bundle-h" className="space-y-4">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-primary" aria-hidden />
          <h2 id="bundle-h" className="display text-xl font-medium">Bundle Opportunities</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {bundles.map((bundle, i) => (
            <Card key={`${bundle.product1}-${bundle.product2}`} className="rise p-5" style={{ '--i': i } as React.CSSProperties}>
              <h3 className="font-semibold">
                {bundle.product1} + {bundle.product2}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {Math.round(bundle.coOccurrenceRate * 100)}% of customers buy these together
              </p>
              <dl className="num mt-4 space-y-2 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Individual Prices:</dt>
                  <dd className="font-medium">{formatCurrency(bundle.combinedPrice)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Suggested Bundle:</dt>
                  <dd className="font-semibold text-primary">{formatCurrency(bundle.suggestedBundlePrice)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Discount:</dt>
                  <dd className="font-medium">{bundle.discountPercent}%</dd>
                </div>
              </dl>
            </Card>
          ))}
          {bundles.length === 0 && (
            <p className="rounded-md border border-dashed p-6 text-sm text-muted-foreground md:col-span-2">
              No bundle patterns found yet.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
