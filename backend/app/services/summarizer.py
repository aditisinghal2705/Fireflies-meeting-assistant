"""Summary / action-item / chapter generation.

Two strategies:
  * LLM (Anthropic Messages API) when ANTHROPIC_API_KEY is set.
  * Offline extractive heuristics otherwise (default) so the app always works.
"""
import json
import os
import re
from collections import Counter

import httpx

STOP = set("""a about above after again all also am an and any are as at be because been before being below
between both but by can could did do does doing down during each few for from further had has have having he her
here hers him his how i if in into is it its just let's me more most my no nor not now of off on once only or other
our out over own same she should so some such than that the their them then there these they this those through to
too under until up very was we were what when where which while who whom why will with would you your yes yeah okay
ok sure great good right thanks thank like get got going one really think know want need make let""".split())

ACTION_RE = re.compile(
    r"\b(i'll|i will|we'll|we will|i can|i'm going to|need to|needs to|have to|has to|should|let's|"
    r"action item|can you|could you|please|follow up|going to)\b", re.I)
FIRST_PERSON = re.compile(r"\b(i'll|i will|i can|i'm going to)\b", re.I)


def _tokens(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-zA-Z][a-zA-Z'-]{2,}", text.lower()) if t not in STOP and "'" not in t]


def _sentences(segments: list[dict]) -> list[dict]:
    out = []
    for i, s in enumerate(segments):
        for sent in re.split(r"(?<=[.!?])\s+", s["text"].strip()):
            if sent:
                out.append({"text": sent, "speaker": s["speaker"], "seg": i, "start": s["start"]})
    return out


def _score(sentences: list[dict], freq: Counter) -> None:
    for s in sentences:
        toks = _tokens(s["text"])
        s["score"] = sum(freq[t] for t in toks) / (len(toks) ** 0.7) if toks else 0


def _clean_action(sent: str) -> str:
    sent = re.sub(r"^(yes|yeah|sure|great|good|perfect|okay|ok|alright|absolutely)[,.!]?\s+", "", sent, flags=re.I)
    sent = sent.strip()
    return (sent[0].upper() + sent[1:]) if sent else sent


def heuristic_generate(title: str, segments: list[dict], duration: int = 0) -> dict:
    if not segments:
        return {"overview": "", "bullets": [], "keywords": [], "action_items": [], "chapters": []}

    freq = Counter(t for s in segments for t in _tokens(s["text"]))
    keywords = [w for w, _ in freq.most_common(6)]
    sents = _sentences(segments)
    _score(sents, freq)

    speakers = list(dict.fromkeys(s["speaker"] for s in segments))
    mins = max(1, round((duration or segments[-1]["end"]) / 60))
    names = ", ".join(speakers[:-1]) + f" and {speakers[-1]}" if len(speakers) > 1 else speakers[0]
    topics = ", ".join(k for k in keywords[:3])
    good = [s for s in sents if 7 <= len(s["text"].split()) <= 40]
    top = sorted(good, key=lambda s: -s["score"])[:5]
    top_in_order = sorted(top, key=lambda s: s["start"])
    overview = f"{names} met for about {mins} minute{'s' if mins != 1 else ''} to discuss {topics}."
    if top:
        overview += " " + max(top, key=lambda s: s["score"])["text"]

    # action items
    actions, seen = [], set()
    first_names = {sp.split()[0].lower(): sp for sp in speakers}
    for s in sents:
        t = s["text"]
        if len(t.split()) < 5 or not ACTION_RE.search(t):
            continue
        if t.endswith("?") and not re.search(r"can you|could you", t, re.I):
            continue
        key = re.sub(r"\W+", " ", t.lower())
        if key in seen:
            continue
        seen.add(key)
        assignee = s["speaker"] if FIRST_PERSON.search(t) else None
        m = re.match(r"^(\w+),", t)
        if m and m.group(1).lower() in first_names:
            assignee = first_names[m.group(1).lower()]
        actions.append({"text": _clean_action(t), "assignee": assignee, "due": None, "segment_idx": s["seg"]})
        if len(actions) >= 6:
            break

    # chapters
    n = max(1, min(5, round(len(segments) / 4)))
    size = -(-len(segments) // n)
    chapters = []
    for c in range(0, len(segments), size):
        chunk = segments[c:c + size]
        cf = Counter(t for s in chunk for t in _tokens(s["text"]))
        words = [w.title() for w, _ in cf.most_common(3)] or ["Discussion"]
        title_txt = ", ".join(words[:-1]) + f" & {words[-1]}" if len(words) > 1 else words[0]
        cs = [x for x in sents if c <= x["seg"] < c + size and len(x["text"].split()) >= 6]
        best = max(cs, key=lambda x: x["score"])["text"] if cs else chunk[0]["text"]
        chapters.append({"title": title_txt, "summary": best[:180], "start": chunk[0]["start"]})

    return {
        "overview": overview,
        "bullets": [s["text"] for s in top_in_order],
        "keywords": keywords,
        "action_items": actions,
        "chapters": chapters,
    }


def _clock(sec: float) -> str:
    return f"{int(sec // 60):02d}:{int(sec % 60):02d}"


def llm_generate(title: str, segments: list[dict]) -> dict | None:
    key = os.getenv("ANTHROPIC_API_KEY")
    if not key or not segments:
        return None
    transcript = "\n".join(f"[{_clock(s['start'])}] {s['speaker']}: {s['text']}" for s in segments)[:60000]
    prompt = (
        f'Meeting title: "{title}"\n\nTranscript:\n{transcript}\n\n'
        "Return ONLY JSON with keys: overview (2-3 sentences), bullets (4-6 strings), keywords (up to 6), "
        'action_items (list of {"text","assignee" (speaker name or null),"due" (string or null)}), '
        'chapters (list of {"title","summary","start_seconds"}).'
    )
    try:
        r = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
            json={"model": os.getenv("LLM_MODEL", "claude-sonnet-4-6"), "max_tokens": 2000,
                  "messages": [{"role": "user", "content": prompt}]},
            timeout=60,
        )
        r.raise_for_status()
        text = r.json()["content"][0]["text"]
        data = json.loads(text[text.index("{"): text.rindex("}") + 1])
        return {
            "overview": data.get("overview", ""),
            "bullets": data.get("bullets", []),
            "keywords": data.get("keywords", []),
            "action_items": [
                {"text": a.get("text", ""), "assignee": a.get("assignee"), "due": a.get("due"), "segment_idx": None}
                for a in data.get("action_items", []) if a.get("text")
            ],
            "chapters": [
                {"title": c.get("title", "Topic"), "summary": c.get("summary", ""),
                 "start": float(c.get("start_seconds", 0))}
                for c in data.get("chapters", [])
            ],
        }
    except Exception:
        return None


def generate(title: str, segments: list[dict], duration: int = 0) -> tuple[dict, str]:
    llm = llm_generate(title, segments)
    if llm:
        return llm, "llm"
    return heuristic_generate(title, segments, duration), "heuristic"


def answer_question(title: str, segments: list[dict], question: str) -> dict:
    """Retrieve relevant transcript lines; answer with LLM if configured, else extractively."""
    q_tokens = set(_tokens(question))
    scored = []
    for i, s in enumerate(segments):
        overlap = len(q_tokens & set(_tokens(s["text"])))
        if overlap:
            scored.append((overlap, i))
    top = sorted(sorted(scored, reverse=True)[:4], key=lambda x: x[1])
    sources = [segments[i] for _, i in top]

    key = os.getenv("ANTHROPIC_API_KEY")
    if key and segments:
        transcript = "\n".join(f"[{_clock(s['start'])}] {s['speaker']}: {s['text']}" for s in segments)[:60000]
        try:
            r = httpx.post(
                "https://api.anthropic.com/v1/messages",
                headers={"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
                json={"model": os.getenv("LLM_MODEL", "claude-sonnet-4-6"), "max_tokens": 600,
                      "messages": [{"role": "user", "content":
                                    f'Answer the question using only this meeting transcript ("{title}"). '
                                    f"Be concise.\n\n{transcript}\n\nQuestion: {question}"}]},
                timeout=60,
            )
            r.raise_for_status()
            return {"answer": r.json()["content"][0]["text"], "sources": sources, "mode": "llm"}
        except Exception:
            pass

    if not sources:
        return {"answer": "I couldn't find anything about that in this meeting. Try rephrasing with words used in the conversation.",
                "sources": [], "mode": "extractive"}
    return {"answer": "Here are the moments in this meeting that relate to your question:", "sources": sources,
            "mode": "extractive"}
