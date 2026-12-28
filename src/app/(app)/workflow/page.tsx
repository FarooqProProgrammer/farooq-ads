'use client';

import { useEffect, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
import { formatLabel } from '@/lib/utils';
import type { TaskStatus, WorkflowAnalytics, WorkflowTask } from '@/lib/types';

export default function WorkflowPage() {
  const [analytics, setAnalytics] = useState<WorkflowAnalytics | null>(null);
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [loading, setLoading] = useState(true);

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [analyticsRes, tasksRes] = await Promise.all([
          apiClient.get<WorkflowAnalytics>('/api/v1/workflow/analytics'),
          apiClient.get<WorkflowTask[]>('/api/v1/workflow/tasks'),
        ]);
        setAnalytics(analyticsRes);
        setTasks(tasksRes);
      } catch (error) {
        console.error('Error fetching workflow data:', error);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [refreshKey]);

  const updateTaskStatus = async (taskId: string, status: TaskStatus) => {
    try {
      await apiClient.put(`/api/v1/workflow/tasks/${taskId}`, { status });
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  if (loading) return <PageLoading />;

  const inProgress = analytics?.recommendationsByStatus.IN_PROGRESS ?? 0;
  const done = analytics?.recommendationsByStatus.DONE ?? 0;
  const completionRate = analytics && analytics.totalRecommendations > 0 ? (done / analytics.totalRecommendations) * 100 : 0;

  return (
    <>
      <PageHeader eyebrow="Act" title="Recommendation Workflow" description="Manage recommendation lifecycle and automation." />

      {analytics && (
        <section aria-label="Workflow figures" className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { label: 'Total Recommendations', value: String(analytics.totalRecommendations) },
            { label: 'In Progress', value: String(inProgress) },
            { label: 'Completion Rate', value: `${completionRate.toFixed(1)}%` },
          ].map((k, i) => (
            <Card key={k.label} className="rise p-5" style={{ '--i': i + 1 } as React.CSSProperties}>
              <p className="eyebrow">{k.label}</p>
              <p className="display num mt-3 text-4xl font-medium leading-none">{k.value}</p>
            </Card>
          ))}
        </section>
      )}

      <section aria-labelledby="tasks-h" className="space-y-4">
        <h2 id="tasks-h" className="display text-xl font-medium">
          Active Tasks
        </h2>
        {tasks.length === 0 ? (
          <EmptyState icon={ListChecks} title="No active tasks" description="Assign a recommendation to someone and its task shows up here." />
        ) : (
          <ul className="space-y-3">
            {tasks.map((task, i) => (
              <li key={task.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <Card className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="rounded-sm">{formatLabel(task.type)}</Badge>
                      <Badge variant="outline" className="rounded-sm">{formatLabel(task.status)}</Badge>
                    </div>
                    <h3 className="font-semibold">{task.title}</h3>
                    {task.description && <p className="max-w-[64ch] text-sm text-muted-foreground">{task.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    {task.status === 'TODO' && (
                      <Button size="sm" onClick={() => updateTaskStatus(task.id, 'IN_PROGRESS')}>
                        Start
                      </Button>
                    )}
                    {task.status === 'IN_PROGRESS' && (
                      <Button size="sm" onClick={() => updateTaskStatus(task.id, 'DONE')}>
                        Complete
                      </Button>
                    )}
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
