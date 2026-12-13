"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { splitList } from "@/lib/utils";
import Modal from "./Modal";
import { useToast } from "./Toast";
import Icon from "./Icon";

type Mode = "paste" | "upload" | "details";

export default function NewMeetingModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("paste");
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("");
  const [people, setPeople] = useState("");
  const [tags, setTags] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (mode !== "upload" && !title.trim()) return setError("Give the meeting a title.");
    if (mode === "paste" && !text.trim()) return setError("Paste a transcript or switch to “Details only”.");
    if (mode === "upload" && !file) return setError("Choose a .txt, .vtt or .json transcript file.");
    setBusy(true);
    try {
      let created;
      if (mode === "upload" && file) {
        const fd = new FormData();
        fd.append("file", file);
        if (title.trim()) fd.append("title", title.trim());
        if (when) fd.append("date", when);
        fd.append("participants", people);
        fd.append("tags", tags);
        created = await api.meetings.upload(fd);
      } else {
        created = await api.meetings.create({
          title: title.trim(), date: when || null, participants: splitList(people), tags: splitList(tags),
          transcript_text: mode === "paste" ? text : null, platform: mode === "paste" ? "Pasted" : "Manual",
        });
      }
      toast(`Meeting “${created.title}” created`);
      onClose();
      router.push(`/meetings/${created.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally { setBusy(false); }
  }

  return (
    <Modal title="Add a meeting" onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" onClick={submit} disabled={busy}>{busy ? "Creating…" : "Create meeting"}</button>
    </>}>
      <div className="seg" role="tablist">
        {([["paste", "Paste transcript"], ["upload", "Upload file"], ["details", "Details only"]] as [Mode, string][]).map(([m, l]) => (
          <button key={m} className={mode === m ? "active" : ""} onClick={() => setMode(m)}>{l}</button>
        ))}
      </div>
      <div className="field">
        <label htmlFor="nm-title">Title{mode === "upload" && " (optional)"}</label>
        <input id="nm-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekly product sync" autoFocus />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="nm-when">Date & time</label>
          <input id="nm-when" type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="nm-tags">Tags</label>
          <input id="nm-tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="planning, product" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="nm-people">Participants</label>
        <input id="nm-people" className="input" value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Comma separated, e.g. Sarah Chen, Marcus Lee" />
        {mode !== "details" && <small>Speakers found in the transcript are added automatically.</small>}
      </div>
      {mode === "paste" && (
        <div className="field">
          <label htmlFor="nm-text">Transcript</label>
          <textarea id="nm-text" className="textarea" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"[00:05] Sarah Chen: Welcome everyone…\n[00:21] Marcus Lee: Thanks, let's get started."} />
          <small>Supported line formats: “[mm:ss] Speaker: text”, “Speaker (mm:ss): text” or “Speaker: text”.</small>
        </div>
      )}
      {mode === "upload" && (
        <div className="field">
          <div className="dropzone" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={22} />
            <b>{file ? file.name : "Choose a transcript file"}</b>
            .txt, .vtt or .json
          </div>
          <input ref={fileRef} type="file" accept=".txt,.vtt,.json" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
      )}
      {mode !== "details" && <small style={{ color: "var(--muted)" }}>A summary, outline and action items are generated automatically.</small>}
      {error && <p style={{ color: "var(--danger)", margin: "10px 0 0" }} role="alert">{error}</p>}
    </Modal>
  );
}
