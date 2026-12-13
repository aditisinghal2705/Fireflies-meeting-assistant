import type { ActionItem, AskResult, CommentT, MeetingDetail, MeetingListItem, Participant, SearchResult, Segment, Stats } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(API_URL + path, {
    cache: "no-store",
    ...init,
    headers: { ...(init.body && !isForm ? { "Content-Type": "application/json" } : {}), ...init.headers },
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      detail = typeof j.detail === "string" ? j.detail : j.detail?.[0]?.msg ?? detail;
    } catch { /* ignore */ }
    throw new Error(detail || "Request failed");
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });
const qs = (p: Record<string, string | number | undefined | null>) => {
  const u = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && u.set(k, String(v)));
  const s = u.toString();
  return s ? `?${s}` : "";
};

export interface MeetingInput {
  title: string; date?: string | null; participants?: string[]; tags?: string[];
  transcript_text?: string | null; platform?: string | null;
}

export const api = {
  meetings: {
    list: (p: { q?: string; participant_id?: number | ""; tag?: string; date_from?: string; date_to?: string; sort?: string }) =>
      req<MeetingListItem[]>(`/api/meetings${qs(p)}`),
    get: (id: number) => req<MeetingDetail>(`/api/meetings/${id}`),
    create: (b: MeetingInput) => req<MeetingDetail>("/api/meetings", json("POST", b)),
    upload: (fd: FormData) => req<MeetingDetail>("/api/meetings/upload", { method: "POST", body: fd }),
    update: (id: number, b: Partial<MeetingInput>) => req<MeetingDetail>(`/api/meetings/${id}`, json("PATCH", b)),
    remove: (id: number) => req<void>(`/api/meetings/${id}`, { method: "DELETE" }),
    transcript: (id: number) => req<Segment[]>(`/api/meetings/${id}/transcript`),
    regenerate: (id: number) => req<MeetingDetail>(`/api/meetings/${id}/summary/regenerate`, { method: "POST" }),
    ask: (id: number, question: string) => req<AskResult>(`/api/meetings/${id}/ask`, json("POST", { question })),
    exportUrl: (id: number, format: "md" | "txt" | "json") => `${API_URL}/api/meetings/${id}/export?format=${format}`,
  },
  actions: {
    list: (p: { status?: string }) => req<ActionItem[]>(`/api/action-items${qs(p)}`),
    create: (meetingId: number, b: { text: string; assignee?: string | null; due_date?: string | null }) =>
      req<ActionItem>(`/api/meetings/${meetingId}/action-items`, json("POST", b)),
    update: (id: number, b: Partial<{ text: string; assignee: string | null; due_date: string | null; completed: boolean }>) =>
      req<ActionItem>(`/api/action-items/${id}`, json("PATCH", b)),
    remove: (id: number) => req<void>(`/api/action-items/${id}`, { method: "DELETE" }),
  },
  comments: {
    create: (meetingId: number, b: { text: string; segment_id?: number | null }) =>
      req<CommentT>(`/api/meetings/${meetingId}/comments`, json("POST", b)),
    remove: (meetingId: number, id: number) => req<void>(`/api/meetings/${meetingId}/comments/${id}`, { method: "DELETE" }),
  },
  search: (q: string) => req<SearchResult>(`/api/search${qs({ q })}`),
  participants: () => req<Participant[]>("/api/participants"),
  tags: () => req<{ name: string; count: number }[]>("/api/tags"),
  stats: () => req<Stats>("/api/stats"),
};
