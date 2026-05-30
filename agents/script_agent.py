import os
import json
from mistralai import Mistral
from dotenv import load_dotenv

load_dotenv()

client = Mistral(api_key=os.getenv("MISTRAL_API_KEY"))

def write_script(outline: dict) -> list:
    discussion = "\n".join(f"{i+1}. {p}" for i, p in enumerate(outline["discussion_points"]))

    prompt = f"""You are writing a script for an educational Hinglish podcast called "Charcha AI".
The goal: explain the topic so clearly and simply that a complete beginner fully understands it by the end.

Topic: {outline["topic"]}
Opening Hook: {outline["hook"]}
Discussion Points:
{discussion}
Closing Takeaway: {outline["takeaway"]}

THE TWO HOSTS:
- Priya (HOST / QUESTIONER): curious, energetic, asks SHORT questions on behalf of the listener.
  Her turns are short (1-2 sentences). She reacts, pushes for clarity, asks "woh kaise?", "matlab?",
  "ek example do na", "sach mein?". She represents the confused beginner.
- Arjun (EXPERT / ANSWERER): the knowledgeable one. He SPEAKS MORE — his turns are longer and detailed
  (3-5 sentences). He explains step by step, in SIMPLE words, always with a real-life desi analogy or
  example so the concept becomes obvious. He breaks complex ideas into easy pieces.

STRUCTURE (follow this order):
1. INTRO NOTE (turns 1-3): Priya opens by welcoming listeners to "Charcha AI", introduces the topic in
   one excited line, and Arjun gives a warm one-line "aaj hum samjhenge..." setup. Then Priya asks the hook.
2. BODY (bulk of turns): Priya asks, Arjun explains in detail+simple words. Cover every discussion point
   thoroughly. Each concept must be explained with an analogy so a beginner gets it.
3. OUTRO (last 2-3 turns): Arjun summarizes the takeaway in simple words, Priya thanks listeners and
   signs off with "phir milenge agli charcha mein!".

DIALOGUE RULES:
- Produce 55-65 turns total. Alternate Priya/Arjun, Priya first.
- Arjun's turns are clearly LONGER than Priya's (he is the expert who explains in depth).
- Natural Hinglish — English sentences with Hindi connective words. NOT formal/translated Hindi.
- GOOD: "Dekh, yeh basically aise kaam karta hai — soch jaise tu Maggi banati hai, step by step."
- BAD: "Yeh is prakaar kaarya karta hai."
- Explain in SIMPLE words. No jargon without immediately explaining it with an example.

NATURAL DELIVERY (write these directly into the lines so the voice sounds human):
- Laughter: write "haha" or "hahaha" where it's genuinely funny.
- Emphasis: use "!" for excitement and emphatic words like "bilkul!", "exactly!", "wow!".
- Questions: always end Priya's questions with "?".
- Thinking fillers: "hmm", "achha toh", "dekh na" make it feel real.
- Include at least one genuinely funny desi analogy that makes both laugh.

Return ONLY this JSON:
{{"script": [{{"speaker": "Priya", "line": "..."}}, {{"speaker": "Arjun", "line": "..."}}, ...]}}

Do not stop early. Make Arjun's explanations rich and complete."""

    response = client.chat.complete(
        model="mistral-large-latest",
        messages=[
            {"role": "system", "content": "You are a JSON-only API. Output complete JSON only. Arjun (expert) always speaks more and explains in detail; Priya (questioner) asks short questions. Never truncate."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        temperature=0.7,
        max_tokens=16000,
    )

    data = json.loads(response.choices[0].message.content)
    return data["script"]


if __name__ == "__main__":
    sample_outline = {
        "topic": "How Large Language Models work",
        "hook": "Kya tumne kabhi socha hai ki ChatGPT actually kaise itna smart lagta hai?",
        "discussion_points": [
            "What are tokens and how LLMs predict the next word",
            "How training on billions of documents creates emergent intelligence",
            "Why LLMs hallucinate and what that means for trust"
        ],
        "takeaway": "LLMs are incredibly powerful pattern matchers, but they don't truly understand — knowing this makes you a smarter user."
    }
    script = write_script(sample_outline)
    print(f"Total turns: {len(script)}")
    for turn in script[:6]:
        print(f"{turn['speaker']}: {turn['line']}")
    print("...")
    print(f"{script[-1]['speaker']}: {script[-1]['line']}")
