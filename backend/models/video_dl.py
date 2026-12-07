"""
Video Deep Learning Inference (3-Model Batched Keyframe Vision Ensemble).

Evaluates up to 8 evenly spaced center-focused keyframes through:
- dima806/deepfake_vs_real_image_detection
- Organika/sdxl-detector
- prithivMLmods/Deep-Fake-Detector-v2-Model
using per-frame 2-of-3 majority voting + median aggregation so low-light webcam
streams do not false-trigger from a single biased classifier.
"""

from typing import Any, Dict, List, Optional

import numpy as np
import torch
from PIL import Image

from backend.models.image_dl import center_subject_crop, fuse_three_vision_probs
from backend.models.registry import ModelRegistry


def predict_video_dl(sampled_pil_rgb: List[Image.Image], registry: ModelRegistry) -> Optional[Dict[str, Any]]:
    """Runs batched 3-model PyTorch inference over sampled video frames."""
    if not sampled_pil_rgb:
        return None

    dima_bundle = registry.get_image_dima()
    swin_bundle = registry.get_image_swin()
    vit_bundle = registry.get_image_vit()
    if not dima_bundle and not swin_bundle and not vit_bundle:
        return None

    max_dl_frames = 8
    if len(sampled_pil_rgb) > max_dl_frames:
        idxs = sorted({int(round(i)) for i in np.linspace(0, len(sampled_pil_rgb) - 1, max_dl_frames)})
    else:
        idxs = list(range(len(sampled_pil_rgb)))

    # Use center 78% crop so webcam room edges don't dominate face/subject classification
    frames = [center_subject_crop(sampled_pil_rgb[i], scale=0.78) for i in idxs]
    n_frames = len(frames)

    per_model_probs: List[np.ndarray] = []

    for bundle in (dima_bundle, swin_bundle, vit_bundle):
        if bundle is None:
            continue
        proc, model, fake_idx = bundle
        inputs = proc(images=frames, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            logits = model(**inputs).logits
            probs = torch.softmax(logits, dim=-1)[:, fake_idx].detach().cpu().numpy()
        per_model_probs.append(probs)

    frame_probs_list: List[float] = []
    frame_consensuses: List[str] = []
    for f_i in range(n_frames):
        model_scores = [float(arr[f_i]) for arr in per_model_probs]
        fp, cons = fuse_three_vision_probs(model_scores)
        frame_probs_list.append(fp)
        frame_consensuses.append(cons)

    frame_probs = np.array(frame_probs_list, dtype=np.float32)
    mean_prob = float(np.mean(frame_probs))
    p90_prob = float(np.percentile(frame_probs, 90))
    dl_jitter = float(np.std(frame_probs))
    peak_local_idx = int(np.argmax(frame_probs))
    peak_orig_idx = idxs[peak_local_idx]

    all_interp = np.interp(
        np.arange(len(sampled_pil_rgb), dtype=np.float32),
        np.array(idxs, dtype=np.float32),
        frame_probs,
    )

    dl_score = int(round(float(np.clip((0.65 * mean_prob + 0.35 * p90_prob) * 100.0, 0.0, 99.0))))
    majority_fake_frames = sum(1 for c in frame_consensuses if c in {"MAJORITY_FAKE", "BOTH_FAKE"})

    return {
        "dlScore": dl_score,
        "meanFakeProb": round(mean_prob, 4),
        "p90FakeProb": round(p90_prob, 4),
        "dlTemporalJitter": round(dl_jitter, 4),
        "majorityFakeFrames": majority_fake_frames,
        "peakFrameLocalIdx": peak_orig_idx,
        "interpolatedFrameScores": [int(round(float(x) * 100.0)) for x in all_interp],
        "framesEvaluated": n_frames,
    }
