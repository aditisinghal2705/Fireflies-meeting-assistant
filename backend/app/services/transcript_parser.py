"""Parse uploaded / pasted transcripts (.txt, .vtt, .json) into normalized segments.

Each segment: {"speaker": str, "start": float, "end": float | None, "text": str}
"""
import json
import re

TS = r"(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d+)?"
RE_TS_FIRST = re.compile(rf"^[\[\(]?(?P<ts>{TS})[\]\)]?\s*[-–—]?\s*(?P<speaker>[^:\n]{{1,40}}?)\s*:\s*(?P<text>\S.*)$")
RE_SPK_TS = re.compile(rf"^(?P<speaker>[^:\[\(\n]{{1,40}}?)\s*[\[\(](?P<ts>{TS})[\]\)]\s*:?\s*(?P<text>\S.*)$")
RE_SPK = re.compile(r"^(?P<speaker>[A-Za-z][^:\n]{0,39}?)\s*:\s*(?P<text>\S.*)$")


class TranscriptParseError(ValueError):
    pass


def parse_ts(value) -> float:
    if isinstance(value, (int, float)):
        return float(value)
    secs = 0.0
    for part in str(value).strip().replace(",", ".").split(":"):
        secs = secs * 60 + float(part)
    return secs


def _estimate(text: str) -> float:
    return max(3.0, len(text.split()) / 2.5)


def _fill_ends(segs: list[dict]) -> list[dict]:
    for i, s in enumerate(segs):
        if s.get("end") is None:
            nxt = segs[i + 1]["start"] if i + 1 < len(segs) else s["start"] + _estimate(s["text"])
            s["end"] = max(nxt, s["start"] + 0.5)
    return segs


def parse_plain(text: str) -> list[dict]:
    segs: list[dict] = []
    cursor = 0.0
    for raw in text.replace("\r", "").split("\n"):
        line = raw.strip()
        if not line:
            continue
        m = RE_TS_FIRST.match(line) or RE_SPK_TS.match(line)
        if m:
            start = parse_ts(m.group("ts"))
        else:
            m = RE_SPK.match(line)
            start = cursor
        if m:
            seg = {"speaker": m.group("speaker").strip(), "start": start, "end": None,
                   "text": m.group("text").strip()}
            segs.append(seg)
            cursor = start + _estimate(seg["text"])
        elif segs:  # continuation of previous line
            segs[-1]["text"] += " " + line
            cursor = segs[-1]["start"] + _estimate(segs[-1]["text"])
        else:
            segs.append({"speaker": "Speaker 1", "start": 0.0, "end": None, "text": line})
            cursor = _estimate(line)
    return _fill_ends(segs)


def parse_vtt(text: str) -> list[dict]:
    segs: list[dict] = []
    for block in re.split(r"\n\s*\n", text.replace("\r", "")):
        lines = [l for l in block.strip().split("\n") if l.strip()]
        ti = next((i for i, l in enumerate(lines) if "-->" in l), None)
        if ti is None:
            continue
        left, right = lines[ti].split("-->")
        body = " ".join(lines[ti + 1:]).strip()
        speaker = "Speaker 1"
        v = re.match(r"<v\s+([^>]+)>(.*)", body)
        if v:
            speaker, body = v.group(1).strip(), v.group(2)
        body = re.sub(r"<[^>]+>", "", body).strip()
        if not v:
            m = RE_SPK.match(body)
            if m:
                speaker, body = m.group("speaker").strip(), m.group("text")
        if body:
            segs.append({"speaker": speaker, "start": parse_ts(left.strip()),
                         "end": parse_ts(right.strip().split()[0]), "text": body})
    return segs


def parse_json(text: str) -> list[dict]:
    data = json.loads(text)
    if isinstance(data, dict):
        data = data.get("segments") or data.get("transcript") or data.get("sentences") or []
    segs = []
    for item in data:
        if not isinstance(item, dict):
            continue
        body = item.get("text") or item.get("sentence") or ""
        if not body:
            continue
        start = next((item[k] for k in ("start", "start_time", "timestamp", "time") if k in item), 0)
        end = next((item[k] for k in ("end", "end_time") if k in item), None)
        segs.append({
            "speaker": str(item.get("speaker") or item.get("speaker_name") or "Speaker 1"),
            "start": parse_ts(start),
            "end": parse_ts(end) if end is not None else None,
            "text": str(body).strip(),
        })
    return _fill_ends(segs)


def parse_transcript(text: str, filename: str | None = None) -> list[dict]:
    text = text.lstrip("\ufeff").strip()
    if not text:
        return []
    name = (filename or "").lower()
    try:
        if name.endswith(".json") or text[0] in "[{":
            segs = parse_json(text)
        elif name.endswith(".vtt") or text.startswith("WEBVTT") or "-->" in text:
            segs = _fill_ends(parse_vtt(text))
        else:
            segs = parse_plain(text)
    except (ValueError, KeyError, TypeError) as exc:
        raise TranscriptParseError(f"Could not parse transcript: {exc}") from exc
    segs.sort(key=lambda s: s["start"])
    return segs
