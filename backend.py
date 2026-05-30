import json
import shutil
import threading
import uuid
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from pipeline import generate_podcast, OUTPUT_DIR

app = FastAPI(title="Charcha AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("outputs/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/static", StaticFiles(directory=str(OUTPUT_DIR)), name="static")

# In-memory job store. Simple dict — fine for single-process local dev.
JOBS: dict[str, dict] = {}


class GenerateBody(BaseModel):
    source_type: str
    source: str


def _run_job(job_id: str, source_type: str, source: str):
    def progress(stage, cur=0, tot=0):
        JOBS[job_id]["stage"] = stage
        JOBS[job_id]["current"] = cur
        JOBS[job_id]["total"] = tot

    try:
        result = generate_podcast(source_type, source, on_progress=progress, job_id=job_id)
        JOBS[job_id]["status"] = "completed"
        JOBS[job_id]["stage"] = "done"
        JOBS[job_id]["result"] = result["metadata"]
    except Exception as e:
        JOBS[job_id]["status"] = "failed"
        JOBS[job_id]["error"] = str(e)


def _start_job(source_type: str, source: str) -> str:
    job_id = uuid.uuid4().hex[:8]
    JOBS[job_id] = {
        "job_id": job_id,
        "status": "running",
        "stage": "starting",
        "current": 0,
        "total": 0,
        "source_type": source_type,
    }
    thread = threading.Thread(target=_run_job, args=(job_id, source_type, source), daemon=True)
    thread.start()
    return job_id


@app.get("/")
def root():
    return {"message": "Charcha AI Backend running"}


@app.post("/api/generate")
async def generate(
    source_type: str = Form(...),
    source: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
):
    if source_type == "pdf":
        if not file:
            raise HTTPException(400, "PDF upload requires a file")
        ext = ".pdf"
        upload_path = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext}"
        with upload_path.open("wb") as f:
            shutil.copyfileobj(file.file, f)
        source = str(upload_path)
    else:
        if not source:
            raise HTTPException(400, f"{source_type} requires 'source' field")

    job_id = _start_job(source_type, source)
    return {"job_id": job_id}


@app.get("/api/status/{job_id}")
def status(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(404, "Job not found")
    return JOBS[job_id]


@app.get("/api/result/{job_id}")
def result(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(404, "Job not found")
    job = JOBS[job_id]
    if job["status"] != "completed":
        raise HTTPException(400, f"Job is {job['status']}")

    meta = job["result"]
    return {
        **meta,
        "mp3_url": f"/static/{meta['mp3_filename']}",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend:app", host="0.0.0.0", port=8000, reload=False)
