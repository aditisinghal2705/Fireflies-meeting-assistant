"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Playback state shared by the player, seek bar and transcript.
 *  With a media_url it drives an <audio> element; otherwise it runs a virtual clock
 *  so seeking/sync works with seeded data that has no audio file. */
export function usePlayer(duration: number, mediaUrl?: string | null) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasMedia = !!mediaUrl;

  useEffect(() => {
    if (hasMedia || !playing) return;
    const id = setInterval(() => {
      setTime((t) => {
        const n = t + 0.25 * rate;
        if (n >= duration) { setPlaying(false); return duration; }
        return n;
      });
    }, 250);
    return () => clearInterval(id);
  }, [playing, rate, duration, hasMedia]);

  useEffect(() => { if (audioRef.current) audioRef.current.playbackRate = rate; }, [rate]);

  const seek = useCallback((t: number) => {
    const c = Math.max(0, Math.min(duration, t));
    setTime(c);
    if (audioRef.current) audioRef.current.currentTime = c;
  }, [duration]);

  const play = useCallback(() => {
    if (time >= duration - 0.3) seek(0);
    setPlaying(true);
    audioRef.current?.play().catch(() => setPlaying(false));
  }, [time, duration, seek]);

  const pause = useCallback(() => { setPlaying(false); audioRef.current?.pause(); }, []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, play, pause]);

  return { time, setTime, playing, setPlaying, rate, setRate, seek, play, pause, toggle, audioRef, hasMedia };
}
export type PlayerState = ReturnType<typeof usePlayer>;
