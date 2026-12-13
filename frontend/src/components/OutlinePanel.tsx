"use client";
import type { Chapter } from "@/lib/types";
import { formatClock } from "@/lib/utils";

export default function OutlinePanel({ chapters, time, onSeek }: { chapters: Chapter[]; time: number; onSeek: (t: number) => void }) {
  if (!chapters.length) return <div className="empty"><h3>No outline</h3>Topics appear once a transcript is added.</div>;
  const current = [...chapters].reverse().find((c) => c.start_time <= time)?.id;
  return (
    <div>
      {chapters.map((c) => (
        <div key={c.id} className="chapter" onClick={() => onSeek(c.start_time)} role="button" tabIndex={0}
          style={c.id === current ? { background: "var(--primary-soft)" } : undefined}
          onKeyDown={(e) => e.key === "Enter" && onSeek(c.start_time)}>
          <span className="ts">{formatClock(c.start_time)}</span>
          <div><b>{c.title}</b>{c.summary && <span>{c.summary}</span>}</div>
        </div>
      ))}
    </div>
  );
}
