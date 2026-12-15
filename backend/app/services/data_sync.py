from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.core import Campaign, Product, Recommendation, RecommendationType
from app.services.ai_core import ai_core_client


def run_full_sync(db: Session) -> dict[str, int]:
    """Ensure sample campaigns/products exist if empty and generate fresh recommendations."""
    now = datetime.now(timezone.utc)
    if db.query(Campaign).count() == 0:
        seed_campaigns = [
            Campaign(
                platform="meta",
                name="Meta Lookalike Summer",
                externalId="meta-camp-1",
                date=now,
                investment=1200.0,
                revenue=4800.0,
                roas=4.0,
                impressions=45000,
                clicks=1350,
                conversions=96,
                spent=1200.0,
                status="active",
            ),
            Campaign(
                platform="google",
                name="Google Search Brand",
                externalId="google-camp-1",
                date=now,
                investment=900.0,
                revenue=3150.0,
                roas=3.5,
                impressions=28000,
                clicks=1120,
                conversions=70,
                spent=900.0,
                status="active",
            ),
            Campaign(
                platform="tiktok",
                name="TikTok Prospecting Broad",
                externalId="tiktok-camp-1",
                date=now,
                investment=800.0,
                revenue=880.0,
                roas=1.1,
                impressions=60000,
                clicks=900,
                conversions=18,
                spent=800.0,
                status="active",
            ),
        ]
        db.add_all(seed_campaigns)
        db.commit()

    if db.query(Product).count() == 0:
        seed_products = [
            Product(
                externalId="prod-1",
                name="Wireless Noise-Canceling Headphones",
                price=149.99,
                conversionRate=6.8,
            ),
            Product(
                externalId="prod-2",
                name="USB-C Fast Charging Dock",
                price=49.99,
                conversionRate=5.9,
            ),
        ]
        db.add_all(seed_products)
        db.commit()

    campaigns = [
        {"id": c.id, "name": c.name, "platform": c.platform, "roas": c.roas}
        for c in db.query(Campaign).all()
    ]
    products = [
        {"id": p.id, "name": p.name, "price": p.price, "conversionRate": p.conversionRate}
        for p in db.query(Product).all()
    ]
    recs = ai_core_client.generate_recommendations(campaigns, products, [], db=db)

    created = 0
    if db.query(Recommendation).count() == 0:
        for rec in recs:
            rec_type = RecommendationType(rec.get("type", RecommendationType.BUDGET_SHIFT.value))
            db.add(
                Recommendation(
                    type=rec_type,
                    title=rec["title"],
                    description=rec["description"],
                    data=rec.get("data", {}),
                )
            )
            created += 1
        db.commit()

    return {
        "campaigns": db.query(Campaign).count(),
        "products": db.query(Product).count(),
        "recommendationsCreated": created,
    }
