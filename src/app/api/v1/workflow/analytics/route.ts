import { RECOMMENDATION_STATUSES, TASK_STATUSES, recommendations, tasks } from '@/server/db/schema';
import { json, route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => {
  const [recs, taskRows] = await Promise.all([
    db.select({ status: recommendations.status }).from(recommendations),
    db.select({ status: tasks.status }).from(tasks),
  ]);
  const tally = <S extends string>(all: readonly S[], rows: { status: S }[]) =>
    Object.fromEntries(all.map((s) => [s, rows.filter((r) => r.status === s).length]));
  return json({
    totalRecommendations: recs.length,
    recommendationsByStatus: tally(RECOMMENDATION_STATUSES, recs),
    totalTasks: taskRows.length,
    tasksByStatus: tally(TASK_STATUSES, taskRows),
  });
});
