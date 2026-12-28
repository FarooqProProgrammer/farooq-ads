'use client';

import { useEffect, useState } from 'react';
import { BellOff } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import { formatLabel, platformName } from '@/lib/utils';
import { useCurrentUser } from '@/lib/use-current-user';

interface AnomalyAlert {
  id: string;
  severity: string;
  platform: string;
  metric: string;
  title: string;
  description: string;
  deviationPercentage: number;
  rootCauseInsights?: string | null;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
}

const FILTERS = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const;

/** Severity is a text label first; the left rule only reinforces it. */
const severityRule = (severity: string) =>
  severity === 'P1' ? 'border-l-destructive' : severity === 'P2' ? 'border-l-signal' : 'border-l-border';

export default function AnomalyAlertsPage() {
  const userId = useCurrentUser()?.userId;
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('OPEN');

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        setAlerts(await apiClient.get<AnomalyAlert[]>(`/api/v1/anomaly-alerts/alerts?status=${filter}`));
      } catch (error) {
        console.error('Error fetching alerts:', error);
        setAlerts([]); // don't keep showing the previous filter's alerts
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [filter, refreshKey]);

  const acknowledge = async (id: string) => {
    try {
      await apiClient.post(`/api/v1/anomaly-alerts/alerts/${id}/acknowledge`, { userId });
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error('Error acknowledging alert:', error);
    }
  };

  const resolve = async (id: string) => {
    try {
      await apiClient.post(`/api/v1/anomaly-alerts/alerts/${id}/resolve`, {
        userId,
        resolutionSummary: 'Resolved via UI',
      });
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  if (loading) return <PageLoading />;

  return (
    <>
      <PageHeader eyebrow="Automate" title="Performance Anomaly Alerts" description="Monitor and respond to performance anomalies." />

      <div role="group" aria-label="Filter by status" className="flex gap-2">
        {FILTERS.map((status) => (
          <Button
            key={status}
            variant={filter === status ? 'default' : 'outline'}
            size="sm"
            aria-pressed={filter === status}
            onClick={() => setFilter(status)}
          >
            {formatLabel(status)}
          </Button>
        ))}
      </div>

      {alerts.length === 0 ? (
        <EmptyState icon={BellOff} title="No alerts found" description="Nothing in this state. Alerts appear when a metric drifts from its usual range." />
      ) : (
        <ul className="space-y-4">
          {alerts.map((alert, i) => (
            <li key={alert.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
              <Card className={`space-y-4 border-l-4 p-5 ${severityRule(alert.severity)}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={alert.severity === 'P1' ? 'destructive' : 'secondary'} className="rounded-sm">
                        {alert.severity}
                      </Badge>
                      <Badge variant="secondary" className="rounded-sm">{platformName(alert.platform)}</Badge>
                      <Badge variant="outline" className="rounded-sm">{alert.metric}</Badge>
                    </div>
                    <h3 className="display text-lg font-medium">{alert.title}</h3>
                    <p className="max-w-[64ch] text-sm text-muted-foreground">{alert.description}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="eyebrow">Deviation</p>
                    <p className="display num mt-1 text-3xl font-medium leading-none text-signal">{alert.deviationPercentage}%</p>
                  </div>
                </div>

                {alert.rootCauseInsights && (
                  <div className="rounded-md bg-secondary/70 p-4">
                    <p className="eyebrow text-primary">AI Insights</p>
                    <p className="mt-1 text-sm">{alert.rootCauseInsights}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  {alert.status === 'OPEN' && (
                    <>
                      <Button size="sm" onClick={() => acknowledge(alert.id)}>
                        Acknowledge
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => resolve(alert.id)}>
                        Resolve
                      </Button>
                    </>
                  )}
                  {alert.status === 'ACKNOWLEDGED' && (
                    <Button size="sm" onClick={() => resolve(alert.id)}>
                      Resolve
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
