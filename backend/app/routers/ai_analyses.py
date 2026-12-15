from datetime import datetime
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.core import AIAnalysis, AIAnalysisFeedback, AIAnalysisOutcome

router = APIRouter(
    prefix="/api/v1/ai-analyses",
    tags=["ai-analyses"],
    dependencies=[Depends(get_current_user)],
)


class SearchAnalysesRequest(BaseModel):
    query: str | None = None
    analysisType: str | None = None
    startDate: datetime | None = None
    endDate: datetime | None = None
    limit: int = 50
    offset: int = 0


class SubmitFeedbackRequest(BaseModel):
    rating: int | None = None
    helpful: bool | None = None
    comment: str | None = None
    feedbackType: str | None = None


def _serialize_analysis(item: AIAnalysis) -> dict[str, Any]:
    return {
        "id": item.id,
        "workspaceId": item.workspaceId,
        "analysisType": item.analysisType,
        "provider": item.provider,
        "model": item.model,
        "prompt": item.prompt,
        "response": item.response,
        "inputSnapshot": item.inputSnapshot,
        "tokensUsed": item.tokensUsed,
        "latencyMs": item.latencyMs,
        "status": item.status,
        "errorMessage": item.errorMessage,
        "createdAt": item.createdAt.isoformat() if item.createdAt else None,
        "expiresAt": item.expiresAt.isoformat() if item.expiresAt else None,
    }


@router.get("")
def list_analyses(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    workspace_id = current_user["userId"]
    items = (
        db.query(AIAnalysis)
        .filter(AIAnalysis.workspaceId == workspace_id)
        .order_by(AIAnalysis.createdAt.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [_serialize_analysis(item) for item in items]


@router.get("/{analysis_id}")
def get_analysis(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(AIAnalysis)
        .filter(
            AIAnalysis.id == analysis_id,
            AIAnalysis.workspaceId == current_user["userId"],
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return _serialize_analysis(item)


@router.post("/search")
def search_analyses(
    body: SearchAnalysesRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(AIAnalysis).filter(AIAnalysis.workspaceId == current_user["userId"])
    if body.analysisType:
        query = query.filter(AIAnalysis.analysisType == body.analysisType)
    if body.startDate:
        query = query.filter(AIAnalysis.createdAt >= body.startDate)
    if body.endDate:
        query = query.filter(AIAnalysis.createdAt <= body.endDate)
    if body.query:
        like_term = f"%{body.query}%"
        query = query.filter(
            (AIAnalysis.prompt.ilike(like_term)) | (AIAnalysis.response.ilike(like_term))
        )

    items = (
        query.order_by(AIAnalysis.createdAt.desc())
        .offset(body.offset)
        .limit(body.limit)
        .all()
    )
    return [_serialize_analysis(item) for item in items]


@router.get("/{analysis_id}/outcome")
def get_outcome(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analysis = (
        db.query(AIAnalysis)
        .filter(
            AIAnalysis.id == analysis_id,
            AIAnalysis.workspaceId == current_user["userId"],
        )
        .first()
    )
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")

    outcomes = (
        db.query(AIAnalysisOutcome)
        .filter(AIAnalysisOutcome.analysisId == analysis_id)
        .all()
    )
    return [
        {
            "id": o.id,
            "analysisId": o.analysisId,
            "implemented": o.implemented,
            "impactMetric": o.impactMetric,
            "impactValue": o.impactValue,
            "notes": o.notes,
            "createdAt": o.createdAt.isoformat() if o.createdAt else None,
        }
        for o in outcomes
    ]


@router.post("/{analysis_id}/feedback")
def submit_feedback(
    analysis_id: str,
    body: SubmitFeedbackRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    feedback = AIAnalysisFeedback(
        analysisId=analysis_id,
        userId=current_user["userId"],
        rating=body.rating,
        helpful=body.helpful,
        comment=body.comment,
        feedbackType=body.feedbackType,
    )
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return {
        "id": feedback.id,
        "analysisId": feedback.analysisId,
        "userId": feedback.userId,
        "rating": feedback.rating,
        "helpful": feedback.helpful,
        "comment": feedback.comment,
        "feedbackType": feedback.feedbackType,
        "createdAt": feedback.createdAt.isoformat() if feedback.createdAt else None,
    }
