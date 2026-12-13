"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { AskResult } from "@/lib/types";
import { formatClock } from "@/lib/utils";
import Icon from "./Icon";

interface Msg { role: "user" | "ai"; text: string; res?: AskResult }
const SUGGESTED = ["What decisions were made?", "What are the next steps?", "Were there any risks or blockers?"];

export default function AskPanel({ meetingId, onSeek }: { meetingId: number; onSeek: (t: number) => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    if (question.trim().length < 2 || busy) return;
    setMsgs((m) => [...m, { role: "user", text: question }]); setQ(""); setBusy(true);
    try {
      const res = await api.meetings.ask(meetingId, question);
      setMsgs((m) => [...m, { role: "ai", text: res.answer, res }]);
    } catch (e) { setMsgs((m) => [...m, { role: "ai", text: e instanceof Error ? e.message : "Something went wrong." }]); }
    finally { setBusy(false); }
  }

  return (
    <div>
      {msgs.length === 0 && (
        <>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>Ask a question about this meeting. Answers link back to the exact moment in the transcript.</p>
          <div className="suggest">{SUGGESTED.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}</div>
        </>
      )}
      <div className="chat">
        {msgs.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text}
            {m.res?.sources.map((s) => (
              <button key={s.segment_id} className="source" onClick={() => onSeek(s.start_time)}>
                <span className="ts">{formatClock(s.start_time)}</span><b>{s.speaker}:</b> {s.text}
              </button>
            ))}
          </div>
        ))}
        {busy && <div className="bubble ai"><span className="spinner" /></div>}
      </div>
      <form className="add-form" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about this meeting…" aria-label="Question" />
          <button className="btn primary" type="submit" disabled={busy || q.trim().length < 2} aria-label="Send"><Icon name="send" size={16} /></button>
        </div>
      </form>
    </div>
  );
}
