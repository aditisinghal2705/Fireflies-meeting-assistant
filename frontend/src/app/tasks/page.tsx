"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ActionItem } from "@/lib/types";
import { dueLabel } from "@/lib/utils";
import { useToast } from "@/components/Toast";
import Icon from "@/components/Icon";

export default function TasksPage() {
  const toast = useToast();
  const [items, setItems] = useState<ActionItem[] | null>(null);
  const [status, setStatus] = useState<"open" | "done" | "all">("open");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.actions.list({ status }).then(setItems).catch((e) => { setError(e.message); setItems([]); });
  }, [status]);
  useEffect(load, [load]);

  async function toggle(a: ActionItem) {
    try { await api.actions.update(a.id, { completed: !a.completed }); toast(a.completed ? "Marked as open" : "Action item completed"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Update failed", "error"); }
  }

  const groups = new Map<number, { title: string; items: ActionItem[] }>();
  items?.forEach((a) => {
    const g = groups.get(a.meeting_id) ?? { title: a.meeting_title ?? "Meeting", items: [] };
    g.items.push(a); groups.set(a.meeting_id, g);
  });

  return (
    <>
      <div className="page-head"><div><h1>Tasks</h1><p>Action items from all of your meetings.</p></div>
        <div className="seg" style={{ marginBottom: 0 }}>
          {(["open", "done", "all"] as const).map((s) => (
            <button key={s} className={status === s ? "active" : ""} onClick={() => setStatus(s)}>{s === "open" ? "Open" : s === "done" ? "Completed" : "All"}</button>
          ))}
        </div></div>
      {error && <div className="card empty"><h3>Can’t reach the API</h3>{error}</div>}
      {!items && <div className="skeleton" style={{ height: 200 }} />}
      {items && !error && items.length === 0 && <div className="card empty"><h3>{status === "open" ? "You’re all caught up" : "Nothing here"}</h3>No {status === "all" ? "" : status} action items.</div>}
      {[...groups.entries()].map(([mid, g]) => (
        <div key={mid} className="card group">
          <div className="group-title"><Link href={`/meetings/${mid}`}>{g.title}</Link><span style={{ color: "var(--muted)", fontWeight: 400 }}>{g.items.length}</span></div>
          {g.items.map((a) => {
            const d = dueLabel(a.due_date);
            return (
              <div key={a.id} className={`action ${a.completed ? "done" : ""}`}>
                <button className={`check ${a.completed ? "on" : ""}`} onClick={() => toggle(a)} aria-pressed={a.completed} aria-label={a.completed ? "Mark open" : "Mark complete"}>
                  {a.completed && <Icon name="check" size={13} />}</button>
                <div className="body"><div className="text">{a.text}</div>
                  <div className="meta">{a.assignee && <span className="chip">{a.assignee}</span>}{d && !a.completed && <span className={`chip ${d.overdue ? "danger" : ""}`}>{d.text}</span>}</div></div>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
