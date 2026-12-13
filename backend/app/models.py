"""Database schema.

participants ─┐                        ┌─ tags
              ├─< meeting_participants >─ meetings ─< meeting_tags >─┘
              │                          │
              │                          ├─1:N─ transcript_segments
              │                          ├─1:1─ summaries
              │                          ├─1:N─ chapters
              │                          ├─1:N─ action_items  (assignee -> participants, source -> segment)
              │                          └─1:N─ comments      (optional segment)
"""
from datetime import date, datetime

from sqlalchemy import (JSON, Boolean, Column, Date, DateTime, Float, ForeignKey,
                        Index, Integer, String, Table, Text)
from sqlalchemy.orm import relationship

from .database import Base

meeting_participants = Table(
    "meeting_participants",
    Base.metadata,
    Column("meeting_id", ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True),
    Column("participant_id", ForeignKey("participants.id", ondelete="CASCADE"), primary_key=True),
)

meeting_tags = Table(
    "meeting_tags",
    Base.metadata,
    Column("meeting_id", ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)


class Participant(Base):
    __tablename__ = "participants"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False, unique=True, index=True)
    email = Column(String(200))


class Tag(Base):
    __tablename__ = "tags"
    id = Column(Integer, primary_key=True)
    name = Column(String(60), nullable=False, unique=True, index=True)


class Meeting(Base):
    __tablename__ = "meetings"
    id = Column(Integer, primary_key=True)
    title = Column(String(255), nullable=False, index=True)
    date = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    duration = Column(Integer, nullable=False, default=0)  # seconds
    platform = Column(String(60))  # Zoom / Google Meet / Upload ...
    media_url = Column(String(500))  # optional audio/video file
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    participants = relationship(
        "Participant", secondary=meeting_participants, lazy="selectin",
        order_by="Participant.name",
    )
    tags = relationship("Tag", secondary=meeting_tags, lazy="selectin", order_by="Tag.name")
    segments = relationship(
        "TranscriptSegment", back_populates="meeting", cascade="all, delete-orphan",
        order_by="TranscriptSegment.idx",
    )
    summary = relationship(
        "Summary", back_populates="meeting", uselist=False, cascade="all, delete-orphan"
    )
    chapters = relationship(
        "Chapter", back_populates="meeting", cascade="all, delete-orphan",
        order_by="Chapter.start_time",
    )
    action_items = relationship(
        "ActionItem", back_populates="meeting", cascade="all, delete-orphan",
        order_by="ActionItem.id",
    )
    comments = relationship(
        "Comment", back_populates="meeting", cascade="all, delete-orphan",
        order_by="Comment.created_at",
    )


class TranscriptSegment(Base):
    __tablename__ = "transcript_segments"
    id = Column(Integer, primary_key=True)
    meeting_id = Column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False)
    idx = Column(Integer, nullable=False)  # order inside the meeting
    speaker = Column(String(120), nullable=False)
    participant_id = Column(ForeignKey("participants.id", ondelete="SET NULL"))
    start_time = Column(Float, nullable=False)  # seconds
    end_time = Column(Float, nullable=False)
    text = Column(Text, nullable=False)

    meeting = relationship("Meeting", back_populates="segments")
    __table_args__ = (Index("ix_segments_meeting_idx", "meeting_id", "idx"),)


class Summary(Base):
    __tablename__ = "summaries"
    id = Column(Integer, primary_key=True)
    meeting_id = Column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, unique=True)
    overview = Column(Text, nullable=False, default="")
    bullets = Column(JSON, nullable=False, default=list)  # list[str] "notes"
    generated_by = Column(String(30), default="seed")  # seed | heuristic | llm
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    meeting = relationship("Meeting", back_populates="summary")


class Chapter(Base):
    __tablename__ = "chapters"
    id = Column(Integer, primary_key=True)
    meeting_id = Column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    summary = Column(Text, default="")
    start_time = Column(Float, nullable=False)

    meeting = relationship("Meeting", back_populates="chapters")


class ActionItem(Base):
    __tablename__ = "action_items"
    id = Column(Integer, primary_key=True)
    meeting_id = Column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    assignee_id = Column(ForeignKey("participants.id", ondelete="SET NULL"))
    due_date = Column(Date)
    completed = Column(Boolean, nullable=False, default=False, index=True)
    completed_at = Column(DateTime)
    source_segment_id = Column(ForeignKey("transcript_segments.id", ondelete="SET NULL"))
    created_at = Column(DateTime, default=datetime.utcnow)

    meeting = relationship("Meeting", back_populates="action_items")
    assignee = relationship("Participant")
    source_segment = relationship("TranscriptSegment")


class Comment(Base):
    __tablename__ = "comments"
    id = Column(Integer, primary_key=True)
    meeting_id = Column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    segment_id = Column(ForeignKey("transcript_segments.id", ondelete="SET NULL"))
    author = Column(String(120), nullable=False, default="Alex Morgan")
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    meeting = relationship("Meeting", back_populates="comments")
    segment = relationship("TranscriptSegment")
