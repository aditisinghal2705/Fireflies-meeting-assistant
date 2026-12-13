"use client";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { ActionItem, CommentT, MeetingDetail, Segment } from "@/lib/types";
import { formatDateTime, formatDuration } from "@/lib/utils";
import { usePlayer } from "@/lib/usePlayer";
import { useToast } from "@/components/Toast";
import { AvatarStack } from "@/components/Avatar";
import Icon from "@/components/Icon";
import Player from "@/components/Player";
import TranscriptPanel from "@/components/TranscriptPanel";
import SummaryPanel from "@/components/SummaryPanel";
import OutlinePanel from "@/components/OutlinePanel";
import ActionItemsPanel from "@/components/ActionItemsPanel";
import CommentsPanel from "@/components/CommentsPanel";
import AskPanel from "@/components/AskPanel";
import EditMeetingModal from "@/components/EditMeetingModal";
import { ConfirmModal } from "@/components/Modal";

type Tab = "summary" | "outline" | "actions" | "comments" | "ask";

function MeetingView() {
  const { id } = useParams<{ id: string }>();
  const meetingId = Number(id);
  const router = useRouter();
  const toast = useToast();
  const search = useSearchParams();
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("summary");
  const [regen, setRegen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [target, setTarget] = useState<Segment | null>(null);
  const player = usePlayer(meeting?.duration ?? 0, meeting?.media_url);
  const didInitSeek = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([api.meetings.get(meetingId), api.meetings.transcript(meetingId)])
      .then(([m, s]) => { if (alive) { setMeeting(m); setSegments(s); } })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "Could not load meeting"));
    return () => { alive = false; };
  }, [meetingId]);

  useEffect(() => {
    const t = Number(search.get("t"));
    if (meeting && !didInitSeek.current && t > 0) { didInitSeek.current = true; player.seek(t); }
  }, [meeting, search, player]);

  const seekPlay = useCallback((t: number, play = false) => {
    player.seek(t);
    if (play) { player.setPlaying(true); player.audioRef.current?.play().catch(() => {}); }
  }, [player]);

  const patch = (p: Partial<MeetingDetail>) => setMeeting((m) => (m ? { ...m, ...p } : m));

  async function regenerate() {
    setRegen(true);
    try { setMeeting(await api.meetings.regenerate(meetingId)); toast("Summary regenerated"); }
    catch (e) { toast(e instanceof Error ? e.message : "Could not regenerate", "error"); }
    finally { setRegen(false); }
  }
  async function remove() {
    try { await api.meetings.remove(meetingId); toast("Meeting deleted"); router.push("/"); }
    catch (e) { toast(e instanceof Error ? e.message : "Delete failed", "error"); setDeleting(false); }
  }

  if (error) return <div className="card empty"><h3>Meeting not found</h3>{error}<div style={{ marginTop: 12 }}><Link className="btn" href="/">Back to meetings</Link></div></div>;
  if (!meeting) return <div className="skeleton" style={{ height: 480 }} />;

  const openActions = meeting.action_items.filter((a) => !a.completed).length;
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "summary", label: "Summary" },
    { key: "outline", label: "Outline", count: meeting.chapters.length },
    { key: "actions", label: "Action items", count: openActions },
    { key: "comments", label: "Comments", count: meeting.comments.length },
    { key: "ask", label: "Ask AI" },
  ];

  return (
    <>
      <Link href="/" className="crumb"><Icon name="back" size={16} /> Meetings</Link>
      <div className="detail-head">
        <div>
          <h1>{meeting.title}</h1>
          <div className="detail-meta">
            <span><Icon name="calendar" size={15} />{formatDateTime(meeting.date)}</span>
            <span><Icon name="clock" size={15} />{formatDuration(meeting.duration)}</span>
            {meeting.platform && <span><Icon name="video" size={15} />{meeting.platform}</span>}
            <AvatarStack names={meeting.participants.map((p) => p.name)} max={6} size={26} />
          </div>
        </div>
        <div className="detail-actions">
          <div className="menu-wrap">
            <button className="btn" onClick={() => setExportOpen(!exportOpen)}><Icon name="download" size={16} /> Export</button>
            {exportOpen && (
              <div className="menu" style={{ minWidth: 190 }} onMouseLeave={() => setExportOpen(false)}>
                {(["md", "txt", "json"] as const).map((f) => (
                  <a key={f} href={api.meetings.exportUrl(meetingId, f)} download onClick={() => { setExportOpen(false); toast(`Exporting ${f.toUpperCase()}…`, "info"); }}>
                    {f === "md" ? "Markdown (.md)" : f === "txt" ? "Plain text (.txt)" : "JSON (.json)"}
                  </a>
                ))}
              </div>
            )}
          </div>
          <button className="btn" onClick={() => setEditing(true)}><Icon name="edit" size={16} /> Edit</button>
          <button className="btn" onClick={() => setDeleting(true)} style={{ color: "var(--danger)" }}><Icon name="trash" size={16} /> Delete</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="stack">
          <Player player={player} duration={meeting.duration} chapters={meeting.chapters} seed={meeting.id}
            title={meeting.title} mediaUrl={meeting.media_url} />
          <TranscriptPanel segments={segments} time={player.time} playing={player.playing} onSeek={seekPlay}
            comments={meeting.comments} onComment={(s) => { setTarget(s); setTab("comments"); }} />
        </div>

        <div className="card">
          <div className="tabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} className={`tab ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}>
                {t.label}{t.count ? <span className="count">{t.count}</span> : null}
              </button>
            ))}
          </div>
          <div className="side-body">
            {tab === "summary" && <SummaryPanel meeting={meeting} regenerating={regen} onRegenerate={regenerate} />}
            {tab === "outline" && <OutlinePanel chapters={meeting.chapters} time={player.time} onSeek={(t) => seekPlay(t, true)} />}
            {tab === "actions" && <ActionItemsPanel meetingId={meetingId} items={meeting.action_items} participants={meeting.participants}
              onChange={(items: ActionItem[]) => patch({ action_items: items, total_actions: items.length, open_actions: items.filter((i) => !i.completed).length })}
              onSeek={(t) => seekPlay(t, true)} />}
            {tab === "comments" && <CommentsPanel meetingId={meetingId} comments={meeting.comments} segments={segments} target={target}
              clearTarget={() => setTarget(null)} onChange={(c: CommentT[]) => patch({ comments: c })} onSeek={(t) => seekPlay(t, true)} />}
            {tab === "ask" && <AskPanel meetingId={meetingId} onSeek={(t) => seekPlay(t, true)} />}
          </div>
        </div>
      </div>

      {editing && <EditMeetingModal meeting={meeting} onClose={() => setEditing(false)} onSaved={setMeeting} />}
      {deleting && <ConfirmModal title="Delete meeting?" message="This permanently removes the transcript, summary, action items and comments."
        onConfirm={remove} onClose={() => setDeleting(false)} />}
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="skeleton" style={{ height: 480 }} />}><MeetingView /></Suspense>;
}
