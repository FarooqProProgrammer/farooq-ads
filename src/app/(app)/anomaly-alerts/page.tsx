'use client';

import { useEffect, useState } from 'react';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';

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

const severityColor = (severity: string) =>
  ({
    P1: 'bg-red-100 text-red-800',
    P2: 'bg-orange-100 text-orange-800',
    P3: 'bg-yellow-100 text-yellow-800',
    P4: 'bg-blue-100 text-blue-800',
  })[severity] ?? 'bg-gray-100 text-gray-800';

export default function AnomalyAlertsPage() {
  const userId = useAuthStore((s) => s.user?.userId);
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Performance Anomaly Alerts</h1>
        <p className="text-muted-foreground">Monitor and respond to performance anomalies</p>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((status) => (
          <Button key={status} variant={filter === status ? 'default' : 'outline'} size="sm" onClick={() => setFilter(status)}>
            {status}
          </Button>
        ))}
      </div>

      <div className="space-y-4">
        {alerts.length === 0 ? (
          <Card className="p-6">
            <p className="text-muted-foreground">No alerts found</p>
          </Card>
        ) : (
          alerts.map((alert) => (
            <Card key={alert.id} className="p-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className={severityColor(alert.severity)}>{alert.severity}</Badge>
                      <Badge>{alert.platform}</Badge>
                      <Badge variant="outline">{alert.metric}</Badge>
                    </div>
                    <h3 className="text-lg font-semibold">{alert.title}</h3>
                    <p>{alert.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Deviation</p>
                    <p className="text-2xl font-bold text-red-600">{alert.deviationPercentage}%</p>
                  </div>
                </div>

                {alert.rootCauseInsights && (
                  <div className="rounded-lg bg-blue-50 p-4">
                    <p className="text-sm font-semibold">AI Insights:</p>
                    <p className="text-sm">{alert.rootCauseInsights}</p>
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
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
