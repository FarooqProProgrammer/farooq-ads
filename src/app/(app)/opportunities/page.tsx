'use client';

import { useEffect, useState } from 'react';
import { Lightbulb, Package } from 'lucide-react';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Opportunities</h1>
        <p className="text-muted-foreground">Discover high-potential products and bundle opportunities</p>
      </div>

      <div>
        <div className="mb-4 flex items-center space-x-2">
          <Lightbulb className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">High-Converting Organic Products</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {organic.map((opp) => (
            <Card key={opp.id}>
              <CardHeader>
                <CardTitle className="text-lg">{opp.name}</CardTitle>
                <CardDescription>
                  {formatCurrency(opp.price)} • {formatPercentage(opp.conversionRate)} conversion rate
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-3 text-sm text-muted-foreground">{opp.recommendation}</p>
                <Badge variant="default">Estimated ROAS: {opp.estimatedRoas.toFixed(1)}x</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center space-x-2">
          <Package className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Bundle Opportunities</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {bundles.map((bundle) => (
            <Card key={`${bundle.product1}-${bundle.product2}`}>
              <CardHeader>
                <CardTitle className="text-lg">
                  {bundle.product1} + {bundle.product2}
                </CardTitle>
                <CardDescription>
                  {Math.round(bundle.coOccurrenceRate * 100)}% of customers buy these together
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Individual Prices:</span>
                    <span className="font-medium">{formatCurrency(bundle.combinedPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Suggested Bundle:</span>
                    <span className="font-bold text-green-600">{formatCurrency(bundle.suggestedBundlePrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount:</span>
                    <span className="font-medium">{bundle.discountPercent}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
