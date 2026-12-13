export interface Participant { id: number; name: string; email?: string | null }
export interface MeetingListItem {
  id: number; title: string; date: string; duration: number; platform: string | null;
  participants: Participant[]; tags: string[]; overview: string | null;
  total_actions: number; open_actions: number;
}
export interface Segment { id: number; idx: number; speaker: string; start_time: number; end_time: number; text: string }
export interface Chapter { id: number; title: string; summary: string | null; start_time: number }
export interface ActionItem {
  id: number; meeting_id: number; meeting_title: string | null; text: string; assignee: string | null;
  due_date: string | null; completed: boolean; source_segment_id: number | null; source_start: number | null;
}
export interface CommentT { id: number; segment_id: number | null; author: string; text: string; created_at: string }
export interface Summary { overview: string; bullets: string[]; generated_by: string | null }
export interface MeetingDetail extends MeetingListItem {
  media_url: string | null; summary: Summary | null; chapters: Chapter[];
  action_items: ActionItem[]; comments: CommentT[];
}
export interface AskResult {
  answer: string; mode: string;
  sources: { segment_id: number; speaker: string; start_time: number; text: string }[];
}
export interface SearchResult {
  query: string; meetings: MeetingListItem[];
  segments: { segment_id: number; meeting_id: number; meeting_title: string; meeting_date: string;
    speaker: string; start_time: number; text: string }[];
}
export interface Stats { meetings: number; total_seconds: number; open_actions: number }
