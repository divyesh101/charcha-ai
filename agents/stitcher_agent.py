import os
import static_ffmpeg
static_ffmpeg.add_paths()

from pathlib import Path
from pydub import AudioSegment
from pydub.effects import normalize
from dotenv import load_dotenv

load_dotenv()

OUTPUT_DIR = Path("outputs")
AUDIO_DIR = OUTPUT_DIR / "audio"

SILENCE_BETWEEN_TURNS = 350   # ms
SILENCE_SPEAKER_CHANGE = 550  # ms — longer pause when speaker switches


def stitch(wav_paths: list, script: list, output_filename: str = "podcast_final.mp3") -> dict:
    """
    Concatenate wav files with natural pauses, export as MP3.
    Returns dict with mp3_path, total_duration_ms, and per-turn timings for subtitle sync.
    """
    if not wav_paths:
        raise ValueError("No audio files to stitch")

    combined = AudioSegment.empty()
    short_silence = AudioSegment.silent(duration=SILENCE_BETWEEN_TURNS)
    speaker_silence = AudioSegment.silent(duration=SILENCE_SPEAKER_CHANGE)
    timings = []

    for i, wav_path in enumerate(wav_paths):
        # from_file auto-detects format (mp3, wav, etc) via ffmpeg
        segment = AudioSegment.from_file(str(wav_path))
        segment = normalize(segment)

        start_ms = len(combined)
        combined += segment
        end_ms = len(combined)

        timings.append({
            "index": i,
            "speaker": script[i]["speaker"],
            "line": script[i]["line"],
            "start_ms": start_ms,
            "end_ms": end_ms,
        })

        if i < len(wav_paths) - 1:
            current_speaker = script[i]["speaker"]
            next_speaker = script[i + 1]["speaker"]
            combined += speaker_silence if current_speaker != next_speaker else short_silence

    out_path = OUTPUT_DIR / output_filename
    combined.export(str(out_path), format="mp3", bitrate="128k")
    duration_ms = len(combined)
    print(f"Podcast exported: {out_path} ({duration_ms/1000:.1f}s, {out_path.stat().st_size // 1024}KB)")

    return {
        "mp3_path": out_path,
        "duration_ms": duration_ms,
        "timings": timings,
    }


if __name__ == "__main__":
    wav_files = sorted(list(AUDIO_DIR.glob("turn_*.wav")) + list(AUDIO_DIR.glob("turn_*.mp3")))
    if not wav_files:
        print("No wav files found in outputs/audio/. Run tts_agent first.")
    else:
        dummy_script = [{"speaker": "Priya" if i % 2 == 0 else "Arjun", "line": ""} for i in range(len(wav_files))]
        result = stitch(wav_files, dummy_script)
        print(f"Done: {result['mp3_path']} ({len(result['timings'])} turns timed)")
