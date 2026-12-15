import { desc, gt } from 'drizzle-orm';
import { products } from '@/server/db/schema';
import { json, route } from '@/server/http';
import { round2 } from '@/server/services/dashboard';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => {
  const rows = await db
    .select()
    .from(products)
    .where(gt(products.conversionRate, 5))
    .orderBy(desc(products.conversionRate))
    .limit(10);
  return json(
    rows.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      conversionRate: p.conversionRate,
      recommendation: `Product has ${p.conversionRate.toFixed(1)}% organic conversion. Consider creating targeted ad campaign.`,
      estimatedRoas: round2(p.conversionRate * 0.65),
    })),
  );
});
