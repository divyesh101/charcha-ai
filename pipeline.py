import json
import uuid
from pathlib import Path

import static_ffmpeg
static_ffmpeg.add_paths()

from agents.ingestion_agent import ingest
from agents.outline_agent import create_outline
from agents.script_agent import write_script
from agents.quality_agent import polish_script
from agents.tts_agent import synthesize_all
from agents.stitcher_agent import stitch

OUTPUT_DIR = Path("outputs")
OUTPUT_DIR.mkdir(exist_ok=True)


def generate_podcast(source_type: str, source: str, on_progress=None, job_id: str = None) -> dict:
    job_id = job_id or uuid.uuid4().hex[:8]
    mp3_name = f"podcast_{job_id}.mp3"

    def _progress(stage, cur=0, tot=0):
        if on_progress:
            on_progress(stage, cur, tot)
        else:
            pct = f" ({cur}/{tot})" if tot else ""
            print(f"[{stage}]{pct}")

    _progress("ingesting")
    ingestion = ingest(source_type, source)

    _progress("outlining")
    outline = create_outline(ingestion)

    _progress("writing_script")
    raw_script = write_script(outline)

    _progress("quality_check")
    script = polish_script(raw_script)

    _progress("synthesizing", 0, len(script))
    def tts_progress(cur, tot):
        _progress("synthesizing", cur, tot)

    wav_paths = synthesize_all(script, on_progress=tts_progress)

    _progress("stitching")
    stitched = stitch(wav_paths, script, output_filename=mp3_name)

    metadata = {
        "job_id": job_id,
        "source_type": source_type,
        "title": ingestion.get("title", ""),
        "topic": outline.get("topic", ""),
        "hook": outline.get("hook", ""),
        "takeaway": outline.get("takeaway", ""),
        "key_facts": ingestion.get("key_facts", []),
        "mp3_filename": mp3_name,
        "duration_ms": stitched["duration_ms"],
        "timings": stitched["timings"],
    }

    meta_path = OUTPUT_DIR / f"podcast_{job_id}.json"
    meta_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")

    return {
        "job_id": job_id,
        "mp3_path": stitched["mp3_path"],
        "metadata_path": meta_path,
        "metadata": metadata,
    }


if __name__ == "__main__":
    import sys
    source_type = sys.argv[1] if len(sys.argv) > 2 else "url"
    source = sys.argv[2] if len(sys.argv) > 2 else "https://en.wikipedia.org/wiki/Machine_learning"

    print(f"\nGenerating podcast from {source_type}: {source}\n")
    result = generate_podcast(source_type, source)

    print(f"\n--- DONE ---")
    print(f"Job:    {result['job_id']}")
    print(f"MP3:    {result['mp3_path']}")
    print(f"Meta:   {result['metadata_path']}")
    print(f"Topic:  {result['metadata']['topic']}")
    print(f"Turns:  {len(result['metadata']['timings'])}")
