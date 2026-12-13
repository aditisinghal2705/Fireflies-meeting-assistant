"use client";
import type { MeetingDetail } from "@/lib/types";
import Icon from "./Icon";

export default function SummaryPanel({ meeting, regenerating, onRegenerate }: {
  meeting: MeetingDetail; regenerating: boolean; onRegenerate: () => void;
}) {
  const s = meeting.summary;
  const by = s?.generated_by === "llm" ? "AI (LLM)" : s?.generated_by === "heuristic" ? "auto-generated" : "sample data";
  if (!s || (!s.overview && s.bullets.length === 0)) {
    return (
      <div className="empty"><h3>No summary yet</h3>
        {meeting.platform === "Manual" ? "Details-only meetings have no transcript to summarize." : "Generate one from the transcript."}
        {meeting.platform !== "Manual" && <div style={{ marginTop: 12 }}><button className="btn primary" onClick={onRegenerate} disabled={regenerating}>Generate summary</button></div>}
      </div>
    );
  }
  return (
    <>
      <div className="section">
        <h3 className="section-title">Overview</h3>
        <p className="overview">{s.overview}</p>
      </div>
      {meeting.tags.length > 0 && (
        <div className="section"><h3 className="section-title">Keywords</h3>
          <div className="chips">{meeting.tags.map((t) => <span key={t} className="chip">#{t}</span>)}</div></div>
      )}
      <div className="section">
        <h3 className="section-title">Meeting notes</h3>
        <ul className="notes">{s.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
      </div>
      <div className="gen-note"><Icon name="sparkles" size={14} /> Summary: {by}
        <button className="btn sm ghost" onClick={onRegenerate} disabled={regenerating}>
          <Icon name="refresh" size={14} /> {regenerating ? "Regenerating…" : "Regenerate"}</button></div>
    </>
  );
}
