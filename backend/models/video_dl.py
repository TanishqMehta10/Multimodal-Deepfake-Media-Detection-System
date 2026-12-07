"""
Video Deep Learning Inference (Batched Keyframe Vision Ensemble).

Evaluates up to 8 evenly spaced keyframes from the video in a single vectorized
PyTorch batch through DeepFake ViT + AI-Image Swin for fast CPU execution.
"""

from typing import Any, Dict, List, Optional

import numpy as np
import torch
from PIL import Image

from backend.models.registry import ModelRegistry


def predict_video_dl(sampled_pil_rgb: List[Image.Image], registry: ModelRegistry) -> Optional[Dict[str, Any]]:
    """Runs batched PyTorch inference over sampled video frames."""
    if not sampled_pil_rgb:
        return None

    vit_bundle = registry.get_image_vit()
    swin_bundle = registry.get_image_swin()
    if not vit_bundle and not swin_bundle:
        return None

    # Cap to 8 evenly spaced frames for bounded CPU latency
    max_dl_frames = 8
    if len(sampled_pil_rgb) > max_dl_frames:
        idxs = sorted({int(round(i)) for i in np.linspace(0, len(sampled_pil_rgb) - 1, max_dl_frames)})
    else:
        idxs = list(range(len(sampled_pil_rgb)))

    frames = [sampled_pil_rgb[i] for i in idxs]
    n_frames = len(frames)

    vit_probs = np.zeros(n_frames, dtype=np.float32)
    swin_probs = np.zeros(n_frames, dtype=np.float32)
    has_vit, has_swin = False, False

    if vit_bundle:
        proc, model, fake_idx = vit_bundle
        inputs = proc(images=frames, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            logits = model(**inputs).logits
            probs = torch.softmax(logits, dim=-1)[:, fake_idx].detach().cpu().numpy()
        vit_probs = probs
        has_vit = True

    if swin_bundle:
        proc, model, fake_idx = swin_bundle
        inputs = proc(images=frames, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            logits = model(**inputs).logits
            probs = torch.softmax(logits, dim=-1)[:, fake_idx].detach().cpu().numpy()
        swin_probs = probs
        has_swin = True

    if has_vit and has_swin:
        frame_probs = 0.55 * np.maximum(vit_probs, swin_probs) + 0.45 * (0.5 * vit_probs + 0.5 * swin_probs)
    elif has_vit:
        frame_probs = vit_probs
    else:
        frame_probs = swin_probs

    mean_prob = float(np.mean(frame_probs))
    p90_prob = float(np.percentile(frame_probs, 90))
    dl_jitter = float(np.std(frame_probs))
    peak_local_idx = int(np.argmax(frame_probs))
    peak_orig_idx = idxs[peak_local_idx]

    # Map per-sampled-frame DL probabilities back across all sampled frames via linear interp
    all_interp = np.interp(
        np.arange(len(sampled_pil_rgb), dtype=np.float32),
        np.array(idxs, dtype=np.float32),
        frame_probs.astype(np.float32),
    )

    dl_score = int(round(float(np.clip((0.60 * mean_prob + 0.40 * p90_prob) * 100.0, 0.0, 99.0))))

    return {
        "dlScore": dl_score,
        "meanFakeProb": round(mean_prob, 4),
        "p90FakeProb": round(p90_prob, 4),
        "dlTemporalJitter": round(dl_jitter, 4),
        "peakFrameLocalIdx": peak_orig_idx,
        "interpolatedFrameScores": [int(round(float(x) * 100.0)) for x in all_interp],
        "framesEvaluated": n_frames,
    }
