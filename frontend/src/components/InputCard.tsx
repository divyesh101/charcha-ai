"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { FileText, Link as LinkIcon, Youtube, Type, Upload, Mic2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SourceType } from "@/lib/api";

type Tab = { id: SourceType; label: string; icon: React.ElementType; placeholder: string };

const TABS: Tab[] = [
  { id: "pdf", label: "PDF", icon: FileText, placeholder: "Drag a PDF here, or click to choose" },
  { id: "url", label: "URL", icon: LinkIcon, placeholder: "https://example.com/article" },
  { id: "youtube", label: "YouTube", icon: Youtube, placeholder: "https://youtube.com/watch?v=..." },
  { id: "text", label: "Text", icon: Type, placeholder: "Paste any text you want as a podcast..." },
];

type Props = {
  busy: boolean;
  onSubmit: (sourceType: SourceType, payload: { text?: string; file?: File }) => void;
};

export function InputCard({ busy, onSubmit }: Props) {
  const [active, setActive] = useState<SourceType>("url");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canSubmit = active === "pdf" ? !!file : text.trim().length > 0;

  function handleSubmit() {
    if (!canSubmit || busy) return;
    if (active === "pdf" && file) onSubmit("pdf", { file });
    else onSubmit(active, { text: text.trim() });
  }

  function handleFile(f: File | null) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      alert("Only PDF files are supported");
      return;
    }
    setFile(f);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.5 }}
      className="relative max-w-3xl mx-auto px-6 -mt-20 z-20"
    >
      <div className="glass rounded-3xl p-2.5 shadow-[0_20px_70px_-20px_rgba(0,0,0,0.18)]">
        {/* Tab pills */}
        <div className="flex gap-1.5 p-1.5 bg-background-alt/60 rounded-2xl">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === active;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActive(tab.id);
                  setText("");
                  setFile(null);
                }}
                disabled={busy}
                className={cn(
                  "relative flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  isActive
                    ? "text-foreground"
                    : "text-muted hover:text-foreground hover:bg-white/60"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-tab"
                    className="absolute inset-0 bg-white rounded-xl shadow-sm border border-border/40"
                    transition={{ type: "spring", stiffness: 400, damping: 35 }}
                  />
                )}
                <Icon className="relative z-10 w-4 h-4" />
                <span className="relative z-10 hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Input area */}
        <div className="p-5 pt-6">
          {active === "pdf" ? (
            <div
              onClick={() => !busy && fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (busy) return;
                handleFile(e.dataTransfer.files?.[0] || null);
              }}
              className={cn(
                "relative border-2 border-dashed rounded-2xl px-6 py-12 text-center cursor-pointer transition-all",
                dragOver
                  ? "border-accent bg-accent-soft/50"
                  : "border-border hover:border-accent/40 hover:bg-background-alt/50",
                busy && "cursor-not-allowed opacity-50"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                hidden
                onChange={(e) => handleFile(e.target.files?.[0] || null)}
              />
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileText className="w-5 h-5 text-accent" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X className="w-4 h-4 text-muted" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-accent-soft flex items-center justify-center">
                    <Upload className="w-5 h-5 text-accent" />
                  </div>
                  <p className="text-sm text-foreground font-medium">Drop a PDF here</p>
                  <p className="text-xs text-muted">or click to browse files</p>
                </div>
              )}
            </div>
          ) : active === "text" ? (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={TABS.find((t) => t.id === active)?.placeholder}
              disabled={busy}
              rows={6}
              className="w-full px-5 py-4 bg-background-alt/40 border border-border rounded-2xl text-base outline-none focus:border-accent/50 focus:bg-white transition resize-none placeholder:text-muted/70"
            />
          ) : (
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={TABS.find((t) => t.id === active)?.placeholder}
              disabled={busy}
              className="w-full px-5 py-4 bg-background-alt/40 border border-border rounded-2xl text-base outline-none focus:border-accent/50 focus:bg-white transition placeholder:text-muted/70"
            />
          )}

          <div className="flex items-center justify-between mt-5">
            <p className="text-xs text-muted">
              {active === "pdf" ? "Max 50 pages" : active === "youtube" ? "Captions required" : ""}
            </p>

            <button
              onClick={handleSubmit}
              disabled={!canSubmit || busy}
              className={cn(
                "group relative inline-flex items-center gap-2.5 px-6 py-3 rounded-xl font-medium text-sm transition-all",
                canSubmit && !busy
                  ? "bg-foreground text-background hover:bg-foreground/90 shadow-sm hover:shadow-md"
                  : "bg-background-alt text-muted cursor-not-allowed"
              )}
            >
              <Mic2 className="w-4 h-4" />
              {busy ? "Generating..." : "Generate podcast"}
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
