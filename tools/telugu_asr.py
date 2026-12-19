"""Offline Telugu CTC using the AI4Bharat IndicConformer ONNX export.
Model license, attribution and pinned download instructions are in README.md.
"""
import json
from functools import lru_cache
from pathlib import Path

import numpy as np
from faster_whisper.feature_extractor import FeatureExtractor

ROOT = Path(__file__).resolve().parents[1] / ".venv" / "indic-te"
FILTERS = FeatureExtractor.get_mel_filters(16000, 512, 80).astype(np.float32)
WINDOW = np.pad(np.hanning(401)[:-1], 56).astype(np.float32)


@lru_cache(maxsize=1)
def load():
    import onnxruntime as ort
    config = ort.SessionOptions()
    config.intra_op_num_threads = 3
    config.enable_cpu_mem_arena = False
    config.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
    vocabulary = json.loads((ROOT / "vocab.json").read_text(encoding="utf8"))
    model = ort.InferenceSession(str(ROOT / "model.onnx"), config, providers=["CPUExecutionProvider"])
    return model, vocabulary


def features(audio):
    emphasized = audio.copy()
    emphasized[1:] -= 0.97 * audio[:-1]
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(emphasized,256),512)[::160]
    spectrum = np.abs(np.fft.rfft(frames * WINDOW, axis=1)).astype(np.float32)
    mel = np.log(FILTERS @ (spectrum.T ** 2) + 2**-24)
    return (mel - mel.mean(axis=1, keepdims=True)) / (mel.std(axis=1, ddof=1, keepdims=True) + 1e-5)


def decode(audio):
    model, vocab = load()
    mel = features(audio)
    outputs = model.run(None, {"audio_signal":mel[None], "length":np.array([mel.shape[1]],dtype=np.int64)})
    logits = outputs[0][0]
    if logits.shape[1] != len(vocab)+1:
        raise ValueError("Unexpected Telugu vocabulary")
    ids = logits.argmax(axis=-1)
    tokens = ids[np.r_[True, ids[1:] != ids[:-1]]]
    return "".join(vocab[i] for i in tokens if 0 < i < len(vocab)).replace("▁"," ").strip()
