"""One local dictation. Read bounded 16 kHz mono PCM16 from stdin, emit UTF-8 text."""
import sys
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


def transcribe(pcm, language):
    if language not in {"en", "te", "hi", "ta"} or len(pcm) % 2 or len(pcm) > 32_000 * 61:
        raise ValueError("Invalid audio")
    audio = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768
    if audio.size < 4800 or np.max(np.abs(audio)) < 0.001:
        return ""
    model = WhisperModel(
        str(Path(__file__).resolve().parents[1] / ".venv" / "whisper-small"),
        device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True,
    )
    segments, _ = model.transcribe(
        audio, language=language, beam_size=3, vad_filter=True,
        condition_on_previous_text=False, temperature=0,
        vad_parameters={"min_silence_duration_ms": 500},
    )
    return " ".join(s.text.strip() for s in segments if s.no_speech_prob < 0.75).strip()


if __name__ == "__main__":
    print(transcribe(sys.stdin.buffer.read(32_000 * 61 + 1), sys.argv[1]))
