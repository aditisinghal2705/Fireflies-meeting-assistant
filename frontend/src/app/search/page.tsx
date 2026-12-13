"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { SearchResult } from "@/lib/types";
import { escapeRegExp, formatClock, formatDateTime } from "@/lib/utils";
import Icon from "@/components/Icon";

function Hl({ text, q }: { text: string; q: string }) {
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, "gi"));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}</>;
}

function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [input, setInput] = useState(q);
  const [res, setRes] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { setInput(q); }, [q]);
  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    setError(""); setRes(null);
    api.search(q.trim()).then(setRes).catch((e) => setError(e.message));
  }, [q]);

  return (
    <>
      <div className="page-head"><div><h1>Search</h1><p>Find anything said across all of your meetings.</p></div></div>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(input)}`); }}>
        <div className="search" style={{ maxWidth: 520 }}><Icon name="search" size={16} />
          <input className="input" autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search transcripts and meeting titles" aria-label="Search" /></div>
        <button className="btn primary" type="submit">Search</button>
      </form>
      {q.trim().length < 2 && <div className="card empty"><h3>Search every transcript</h3>Type at least two characters, e.g. “pricing” or “migration”.</div>}
      {error && <div className="card empty"><h3>Search failed</h3>{error}</div>}
      {q.trim().length >= 2 && !res && !error && <div className="skeleton" style={{ height: 160 }} />}
      {res && res.meetings.length === 0 && res.segments.length === 0 && <div className="card empty"><h3>No results for “{q}”</h3>Try a different keyword.</div>}
      {res && res.meetings.length > 0 && (
        <div className="card group"><div className="group-title">Meetings ({res.meetings.length})</div>
          {res.meetings.map((m) => <Link key={m.id} href={`/meetings/${m.id}`} className="result"><b><Hl text={m.title} q={q.trim()} /></b><br /><small>{formatDateTime(m.date)}</small></Link>)}
        </div>
      )}
      {res && res.segments.length > 0 && (
        <div className="card group"><div className="group-title">Transcript matches ({res.segments.length})</div>
          {res.segments.map((s) => (
            <Link key={s.segment_id} href={`/meetings/${s.meeting_id}?t=${Math.floor(s.start_time)}`} className="result">
              <small>{s.meeting_title} · {formatDateTime(s.meeting_date)} · <b style={{ color: "var(--primary)" }}>{formatClock(s.start_time)}</b></small>
              <div><b>{s.speaker}: </b><Hl text={s.text} q={q.trim()} /></div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function Page() { return <Suspense fallback={<div className="skeleton" style={{ height: 200 }} />}><SearchView /></Suspense>; }
