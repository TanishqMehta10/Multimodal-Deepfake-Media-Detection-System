"""
Image Deep Learning Inference (3-Model Majority Ensemble + ViT Attention Rollout).

Combines three complementary pre-trained Vision Transformers with multi-crop
batching [full_frame, center_subject_crop]:
1. dima806/deepfake_vs_real_image_detection (ViT-Base)
2. Organika/sdxl-detector (Swin Transformer)
3. prithivMLmods/Deep-Fake-Detector-v2-Model (ViT-Base + CLS Attention Rollout)

Using 2-of-3 majority voting + median aggregation prevents single-model bias on
low-light webcam scenes while maintaining high recall on real deepfakes & AI art.
"""

import math
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
import torch
from PIL import Image

from backend.forensics.image_signals import encode_preview_b64, quadrant_name
from backend.models.registry import ModelRegistry


def center_subject_crop(pil_rgb: Image.Image, scale: float = 0.68) -> Image.Image:
    """Crops central subject region (improves webcam portrait & video frame accuracy)."""
    w, h = pil_rgb.size
    cw, ch = max(32, int(w * scale)), max(32, int(h * scale))
    left = max(0, (w - cw) // 2)
    top = max(0, (h - ch) // 2)
    return pil_rgb.crop((left, top, left + cw, top + ch))


def fuse_three_vision_probs(probs_list: List[float]) -> Tuple[float, str]:
    """
    Aggregates 1-3 Vision model fake probabilities using median + majority voting.
    Returns (fused_probability_0_to_1, consensus_label).
    """
    if not probs_list:
        return 0.0, "NONE"
    if len(probs_list) == 1:
        return float(probs_list[0]), "SINGLE_MODEL"

    arr = sorted(float(p) for p in probs_list)
    median_p = float(np.median(arr))
    fake_votes = sum(1 for p in arr if p >= 0.52)
    real_votes = sum(1 for p in arr if p <= 0.32)

    if len(arr) >= 3:
        if fake_votes >= 2:
            # At least 2 of 3 models flag fake
            top2_mean = (arr[-1] + arr[-2]) / 2.0
            return float(0.55 * top2_mean + 0.45 * median_p), "MAJORITY_FAKE"
        if real_votes >= 2:
            # At least 2 of 3 models agree strongly authentic -> ignore single outlier
            bottom2_mean = (arr[0] + arr[1]) / 2.0
            return float(0.75 * bottom2_mean + 0.25 * median_p), "MAJORITY_REAL"
        return median_p, "SPLIT"

    # 2-model fallback
    mean_p = sum(arr) / 2.0
    if fake_votes == 2:
        return float(0.55 * arr[-1] + 0.45 * mean_p), "BOTH_FAKE"
    if real_votes == 2:
        return mean_p, "BOTH_REAL"
    return median_p, "SPLIT"


def _compute_vit_attention_regions(
    attentions: Tuple[torch.Tensor, ...],
    pil_rgb: Image.Image,
    fake_prob: float,
) -> Tuple[Optional[str], List[Dict[str, Any]]]:
    """Computes ViT attention rollout across the last 4 layers for visual localization."""
    if not attentions:
        return None, []

    try:
        selected = attentions[-4:]
        rollout = None
        for attn in selected:
            a_mean = attn[0].mean(dim=0)
            eye = torch.eye(a_mean.size(0), device=a_mean.device)
            a_aug = 0.5 * a_mean + 0.5 * eye
            a_aug = a_aug / (a_aug.sum(dim=-1, keepdim=True) + 1e-8)
            rollout = a_aug if rollout is None else torch.matmul(a_aug, rollout)

        cls_attn = rollout[0, 1:].detach().cpu().numpy()
        grid_size = int(round(math.sqrt(cls_attn.shape[0])))
        if grid_size * grid_size != cls_attn.shape[0]:
            return None, []

        attn_map = cls_attn.reshape(grid_size, grid_size).astype(np.float32)
        attn_map = cv2.GaussianBlur(attn_map, (3, 3), 0.7)
        a_min, a_max = float(attn_map.min()), float(attn_map.max())
        if a_max - a_min < 1e-8:
            return None, []
        attn_norm = (attn_map - a_min) / (a_max - a_min)

        rgb_np = np.array(pil_rgb)
        h, w = rgb_np.shape[:2]
        scale = min(1.0, 480.0 / max(h, w))
        pw, ph = max(32, int(w * scale)), max(32, int(h * scale))
        bgr_preview = cv2.resize(cv2.cvtColor(rgb_np, cv2.COLOR_RGB2BGR), (pw, ph), interpolation=cv2.INTER_AREA)
        heat_up = cv2.resize(attn_norm, (pw, ph), interpolation=cv2.INTER_CUBIC)
        heat_u8 = np.clip(heat_up * 255.0, 0, 255).astype(np.uint8)
        heat_color = cv2.applyColorMap(heat_u8, cv2.COLORMAP_JET)
        blended = cv2.addWeighted(bgr_preview, 0.55, heat_color, 0.45, 0)
        saliency_b64 = encode_preview_b64(blended, max_dim=480)

        regions: List[Dict[str, Any]] = []
        if fake_prob >= 0.50:
            thresh = float(np.percentile(attn_norm, 82))
            mask = (attn_norm >= thresh).astype(np.uint8)
            num_labels, _, stats, _ = cv2.connectedComponentsWithStats(mask)
            candidates = []
            for lbl in range(1, num_labels):
                x0, y0, bw, bh, area = stats[lbl]
                if area < 2:
                    continue
                x_pct = round(max(1.0, (x0 / grid_size) * 100.0), 1)
                y_pct = round(max(1.0, (y0 / grid_size) * 100.0), 1)
                w_pct = round(min(100.0 - x_pct, max(12.0, (bw / grid_size) * 100.0)), 1)
                h_pct = round(min(100.0 - y_pct, max(12.0, (bh / grid_size) * 100.0)), 1)
                score = float(attn_norm[y0:y0 + bh, x0:x0 + bw].max())
                candidates.append((score, x_pct, y_pct, w_pct, h_pct))

            candidates.sort(reverse=True)
            for idx, (score, xp, yp, wp, hp) in enumerate(candidates[:2]):
                loc = quadrant_name(xp + wp / 2.0, yp + hp / 2.0)
                regions.append({
                    "id": f"dl-attn-{idx + 1}",
                    "x": xp,
                    "y": yp,
                    "width": wp,
                    "height": hp,
                    "locationName": loc,
                    "label": f"Neural Attention Focus ({loc})",
                    "severity": "HIGH" if fake_prob >= 0.72 else "MEDIUM",
                    "description": (
                        f"Vision Transformer attention rollout concentrated in the {loc.lower()} zone "
                        f"(ensemble risk: {round(fake_prob * 100, 1)}%)."
                    ),
                    "humanReason": (
                        f"The deep learning ensemble focused most heavily on the {loc.lower()} part of the image, "
                        "where texture or facial details match synthetic generation patterns."
                    ),
                })

        return saliency_b64, regions
    except Exception:
        return None, []


def predict_image_dl(pil_rgb: Image.Image, registry: ModelRegistry) -> Optional[Dict[str, Any]]:
    """Runs 3-model multi-crop Vision Transformer inference on a PIL RGB image."""
    dima_bundle = registry.get_image_dima()
    swin_bundle = registry.get_image_swin()
    vit_bundle = registry.get_image_vit()
    if not dima_bundle and not swin_bundle and not vit_bundle:
        return None

    center_rgb = center_subject_crop(pil_rgb, scale=0.68)
    batch_imgs = [pil_rgb, center_rgb]

    dima_prob: Optional[float] = None
    swin_prob: Optional[float] = None
    vit_prob: Optional[float] = None
    saliency_b64: Optional[str] = None
    attn_regions: List[Dict[str, Any]] = []

    if dima_bundle:
        proc, model, fake_idx = dima_bundle
        inputs = proc(images=batch_imgs, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            probs = torch.softmax(model(**inputs).logits, dim=-1)[:, fake_idx].detach().cpu().tolist()
            dima_prob = float(0.45 * probs[0] + 0.55 * probs[1])

    if swin_bundle:
        proc, model, fake_idx = swin_bundle
        inputs = proc(images=batch_imgs, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            probs = torch.softmax(model(**inputs).logits, dim=-1)[:, fake_idx].detach().cpu().tolist()
            swin_prob = float(0.50 * probs[0] + 0.50 * probs[1])

    vit_attns = None
    if vit_bundle:
        proc, model, fake_idx = vit_bundle
        inputs = proc(images=batch_imgs, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            outputs = model(**inputs, output_attentions=True)
            probs = torch.softmax(outputs.logits, dim=-1)[:, fake_idx].detach().cpu().tolist()
            vit_prob = float(0.45 * probs[0] + 0.55 * probs[1])
            vit_attns = tuple(a[:1] for a in outputs.attentions) if outputs.attentions else ()

    probs_present = [p for p in (dima_prob, swin_prob, vit_prob) if p is not None]
    ensemble_prob, consensus = fuse_three_vision_probs(probs_present)

    if vit_attns:
        saliency_b64, attn_regions = _compute_vit_attention_regions(vit_attns, pil_rgb, ensemble_prob)

    return {
        "dimaFakeProb": round(dima_prob, 4) if dima_prob is not None else None,
        "swinFakeProb": round(swin_prob, 4) if swin_prob is not None else None,
        "vitFakeProb": round(vit_prob, 4) if vit_prob is not None else None,
        "dlScore": int(round(ensemble_prob * 100.0)),
        "consensus": consensus,
        "aiSaliencyBase64": saliency_b64,
        "aiAttentionRegions": attn_regions,
    }
