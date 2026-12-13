"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CommentT, Segment } from "@/lib/types";
import { escapeRegExp, formatClock } from "@/lib/utils";
import { Avatar } from "./Avatar";
import Icon from "./Icon";

function Highlight({ text, q, current }: { text: string; q: string; current: boolean }) {
  if (!q.trim()) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(q.trim())})`, "gi"));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className={current ? "current" : ""}>{p}</mark> : <span key={i}>{p}</span>))}</>;
}

export default function TranscriptPanel({ segments, time, playing, onSeek, comments, onComment }: {
  segments: Segment[]; time: number; playing: boolean; onSeek: (t: number, play?: boolean) => void;
  comments: CommentT[]; onComment: (s: Segment) => void;
}) {
  const [q, setQ] = useState("");
  const [cur, setCur] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const lastActive = useRef<number | null>(null);

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? segments.filter((s) => s.text.toLowerCase().includes(t)).map((s) => s.id) : [];
  }, [q, segments]);
  const activeId = useMemo(() => {
    let id: number | null = null;
    for (const s of segments) { if (s.start_time <= time) id = s.id; else break; }
    return id;
  }, [segments, time]);
  const commentCount = useMemo(() => {
    const m = new Map<number, number>();
    comments.forEach((c) => c.segment_id && m.set(c.segment_id, (m.get(c.segment_id) ?? 0) + 1));
    return m;
  }, [comments]);

  const scrollTo = (id: number) => {
    const el = document.getElementById(`seg-${id}`), c = body.current;
    if (el && c) c.scrollTo({ top: el.offsetTop - c.clientHeight / 3, behavior: "smooth" });
  };
  useEffect(() => { setCur(0); if (matches.length) scrollTo(matches[0]); }, [matches]);
  useEffect(() => {
    if (playing && activeId && activeId !== lastActive.current && !q.trim()) scrollTo(activeId);
    lastActive.current = activeId;
  }, [activeId, playing, q]);

  const go = (d: number) => {
    if (!matches.length) return;
    const n = (cur + d + matches.length) % matches.length;
    setCur(n); scrollTo(matches[n]);
  };

  return (
    <div className="card">
      <div className="panel-head">
        <h2>Transcript</h2>
        <div className="grow" />
        <div className="tsearch"><Icon name="search" size={14} />
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search transcript"
            aria-label="Search within transcript" onKeyDown={(e) => e.key === "Enter" && go(e.shiftKey ? -1 : 1)} /></div>
        {q.trim() && (
          <div className="match-nav">
            <span>{matches.length ? `${cur + 1}/${matches.length}` : "0 results"}</span>
            <button className="icon-btn" style={{ width: 26, height: 26 }} onClick={() => go(-1)} aria-label="Previous match"><Icon name="up" size={14} /></button>
            <button className="icon-btn" style={{ width: 26, height: 26 }} onClick={() => go(1)} aria-label="Next match"><Icon name="down" size={14} /></button>
          </div>
        )}
      </div>
      <div className="transcript-body" ref={body}>
        {segments.length === 0 && <div className="empty"><h3>No transcript yet</h3>This meeting was created without a transcript.</div>}
        {segments.map((s) => (
          <div key={s.id} id={`seg-${s.id}`} className={`seg-line ${activeId === s.id ? "active" : ""}`}
            onClick={() => onSeek(s.start_time, true)}>
            <Avatar name={s.speaker} size={30} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="who"><b>{s.speaker}</b><span className="ts">{formatClock(s.start_time)}</span>
                {commentCount.get(s.id) && <span className="cmt"><Icon name="message" size={12} />{commentCount.get(s.id)}</span>}</div>
              <p><Highlight text={s.text} q={q} current={matches[cur] === s.id} /></p>
            </div>
            <div className="seg-actions">
              <button className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Comment on this line" title="Add comment"
                onClick={(e) => { e.stopPropagation(); onComment(s); }}><Icon name="message" size={15} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
