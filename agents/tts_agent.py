import os
import base64
import time
import re
import threading
import requests
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed
from dotenv import load_dotenv

load_dotenv()

SARVAM_KEY = os.getenv("SARVAM_API_KEY")
AUDIO_DIR = Path("outputs/audio")
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

MAX_PARALLEL = 4  # Sarvam free tier — keep modest to avoid rate limits

VOICE_MAP = {
    "Priya": "anushka",   # warm, curious female
    "Arjun": "abhilash",  # steady male expert
}

# Roman-Hindi words that get mispronounced as English. Whole-word match only.
HINDI_FIX_MAP = {
    "tune": "तूने", "mein": "में", "main": "मैं", "hain": "हैं", "hai": "है",
    "tha": "था", "thi": "थी", "hum": "हम", "tum": "तुम",
    "aap": "आप", "aapko": "आपको", "aapka": "आपका",
    "kya": "क्या", "kyon": "क्यों", "kaise": "कैसे", "kahan": "कहाँ", "kab": "कब", "kaun": "कौन",
    "haan": "हाँ", "nahi": "नहीं", "nahin": "नहीं",
    "magar": "मगर", "lekin": "लेकिन", "phir": "फिर", "jab": "जब",
    "yeh": "ये", "woh": "वो", "iska": "इसका", "uska": "उसका",
    "matlab": "मतलब", "samjha": "समझा", "samjhi": "समझी", "samajh": "समझ",
    "dekh": "देख", "dekha": "देखा", "suno": "सुनो", "bata": "बता", "bolo": "बोलो",
    "arre": "अरे", "yaar": "यार", "achha": "अच्छा", "theek": "ठीक",
    "bahut": "बहुत", "thoda": "थोड़ा", "zyada": "ज़्यादा",
    "aur": "और", "bhi": "भी", "toh": "तो", "sach": "सच",
}
_FIX_PATTERN = re.compile(r"\b(" + "|".join(HINDI_FIX_MAP.keys()) + r")\b", re.IGNORECASE)


def _fix_hinglish(text: str) -> str:
    return _FIX_PATTERN.sub(lambda m: HINDI_FIX_MAP.get(m.group(0).lower(), m.group(0)), text)


def _pace_for(line: str) -> float:
    """Pick a natural delivery pace based on the line's tone.
    Laughs/excitement → livelier; explanations → slightly slower for clarity."""
    lower = line.lower()
    if re.search(r"\bha+ha+\b|haha|hehe|lol", lower):
        return 1.12          # laughter — quick and light
    if line.count("!") >= 1 and "?" not in line:
        return 1.08          # excited / emphatic
    if line.endswith("?"):
        return 1.0           # question — natural rise from the "?"
    if len(line) > 180:
        return 0.93          # long explanation — slow down for clarity
    return 0.98


def synthesize_turn(speaker: str, line: str, turn_index: int, retries: int = 3) -> Path:
    voice = VOICE_MAP.get(speaker, "anushka")
    out_path = AUDIO_DIR / f"turn_{turn_index:03d}.wav"
    processed = _fix_hinglish(line)
    pace = _pace_for(line)

    for attempt in range(retries):
        try:
            res = requests.post(
                "https://api.sarvam.ai/text-to-speech",
                json={
                    "inputs": [processed],
                    "target_language_code": "hi-IN",
                    "speaker": voice,
                    "model": "bulbul:v2",
                    "pace": pace,
                    "loudness": 1.4,
                    "enable_preprocessing": True,
                },
                headers={"api-subscription-key": SARVAM_KEY},
                timeout=30,
            )
            if res.status_code == 200:
                out_path.write_bytes(base64.b64decode(res.json()["audios"][0]))
                return out_path
            print(f"  Turn {turn_index} attempt {attempt+1}: {res.status_code} {res.text[:100]}")
        except Exception as e:
            print(f"  Turn {turn_index} attempt {attempt+1} error: {type(e).__name__}")
        time.sleep(0.8 * (attempt + 1))

    raise RuntimeError(f"Sarvam TTS failed for turn {turn_index} after {retries} attempts")


def synthesize_all(script: list, on_progress=None) -> list:
    """Parallel Sarvam TTS — preserves order, reports as turns finish."""
    for f in list(AUDIO_DIR.glob("turn_*.wav")) + list(AUDIO_DIR.glob("turn_*.mp3")):
        f.unlink()

    total = len(script)
    paths: list = [None] * total
    done = 0
    lock = threading.Lock()

    with ThreadPoolExecutor(max_workers=MAX_PARALLEL) as executor:
        future_to_idx = {
            executor.submit(synthesize_turn, t["speaker"], t["line"], i): i
            for i, t in enumerate(script)
        }
        for future in as_completed(future_to_idx):
            idx = future_to_idx[future]
            paths[idx] = future.result()
            with lock:
                done += 1
                if on_progress:
                    on_progress(done, total)

    return paths


if __name__ == "__main__":
    test_script = [
        {"speaker": "Priya", "line": "Arre Arjun, aaj ka topic bahut interesting hai! Kya tune iske baare mein suna hai?"},
        {"speaker": "Arjun", "line": "Haha, bilkul Priya! Dekh, simple words mein samjhaata hoon — yeh concept actually humare roz ke life se juda hua hai, aur jab tu ise samjhegi na, toh tujhe lagega ki yeh toh kitna obvious tha."},
        {"speaker": "Priya", "line": "Sach mein? Toh phir batao na, yeh kaam kaise karta hai?"},
    ]
    start = time.time()
    paths = synthesize_all(test_script, on_progress=lambda c, t: print(f"  {c}/{t}"))
    print(f"\nDone in {time.time()-start:.1f}s")
    for p in paths:
        print(f"  {p} ({p.stat().st_size} bytes)")
