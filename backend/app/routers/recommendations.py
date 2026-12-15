from datetime import date, datetime, timezone
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.core import (
    Product,
    Recommendation,
    RecommendationActivity,
    RecommendationPriority,
    RecommendationStatus,
    Task,
    TaskStatus,
)

router = APIRouter(
    prefix="/api/v1",
    tags=["recommendations-workflow"],
    dependencies=[Depends(get_current_user)],
)


class AssignOwnerBody(BaseModel):
    ownerId: str
    dueDate: date | None = None


class UpdateStatusBody(BaseModel):
    status: RecommendationStatus
    userId: str
    notes: str | None = None


class SetPriorityBody(BaseModel):
    priority: RecommendationPriority


class UpdateTaskBody(BaseModel):
    status: TaskStatus | None = None
    title: str | None = None
    description: str | None = None
    ownerId: str | None = None
    dueDate: date | None = None


def _serialize_recommendation(rec: Recommendation) -> dict[str, Any]:
    return {
        "id": rec.id,
        "type": rec.type.value,
        "title": rec.title,
        "description": rec.description,
        "data": rec.data,
        "status": rec.status.value,
        "ownerId": rec.ownerId,
        "dueDate": rec.dueDate.isoformat() if rec.dueDate else None,
        "priority": rec.priority.value if rec.priority else None,
        "outcomeSummary": rec.outcomeSummary,
        "linkedTaskIds": rec.linkedTaskIds,
        "createdAt": rec.createdAt.isoformat() if rec.createdAt else None,
        "updatedAt": rec.updatedAt.isoformat() if rec.updatedAt else None,
    }


def _serialize_task(task: Task) -> dict[str, Any]:
    return {
        "id": task.id,
        "type": task.type.value,
        "title": task.title,
        "description": task.description,
        "status": task.status.value,
        "ownerId": task.ownerId,
        "dueDate": task.dueDate.isoformat() if task.dueDate else None,
        "slaMinutes": task.slaMinutes,
        "relatedRecommendationId": task.relatedRecommendationId,
        "metadata": task.metadataJson,
        "completedAt": task.completedAt.isoformat() if task.completedAt else None,
        "createdAt": task.createdAt.isoformat() if task.createdAt else None,
        "updatedAt": task.updatedAt.isoformat() if task.updatedAt else None,
    }


@router.get("/recommendations/action-items")
def get_action_items(db: Session = Depends(get_db)):
    recs = (
        db.query(Recommendation)
        .filter(Recommendation.status == RecommendationStatus.NEW)
        .order_by(Recommendation.createdAt.desc())
        .all()
    )
    return [_serialize_recommendation(r) for r in recs]


@router.post("/recommendations/{rec_id}/archive")
def archive_recommendation(rec_id: str, db: Session = Depends(get_db)):
    rec = db.query(Recommendation).filter(Recommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found")
    rec.status = RecommendationStatus.ARCHIVED
    db.commit()
    return {"success": True, "message": "Recommendation archived"}


@router.post("/recommendations/{rec_id}/assign")
def assign_owner(rec_id: str, body: AssignOwnerBody, db: Session = Depends(get_db)):
    rec = db.query(Recommendation).filter(Recommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found")

    old_status = rec.status.value
    rec.ownerId = body.ownerId
    rec.status = RecommendationStatus.IN_PROGRESS
    if body.dueDate:
        rec.dueDate = body.dueDate

    db.add(
        RecommendationActivity(
            recommendationId=rec_id,
            actorId=body.ownerId,
            fromStatus=old_status,
            toStatus=RecommendationStatus.IN_PROGRESS.value,
            notes="Assigned owner",
            changes={"ownerId": body.ownerId, "dueDate": body.dueDate.isoformat() if body.dueDate else None},
        )
    )
    db.commit()
    db.refresh(rec)
    return _serialize_recommendation(rec)


@router.put("/recommendations/{rec_id}/status")
def update_status(rec_id: str, body: UpdateStatusBody, db: Session = Depends(get_db)):
    rec = db.query(Recommendation).filter(Recommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found")

    old_status = rec.status.value
    rec.status = body.status
    db.add(
        RecommendationActivity(
            recommendationId=rec_id,
            actorId=body.userId,
            fromStatus=old_status,
            toStatus=body.status.value,
            notes=body.notes,
        )
    )
    db.commit()
    db.refresh(rec)
    return _serialize_recommendation(rec)


@router.put("/recommendations/{rec_id}/priority")
def set_priority(rec_id: str, body: SetPriorityBody, db: Session = Depends(get_db)):
    rec = db.query(Recommendation).filter(Recommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found")
    rec.priority = body.priority
    db.commit()
    db.refresh(rec)
    return _serialize_recommendation(rec)


@router.get("/recommendations/{rec_id}/activities")
def get_activities(rec_id: str, db: Session = Depends(get_db)):
    activities = (
        db.query(RecommendationActivity)
        .filter(RecommendationActivity.recommendationId == rec_id)
        .order_by(RecommendationActivity.createdAt.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "recommendationId": a.recommendationId,
            "actorId": a.actorId,
            "fromStatus": a.fromStatus,
            "toStatus": a.toStatus,
            "notes": a.notes,
            "changes": a.changes,
            "createdAt": a.createdAt.isoformat() if a.createdAt else None,
        }
        for a in activities
    ]


@router.get("/workflow/analytics")
def get_workflow_analytics(
    workspaceId: str | None = Query(None),
    db: Session = Depends(get_db),
):
    del workspaceId
    recs = db.query(Recommendation).all()
    tasks = db.query(Task).all()
    by_status = {s.value: sum(1 for r in recs if r.status == s) for s in RecommendationStatus}
    tasks_by_status = {s.value: sum(1 for t in tasks if t.status == s) for s in TaskStatus}
    return {
        "totalRecommendations": len(recs),
        "recommendationsByStatus": by_status,
        "totalTasks": len(tasks),
        "tasksByStatus": tasks_by_status,
    }


@router.get("/workflow/tasks")
def get_tasks(
    status_filter: TaskStatus | None = Query(None, alias="status"),
    ownerId: str | None = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(Task)
    if status_filter:
        query = query.filter(Task.status == status_filter)
    if ownerId:
        query = query.filter(Task.ownerId == ownerId)
    tasks = query.order_by(Task.createdAt.desc()).all()
    return [_serialize_task(t) for t in tasks]


@router.put("/workflow/tasks/{task_id}")
def update_task(task_id: str, body: UpdateTaskBody, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    if body.status is not None:
        task.status = body.status
        if body.status == TaskStatus.DONE and task.completedAt is None:
            task.completedAt = datetime.now(timezone.utc)
    if body.title is not None:
        task.title = body.title
    if body.description is not None:
        task.description = body.description
    if body.ownerId is not None:
        task.ownerId = body.ownerId
    if body.dueDate is not None:
        task.dueDate = body.dueDate

    db.commit()
    db.refresh(task)
    return _serialize_task(task)


@router.get("/opportunities/organic")
def get_organic_opportunities(db: Session = Depends(get_db)):
    products = (
        db.query(Product)
        .filter(Product.conversionRate > 5.0)
        .order_by(Product.conversionRate.desc())
        .limit(10)
        .all()
    )
    return [
        {
            "id": p.id,
            "name": p.name,
            "price": p.price,
            "conversionRate": p.conversionRate,
            "recommendation": (
                f"Product has {p.conversionRate:.1f}% organic conversion. "
                "Consider creating targeted ad campaign."
            ),
            "estimatedRoas": round(p.conversionRate * 0.65, 2),
        }
        for p in products
    ]


@router.get("/opportunities/bundles")
def get_bundle_opportunities(db: Session = Depends(get_db)):
    products = db.query(Product).limit(4).all()
    if len(products) < 2:
        return [
            {
                "product1": "Wireless Noise-Canceling Headphones",
                "product2": "USB-C Fast Charging Dock",
                "coOccurrenceRate": 0.34,
                "combinedPrice": 199.98,
                "suggestedBundlePrice": 179.98,
                "discountPercent": 10.0,
            }
        ]
    p1, p2 = products[0], products[1]
    combined = p1.price + p2.price
    suggested = round(combined * 0.9, 2)
    return [
        {
            "product1": p1.name,
            "product2": p2.name,
            "coOccurrenceRate": 0.34,
            "combinedPrice": round(combined, 2),
            "suggestedBundlePrice": suggested,
            "discountPercent": 10.0,
        }
    ]
