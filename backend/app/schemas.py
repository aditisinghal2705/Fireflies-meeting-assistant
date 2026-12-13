from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ParticipantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: Optional[str] = None


class SegmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    idx: int
    speaker: str
    start_time: float
    end_time: float
    text: str


class ChapterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    summary: Optional[str] = ""
    start_time: float


class SummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    overview: str
    bullets: list[str]
    generated_by: Optional[str] = None


class ActionItemOut(BaseModel):
    id: int
    meeting_id: int
    meeting_title: Optional[str] = None
    text: str
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    completed: bool
    source_segment_id: Optional[int] = None
    source_start: Optional[float] = None


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    segment_id: Optional[int] = None
    author: str
    text: str
    created_at: datetime


class MeetingListOut(BaseModel):
    id: int
    title: str
    date: datetime
    duration: int
    platform: Optional[str] = None
    participants: list[ParticipantOut]
    tags: list[str]
    overview: Optional[str] = None
    total_actions: int
    open_actions: int


class MeetingDetailOut(MeetingListOut):
    media_url: Optional[str] = None
    summary: Optional[SummaryOut] = None
    chapters: list[ChapterOut]
    action_items: list[ActionItemOut]
    comments: list[CommentOut]


# ---------- inputs ----------
class MeetingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    date: Optional[datetime] = None
    participants: list[str] = []
    tags: list[str] = []
    platform: Optional[str] = None
    duration: Optional[int] = Field(default=None, ge=0)
    transcript_text: Optional[str] = None
    generate_summary: bool = True


class MeetingUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    date: Optional[datetime] = None
    participants: Optional[list[str]] = None
    tags: Optional[list[str]] = None
    platform: Optional[str] = None
    media_url: Optional[str] = None


class ActionItemCreate(BaseModel):
    text: str = Field(min_length=1)
    assignee: Optional[str] = None
    due_date: Optional[date] = None


class ActionItemUpdate(BaseModel):
    text: Optional[str] = Field(default=None, min_length=1)
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    completed: Optional[bool] = None


class CommentCreate(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    segment_id: Optional[int] = None
    author: str = "Alex Morgan"


class AskIn(BaseModel):
    question: str = Field(min_length=2, max_length=500)
