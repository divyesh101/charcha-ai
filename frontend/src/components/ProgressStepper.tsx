"use client";

import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  { id: "ingesting", label: "Reading content" },
  { id: "outlining", label: "Building outline" },
  { id: "writing_script", label: "Writing Hinglish script" },
  { id: "quality_check", label: "Polishing dialogue" },
  { id: "synthesizing", label: "Generating voices" },
  { id: "stitching", label: "Mixing audio" },
];

type Props = {
  stage: string;
  current: number;
  total: number;
  error?: string;
};

function stageIndex(stage: string) {
  const i = STAGES.findIndex((s) => s.id === stage);
  if (i >= 0) return i;
  if (stage === "done") return STAGES.length;
  return -1;
}

export function ProgressStepper({ stage, current, total, error }: Props) {
  const activeIdx = stageIndex(stage);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto px-6 mt-10"
    >
      <div className="bg-card border border-border rounded-3xl p-7 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-semibold text-foreground tracking-wide">
            Generating your podcast
          </h3>
          {!error && stage !== "done" && (
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Working...</span>
            </div>
          )}
        </div>

        <div className="space-y-3.5">
          {STAGES.map((s, i) => {
            const isDone = activeIdx > i;
            const isActive = activeIdx === i;
            const isUpcoming = activeIdx < i;

            return (
              <div
                key={s.id}
                className={cn(
                  "flex items-center gap-4 transition-opacity",
                  isUpcoming && "opacity-40"
                )}
              >
                <div
                  className={cn(
                    "relative w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-all",
                    isDone && "bg-emerald-500 text-white",
                    isActive && "bg-accent text-white",
                    isUpcoming && "bg-background-alt text-muted border border-border"
                  )}
                >
                  {isDone ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : isActive ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    i + 1
                  )}
                </div>

                <div className="flex-1 flex items-center justify-between">
                  <span
                    className={cn(
                      "text-sm",
                      isActive ? "text-foreground font-medium" : "text-muted"
                    )}
                  >
                    {s.label}
                  </span>
                  {isActive && s.id === "synthesizing" && total > 0 && (
                    <span className="text-xs font-mono text-accent">
                      {current}/{total}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Progress bar for synthesizing */}
        {stage === "synthesizing" && total > 0 && (
          <div className="mt-5 h-1 bg-background-alt rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-accent"
              animate={{ width: `${(current / total) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        )}

        {error && (
          <div className="mt-5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {error}
          </div>
        )}
      </div>
    </motion.section>
  );
}
