from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.core import FeatureRecord

FEATURE_PREFIXES: list[str] = [
    "advanced-ab-test-framework",
    "advanced-incrementality-suite",
    "ai-compliance-guardian",
    "ai-conversation-ads-builder",
    "ai-creative-therapy",
    "ai-seasonality-planner",
    "ai-spend-velocity-controller",
    "ai-test-designer",
    "anomaly-alerts",
    "api/v1/ad-copy",
    "api/v1/ad-fraud-protection",
    "api/v1/ai-agents",
    "api/v1/ai-copywriter-multivariate",
    "api/v1/ai-creative-testing-arena",
    "api/v1/ai-customer-service",
    "api/v1/ai-max-campaign-replicator",
    "api/v1/ai-video-creative-studio",
    "api/v1/alert-rules",
    "api/v1/approvals",
    "api/v1/ar-vr",
    "api/v1/attribution",
    "api/v1/autopilot",
    "api/v1/benchmarks",
    "api/v1/blockchain-ad-verification",
    "api/v1/budget-scenarios",
    "api/v1/collaboration",
    "api/v1/competitive-ad-intelligence-cloner",
    "api/v1/competitor-ads",
    "api/v1/competitor-alerts",
    "api/v1/competitors",
    "api/v1/connected-tv-campaign",
    "api/v1/contextual-targeting",
    "api/v1/creative-fatigue",
    "api/v1/creative-tests",
    "api/v1/creator-influencer-crm",
    "api/v1/cross-device-journey",
    "api/v1/cross-platform-broad-match-optimizer",
    "api/v1/cross-platform-symphony-integration",
    "api/v1/customer-lifecycle-journey-mapper",
    "api/v1/data-enrichment",
    "api/v1/deep-learning-audience",
    "api/v1/display-ads",
    "api/v1/dynamic-landing-page-generator",
    "api/v1/economic-trend-analysis",
    "api/v1/exports",
    "api/v1/first-party-data-enrichment-hub",
    "api/v1/forecast-scenarios",
    "api/v1/forecasting",
    "api/v1/frequency",
    "api/v1/gamification-loyalty",
    "api/v1/geo-analytics",
    "api/v1/incrementality",
    "api/v1/influencer",
    "api/v1/influencer-performance-predictor",
    "api/v1/intent",
    "api/v1/job-executions",
    "api/v1/journey",
    "api/v1/keywords",
    "api/v1/landing-pages",
    "api/v1/lookalike-audiences",
    "api/v1/ltv",
    "api/v1/mmm",
    "api/v1/opportunity-scorer",
    "api/v1/personalization",
    "api/v1/privacy-first-analytics",
    "api/v1/product-analytics",
    "api/v1/product-recommendations",
    "api/v1/real-time-bid-optimization",
    "api/v1/realtime-competitor-bid-monitor",
    "api/v1/retail-media-network",
    "api/v1/retail-media-network-hub",
    "api/v1/roas-guarantee-engine",
    "api/v1/scheduled-jobs",
    "api/v1/seasonal-events",
    "api/v1/sentiment",
    "api/v1/sentiment-driven-budget-allocator",
    "api/v1/sequential-messaging",
    "api/v1/smart-budget-insurance-pool",
    "api/v1/smart-creative-auto-refresh",
    "api/v1/social-listening",
    "api/v1/streaming-podcast",
    "api/v1/subscription-retention",
    "api/v1/sustainability-ad-impact-scorer",
    "api/v1/sustainability-carbon",
    "api/v1/unified-social-inbox",
    "api/v1/video-assets",
    "api/v1/voice-search-ad-optimizer",
    "api/v1/voice-search-optimization",
    "api/v1/web3-metaverse",
    "api/v1/whatsapp-commerce",
    "api/v1/zero-party-data",
    "audience-overlap-analyzer",
    "audio-ads-studio",
    "brand-safety-ai-guardian",
    "budget-pacing-controller",
    "budget-rebalancer",
    "campaign-performance-predictor",
    "competitor-budget-mirror",
    "contextual-ai-targeting-hub",
    "contextual-moment-targeting",
    "creative-element-mixer",
    "creative-performance-ai",
    "creative-workbench",
    "cross-campaign-synthesizer",
    "cross-device-attribution",
    "cross-platform-creative-syncer",
    "customer-data-platform-bridge",
    "customer-journey-mapper",
    "data-warehouse-connector",
    "dynamic-lookalike-generator",
    "dynamic-offer-optimizer",
    "dynamic-product-feed-optimizer",
    "dynamic-video-remixer",
    "email-ad-sync-engine",
    "generative-ai-creative-studio",
    "hyper-personalization-engine",
    "incremental-lift-measurement",
    "influencer-campaign-manager",
    "intelligent-frequency-capper",
    "micro-influencer-discovery-ai",
    "multi-brand-orchestrator",
    "multi-currency-manager",
    "multi-objective-balancer",
    "multi-platform-accelerate",
    "multi-platform-creative-generator",
    "multi-touch-attribution-pro",
    "platform-performance-allocator",
    "predictive-budget-allocator-pro",
    "predictive-churn-retargeting",
    "predictive-lifetime-budget",
    "predictive-ltv-audience-builder",
    "predictive-ltv-segments",
    "privacy-first-attribution-model",
    "profit-analytics-dashboard",
    "realtime-bid-optimizer",
    "realtime-competitive-intelligence",
    "realtime-sentiment-optimizer",
    "retention-marketing-autopilot",
    "server-side-tracking",
    "smart-campaign-cloner",
    "smart-campaign-pauser",
    "sms-marketing-integration",
    "social-commerce-hub",
    "unified-audience-segmentation",
    "whatsapp",
    "white-label-dashboard",
]


class FeatureCreateRequest(BaseModel):
    name: str = "Untitled"
    config: dict[str, Any] | None = None
    results: dict[str, Any] | None = None
    isActive: bool = True


class FeatureUpdateRequest(BaseModel):
    name: str | None = None
    config: dict[str, Any] | None = None
    results: dict[str, Any] | None = None
    isActive: bool | None = None


def _serialize_feature(record: FeatureRecord) -> dict[str, Any]:
    return {
        "id": record.id,
        "featureSlug": record.featureSlug,
        "name": record.name,
        "config": record.config,
        "results": record.results,
        "isActive": record.isActive,
        "createdAt": record.createdAt.isoformat() if record.createdAt else None,
        "updatedAt": record.updatedAt.isoformat() if record.updatedAt else None,
    }


def build_feature_router(prefix: str) -> APIRouter:
    slug = prefix.removeprefix("api/v1/")
    router = APIRouter(prefix=f"/{prefix}", tags=[slug])

    @router.get("")
    def list_items(db: Session = Depends(get_db)):
        items = (
            db.query(FeatureRecord)
            .filter(FeatureRecord.featureSlug == slug)
            .order_by(FeatureRecord.createdAt.desc())
            .all()
        )
        return [_serialize_feature(item) for item in items]

    @router.post("", status_code=status.HTTP_201_CREATED)
    def create_item(body: FeatureCreateRequest, db: Session = Depends(get_db)):
        record = FeatureRecord(
            featureSlug=slug,
            name=body.name,
            config=body.config,
            results=body.results,
            isActive=body.isActive,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return _serialize_feature(record)

    @router.get("/{item_id}")
    def get_item(item_id: str, db: Session = Depends(get_db)):
        record = (
            db.query(FeatureRecord)
            .filter(FeatureRecord.id == item_id, FeatureRecord.featureSlug == slug)
            .first()
        )
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
        return _serialize_feature(record)

    def _update_item(item_id: str, body: FeatureUpdateRequest, db: Session):
        record = (
            db.query(FeatureRecord)
            .filter(FeatureRecord.id == item_id, FeatureRecord.featureSlug == slug)
            .first()
        )
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
        if body.name is not None:
            record.name = body.name
        if body.config is not None:
            record.config = body.config
        if body.results is not None:
            record.results = body.results
        if body.isActive is not None:
            record.isActive = body.isActive
        db.commit()
        db.refresh(record)
        return _serialize_feature(record)

    @router.put("/{item_id}")
    def put_item(item_id: str, body: FeatureUpdateRequest, db: Session = Depends(get_db)):
        return _update_item(item_id, body, db)

    @router.patch("/{item_id}")
    def patch_item(item_id: str, body: FeatureUpdateRequest, db: Session = Depends(get_db)):
        return _update_item(item_id, body, db)

    @router.delete("/{item_id}")
    def delete_item(item_id: str, db: Session = Depends(get_db)):
        record = (
            db.query(FeatureRecord)
            .filter(FeatureRecord.id == item_id, FeatureRecord.featureSlug == slug)
            .first()
        )
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
        db.delete(record)
        db.commit()
        return {"success": True, "deletedId": item_id}

    return router


def register_feature_routers(app) -> None:
    for prefix in FEATURE_PREFIXES:
        app.include_router(build_feature_router(prefix))
