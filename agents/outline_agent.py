import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def create_outline(ingestion_result: dict) -> dict:
    title = ingestion_result["title"]
    clean_text = ingestion_result["clean_text"]
    key_facts = "\n".join(f"- {f}" for f in ingestion_result["key_facts"])

    prompt = f"""You are a podcast producer. Create a 3-act outline for a 5-minute Hinglish podcast episode.

Topic: {title}
Key Facts:
{key_facts}

Summary:
{clean_text[:3000]}

Return ONLY this JSON schema:
{{
  "topic": "one-line topic description",
  "hook": "a provocative opening question that grabs attention in first 10 seconds",
  "discussion_points": ["act 1 point", "act 2 point", "act 3 point"],
  "takeaway": "single most important thing the listener remembers after the episode"
}}

Rules:
- discussion_points must be exactly 3 items
- hook must be a question
- takeaway must be one sentence
- No markdown, only JSON"""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": "You are a JSON-only API. Output only valid JSON."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        temperature=0.3,
    )

    return json.loads(response.choices[0].message.content)


if __name__ == "__main__":
    sample = {
        "title": "Artificial Intelligence",
        "clean_text": "AI is the simulation of human intelligence by machines. It includes machine learning, deep learning, and natural language processing. AI is transforming industries from healthcare to finance.",
        "key_facts": [
            "AI can perform tasks like image recognition and language translation",
            "Machine learning is a subset of AI that learns from data",
            "Deep learning uses neural networks with many layers",
            "AI is being used in healthcare for drug discovery",
            "GPT models are large language models trained on internet data"
        ]
    }
    result = create_outline(sample)
    print("Topic:", result["topic"])
    print("Hook:", result["hook"])
    print("Discussion Points:")
    for p in result["discussion_points"]:
        print(" -", p)
    print("Takeaway:", result["takeaway"])
