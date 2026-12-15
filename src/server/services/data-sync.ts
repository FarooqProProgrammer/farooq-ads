import { count } from 'drizzle-orm';
import type { Db } from '@/server/db';
import { campaigns, products, recommendations, RECOMMENDATION_TYPES } from '@/server/db/schema';
import { aiCoreClient } from './ai-core';

/** Ensures sample campaigns/products exist when empty and generates fresh recommendations. */
export async function runFullSync(db: Db) {
  const now = new Date();
  const total = async (table: typeof campaigns | typeof products | typeof recommendations) =>
    (await db.select({ n: count() }).from(table))[0].n;

  if ((await total(campaigns)) === 0) {
    await db.insert(campaigns).values([
      { platform: 'meta', name: 'Meta Lookalike Summer', externalId: 'meta-camp-1', date: now, investment: 1200, revenue: 4800, roas: 4.0, impressions: 45000, clicks: 1350, conversions: 96, spent: 1200, status: 'active' },
      { platform: 'google', name: 'Google Search Brand', externalId: 'google-camp-1', date: now, investment: 900, revenue: 3150, roas: 3.5, impressions: 28000, clicks: 1120, conversions: 70, spent: 900, status: 'active' },
      { platform: 'tiktok', name: 'TikTok Prospecting Broad', externalId: 'tiktok-camp-1', date: now, investment: 800, revenue: 880, roas: 1.1, impressions: 60000, clicks: 900, conversions: 18, spent: 800, status: 'active' },
    ]);
  }

  if ((await total(products)) === 0) {
    await db.insert(products).values([
      { externalId: 'prod-1', name: 'Wireless Noise-Canceling Headphones', price: 149.99, conversionRate: 6.8 },
      { externalId: 'prod-2', name: 'USB-C Fast Charging Dock', price: 49.99, conversionRate: 5.9 },
    ]);
  }

  const campaignRows = (await db.select().from(campaigns)).map((c) => ({
    id: c.id,
    name: c.name,
    platform: c.platform,
    roas: c.roas,
  }));
  const productRows = (await db.select().from(products)).map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    conversionRate: p.conversionRate,
  }));
  const recs = await aiCoreClient.generateRecommendations(campaignRows, productRows, [], { db });

  let created = 0;
  if ((await total(recommendations)) === 0) {
    for (const rec of recs) {
      const type = (RECOMMENDATION_TYPES as readonly string[]).includes(rec.type) ? rec.type : 'BUDGET_SHIFT';
      await db.insert(recommendations).values({
        type,
        title: rec.title,
        description: rec.description,
        data: rec.data ?? {},
      });
      created += 1;
    }
  }

  const { generateBudgetRecommendations } = await import('./budget-rebalancer');
  const budget = await generateBudgetRecommendations(db);

  return {
    campaigns: await total(campaigns),
    products: await total(products),
    recommendationsCreated: created,
    budgetRecommendationsCreated: budget.created,
  };
}
