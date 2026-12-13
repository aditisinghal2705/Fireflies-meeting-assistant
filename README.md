# Fireflies Clone — Meeting Notes & Transcription Platform

A functional clone of the Fireflies.ai post-meeting workflow: meetings library, interactive transcript with a synced
player, summaries / outline / action items, full CRUD, global search, comments, export and an "Ask AI" chat.
Real speech-to-text is out of scope: transcripts are **seeded**, **pasted** or **uploaded** (`.txt`, `.vtt`, `.json`)
and summaries are generated from transcript text.

> Educational project, not affiliated with Fireflies.ai.

## Tech stack
| Layer | Choice |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript, hand-written CSS (design tokens, light/dark) |
| Backend | Python 3.11+ · FastAPI · SQLAlchemy 2 · Pydantic v2 |
| Database | SQLite (auto-created and auto-seeded on first start) |
| AI (optional) | Anthropic Messages API when `ANTHROPIC_API_KEY` is set; otherwise offline extractive heuristics |

## Quick start
```bash
# 1. Backend  (http://localhost:8000, API docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2. Frontend (http://localhost:3000)
cd frontend
cp .env.example .env.local        # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```
First start creates `fireflies.db` and seeds 6 meetings with full transcripts, summaries, chapters, action items
and comments. Delete the file to reset.

## Feature map
| Requirement | Where |
|---|---|
| Library: title/date/duration/participants, search, filters, sort, navbar | `/` — search (title, participant, transcript), participant filter, date range, tag chips, sort |
| Transcript detail: speakers, timestamps, player + seek bar, click-to-seek, in-transcript search | `/meetings/[id]` — click a line to seek; playback highlights and auto-scrolls; prev/next match |
| Summary, action items, topics/outline | Summary / Outline / Action items tabs; "Regenerate" re-runs the generator |
| CRUD | Create (paste / upload / details only), edit title·date·participants·tags, delete with confirmation, add/edit/complete/delete action items |
| Persistence | Everything stored in SQLite |
| Fireflies experience | Sidebar + topbar, modals, toasts, settings, notification & profile menus, "Coming soon" placeholders |
| Bonus | Comments on transcript lines, export (MD/TXT/JSON), global search, tags, "Ask AI" (LLM or extractive), dark mode |

**Player:** seeded meetings have no audio, so the player runs a *virtual clock* (play/pause, ±10 s, speed, seek bar
with chapter ticks) that drives the same transcript sync a real file would. If a meeting has a `media_url`
(`PATCH /api/meetings/{id}` with `{"media_url": "..."}`) a real `<audio>` element is used instead.

## Architecture
```
frontend/ (Next.js)                      backend/ (FastAPI)
  src/app/         routes                  app/main.py        app, CORS, startup seed
  src/components/  UI building blocks      app/routers/       HTTP layer (meetings, action_items, search)
  src/lib/api.ts   typed REST client       app/services/      business logic
  src/lib/usePlayer playback state hook      transcript_parser  txt/vtt/json -> segments
                                             summarizer         LLM or heuristic summary/actions/chapters
                                             meeting_service    create, ingest, apply summaries
                                           app/models.py      SQLAlchemy schema
                                           app/schemas.py     Pydantic request/response models
                                           app/seed*.py       sample data
```
Routers stay thin and delegate to services; the same service code creates meetings for the API and the seeder; player
state lives in one hook shared by the seek bar, transcript and outline.

## Database schema
```
participants (id, name UNIQUE, email)
tags         (id, name UNIQUE)
meetings     (id, title, date, duration, platform, media_url, created_at, updated_at)
meeting_participants (meeting_id FK, participant_id FK)      -- M:N
meeting_tags         (meeting_id FK, tag_id FK)              -- M:N
transcript_segments  (id, meeting_id FK, idx, speaker, participant_id FK?, start_time, end_time, text)
summaries    (id, meeting_id FK UNIQUE, overview, bullets JSON, generated_by, updated_at)   -- 1:1
chapters     (id, meeting_id FK, title, summary, start_time)
action_items (id, meeting_id FK, text, assignee_id FK?, due_date?, completed, completed_at?,
              source_segment_id FK?, created_at)
comments     (id, meeting_id FK, segment_id FK?, author, text, created_at)
```
Child tables use `ON DELETE CASCADE`; optional references use `SET NULL`. SQLite foreign keys are enabled per
connection. Indexes on `meetings.date/title`, `(meeting_id, idx)` for segments, and `action_items.completed`.

## API overview (interactive docs at `/docs`)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/meetings?q&participant_id&tag&date_from&date_to&sort` | List / filter / sort (`newest\|oldest\|title\|duration`) |
| POST | `/api/meetings` | Create from JSON (`title`, `date`, `participants`, `tags`, `transcript_text`) |
| POST | `/api/meetings/upload` | Create from multipart file (`.txt/.vtt/.json`) |
| GET / PATCH / DELETE | `/api/meetings/{id}` | Detail / edit metadata / delete |
| GET | `/api/meetings/{id}/transcript` | Ordered segments |
| POST | `/api/meetings/{id}/summary/regenerate` | Re-run summary, outline, action-item suggestions |
| POST | `/api/meetings/{id}/ask` | Q&A over the transcript |
| GET | `/api/meetings/{id}/export?format=md\|txt\|json` | Download |
| POST / DELETE | `/api/meetings/{id}/comments`, `.../comments/{cid}` | Comments |
| GET | `/api/action-items?status=open\|done\|all&meeting_id` | Cross-meeting tasks |
| POST | `/api/meetings/{id}/action-items` | Add action item |
| PATCH / DELETE | `/api/action-items/{id}` | Edit / complete / delete |
| GET | `/api/search?q=` | Global search |
| GET | `/api/participants`, `/api/tags`, `/api/stats` | Filter data, dashboard stats |

### Transcript formats
`[00:05] Sarah Chen: Welcome everyone.` · `Sarah Chen (00:05): Welcome everyone.` · `Sarah Chen: no timestamp`
(estimated from word count). `.vtt` (incl. `<v Speaker>`) and `.json` (`[{"speaker","start","text"}]` or
`{"segments":[...]}`) are supported too.

## Deployment
* **Backend → Render / Railway:** root `backend/`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  (`render.yaml`, `Dockerfile` included). Set `CORS_ORIGINS` to your frontend URL. SQLite lives on the instance
  disk; on free tiers it resets on redeploy and is re-seeded automatically.
* **Frontend → Vercel:** root `frontend/`, env `NEXT_PUBLIC_API_URL=https://<your-backend-url>`.

## Assumptions & limitations
* One default user ("Alex Morgan"); auth, sharing, integrations, the live bot and real speech-to-text are
  "Coming soon" placeholders.
* Without an API key, summaries use extractive heuristics (term-frequency scoring, regex action detection, equal-size
  chapter chunks). Seeded meetings have hand-written summaries to show the intended output.
* Seed timestamps are stretched (`scale`) so short transcripts behave like 25–45 minute meetings.
* Dates are stored as naive local datetimes (no timezone handling).
