import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { getDb } from '@/server/db';
import { budgetRecommendations } from '@/server/db/schema';
import { resetDb } from '@/test/api-helpers';

beforeEach(async () => {
  await resetDb();
});

describe('budget rebalancer schema', () => {
  it('persists a budget recommendation row', async () => {
    const db = await getDb();
    const [row] = await db
      .insert(budgetRecommendations)
      .values({
        platform: 'meta',
        status: 'PENDING',
        rationale: 'High ROAS — shift spend in',
        suggestedDelta: 240,
      })
      .returning();

    const [found] = await db
      .select()
      .from(budgetRecommendations)
      .where(eq(budgetRecommendations.id, row.id));

    expect(found.platform).toBe('meta');
    expect(found.status).toBe('PENDING');
    expect(found.suggestedDelta).toBe(240);
  });
});
