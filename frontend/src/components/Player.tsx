"use client";
import { useMemo } from "react";
import type { Chapter } from "@/lib/types";
import type { PlayerState } from "@/lib/usePlayer";
import { formatClock } from "@/lib/utils";
import Icon from "./Icon";

const BARS = 72;

export default function Player({ player, duration, chapters, seed, title, mediaUrl }: {
  player: PlayerState; duration: number; chapters: Chapter[]; seed: number; title: string; mediaUrl?: string | null;
}) {
  const { time, playing, rate, setRate, seek, toggle } = player;
  const heights = useMemo(() => {
    let x = seed * 9301 + 49297;
    return Array.from({ length: BARS }, (_, i) => {
      x = (x * 9301 + 49297) % 233280;
      return 14 + Math.abs(Math.sin(i / 5)) * 26 + (x / 233280) * 30;
    });
  }, [seed]);
  const pct = duration ? (time / duration) * 100 : 0;
  const current = [...chapters].reverse().find((c) => c.start_time <= time);

  return (
    <div className="card player">
      <div className="screen" onClick={toggle} role="button" tabIndex={-1} aria-label={playing ? "Pause" : "Play"}>
        <span className="tag">{mediaUrl ? "Audio" : "Demo recording"}{current ? ` · ${current.title}` : ""}</span>
        {!playing && <span className="big-play"><Icon name="play" size={22} /></span>}
        <div className="wave" aria-hidden>
          {heights.map((h, i) => <i key={i} className={(i / BARS) * 100 <= pct ? "done" : ""} style={{ height: h }} />)}
        </div>
      </div>
      {mediaUrl && (
        <audio ref={player.audioRef} src={mediaUrl} preload="metadata"
          onTimeUpdate={(e) => player.setTime(e.currentTarget.currentTime)} onEnded={() => player.setPlaying(false)} />
      )}
      <div className="controls">
        <div className="seekwrap">
          {chapters.map((c) => duration > 0 && c.start_time > 0 && (
            <span key={c.id} className="tick" title={c.title} style={{ left: `calc(${(c.start_time / duration) * 100}% - 1px)` }} />
          ))}
          <input type="range" min={0} max={Math.max(1, Math.floor(duration))} step={1} value={Math.floor(time)}
            aria-label={`Seek ${title}`} onChange={(e) => seek(Number(e.target.value))}
            style={{ background: `linear-gradient(to right, var(--primary) ${pct}%, var(--border) ${pct}%)` }} />
        </div>
        <div className="ctrl-row">
          <button className="play-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}><Icon name={playing ? "pause" : "play"} size={16} /></button>
          <button className="skip" onClick={() => seek(time - 10)} aria-label="Back 10 seconds">−10s</button>
          <button className="skip" onClick={() => seek(time + 10)} aria-label="Forward 10 seconds">+10s</button>
          <span className="time">{formatClock(time)} / {formatClock(duration)}</span>
          <select className="select rate" value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="Playback speed">
            {[0.75, 1, 1.5, 2, 4].map((r) => <option key={r} value={r}>{r}×</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
