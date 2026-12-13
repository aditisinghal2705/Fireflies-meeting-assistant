"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { ActionItem, Participant } from "@/lib/types";
import { dueLabel, formatClock } from "@/lib/utils";
import { Avatar } from "./Avatar";
import Icon from "./Icon";
import { useToast } from "./Toast";

export default function ActionItemsPanel({ meetingId, items, participants, onChange, onSeek }: {
  meetingId: number; items: ActionItem[]; participants: Participant[];
  onChange: (items: ActionItem[]) => void; onSeek: (t: number) => void;
}) {
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState(""); const [who, setWho] = useState(""); const [due, setDue] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");

  const replace = (a: ActionItem) => onChange(items.map((i) => (i.id === a.id ? { ...i, ...a, meeting_title: i.meeting_title } : i)));
  const fail = (e: unknown) => toast(e instanceof Error ? e.message : "Something went wrong", "error");

  async function toggle(a: ActionItem) {
    replace({ ...a, completed: !a.completed });
    try { replace(await api.actions.update(a.id, { completed: !a.completed })); toast(a.completed ? "Marked as open" : "Action item completed"); }
    catch (e) { replace(a); fail(e); }
  }
  async function create() {
    if (!text.trim()) return;
    try {
      const a = await api.actions.create(meetingId, { text: text.trim(), assignee: who || null, due_date: due || null });
      onChange([...items, a]); setText(""); setWho(""); setDue(""); setAdding(false); toast("Action item added");
    } catch (e) { fail(e); }
  }
  async function saveEdit(a: ActionItem) {
    if (draft.trim() && draft.trim() !== a.text) {
      try { replace(await api.actions.update(a.id, { text: draft.trim() })); toast("Action item updated"); } catch (e) { fail(e); }
    }
    setEditing(null);
  }
  async function remove(a: ActionItem) {
    try { await api.actions.remove(a.id); onChange(items.filter((i) => i.id !== a.id)); toast("Action item deleted"); } catch (e) { fail(e); }
  }
  async function setAssignee(a: ActionItem, name: string) {
    try { replace(await api.actions.update(a.id, { assignee: name || null })); } catch (e) { fail(e); }
  }
  async function setDueDate(a: ActionItem, v: string) {
    try { replace(await api.actions.update(a.id, { due_date: v || null })); } catch (e) { fail(e); }
  }

  const done = items.filter((i) => i.completed).length;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
        <span style={{ color: "var(--muted)", flex: 1 }}>{items.length ? `${done} of ${items.length} completed` : "No action items yet"}</span>
        {!adding && <button className="btn sm" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Add</button>}
      </div>
      {items.map((a) => {
        const d = dueLabel(a.due_date);
        return (
          <div key={a.id} className={`action ${a.completed ? "done" : ""}`}>
            <button className={`check ${a.completed ? "on" : ""}`} onClick={() => toggle(a)} aria-label={a.completed ? "Mark open" : "Mark complete"} aria-pressed={a.completed}>
              {a.completed && <Icon name="check" size={13} />}
            </button>
            <div className="body">
              {editing === a.id ? (
                <input className="input" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => saveEdit(a)}
                  onKeyDown={(e) => { if (e.key === "Enter") saveEdit(a); if (e.key === "Escape") setEditing(null); }} />
              ) : <div className="text">{a.text}</div>}
              <div className="meta">
                <select className="select" style={{ width: "auto", padding: "2px 6px", fontSize: 12 }} value={a.assignee ?? ""}
                  onChange={(e) => setAssignee(a, e.target.value)} aria-label="Assignee">
                  <option value="">Unassigned</option>
                  {participants.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
                <input type="date" className="input" style={{ width: "auto", padding: "1px 6px", fontSize: 12 }} value={a.due_date ?? ""}
                  onChange={(e) => setDueDate(a, e.target.value)} aria-label="Due date" />
                {d && !a.completed && <span className={`chip ${d.overdue ? "danger" : ""}`}>{d.text}</span>}
                {a.source_start !== null && (
                  <button className="chip" onClick={() => onSeek(a.source_start!)} title="Jump to this moment">▶ {formatClock(a.source_start)}</button>
                )}
              </div>
            </div>
            <div className="tools">
              <button className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Edit" onClick={() => { setEditing(a.id); setDraft(a.text); }}><Icon name="edit" size={14} /></button>
              <button className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Delete" onClick={() => remove(a)}><Icon name="trash" size={14} /></button>
            </div>
          </div>
        );
      })}
      {adding && (
        <div className="add-form">
          <input className="input" autoFocus placeholder="What needs to be done?" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()} aria-label="Action item text" />
          <div className="row">
            <select className="select" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Assignee">
              <option value="">Unassigned</option>{participants.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
            <input type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn sm" onClick={() => setAdding(false)}>Cancel</button>
            <button className="btn sm primary" onClick={create} disabled={!text.trim()}>Add action item</button>
          </div>
        </div>
      )}
    </div>
  );
}
