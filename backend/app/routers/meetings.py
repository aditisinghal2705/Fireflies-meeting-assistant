import json
from datetime import date, datetime, time
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas, serializers
from ..database import get_db
from ..services import meeting_service as svc
from ..services import summarizer
from ..services.transcript_parser import TranscriptParseError

router = APIRouter(prefix="/api/meetings", tags=["meetings"])

_LIST_OPTS = (
    selectinload(models.Meeting.action_items),
    selectinload(models.Meeting.summary),
)


def _get(db: Session, meeting_id: int) -> models.Meeting:
    m = db.get(models.Meeting, meeting_id)
    if not m:
        raise HTTPException(404, "Meeting not found")
    return m


def _csv(value: str | None) -> list[str]:
    return [v.strip() for v in (value or "").split(",") if v.strip()]


def _parse_when(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", ""))
    except ValueError:
        raise HTTPException(422, "Invalid date")


# ------------------------------------------------------------------ list / create
@router.get("", response_model=list[schemas.MeetingListOut])
def list_meetings(
    q: Optional[str] = None,
    participant_id: Optional[int] = None,
    tag: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort: str = Query("newest", pattern="^(newest|oldest|title|duration)$"),
    db: Session = Depends(get_db),
):
    stmt = select(models.Meeting).options(*_LIST_OPTS)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(
            models.Meeting.title.ilike(like),
            models.Meeting.participants.any(models.Participant.name.ilike(like)),
            models.Meeting.segments.any(models.TranscriptSegment.text.ilike(like)),
        ))
    if participant_id:
        stmt = stmt.where(models.Meeting.participants.any(models.Participant.id == participant_id))
    if tag:
        stmt = stmt.where(models.Meeting.tags.any(models.Tag.name == tag.lower()))
    if date_from:
        stmt = stmt.where(models.Meeting.date >= datetime.combine(date_from, time.min))
    if date_to:
        stmt = stmt.where(models.Meeting.date <= datetime.combine(date_to, time.max))
    order = {
        "newest": models.Meeting.date.desc(), "oldest": models.Meeting.date.asc(),
        "title": models.Meeting.title.asc(), "duration": models.Meeting.duration.desc(),
    }[sort]
    meetings = db.scalars(stmt.order_by(order)).all()
    return [serializers.meeting_list_out(m) for m in meetings]


@router.post("", response_model=schemas.MeetingDetailOut, status_code=201)
def create_meeting(body: schemas.MeetingCreate, db: Session = Depends(get_db)):
    try:
        m = svc.create_meeting(
            db, title=body.title, when=body.date, participants=body.participants, tags=body.tags,
            transcript_text=body.transcript_text, duration=body.duration, platform=body.platform,
            generate=body.generate_summary)
    except (ValueError, TranscriptParseError) as exc:
        raise HTTPException(400, str(exc))
    return serializers.meeting_detail_out(m)


@router.post("/upload", response_model=schemas.MeetingDetailOut, status_code=201)
async def upload_meeting(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    date: Optional[str] = Form(None),
    participants: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    raw = (await file.read()).decode("utf-8", errors="replace")
    if not raw.strip():
        raise HTTPException(400, "The uploaded file is empty.")
    name = title or (file.filename or "Uploaded meeting").rsplit(".", 1)[0].replace("_", " ")
    try:
        m = svc.create_meeting(db, title=name, when=_parse_when(date), participants=_csv(participants),
                               tags=_csv(tags), transcript_text=raw, filename=file.filename)
    except (ValueError, TranscriptParseError) as exc:
        raise HTTPException(400, str(exc))
    return serializers.meeting_detail_out(m)


# ------------------------------------------------------------------ read / update / delete
@router.get("/{meeting_id}", response_model=schemas.MeetingDetailOut)
def get_meeting(meeting_id: int, db: Session = Depends(get_db)):
    return serializers.meeting_detail_out(_get(db, meeting_id))


@router.patch("/{meeting_id}", response_model=schemas.MeetingDetailOut)
def update_meeting(meeting_id: int, body: schemas.MeetingUpdate, db: Session = Depends(get_db)):
    m = _get(db, meeting_id)
    data = body.model_dump(exclude_unset=True)
    if "title" in data and data["title"]:
        m.title = data["title"].strip()
    if data.get("date"):
        m.date = data["date"]
    for field in ("platform", "media_url"):
        if field in data:
            setattr(m, field, data[field])
    if data.get("participants") is not None:
        svc.set_participants(db, m, data["participants"])
    if data.get("tags") is not None:
        svc.set_tags(db, m, data["tags"])
    db.commit()
    return serializers.meeting_detail_out(m)


@router.delete("/{meeting_id}", status_code=204)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)):
    db.delete(_get(db, meeting_id))
    db.commit()
    return Response(status_code=204)


# ------------------------------------------------------------------ transcript / AI
@router.get("/{meeting_id}/transcript", response_model=list[schemas.SegmentOut])
def get_transcript(meeting_id: int, q: Optional[str] = None, db: Session = Depends(get_db)):
    m = _get(db, meeting_id)
    segs = m.segments
    if q:
        segs = [s for s in segs if q.lower() in s.text.lower() or q.lower() in s.speaker.lower()]
    return segs


@router.post("/{meeting_id}/summary/regenerate", response_model=schemas.MeetingDetailOut)
def regenerate_summary(meeting_id: int, db: Session = Depends(get_db)):
    m = _get(db, meeting_id)
    if not m.segments:
        raise HTTPException(400, "This meeting has no transcript to summarize.")
    gen, by = summarizer.generate(m.title, svc.segments_as_dicts(m), m.duration)
    svc.apply_generated(db, m, gen, by)
    db.commit()
    return serializers.meeting_detail_out(m)


@router.post("/{meeting_id}/ask")
def ask_meeting(meeting_id: int, body: schemas.AskIn, db: Session = Depends(get_db)):
    m = _get(db, meeting_id)
    res = summarizer.answer_question(m.title, svc.segments_as_dicts(m), body.question)
    res["sources"] = [{"segment_id": s["id"], "speaker": s["speaker"], "start_time": s["start"],
                       "text": s["text"]} for s in res["sources"]]
    return res


# ------------------------------------------------------------------ export
def _clock(sec: float) -> str:
    sec = int(sec)
    return f"{sec // 3600}:{sec % 3600 // 60:02d}:{sec % 60:02d}" if sec >= 3600 else f"{sec // 60}:{sec % 60:02d}"


@router.get("/{meeting_id}/export")
def export_meeting(meeting_id: int, format: str = Query("md", pattern="^(md|txt|json)$"),
                   db: Session = Depends(get_db)):
    m = _get(db, meeting_id)
    slug = "".join(c if c.isalnum() else "-" for c in m.title.lower()).strip("-")[:60] or "meeting"
    people = ", ".join(p.name for p in m.participants)
    if format == "json":
        body = json.dumps(
            {**json.loads(schemas.MeetingDetailOut.model_validate(serializers.meeting_detail_out(m)).model_dump_json()),
             "transcript": [schemas.SegmentOut.model_validate(s).model_dump() for s in m.segments]}, indent=2)
        media = "application/json"
    else:
        md = format == "md"
        h = (lambda t: f"## {t}\n") if md else (lambda t: f"{t.upper()}\n{'-' * len(t)}")
        lines = [f"# {m.title}" if md else m.title.upper(), "",
                 f"Date: {m.date:%Y-%m-%d %H:%M}  |  Duration: {m.duration // 60} min", f"Participants: {people}", ""]
        if m.summary:
            lines += [h("Overview"), m.summary.overview, "", h("Notes")]
            lines += [f"- {b}" for b in m.summary.bullets] + [""]
        if m.chapters:
            lines += [h("Outline")] + [f"- [{_clock(c.start_time)}] {c.title}" for c in m.chapters] + [""]
        if m.action_items:
            lines += [h("Action items")]
            for a in m.action_items:
                who = f" ({a.assignee.name})" if a.assignee else ""
                lines.append(f"- [{'x' if a.completed else ' '}] {a.text}{who}")
            lines.append("")
        lines += [h("Transcript")]
        for s in m.segments:
            lines.append(f"[{_clock(s.start_time)}] {'**' + s.speaker + '**' if md else s.speaker}: {s.text}")
        body = "\n".join(lines)
        media = "text/markdown" if md else "text/plain"
    return Response(body, media_type=f"{media}; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="{slug}.{format}"'})


# ------------------------------------------------------------------ comments
@router.post("/{meeting_id}/comments", response_model=schemas.CommentOut, status_code=201)
def add_comment(meeting_id: int, body: schemas.CommentCreate, db: Session = Depends(get_db)):
    m = _get(db, meeting_id)
    if body.segment_id:
        seg = db.get(models.TranscriptSegment, body.segment_id)
        if not seg or seg.meeting_id != m.id:
            raise HTTPException(400, "Segment does not belong to this meeting")
    c = models.Comment(meeting_id=m.id, segment_id=body.segment_id, author=body.author, text=body.text.strip())
    db.add(c)
    db.commit()
    return c


@router.delete("/{meeting_id}/comments/{comment_id}", status_code=204)
def delete_comment(meeting_id: int, comment_id: int, db: Session = Depends(get_db)):
    c = db.get(models.Comment, comment_id)
    if not c or c.meeting_id != meeting_id:
        raise HTTPException(404, "Comment not found")
    db.delete(c)
    db.commit()
    return Response(status_code=204)
