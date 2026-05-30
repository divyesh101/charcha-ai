"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Download, SkipBack, SkipForward, Volume2 } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import type { PodcastResult } from "@/lib/api";

type Props = { result: PodcastResult };

const SPEAKER_COLORS = {
  Priya: { bg: "bg-rose-100", text: "text-rose-700", ring: "ring-rose-400" },
  Arjun: { bg: "bg-blue-100", text: "text-blue-700", ring: "ring-blue-400" },
} as const;

export function PodcastPlayer({ result }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const subtitleListRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [duration, setDuration] = useState(result.duration_ms);

  const activeIdx = result.timings.findIndex(
    (t) => currentMs >= t.start_ms && currentMs < t.end_ms
  );

  // Auto-scroll active subtitle into view
  useEffect(() => {
    if (activeIdx < 0 || !subtitleListRef.current) return;
    const node = subtitleListRef.current.querySelector(`[data-idx="${activeIdx}"]`);
    if (node) {
      (node as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeIdx]);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) audio.pause();
    else audio.play();
  }

  function seek(deltaMs: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, audio.currentTime + deltaMs / 1000);
  }

  function jumpToTurn(idx: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = result.timings[idx].start_ms / 1000;
    if (!playing) audio.play();
  }

  function seekToProgress(e: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;
    if (!audio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    audio.currentTime = (pct * duration) / 1000;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className="max-w-3xl mx-auto px-6 mt-12 pb-24"
    >
      <audio
        ref={audioRef}
        src={result.mp3_url}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentMs(e.currentTarget.currentTime * 1000)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration * 1000)}
      />

      {/* Header */}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted mb-1.5">
            Episode ready
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-foreground leading-tight max-w-xl">
            {result.title || result.topic}
          </h2>
        </div>
        <a
          href={result.mp3_url}
          download={result.mp3_filename}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-card border border-border rounded-xl text-sm font-medium hover:border-accent/40 hover:bg-accent-soft transition"
        >
          <Download className="w-4 h-4" />
          MP3
        </a>
      </div>

      {/* Player card */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
        {/* Active speaker badge with equalizer */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            {activeIdx >= 0 ? (
              <ActiveSpeaker speaker={result.timings[activeIdx].speaker} playing={playing} />
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-background-alt flex items-center justify-center">
                  <Volume2 className="w-4 h-4 text-muted" />
                </div>
                <span className="text-sm text-muted">Ready to play</span>
              </div>
            )}
          </div>
          <span className="text-sm font-mono text-muted">
            {formatTime(currentMs)} / {formatTime(duration)}
          </span>
        </div>

        {/* Progress bar */}
        <div
          onClick={seekToProgress}
          className="relative h-2 bg-background-alt rounded-full overflow-hidden cursor-pointer group"
        >
          <div
            className="absolute inset-y-0 left-0 bg-accent rounded-full transition-[width] duration-150"
            style={{ width: `${(currentMs / duration) * 100}%` }}
          />
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-foreground/5 transition" />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 mt-5">
          <button
            onClick={() => seek(-10000)}
            className="p-2.5 rounded-full hover:bg-background-alt transition"
            aria-label="back 10s"
          >
            <SkipBack className="w-5 h-5" />
          </button>
          <button
            onClick={togglePlay}
            className="w-14 h-14 rounded-full bg-foreground text-background flex items-center justify-center shadow-md hover:scale-105 transition"
            aria-label={playing ? "pause" : "play"}
          >
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>
          <button
            onClick={() => seek(10000)}
            className="p-2.5 rounded-full hover:bg-background-alt transition"
            aria-label="forward 10s"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Live subtitle */}
      <div className="mt-7 min-h-[80px] flex items-center justify-center px-4">
        <AnimatePresence mode="wait">
          {activeIdx >= 0 ? (
            <motion.div
              key={activeIdx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="text-center"
            >
              <p className={cn(
                "text-xs font-semibold uppercase tracking-wider mb-2",
                SPEAKER_COLORS[result.timings[activeIdx].speaker].text
              )}>
                {result.timings[activeIdx].speaker}
              </p>
              <p className="text-lg md:text-xl text-foreground leading-relaxed max-w-2xl">
                {result.timings[activeIdx].line}
              </p>
            </motion.div>
          ) : (
            <p className="text-sm text-muted">Press play to start listening</p>
          )}
        </AnimatePresence>
      </div>

      {/* Full transcript */}
      <details className="mt-10 group" open>
        <summary className="text-sm font-medium text-muted cursor-pointer hover:text-foreground transition list-none flex items-center gap-2">
          <span className="group-open:rotate-90 transition-transform inline-block">▶</span>
          Full transcript ({result.timings.length} turns)
        </summary>

        <div
          ref={subtitleListRef}
          className="mt-4 max-h-[500px] overflow-y-auto space-y-1.5 pr-2"
        >
          {result.timings.map((turn, i) => {
            const isActive = i === activeIdx;
            const colors = SPEAKER_COLORS[turn.speaker];
            return (
              <button
                key={i}
                data-idx={i}
                onClick={() => jumpToTurn(i)}
                className={cn(
                  "w-full flex gap-3 px-4 py-3 rounded-xl text-left transition-all",
                  isActive
                    ? "bg-accent-soft ring-1 ring-accent/30"
                    : "hover:bg-background-alt"
                )}
              >
                <span className={cn(
                  "flex-shrink-0 px-2 py-0.5 h-fit rounded-md text-[10px] font-bold uppercase tracking-wider",
                  colors.bg, colors.text
                )}>
                  {turn.speaker}
                </span>
                <span className={cn(
                  "text-sm leading-relaxed flex-1",
                  isActive ? "text-foreground" : "text-foreground/75"
                )}>
                  {turn.line}
                </span>
                <span className="text-[10px] font-mono text-muted/60 flex-shrink-0 mt-1">
                  {formatTime(turn.start_ms)}
                </span>
              </button>
            );
          })}
        </div>
      </details>
    </motion.section>
  );
}

function ActiveSpeaker({ speaker, playing }: { speaker: "Priya" | "Arjun"; playing: boolean }) {
  const colors = SPEAKER_COLORS[speaker];
  return (
    <div className="flex items-center gap-3">
      <div className={cn("w-9 h-9 rounded-full flex items-center justify-center", colors.bg)}>
        <div className="flex items-end gap-0.5 h-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={cn(
                "w-0.5 bg-current rounded-full h-full",
                colors.text,
                playing && "eq-bar"
              )}
              style={!playing ? { transform: "scaleY(0.3)" } : {}}
            />
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{speaker}</p>
        <p className="text-[11px] text-muted">{speaker === "Priya" ? "Host · Curious" : "Host · Expert"}</p>
      </div>
    </div>
  );
}
