"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";

const BG_IMAGES = [
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1581368135153-a506cf13b1e1?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?auto=format&fit=crop&w=1920&q=80",
];

const ROTATE_MS = 6000;

export function Hero() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % BG_IMAGES.length), ROTATE_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative w-full min-h-[78vh] overflow-hidden">
      {/* Rotating bg images */}
      <AnimatePresence mode="sync">
        <motion.div
          key={idx}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.4 }, scale: { duration: ROTATE_MS / 1000, ease: "linear" } }}
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${BG_IMAGES[idx]})` }}
        />
      </AnimatePresence>

      {/* Light cream gradient overlay — keeps it on-brand */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#fbf7f1]/85 via-[#fbf7f1]/70 to-[#fbf7f1]/95 backdrop-blur-[2px]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#fbf7f1] via-transparent to-transparent" />

      {/* Carousel dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
        {BG_IMAGES.map((_, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            aria-label={`background ${i + 1}`}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === idx ? "w-8 bg-accent" : "w-1.5 bg-foreground/30 hover:bg-foreground/60"
            }`}
          />
        ))}
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-28 pb-20 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent-soft border border-accent/20 text-accent text-xs font-medium mb-7"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Multi-agent · Hinglish · 5-minute podcasts
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-6xl md:text-7xl lg:text-8xl font-semibold tracking-tight text-foreground leading-[1.05]"
        >
          Charcha <span className="text-accent">AI</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-7 text-lg md:text-xl text-muted max-w-2xl leading-relaxed"
        >
          Drop a research paper, paste a blog URL, share a YouTube link, or just dump
          some text. Get back a natural 5-minute Hinglish podcast where{" "}
          <span className="text-foreground font-medium">Priya</span> and{" "}
          <span className="text-foreground font-medium">Arjun</span> break it down
          for you — banter, jokes, and the actual point.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35 }}
          className="mt-9 flex items-center gap-7 text-xs text-muted"
        >
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full pulse-soft" />
            6 agents working in sequence
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-accent rounded-full pulse-soft" />
            Mistral · Groq · Sarvam
          </div>
        </motion.div>
      </div>
    </section>
  );
}
