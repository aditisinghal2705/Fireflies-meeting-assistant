"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MeetingListItem } from "@/lib/types";
import { formatDuration, formatTime } from "@/lib/utils";
import { AvatarStack } from "./Avatar";
import Icon from "./Icon";

export default function MeetingRow({ m, onEdit, onDelete, onTag }: {
  m: MeetingListItem; onEdit: () => void; onDelete: () => void; onTag: (t: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="card meeting-row">
      <div className="meeting-ico"><Icon name="video" /></div>
      <Link href={`/meetings/${m.id}`} className="meeting-main">
        <div className="meeting-title">{m.title}</div>
        <div className="meeting-meta">
          <span><Icon name="clock" size={14} />{formatTime(m.date)} · {formatDuration(m.duration)}</span>
          {m.platform && <span>{m.platform}</span>}
          {m.total_actions > 0 && (
            <span className={`chip ${m.open_actions ? "amber" : "green"}`}>
              {m.open_actions ? `${m.open_actions} open task${m.open_actions > 1 ? "s" : ""}` : "All tasks done"}
            </span>
          )}
        </div>
        {m.overview && <div className="meeting-overview">{m.overview}</div>}
      </Link>
      <div className="meeting-side">
        <div className="meeting-tags">
          {m.tags.slice(0, 2).map((t) => <button key={t} className="chip" onClick={() => onTag(t)}>#{t}</button>)}
        </div>
        <AvatarStack names={m.participants.map((p) => p.name)} />
        <div className="menu-wrap" ref={ref}>
          <button className="icon-btn" aria-label={`Actions for ${m.title}`} onClick={() => setOpen(!open)}><Icon name="more" /></button>
          {open && (
            <div className="menu" style={{ minWidth: 160 }}>
              <button onClick={() => { setOpen(false); onEdit(); }}><Icon name="edit" size={16} /> Edit details</button>
              <button className="danger" onClick={() => { setOpen(false); onDelete(); }}><Icon name="trash" size={16} /> Delete</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
