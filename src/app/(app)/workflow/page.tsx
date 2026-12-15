'use client';

import { useEffect, useState } from 'react';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import apiClient from '@/lib/api-client';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Recommendation Workflow</h1>
        <p className="text-muted-foreground">Manage recommendation lifecycle and automation</p>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">Total Recommendations</p>
            <p className="text-3xl font-bold">{analytics.totalRecommendations}</p>
          </Card>
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">In Progress</p>
            <p className="text-3xl font-bold">{inProgress}</p>
          </Card>
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">Completion Rate</p>
            <p className="text-3xl font-bold">{completionRate.toFixed(1)}%</p>
          </Card>
        </div>
      )}

      <Card className="p-6">
        <h2 className="mb-4 text-xl font-semibold">Active Tasks</h2>
        <div className="space-y-3">
          {tasks.length === 0 ? (
            <p className="text-muted-foreground">No active tasks</p>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="rounded-lg border p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge>{task.type}</Badge>
                      <Badge variant="outline">{task.status}</Badge>
                    </div>
                    <h3 className="font-semibold">{task.title}</h3>
                    {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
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
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
