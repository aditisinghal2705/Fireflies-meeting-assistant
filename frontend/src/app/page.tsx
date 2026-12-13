"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { MeetingListItem, Participant, Stats } from "@/lib/types";
import { dayLabel } from "@/lib/utils";
import { useShell } from "@/components/Shell";
import { useToast } from "@/components/Toast";
import MeetingRow from "@/components/MeetingRow";
import EditMeetingModal from "@/components/EditMeetingModal";
import { ConfirmModal } from "@/components/Modal";
import Icon from "@/components/Icon";

export default function MeetingsPage() {
  const { openNewMeeting } = useShell();
  const toast = useToast();
  const [meetings, setMeetings] = useState<MeetingListItem[] | null>(null);
  const [people, setPeople] = useState<Participant[]>([]);
  const [tags, setTags] = useState<{ name: string; count: number }[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [participant, setParticipant] = useState<number | "">("");
  const [tag, setTag] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [editing, setEditing] = useState<MeetingListItem | null>(null);
  const [deleting, setDeleting] = useState<MeetingListItem | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => setDebouncedQ(q), 250); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    try {
      setError("");
      setMeetings(await api.meetings.list({ q: debouncedQ, participant_id: participant, tag, date_from: from, date_to: to, sort }));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load meetings"); setMeetings([]); }
  }, [debouncedQ, participant, tag, from, to, sort]);

  const loadMeta = useCallback(() => {
    api.participants().then(setPeople).catch(() => {});
    api.tags().then(setTags).catch(() => {});
    api.stats().then(setStats).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadMeta(); }, [loadMeta]);

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.meetings.remove(deleting.id);
      toast(`Deleted “${deleting.title}”`);
      setDeleting(null);
      load(); loadMeta();
    } catch (e) { toast(e instanceof Error ? e.message : "Delete failed", "error"); }
    finally { setBusy(false); }
  }

  const filtered = !!(q || participant || tag || from || to);
  const clear = () => { setQ(""); setParticipant(""); setTag(""); setFrom(""); setTo(""); };
  const groups: { label: string; items: MeetingListItem[] }[] = [];
  if (sort === "newest" || sort === "oldest") {
    meetings?.forEach((m) => {
      const label = dayLabel(m.date);
      const last = groups[groups.length - 1];
      last && last.label === label ? last.items.push(m) : groups.push({ label, items: [m] });
    });
  } else if (meetings) groups.push({ label: sort === "title" ? "A–Z" : "Longest first", items: meetings });

  return (
    <>
      <div className="page-head">
        <div><h1>Meetings</h1><p>Every conversation, transcribed, summarized and searchable.</p></div>
        <button className="btn primary" onClick={openNewMeeting}><Icon name="plus" size={16} /> Add meeting</button>
      </div>

      {stats && (
        <div className="stats">
          <div className="card stat"><b>{stats.meetings}</b><span>Meetings</span></div>
          <div className="card stat"><b>{(stats.total_seconds / 3600).toFixed(1)} h</b><span>Recorded time</span></div>
          <div className="card stat"><b>{stats.open_actions}</b><span>Open action items</span></div>
        </div>
      )}

      <div className="filters">
        <div className="search"><Icon name="search" size={16} />
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, participant or transcript" aria-label="Search meetings" /></div>
        <select className="select" value={participant} onChange={(e) => setParticipant(e.target.value ? Number(e.target.value) : "")} aria-label="Filter by participant">
          <option value="">All participants</option>
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input type="date" className="input date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <input type="date" className="input date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort meetings">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option><option value="duration">Longest</option>
        </select>
        {filtered && <button className="btn ghost sm" onClick={clear}>Clear filters</button>}
      </div>
      {tags.length > 0 && (
        <div className="tagbar">
          <Icon name="filter" size={14} />
          {tags.map((t) => (
            <button key={t.name} className={`chip ${tag === t.name ? "active" : ""}`} onClick={() => setTag(tag === t.name ? "" : t.name)}>#{t.name} · {t.count}</button>
          ))}
        </div>
      )}

      {error && <div className="card empty"><h3>Can’t reach the API</h3>{error}. Make sure the backend is running on the URL in NEXT_PUBLIC_API_URL.</div>}
      {!meetings && !error && [0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 76, marginBottom: 8 }} />)}
      {meetings && !error && meetings.length === 0 && (
        <div className="card empty"><h3>{filtered ? "No meetings match your filters" : "No meetings yet"}</h3>
          {filtered ? <button className="btn" onClick={clear}>Clear filters</button> :
            <button className="btn primary" onClick={openNewMeeting}>Add your first meeting</button>}
        </div>
      )}
      {groups.map((g) => (
        <section key={g.label}>
          <div className="day-label">{g.label}</div>
          {g.items.map((m) => <MeetingRow key={m.id} m={m} onEdit={() => setEditing(m)} onDelete={() => setDeleting(m)} onTag={setTag} />)}
        </section>
      ))}

      {editing && <EditMeetingModal meeting={editing} onClose={() => setEditing(null)} onSaved={() => { load(); loadMeta(); }} />}
      {deleting && <ConfirmModal title="Delete meeting?" busy={busy}
        message={`“${deleting.title}” and its transcript, summary and action items will be permanently removed.`}
        onConfirm={confirmDelete} onClose={() => setDeleting(null)} />}
    </>
  );
}
