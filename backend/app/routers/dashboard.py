import random
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.core import Campaign

router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["dashboard"],
    dependencies=[Depends(get_current_user)],
)


def _days_in_period(period: str) -> int:
    mapping = {"today": 1, "7d": 7, "30d": 30, "90d": 90}
    return mapping.get(period, 30)


def _parse_period(period: str) -> tuple[datetime, datetime]:
    end = datetime.now(timezone.utc)
    if period == "today":
        start = end.replace(hour=0, minute=0, second=0, microsecond=0)
    else:
        start = end - timedelta(days=_days_in_period(period))
    return start, end


def _campaigns_in_period(db: Session, period: str) -> list[Campaign]:
    start, end = _parse_period(period)
    return (
        db.query(Campaign)
        .filter(Campaign.date >= start, Campaign.date <= end)
        .all()
    )


@router.get("/kpis")
def get_kpis(period: str = Query("7d"), db: Session = Depends(get_db)):
    campaigns = _campaigns_in_period(db, period)
    total_investment = sum(c.investment for c in campaigns)
    total_revenue = sum(c.revenue for c in campaigns)
    avg_roas = round(total_revenue / total_investment, 2) if total_investment > 0 else 0.0
    return {
        "totalInvestment": total_investment,
        "totalRevenue": total_revenue,
        "avgRoas": avg_roas,
        "totalCampaigns": len(campaigns),
        "period": period,
    }


@router.get("/roas-trends")
def get_roas_trends(period: str = Query("30d"), db: Session = Depends(get_db)):
    campaigns = _campaigns_in_period(db, period)
    _, end = _parse_period(period)
    days = _days_in_period(period)

    result: dict[str, list[dict]] = {"google": [], "meta": [], "tiktok": []}
    for platform in result:
        plat_campaigns = [c for c in campaigns if c.platform == platform]
        avg_roas = (
            sum(c.roas for c in plat_campaigns) / len(plat_campaigns)
            if plat_campaigns
            else 0.0
        )
        for i in range(days):
            day = (end - timedelta(days=days - i - 1)).date().isoformat()
            variation = (random.random() - 0.5) * 0.4
            roas = max(0.0, round(avg_roas + variation, 2))
            result[platform].append({"date": day, "roas": roas})
    return result


@router.get("/platform-summary")
def get_platform_summary(period: str = Query("7d"), db: Session = Depends(get_db)):
    campaigns = _campaigns_in_period(db, period)
    summary = []
    for platform in ["google", "meta", "tiktok"]:
        plat_campaigns = [c for c in campaigns if c.platform == platform]
        investment = sum(c.investment for c in plat_campaigns)
        revenue = sum(c.revenue for c in plat_campaigns)
        roas = round(revenue / investment, 2) if investment > 0 else 0.0
        summary.append(
            {
                "platform": platform,
                "investment": investment,
                "revenue": revenue,
                "roas": roas,
                "campaignCount": len(plat_campaigns),
            }
        )
    return summary


@router.get("/campaigns/top")
def get_top_campaigns(
    period: str = Query("7d"),
    limit: int = Query(5, ge=1, le=50),
    db: Session = Depends(get_db),
):
    start, end = _parse_period(period)
    campaigns = (
        db.query(Campaign)
        .filter(Campaign.date >= start, Campaign.date <= end)
        .order_by(Campaign.roas.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": c.id,
            "name": c.name,
            "platform": c.platform,
            "investment": c.investment,
            "revenue": c.revenue,
            "roas": c.roas,
        }
        for c in campaigns
    ]


@router.get("/campaigns/bottom")
def get_bottom_campaigns(
    period: str = Query("7d"),
    limit: int = Query(5, ge=1, le=50),
    db: Session = Depends(get_db),
):
    start, end = _parse_period(period)
    campaigns = (
        db.query(Campaign)
        .filter(Campaign.date >= start, Campaign.date <= end)
        .order_by(Campaign.roas.asc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": c.id,
            "name": c.name,
            "platform": c.platform,
            "investment": c.investment,
            "revenue": c.revenue,
            "roas": c.roas,
        }
        for c in campaigns
    ]


@router.get("/insight")
def get_global_insight():
    return {
        "insight": (
            "Meta and Google campaigns are outperforming TikTok on ROAS. "
            "Consider shifting 15% of underperforming spend toward high-converting search & lookalike sets."
        ),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
