import os
from dotenv import load_dotenv
load_dotenv()

from groq import Groq
import requests

# Test Groq
try:
    c = Groq(api_key=os.getenv("GROQ_API_KEY"))
    r = c.chat.completions.create(model="llama-3.3-70b-versatile", messages=[{"role":"user","content":"say OK"}], max_tokens=5)
    print("GROQ (70b): OK -", r.choices[0].message.content.strip())
except Exception as e:
    print(f"GROQ: FAIL - {e}")

# Test Sarvam
try:
    res = requests.post(
        "https://api.sarvam.ai/text-to-speech",
        json={"inputs": ["hello"], "target_language_code": "hi-IN", "speaker": "anushka", "model": "bulbul:v2"},
        headers={"api-subscription-key": os.getenv("SARVAM_API_KEY")}
    )
    print("SARVAM: OK" if res.status_code == 200 else f"SARVAM: FAIL - {res.status_code} {res.text[:200]}")
except Exception as e:
    print(f"SARVAM: FAIL - {e}")
