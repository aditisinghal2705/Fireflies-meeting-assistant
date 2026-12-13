from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from .. import models, schemas, serializers
from ..database import get_db
from ..services.meeting_service import get_or_create_participant
from datetime import datetime

router = APIRouter(prefix="/api", tags=["action-items"])


def _get(db: Session, item_id: int) -> models.ActionItem:
    a = db.get(models.ActionItem, item_id)
    if not a:
        raise HTTPException(404, "Action item not found")
    return a


@router.get("/action-items", response_model=list[schemas.ActionItemOut])
def list_action_items(
    status: str = Query("all", pattern="^(all|open|done)$"),
    meeting_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    stmt = select(models.ActionItem).options(
        joinedload(models.ActionItem.meeting), joinedload(models.ActionItem.assignee),
        joinedload(models.ActionItem.source_segment))
    if status != "all":
        stmt = stmt.where(models.ActionItem.completed == (status == "done"))
    if meeting_id:
        stmt = stmt.where(models.ActionItem.meeting_id == meeting_id)
    items = db.scalars(stmt.order_by(models.ActionItem.completed, models.ActionItem.due_date.is_(None),
                                     models.ActionItem.due_date, models.ActionItem.id)).unique().all()
    return [serializers.action_out(a, with_meeting=True) for a in items]


@router.post("/meetings/{meeting_id}/action-items", response_model=schemas.ActionItemOut, status_code=201)
def create_action_item(meeting_id: int, body: schemas.ActionItemCreate, db: Session = Depends(get_db)):
    if not db.get(models.Meeting, meeting_id):
        raise HTTPException(404, "Meeting not found")
    assignee = get_or_create_participant(db, body.assignee) if body.assignee and body.assignee.strip() else None
    a = models.ActionItem(meeting_id=meeting_id, text=body.text.strip(), due_date=body.due_date,
                          assignee_id=assignee.id if assignee else None)
    db.add(a)
    db.commit()
    return serializers.action_out(a)


@router.patch("/action-items/{item_id}", response_model=schemas.ActionItemOut)
def update_action_item(item_id: int, body: schemas.ActionItemUpdate, db: Session = Depends(get_db)):
    a = _get(db, item_id)
    data = body.model_dump(exclude_unset=True)
    if "text" in data and data["text"]:
        a.text = data["text"].strip()
    if "assignee" in data:
        name = (data["assignee"] or "").strip()
        a.assignee_id = get_or_create_participant(db, name).id if name else None
    if "due_date" in data:
        a.due_date = data["due_date"]
    if "completed" in data and data["completed"] is not None:
        a.completed = data["completed"]
        a.completed_at = datetime.utcnow() if a.completed else None
    db.commit()
    db.refresh(a)
    return serializers.action_out(a)


@router.delete("/action-items/{item_id}", status_code=204)
def delete_action_item(item_id: int, db: Session = Depends(get_db)):
    db.delete(_get(db, item_id))
    db.commit()
    return Response(status_code=204)
