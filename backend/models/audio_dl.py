"""
Audio Deep Learning Inference (Wav2Vec2 Sliding-Window Classifier).

Uses MelodyMachine/Deepfake-audio-detection-V2 on 16 kHz mono waveforms with
up to 4 five-second windows batched for CPU efficiency.
"""

from typing import Any, Dict, List, Optional

import numpy as np
import torch

from backend.models.registry import ModelRegistry


def predict_audio_dl(y_16k: np.ndarray, registry: ModelRegistry) -> Optional[Dict[str, Any]]:
    """Runs chunked Wav2Vec2 deepfake classification on a 16 kHz float32 waveform."""
    if y_16k is None or len(y_16k) < 4000:
        return None

    bundle = registry.get_audio_wav2vec()
    if not bundle:
        return None

    extractor, model, fake_idx = bundle

    sr = 16000
    chunk_len = sr * 5  # 5-second windows
    min_len = sr * 1    # pad clips shorter than 1s

    chunks: List[np.ndarray] = []
    if len(y_16k) <= chunk_len:
        clip = y_16k
        if len(clip) < min_len:
            clip = np.pad(clip, (0, min_len - len(clip)))
        chunks.append(clip)
    else:
        max_chunks = 4
        starts = [int(round(s)) for s in np.linspace(0, max(0, len(y_16k) - chunk_len), max_chunks)]
        for st in starts:
            chunks.append(y_16k[st:st + chunk_len])

    inputs = extractor(chunks, sampling_rate=sr, return_tensors="pt", padding=True)
    inputs = {k: v.to(registry.device) for k, v in inputs.items()}

    with torch.inference_mode():
        logits = model(**inputs).logits
        probs = torch.softmax(logits, dim=-1)[:, fake_idx].detach().cpu().numpy()

    mean_fake_prob = float(np.mean(probs))
    max_fake_prob = float(np.max(probs))
    blended_prob = 0.65 * mean_fake_prob + 0.35 * max_fake_prob

    return {
        "wav2vecFakeProb": round(mean_fake_prob, 4),
        "wav2vecMaxProb": round(max_fake_prob, 4),
        "dlScore": int(round(float(np.clip(blended_prob * 100.0, 0.0, 99.0)))),
        "chunksEvaluated": len(chunks),
    }
