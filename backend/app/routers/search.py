from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models, schemas, serializers
from ..database import get_db

router = APIRouter(prefix="/api", tags=["search"])


@router.get("/search")
def global_search(q: str = Query(min_length=2), db: Session = Depends(get_db)):
    like = f"%{q.strip()}%"
    meetings = db.scalars(
        select(models.Meeting).where(models.Meeting.title.ilike(like)).order_by(models.Meeting.date.desc()).limit(20)
    ).all()
    rows = db.execute(
        select(models.TranscriptSegment, models.Meeting)
        .join(models.Meeting, models.Meeting.id == models.TranscriptSegment.meeting_id)
        .where(models.TranscriptSegment.text.ilike(like))
        .order_by(models.Meeting.date.desc(), models.TranscriptSegment.idx).limit(60)
    ).all()
    return {
        "query": q,
        "meetings": [serializers.meeting_list_out(m) for m in meetings],
        "segments": [{
            "segment_id": s.id, "meeting_id": m.id, "meeting_title": m.title, "meeting_date": m.date,
            "speaker": s.speaker, "start_time": s.start_time, "text": s.text,
        } for s, m in rows],
    }


@router.get("/participants", response_model=list[schemas.ParticipantOut])
def list_participants(db: Session = Depends(get_db)):
    return db.scalars(select(models.Participant).order_by(models.Participant.name)).all()


@router.get("/tags")
def list_tags(db: Session = Depends(get_db)):
    rows = db.execute(
        select(models.Tag.name, func.count(models.meeting_tags.c.meeting_id))
        .join(models.meeting_tags, models.meeting_tags.c.tag_id == models.Tag.id, isouter=True)
        .group_by(models.Tag.id).order_by(func.count(models.meeting_tags.c.meeting_id).desc(), models.Tag.name)
    ).all()
    return [{"name": n, "count": c} for n, c in rows if c]


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    return {
        "meetings": db.scalar(select(func.count(models.Meeting.id))) or 0,
        "total_seconds": db.scalar(select(func.coalesce(func.sum(models.Meeting.duration), 0))) or 0,
        "open_actions": db.scalar(select(func.count(models.ActionItem.id)).where(models.ActionItem.completed.is_(False))) or 0,
    }
