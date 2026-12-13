from datetime import date, datetime, timedelta

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from . import models
from .seed_data import COMMENTS, MEETINGS
from .services import meeting_service as svc
from .services.transcript_parser import parse_plain

DEFAULT_USER = "Alex Morgan"


def seed_if_empty(db: Session) -> None:
    if db.scalar(select(func.count(models.Meeting.id))):
        return
    now = datetime.utcnow().replace(minute=0, second=0, microsecond=0)
    created: list[models.Meeting] = []
    for spec in MEETINGS:
        segs = parse_plain(spec["transcript"])
        scale = spec.get("scale", 1)
        for s in segs:
            s["start"] *= scale
        for i, s in enumerate(segs):
            s["end"] = segs[i + 1]["start"] if i + 1 < len(segs) else s["start"] + 45
        when = (now - timedelta(days=spec["days_ago"])).replace(hour=spec["hour"])
        m = models.Meeting(title=spec["title"], date=when, platform=spec["platform"],
                           duration=int(segs[-1]["end"]) + 30)
        db.add(m)
        db.flush()
        svc.set_participants(db, m, spec["participants"])
        svc.set_tags(db, m, spec["tags"])
        svc.add_segments(db, m, segs)
        m.summary = models.Summary(overview=spec["overview"], bullets=spec["bullets"], generated_by="seed")
        for title, summary, idx in spec["chapters"]:
            m.chapters.append(models.Chapter(title=title, summary=summary, start_time=segs[idx]["start"]))
        for text, who, due_in, idx, done in spec["actions"]:
            m.action_items.append(models.ActionItem(
                text=text, assignee_id=svc.get_or_create_participant(db, who).id,
                due_date=date.today() + timedelta(days=due_in),
                completed=done, completed_at=when if done else None, source_segment_id=m.segments[idx].id))
        db.flush()
        created.append(m)
    for mi, si, author, text in COMMENTS:
        m = created[mi]
        db.add(models.Comment(meeting_id=m.id, segment_id=m.segments[si].id, author=author, text=text))
    db.commit()
