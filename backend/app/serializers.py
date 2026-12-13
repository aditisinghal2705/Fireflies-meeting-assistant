"""ORM -> response dict helpers (keep routers thin)."""
from . import models


def action_out(a: models.ActionItem, with_meeting: bool = False) -> dict:
    return {
        "id": a.id,
        "meeting_id": a.meeting_id,
        "meeting_title": a.meeting.title if with_meeting else None,
        "text": a.text,
        "assignee": a.assignee.name if a.assignee else None,
        "due_date": a.due_date,
        "completed": a.completed,
        "source_segment_id": a.source_segment_id,
        "source_start": a.source_segment.start_time if a.source_segment else None,
    }


def meeting_list_out(m: models.Meeting) -> dict:
    return {
        "id": m.id, "title": m.title, "date": m.date, "duration": m.duration, "platform": m.platform,
        "participants": m.participants, "tags": [t.name for t in m.tags],
        "overview": m.summary.overview if m.summary else None,
        "total_actions": len(m.action_items),
        "open_actions": sum(1 for a in m.action_items if not a.completed),
    }


def meeting_detail_out(m: models.Meeting) -> dict:
    d = meeting_list_out(m)
    d.update(
        media_url=m.media_url,
        summary=m.summary,
        chapters=m.chapters,
        action_items=[action_out(a) for a in m.action_items],
        comments=m.comments,
    )
    return d
