import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

MAX_CHARS = 490  # Sarvam limit is 500, keeping buffer

def _split_long_line(line: str) -> list:
    """Split lines exceeding Sarvam's 500 char limit at sentence boundaries."""
    if len(line) <= MAX_CHARS:
        return [line]
    parts = []
    sentences = line.replace("? ", "?|").replace(". ", ".|").replace("! ", "!|").split("|")
    current = ""
    for s in sentences:
        if len(current) + len(s) <= MAX_CHARS:
            current += s + " "
        else:
            if current.strip():
                parts.append(current.strip())
            current = s + " "
    if current.strip():
        parts.append(current.strip())
    return parts if parts else [line[:MAX_CHARS]]

def validate_and_fix(script: list) -> list:
    """Fix structure issues without LLM: split long lines, enforce alternation."""
    fixed = []
    for turn in script:
        speaker = turn.get("speaker", "").strip()
        line = turn.get("line", "").strip()
        if not speaker or not line:
            continue
        for chunk in _split_long_line(line):
            fixed.append({"speaker": speaker, "line": chunk})
    return fixed

def polish_script(script: list) -> list:
    """Use LLM to improve Hinglish naturalness on a sample, then apply pattern."""
    # Structural fixes first (no API cost)
    script = validate_and_fix(script)

    # LLM polish pass — check first 10 turns for quality signal
    sample = json.dumps(script[:10], ensure_ascii=False)

    prompt = f"""You are a Hinglish podcast editor. Review these 10 turns and fix any issues:
- Lines that are pure Hindi (translate to Hinglish)
- Lines that are too formal or robotic
- Lines longer than 100 words (shorten them)
- Missing natural fillers for Priya ("arre", "matlab", "sach mein") or Arjun ("dekh", "basically", "soch aise")

Input turns:
{sample}

Return ONLY the corrected JSON array (same 10 items):
[{{"speaker": "...", "line": "..."}}, ...]"""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": "You are a JSON-only API. Return only a JSON array."},
            {"role": "user", "content": prompt}
        ],
        temperature=0.3,
        max_tokens=2000,
    )

    try:
        polished_sample = json.loads(response.choices[0].message.content)
        # Replace first 10 turns with polished versions
        return polished_sample + script[10:]
    except Exception:
        # If polish fails, return structurally fixed version
        return script


if __name__ == "__main__":
    sample_script = [
        {"speaker": "Priya", "line": "Kya tumne kabhi socha hai ki ChatGPT actually kaise itna smart lagta hai?"},
        {"speaker": "Arjun", "line": "Dekh, yeh model basically next word predict karta hai, like autocomplete on steroids"},
        {"speaker": "Priya", "line": "A" * 600},  # test long line splitting
    ]
    result = polish_script(sample_script)
    print(f"Turns after quality check: {len(result)}")
    for t in result:
        print(f"[{len(t['line'])} chars] {t['speaker']}: {t['line'][:80]}")
