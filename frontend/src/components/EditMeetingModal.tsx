"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { MeetingDetail } from "@/lib/types";
import { splitList, toInputDateTime } from "@/lib/utils";
import Modal from "./Modal";
import { useToast } from "./Toast";

export default function EditMeetingModal({ meeting, onClose, onSaved }: {
  meeting: Pick<MeetingDetail, "id" | "title" | "date" | "participants" | "tags">;
  onClose: () => void; onSaved: (m: MeetingDetail) => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState(meeting.title);
  const [when, setWhen] = useState(toInputDateTime(meeting.date));
  const [people, setPeople] = useState(meeting.participants.map((p) => p.name).join(", "));
  const [tags, setTags] = useState(meeting.tags.join(", "));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!title.trim()) return setError("Title can't be empty.");
    setBusy(true);
    try {
      const m = await api.meetings.update(meeting.id, { title: title.trim(), date: when, participants: splitList(people), tags: splitList(tags) });
      toast("Meeting updated");
      onSaved(m);
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save"); }
    finally { setBusy(false); }
  }

  return (
    <Modal title="Edit meeting" onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </>}>
      <div className="field"><label htmlFor="em-title">Title</label>
        <input id="em-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
      <div className="field"><label htmlFor="em-when">Date & time</label>
        <input id="em-when" type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} /></div>
      <div className="field"><label htmlFor="em-people">Participants</label>
        <input id="em-people" className="input" value={people} onChange={(e) => setPeople(e.target.value)} />
        <small>Comma separated.</small></div>
      <div className="field"><label htmlFor="em-tags">Tags</label>
        <input id="em-tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} /></div>
      {error && <p style={{ color: "var(--danger)" }} role="alert">{error}</p>}
    </Modal>
  );
}
