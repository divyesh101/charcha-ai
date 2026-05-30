"use client";

import { useEffect, useRef, useState } from "react";
import { Hero } from "@/components/Hero";
import { InputCard } from "@/components/InputCard";
import { ProgressStepper } from "@/components/ProgressStepper";
import { PodcastPlayer } from "@/components/PodcastPlayer";
import { startJob, getStatus, getResult } from "@/lib/api";
import type { JobStatus, PodcastResult, SourceType } from "@/lib/api";

export default function Home() {
  const [job, setJob] = useState<JobStatus | null>(null);
  const [result, setResult] = useState<PodcastResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function handleGenerate(sourceType: SourceType, payload: { text?: string; file?: File }) {
    setError(null);
    setResult(null);
    setJob({ job_id: "", status: "running", stage: "starting", current: 0, total: 0 });

    try {
      const { job_id } = await startJob(sourceType, payload);
      pollStatus(job_id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start job");
      setJob(null);
    }
  }

  function pollStatus(jobId: string) {
    if (pollRef.current) clearInterval(pollRef.current);

    pollRef.current = setInterval(async () => {
      try {
        const status = await getStatus(jobId);
        setJob(status);

        if (status.status === "completed") {
          if (pollRef.current) clearInterval(pollRef.current);
          const res = await getResult(jobId);
          setResult(res);
          setJob(null);
        } else if (status.status === "failed") {
          if (pollRef.current) clearInterval(pollRef.current);
          setError(status.error || "Generation failed");
          setJob(null);
        }
      } catch (e) {
        if (pollRef.current) clearInterval(pollRef.current);
        setError(e instanceof Error ? e.message : "Status check failed");
        setJob(null);
      }
    }, 1500);
  }

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const busy = job !== null;

  return (
    <main className="flex-1 flex flex-col">
      <Hero />
      <InputCard busy={busy} onSubmit={handleGenerate} />

      {(job || error) && (
        <ProgressStepper
          stage={job?.stage || ""}
          current={job?.current || 0}
          total={job?.total || 0}
          error={error || undefined}
        />
      )}

      {result && <PodcastPlayer result={result} />}

      <footer className="mt-auto py-10 text-center text-xs text-muted border-t border-border/50">
        <p>
          Charcha AI · Multi-agent Hinglish podcast generation · Built with Mistral, Groq & Sarvam
        </p>
      </footer>
    </main>
  );
}
