"""
Image Deep Learning Inference + ViT Attention Rollout Localization.

Combines two complementary pre-trained Vision Transformers:
1. prithivMLmods/Deep-Fake-Detector-v2-Model (ViT-Base) -> facial/deepfake manipulation
2. Organika/sdxl-detector (Swin Transformer) -> AI-generated diffusion imagery

Extracts CLS-to-patch attention rollout from ViT to pinpoint which visual region
drove the neural prediction and renders a compact AI saliency overlay.
"""

import math
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
import torch
from PIL import Image

from backend.forensics.image_signals import encode_preview_b64, quadrant_name
from backend.models.registry import ModelRegistry


def _compute_vit_attention_regions(
    attentions: Tuple[torch.Tensor, ...],
    pil_rgb: Image.Image,
    fake_prob: float,
) -> Tuple[Optional[str], List[Dict[str, Any]]]:
    """
    Computes ViT attention rollout across the last 4 transformer layers and extracts
    the highest-salience patch cluster as a localized bounding box.
    """
    if not attentions:
        return None, []

    try:
        # Take last 4 layers: each tensor has shape [1, heads, tokens, tokens]
        selected = attentions[-4:]
        rollout = None
        for attn in selected:
            # Mean across attention heads -> [tokens, tokens]
            a_mean = attn[0].mean(dim=0)
            # Residual connection + row normalization
            eye = torch.eye(a_mean.size(0), device=a_mean.device)
            a_aug = 0.5 * a_mean + 0.5 * eye
            a_aug = a_aug / (a_aug.sum(dim=-1, keepdim=True) + 1e-8)
            rollout = a_aug if rollout is None else torch.matmul(a_aug, rollout)

        # CLS token attention over spatial patches (skip CLS token at index 0)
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

        # Render blended saliency heatmap over resized RGB preview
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
                        f"Vision Transformer attention rollout concentrated strongly in the {loc.lower()} zone "
                        f"(model fake score: {round(fake_prob * 100, 1)}%)."
                    ),
                    "humanReason": (
                        f"The deep learning model focused most heavily on the {loc.lower()} part of the image, "
                        "where texture or facial details match synthetic generation patterns."
                    ),
                })

        return saliency_b64, regions
    except Exception:
        return None, []


def _center_subject_crop(pil_rgb: Image.Image, scale: float = 0.68) -> Image.Image:
    """Crops central subject region (improves webcam portrait & video frame accuracy)."""
    w, h = pil_rgb.size
    cw, ch = max(32, int(w * scale)), max(32, int(h * scale))
    left = max(0, (w - cw) // 2)
    top = max(0, (h - ch) // 2)
    return pil_rgb.crop((left, top, left + cw, top + ch))


def predict_image_dl(pil_rgb: Image.Image, registry: ModelRegistry) -> Optional[Dict[str, Any]]:
    """
    Runs dual pre-trained Vision Transformer inference with multi-crop (full + center subject)
    batching on a PIL RGB image. Returns None if DL is disabled or models could not be loaded.
    """
    vit_bundle = registry.get_image_vit()
    swin_bundle = registry.get_image_swin()
    if not vit_bundle and not swin_bundle:
        return None

    center_rgb = _center_subject_crop(pil_rgb, scale=0.68)
    batch_imgs = [pil_rgb, center_rgb]

    vit_prob: Optional[float] = None
    swin_prob: Optional[float] = None
    saliency_b64: Optional[str] = None
    attn_regions: List[Dict[str, Any]] = []

    if vit_bundle:
        proc, model, fake_idx = vit_bundle
        inputs = proc(images=batch_imgs, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            outputs = model(**inputs, output_attentions=True)
            probs = torch.softmax(outputs.logits, dim=-1)[:, fake_idx].detach().cpu().tolist()
            # Combine full-frame and center-crop probabilities cleanly
            vit_prob = float(0.45 * probs[0] + 0.55 * probs[1])
        # Slice attention tensors to index 0 (full frame) for spatial saliency mapping
        full_attns = tuple(a[:1] for a in outputs.attentions) if outputs.attentions else ()
        saliency_b64, attn_regions = _compute_vit_attention_regions(full_attns, pil_rgb, vit_prob)

    if swin_bundle:
        proc, model, fake_idx = swin_bundle
        inputs = proc(images=batch_imgs, return_tensors="pt").to(registry.device)
        with torch.inference_mode():
            outputs = model(**inputs)
            probs = torch.softmax(outputs.logits, dim=-1)[:, fake_idx].detach().cpu().tolist()
            swin_prob = float(0.50 * probs[0] + 0.50 * probs[1])

    probs_present = [p for p in (vit_prob, swin_prob) if p is not None]
    mean_prob = sum(probs_present) / len(probs_present)
    max_prob = max(probs_present)

    if vit_prob is not None and swin_prob is not None:
        if vit_prob >= 0.55 and swin_prob >= 0.55:
            consensus = "BOTH_FAKE"
            ensemble_prob = 0.55 * max_prob + 0.45 * mean_prob
        elif vit_prob < 0.40 and swin_prob < 0.40:
            consensus = "BOTH_REAL"
            ensemble_prob = mean_prob
        else:
            consensus = "SPLIT"
            # If one detector is strongly confident (>0.82), honor it partially without letting noise dominate
            ensemble_prob = (0.60 * max_prob + 0.40 * mean_prob) if max_prob >= 0.82 else mean_prob
    else:
        consensus = "SINGLE_MODEL"
        ensemble_prob = mean_prob

    return {
        "vitFakeProb": round(vit_prob, 4) if vit_prob is not None else None,
        "swinFakeProb": round(swin_prob, 4) if swin_prob is not None else None,
        "dlScore": int(round(ensemble_prob * 100.0)),
        "consensus": consensus,
        "aiSaliencyBase64": saliency_b64,
        "aiAttentionRegions": attn_regions,
    }
