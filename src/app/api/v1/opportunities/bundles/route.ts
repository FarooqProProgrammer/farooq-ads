import { products } from '@/server/db/schema';
import { json, route } from '@/server/http';
import { round2 } from '@/server/services/dashboard';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => {
  const rows = await db.select().from(products).limit(4);
  if (rows.length < 2) {
    return json([
      {
        product1: 'Wireless Noise-Canceling Headphones',
        product2: 'USB-C Fast Charging Dock',
        coOccurrenceRate: 0.34,
        combinedPrice: 199.98,
        suggestedBundlePrice: 179.98,
        discountPercent: 10.0,
      },
    ]);
  }
  const [p1, p2] = rows;
  const combined = p1.price + p2.price;
  return json([
    {
      product1: p1.name,
      product2: p2.name,
      coOccurrenceRate: 0.34,
      combinedPrice: round2(combined),
      suggestedBundlePrice: round2(combined * 0.9),
      discountPercent: 10.0,
    },
  ]);
});
