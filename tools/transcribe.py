"""Local dictation worker. Read bounded 16 kHz mono PCM16 from stdin, emit UTF-8 text."""
import sys
import struct
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


@lru_cache(maxsize=1)
def recognizer():
    return WhisperModel(
        str(Path(__file__).resolve().parents[1] / ".venv" / "whisper-small"),
        device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True,
    )


def valid_telugu(text):
    letters = sum(c.isalpha() for c in text)
    telugu = sum("అ" <= c <= "హ" for c in text)
    if not telugu or telugu < letters * 0.45:
        return False
    # Catch repeated syllables, combining marks and whole phrase loops.
    compact = re.sub(r"[^ఀ-౿]", "", unicodedata.normalize("NFC", text))
    return not (re.search(r"(.{1,12})\1{4,}", compact) or
                re.search(r"(.{13,50})\1{2,}", compact))


def transcribe(pcm, language, preview=False):
    if language not in {"en", "te"} or len(pcm) % 2 or len(pcm) > 32_000 * 61:
        raise ValueError("Invalid audio")
    audio = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768
    if audio.size < 4800 or np.max(np.abs(audio)) < 0.001:
        return ""
    # Raise quiet speech without amplifying low-level noise indefinitely.
    peak = float(np.max(np.abs(audio)))
    if peak < 0.25:
        audio *= min(6.0, 0.25 / peak)
    if language == "te":
        import telugu_asr
        if (telugu_asr.ROOT / "model.onnx").exists():
            from faster_whisper.vad import get_speech_timestamps, collect_chunks
            regions = get_speech_timestamps(audio, min_silence_duration_ms=500,
                min_speech_duration_ms=180, max_speech_duration_s=14, speech_pad_ms=260)
            if not regions:
                return ""
            chunks, _ = collect_chunks(audio, regions, max_duration=15)
            parts = [telugu_asr.decode(chunk) for chunk in chunks]
            return " ".join(parts) if all(valid_telugu(s) for s in parts) else ""
    segments, _ = recognizer().transcribe(
        audio, language=language, beam_size=1 if preview else 5, vad_filter=True,
        condition_on_previous_text=False, temperature=0,
        no_repeat_ngram_size=4 if language == "te" else 0,
        repetition_penalty=1.15 if language == "te" else 1.0,
        vad_parameters={"min_silence_duration_ms": 450, "speech_pad_ms": 300},
    )
    text = " ".join(s.text.strip() for s in segments if s.no_speech_prob < 0.65 and s.avg_logprob > -1.0).strip()
    return text if language != "te" or valid_telugu(text) else ""


def serve():
    recognizer()  # Load without opening a microphone.
    stream = sys.stdin.buffer
    while header := stream.read(7):
        size, lang, preview = struct.unpack(">I2s?", header)
        if size > 32_000 * 61:
            raise ValueError("Invalid frame")
        pcm = stream.read(size)
        if len(pcm) != size:
            return
        result = transcribe(pcm, lang.decode("ascii"), preview)
        print(" ".join(result.split()), flush=True)
        del result, pcm


if __name__ == "__main__":
    if sys.argv[1] == "--serve":
        serve()
    else:
        print(transcribe(sys.stdin.buffer.read(32_000 * 61 + 1), sys.argv[1]))
