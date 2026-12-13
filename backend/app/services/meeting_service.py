"""Business logic shared by routers and the seeder."""
import math
from datetime import date, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models
from . import summarizer
from .transcript_parser import parse_transcript


def get_or_create_participant(db: Session, name: str) -> models.Participant:
    name = " ".join(name.split())
    p = db.scalar(select(models.Participant).where(func.lower(models.Participant.name) == name.lower()))
    if not p:
        p = models.Participant(name=name)
        db.add(p)
        db.flush()
    return p


def get_or_create_tag(db: Session, name: str) -> models.Tag:
    name = name.strip().lstrip("#").lower()
    t = db.scalar(select(models.Tag).where(models.Tag.name == name))
    if not t:
        t = models.Tag(name=name)
        db.add(t)
        db.flush()
    return t


def _clean(names: list[str] | None) -> list[str]:
    seen, out = set(), []
    for n in names or []:
        n = " ".join(n.split())
        if n and n.lower() not in seen:
            seen.add(n.lower())
            out.append(n)
    return out


def set_participants(db: Session, meeting: models.Meeting, names: list[str]) -> None:
    meeting.participants = [get_or_create_participant(db, n) for n in _clean(names)]


def set_tags(db: Session, meeting: models.Meeting, names: list[str]) -> None:
    meeting.tags = [get_or_create_tag(db, n) for n in _clean(names)]


def add_segments(db: Session, meeting: models.Meeting, segs: list[dict]) -> None:
    known = {p.name.lower(): p for p in meeting.participants}
    for s in segs:  # everyone who spoke is a participant
        if s["speaker"].lower() not in known:
            p = get_or_create_participant(db, s["speaker"])
            meeting.participants.append(p)
            known[p.name.lower()] = p
    for i, s in enumerate(segs):
        p = known.get(s["speaker"].lower())
        meeting.segments.append(models.TranscriptSegment(
            idx=i, speaker=s["speaker"], participant_id=p.id if p else None,
            start_time=s["start"], end_time=s["end"], text=s["text"]))
    if segs and not meeting.duration:
        meeting.duration = int(math.ceil(segs[-1]["end"]))
    db.flush()


def _parse_due(value) -> date | None:
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value)[:10])
    except (TypeError, ValueError):
        return None


def apply_generated(db: Session, meeting: models.Meeting, gen: dict, generated_by: str) -> None:
    """Replace summary + chapters; append (non-duplicate) suggested action items."""
    if meeting.summary:
        meeting.summary.overview = gen["overview"]
        meeting.summary.bullets = gen["bullets"]
        meeting.summary.generated_by = generated_by
    else:
        meeting.summary = models.Summary(overview=gen["overview"], bullets=gen["bullets"], generated_by=generated_by)
    meeting.chapters.clear()
    for c in gen["chapters"]:
        meeting.chapters.append(models.Chapter(title=c["title"], summary=c.get("summary", ""), start_time=c["start"]))
    existing = {" ".join(a.text.lower().split()) for a in meeting.action_items}
    for a in gen["action_items"]:
        if " ".join(a["text"].lower().split()) in existing:
            continue
        seg_idx = a.get("segment_idx")
        seg = meeting.segments[seg_idx] if seg_idx is not None and seg_idx < len(meeting.segments) else None
        assignee = get_or_create_participant(db, a["assignee"]) if a.get("assignee") else None
        meeting.action_items.append(models.ActionItem(
            text=a["text"], assignee_id=assignee.id if assignee else None,
            due_date=_parse_due(a.get("due")), source_segment_id=seg.id if seg else None))
    if not meeting.tags and gen.get("keywords"):
        set_tags(db, meeting, gen["keywords"][:4])
    db.flush()


def segments_as_dicts(meeting: models.Meeting) -> list[dict]:
    return [{"id": s.id, "idx": s.idx, "speaker": s.speaker, "start": s.start_time, "end": s.end_time,
             "text": s.text} for s in meeting.segments]


def create_meeting(db: Session, *, title: str, when: datetime | None, participants: list[str],
                   tags: list[str], transcript_text: str | None, filename: str | None = None,
                   duration: int | None = None, platform: str | None = None,
                   generate: bool = True) -> models.Meeting:
    segs = parse_transcript(transcript_text, filename) if transcript_text else []
    if transcript_text and not segs:
        raise ValueError("The transcript was empty or could not be parsed.")
    m = models.Meeting(title=title.strip(), date=when or datetime.utcnow(), duration=duration or 0,
                       platform=platform or ("Upload" if segs else "Manual"))
    db.add(m)
    db.flush()
    set_participants(db, m, participants)
    set_tags(db, m, tags)
    if segs:
        add_segments(db, m, segs)
        if generate:
            gen, by = summarizer.generate(m.title, segs, m.duration)
            apply_generated(db, m, gen, by)
    db.commit()
    return m
