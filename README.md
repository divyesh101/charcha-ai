# Charcha AI

> Turn anything — a PDF, a blog, a YouTube video, or just some text — into a natural Hinglish podcast where two AI hosts actually talk about it.

Built by **Divyesh Jawkhede**, Dual Degree (5Y) student at **IIT Kharagpur**.

---

## The Story Behind This

I was hooked the first time I heard NotebookLM's "Audio Overview" feature — drop a document, get a podcast back. The thing that bugged me though was that the hosts always sounded like polished American podcasters. As someone who actually listens to Indian tech podcasts in real life, I wanted something different — two hosts who sound like *us*, mixing English and Hindi the way we naturally do at chai breaks. So I built **Charcha AI**.

The name comes from the Hindi word *charcha* (चर्चा) — meaning "discussion." Because that's what this is. A real discussion. In our language.

---

## What It Actually Does

You give Charcha AI any source — a research paper PDF, a Wikipedia URL, a YouTube link, or just a block of text — and it produces a 5-to-12-minute podcast episode where two hosts, **Priya** (curious, asks questions) and **Arjun** (the expert who explains), break the topic down for you in Hinglish. Complete with intro, in-depth explanations using desi analogies, laughs, emphasis, and a proper outro.

You get back an MP3 you can download, and the web app plays it with **subtitles that highlight live in sync with the voices** — and if you click any line in the transcript, the audio jumps right to it.

---

## How It Works (The Interesting Part)

Charcha AI is built around a **6-agent backend pipeline**. Each agent has exactly one job, runs on the LLM best suited for that job, and passes its output to the next agent. The principle I followed: *right model for the right task* — instead of asking one giant model to do everything badly.

### Agent 1 — Ingestion
Whatever you upload, this agent normalizes it into clean text. PDFs go through **PyMuPDF**, web pages through **BeautifulSoup** (stripping out nav, ads, footers), YouTube videos through `youtube-transcript-api` (which uses YouTube's ASR-generated captions). The cleaned text is then fed to **Groq Llama-3.3-70B** in strict JSON mode, which compresses it into a structured object: `{title, clean_text, key_facts[5]}`.

### Agent 2 — Outline
The summary goes to a second pass of **Llama-3.3-70B**, acting as a podcast producer. It generates a three-act narrative: a provocative opening hook, exactly three discussion points (the body of the episode), and a one-sentence takeaway. This forces a coherent storyline before any dialogue gets written.

### Agent 3 — Script Writer
The core creative step. This runs on **Mistral Large**, which I picked after testing several models because it produces by far the most natural Hinglish code-mixing. The prompt enforces a specific structure: Priya welcomes listeners and introduces the topic, Arjun explains in long detailed answers with real-world desi analogies, Priya pushes back with short questions, and the episode closes with a clear takeaway and sign-off. Natural delivery cues like `haha`, `arre yaar`, `bilkul!` are written directly into the lines so the TTS sounds human.

### Agent 4 — Quality
A lightweight **Groq Llama-3.1-8B** validates the script, polishes Hinglish naturalness on the opening turns, and splits any line longer than 490 characters because the TTS engine caps input length.

### Agent 5 — Voice Synthesis (the hardest part)
Each turn is sent to **Sarvam Bulbul-v2**, an Indic neural TTS engine — `anushka` voice for Priya, `abhilash` for Arjun. Three things make this stage robust:
- **Devanagari transliteration map**: ~60 Romanized Hindi words (`tune`, `kya`, `hai`) get rewritten to Devanagari before synthesis, so the engine doesn't read them with English phonetics.
- **Per-turn prosody modulation**: laughter and excitement are spoken faster, long explanations slower for clarity, questions get natural rising intonation.
- **Parallel synthesis** via `ThreadPoolExecutor` with 4 concurrent workers and retry-backoff — this cuts audio generation latency roughly **5× faster** than sequential calls.

### Agent 6 — Stitcher
`pydub` concatenates the per-turn clips into a single MP3, adds natural pauses (longer when the speaker changes, shorter within a speaker's turn), normalizes loudness, and records the exact start/end timestamp of every turn into a JSON manifest — which is what powers the live subtitle highlighting.

---

## The Frontend (briefly)

A polished **Next.js + TypeScript + Tailwind** single-page app with a light Mistral-inspired theme. Hero section with a rotating background carousel, a 4-tab input (PDF / URL / YouTube / Text), a live 6-stage progress stepper, and an audio player with speech-synced subtitle highlighting. The FastAPI backend exposes the pipeline as pollable async jobs.

---

## Tech Stack

| Layer | Tools |
|---|---|
| LLMs | Groq Llama-3.3-70B, Mistral Large, Groq Llama-3.1-8B |
| TTS | Sarvam Bulbul-v2 (Indic neural) |
| Backend | Python, FastAPI, PyMuPDF, BeautifulSoup, youtube-transcript-api, pydub, ffmpeg |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS, Framer Motion |
| Orchestration | Custom multi-agent pipeline + asyncio + ThreadPoolExecutor |

---

## Project Structure

```
Charcha AI/
├── agents/
│   ├── ingestion_agent.py     # source → clean text + summary
│   ├── outline_agent.py       # summary → 3-act outline
│   ├── script_agent.py        # outline → Hinglish dialogue
│   ├── quality_agent.py       # validate + polish + chunk
│   ├── tts_agent.py           # dialogue → per-turn audio
│   └── stitcher_agent.py      # audio + timings → final MP3
├── frontend/                  # Next.js app
├── outputs/                   # generated podcasts + metadata
├── pipeline.py                # orchestrates all 6 agents
├── backend.py                 # FastAPI server
└── start.bat                  # one-click launcher
```

---

## Run It Locally

1. Clone the repo and create a `.env` with `GROQ_API_KEY`, `MISTRAL_API_KEY`, and `SARVAM_API_KEY`.
2. `pip install -r requirements.txt`
3. `cd frontend && npm install`
4. Double-click `start.bat` — backend, frontend, and browser open automatically.

Visit `http://localhost:3000`.

---

## About Me

I'm **Divyesh Jawkhede**, a Dual Degree student at **IIT Kharagpur**, currently focused on Voice AI, LLM orchestration, and building things people actually want to use. Charcha AI is part of my ongoing exploration into making AI feel native to Indian users — not just translated, but genuinely *ours*.

If you find this useful, drop a ⭐ on the repo. If you want to talk shop, find me on [LinkedIn](https://www.linkedin.com/in/divyesh-jawkhede/) or [GitHub](https://github.com/divyesh101).
