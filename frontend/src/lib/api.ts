export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export type SourceType = "pdf" | "url" | "youtube" | "text";

export type JobStatus = {
  job_id: string;
  status: "running" | "completed" | "failed";
  stage: string;
  current: number;
  total: number;
  error?: string;
};

export type Turn = {
  index: number;
  speaker: "Priya" | "Arjun";
  line: string;
  start_ms: number;
  end_ms: number;
};

export type PodcastResult = {
  job_id: string;
  title: string;
  topic: string;
  hook: string;
  takeaway: string;
  key_facts: string[];
  mp3_filename: string;
  mp3_url: string;
  duration_ms: number;
  timings: Turn[];
};

export async function startJob(
  sourceType: SourceType,
  payload: { text?: string; file?: File }
): Promise<{ job_id: string }> {
  const form = new FormData();
  form.append("source_type", sourceType);

  if (sourceType === "pdf" && payload.file) {
    form.append("file", payload.file);
  } else if (payload.text) {
    form.append("source", payload.text);
  }

  const res = await fetch(`${API_BASE}/api/generate`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `Backend returned ${res.status}`);
  }

  return res.json();
}

export async function getStatus(jobId: string): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/api/status/${jobId}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Status check failed: ${res.status}`);
  return res.json();
}

export async function getResult(jobId: string): Promise<PodcastResult> {
  const res = await fetch(`${API_BASE}/api/result/${jobId}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Fetching result failed: ${res.status}`);
  const data = await res.json();
  data.mp3_url = `${API_BASE}${data.mp3_url}`;
  return data;
}
