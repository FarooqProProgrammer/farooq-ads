import enum
import uuid
from datetime import date, datetime, timezone
from typing import Any
from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    USER = "USER"


class RecommendationType(str, enum.Enum):
    PAUSE_CAMPAIGN = "PAUSE_CAMPAIGN"
    SCALE_CAMPAIGN = "SCALE_CAMPAIGN"
    BUDGET_SHIFT = "BUDGET_SHIFT"
    COMPETITOR_PRICE = "COMPETITOR_PRICE"
    PROMOTE_ORGANIC = "PROMOTE_ORGANIC"
    CREATE_BUNDLE = "CREATE_BUNDLE"


class RecommendationStatus(str, enum.Enum):
    NEW = "NEW"
    VIEWED = "VIEWED"
    IN_PROGRESS = "IN_PROGRESS"
    DONE = "DONE"
    ARCHIVED = "ARCHIVED"


class RecommendationPriority(str, enum.Enum):
    P1 = "P1"
    P2 = "P2"
    P3 = "P3"
    P4 = "P4"


class TaskType(str, enum.Enum):
    QA_CHECK = "QA_CHECK"
    BUDGET_VERIFICATION = "BUDGET_VERIFICATION"
    CREATIVE_REVIEW = "CREATIVE_REVIEW"
    PERFORMANCE_ANALYSIS = "PERFORMANCE_ANALYSIS"
    MANUAL_ACTION = "MANUAL_ACTION"
    OTHER = "OTHER"


class TaskStatus(str, enum.Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    DONE = "DONE"
    CANCELLED = "CANCELLED"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    passwordHash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.USER, nullable=False)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Campaign(Base):
    __tablename__ = "campaigns"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    platform: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    externalId: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    investment: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    revenue: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    roas: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    impressions: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    clicks: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    conversions: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    spent: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    objective: Mapped[str | None] = mapped_column(String(100), nullable=True)
    budget: Mapped[float | None] = mapped_column(Float, nullable=True)
    targetAudience: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)
    geoTargeting: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)
    conversionTracking: Mapped[bool] = mapped_column(Boolean, default=False)
    adSets: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    externalId: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    price: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    conversionRate: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    sales: Mapped[list["Sale"]] = relationship("Sale", back_populates="product")


class Sale(Base):
    __tablename__ = "sales"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    externalId: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    productId: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("products.id"), nullable=True
    )
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    totalAmount: Mapped[float] = mapped_column(Float, default=0.0)
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    product: Mapped[Product | None] = relationship("Product", back_populates="sales")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    type: Mapped[RecommendationType] = mapped_column(Enum(RecommendationType), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    data: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[RecommendationStatus] = mapped_column(
        Enum(RecommendationStatus), default=RecommendationStatus.NEW, nullable=False
    )
    ownerId: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    owner: Mapped[User | None] = relationship("User")
    dueDate: Mapped[date | None] = mapped_column(Date, nullable=True)
    priority: Mapped[RecommendationPriority | None] = mapped_column(
        Enum(RecommendationPriority), nullable=True
    )
    outcomeSummary: Mapped[str | None] = mapped_column(Text, nullable=True)
    linkedTaskIds: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )


class RecommendationActivity(Base):
    __tablename__ = "recommendation_activities"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    recommendationId: Mapped[str] = mapped_column(
        String(36), ForeignKey("recommendations.id"), nullable=False, index=True
    )
    actorId: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    actor: Mapped[User | None] = relationship("User")
    fromStatus: Mapped[str | None] = mapped_column(String(50), nullable=True)
    toStatus: Mapped[str | None] = mapped_column(String(50), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    changes: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class AutomationPlaybook(Base):
    __tablename__ = "automation_playbooks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    triggerStatus: Mapped[str] = mapped_column(String(50), nullable=False)
    actions: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)
    isActive: Mapped[bool] = mapped_column(Boolean, default=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    type: Mapped[TaskType] = mapped_column(Enum(TaskType), nullable=False, default=TaskType.OTHER)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[TaskStatus] = mapped_column(
        Enum(TaskStatus), default=TaskStatus.TODO, nullable=False
    )
    ownerId: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    owner: Mapped[User | None] = relationship("User")
    dueDate: Mapped[date | None] = mapped_column(Date, nullable=True)
    slaMinutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    relatedRecommendationId: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("recommendations.id"), nullable=True
    )
    relatedRecommendation: Mapped[Recommendation | None] = relationship("Recommendation")
    metadataJson: Mapped[dict[str, Any] | None] = mapped_column("metadata", JSON, nullable=True)
    completedAt: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )


class AIAnalysis(Base):
    __tablename__ = "ai_analyses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    workspaceId: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    analysisType: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    response: Mapped[str] = mapped_column(Text, nullable=False)
    inputSnapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    tokensUsed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latencyMs: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="SUCCESS")
    errorMessage: Mapped[str | None] = mapped_column(Text, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    expiresAt: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class AIAnalysisOutcome(Base):
    __tablename__ = "ai_analysis_outcomes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    analysisId: Mapped[str] = mapped_column(
        String(36), ForeignKey("ai_analyses.id"), nullable=False, index=True
    )
    implemented: Mapped[bool] = mapped_column(Boolean, default=False)
    impactMetric: Mapped[str | None] = mapped_column(String(100), nullable=True)
    impactValue: Mapped[float | None] = mapped_column(Float, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class AIAnalysisFeedback(Base):
    __tablename__ = "ai_analysis_feedback"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    analysisId: Mapped[str] = mapped_column(
        String(36), ForeignKey("ai_analyses.id"), nullable=False, index=True
    )
    userId: Mapped[str] = mapped_column(String(36), nullable=False)
    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    helpful: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    feedbackType: Mapped[str | None] = mapped_column(String(50), nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class AIRequestLog(Base):
    __tablename__ = "ai_request_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    workspaceId: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    tokensUsed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latencyMs: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="SUCCESS")
    errorMessage: Mapped[str | None] = mapped_column(Text, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class FeatureRecord(Base):
    """Unified persistence table for scaffolded domain feature modules."""

    __tablename__ = "feature_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    featureSlug: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, default="Untitled")
    config: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    results: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    isActive: Mapped[bool] = mapped_column(Boolean, default=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )
