"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { CommentT, Segment } from "@/lib/types";
import { formatClock } from "@/lib/utils";
import { Avatar } from "./Avatar";
import Icon from "./Icon";
import { useToast } from "./Toast";

export default function CommentsPanel({ meetingId, comments, segments, target, clearTarget, onChange, onSeek }: {
  meetingId: number; comments: CommentT[]; segments: Segment[]; target: Segment | null;
  clearTarget: () => void; onChange: (c: CommentT[]) => void; onSeek: (t: number) => void;
}) {
  const toast = useToast();
  const [text, setText] = useState("");
  const byId = new Map(segments.map((s) => [s.id, s]));

  async function post() {
    if (!text.trim()) return;
    try {
      const c = await api.comments.create(meetingId, { text: text.trim(), segment_id: target?.id ?? null });
      onChange([...comments, c]); setText(""); clearTarget(); toast("Comment added");
    } catch (e) { toast(e instanceof Error ? e.message : "Could not add comment", "error"); }
  }
  async function remove(c: CommentT) {
    try { await api.comments.remove(meetingId, c.id); onChange(comments.filter((x) => x.id !== c.id)); toast("Comment deleted"); }
    catch (e) { toast(e instanceof Error ? e.message : "Could not delete", "error"); }
  }

  return (
    <div>
      {comments.length === 0 && <p style={{ color: "var(--muted)" }}>No comments yet. Hover a transcript line and click the comment icon to start a thread.</p>}
      {comments.map((c) => {
        const seg = c.segment_id ? byId.get(c.segment_id) : null;
        return (
          <div key={c.id} className="comment">
            <Avatar name={c.author} size={28} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="head"><b>{c.author}</b><small>{new Date(c.created_at + "Z").toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></div>
              {seg && <span className="ref" onClick={() => onSeek(seg.start_time)}>{formatClock(seg.start_time)} · {seg.text}</span>}
              <div>{c.text}</div>
            </div>
            <button className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Delete comment" onClick={() => remove(c)}><Icon name="trash" size={14} /></button>
          </div>
        );
      })}
      <div className="add-form">
        {target && (
          <div className="chip active" style={{ alignSelf: "flex-start", maxWidth: "100%" }}>
            On {formatClock(target.start_time)} — {target.text.slice(0, 50)}…
            <button className="icon-btn" style={{ width: 18, height: 18 }} onClick={clearTarget} aria-label="Remove line reference"><Icon name="x" size={12} /></button>
          </div>
        )}
        <textarea className="textarea" style={{ minHeight: 60 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment…" aria-label="Comment" />
        <button className="btn sm primary" style={{ alignSelf: "flex-end" }} onClick={post} disabled={!text.trim()}>Comment</button>
      </div>
    </div>
  );
}
