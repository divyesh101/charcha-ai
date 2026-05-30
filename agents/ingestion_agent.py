import os
import json
import fitz  # PyMuPDF
import requests
from urllib.parse import urlparse, parse_qs
from bs4 import BeautifulSoup
from youtube_transcript_api import YouTubeTranscriptApi
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def extract_pdf(file_path: str) -> str:
    doc = fitz.open(file_path)
    return "\n".join(page.get_text() for page in doc)

def extract_url(url: str) -> str:
    headers = {"User-Agent": "Mozilla/5.0"}
    res = requests.get(url, headers=headers, timeout=10)
    res.raise_for_status()
    soup = BeautifulSoup(res.text, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "aside"]):
        tag.extract()
    return soup.get_text(separator=" ", strip=True)

def extract_youtube(video_url: str) -> str:
    parsed = urlparse(video_url)
    if parsed.hostname == "youtu.be":
        video_id = parsed.path[1:]
    else:
        video_id = parse_qs(parsed.query).get("v", [None])[0]
    if not video_id:
        raise ValueError("Could not parse YouTube video ID")
    transcript = YouTubeTranscriptApi.get_transcript(video_id)
    return " ".join(entry["text"] for entry in transcript)

def ingest(source_type: str, source: str) -> dict:
    extractors = {
        "pdf": extract_pdf,
        "url": extract_url,
        "youtube": extract_youtube,
        "text": lambda s: s,
    }

    if source_type not in extractors:
        raise ValueError(f"source_type must be pdf/url/youtube/text, got: {source_type}")

    raw_text = extractors[source_type](source)
    
    prompt = f"""Analyze this text and return ONLY a JSON object with this exact schema:
{{
  "title": "concise title of the content",
  "clean_text": "coherent summary under 2000 words, remove all noise and ads",
  "key_facts": ["fact1", "fact2", "fact3", "fact4", "fact5"]
}}

Rules:
- key_facts must be exactly 5 items
- clean_text must be under 2000 words
- No markdown, no extra text, just the JSON

TEXT:
{raw_text[:20000]}"""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": "You are a JSON-only API. Output only valid JSON, nothing else."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        temperature=0.1,
    )
    
    return json.loads(response.choices[0].message.content)


if __name__ == "__main__":
    # Quick test with a URL
    result = ingest("url", "https://en.wikipedia.org/wiki/Artificial_intelligence")
    print("Title:", result["title"])
    print("Key Facts:")
    for f in result["key_facts"]:
        print(" -", f)
    print("Clean text preview:", result["clean_text"][:200])
