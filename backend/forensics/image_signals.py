"""
Image Digital Forensics Engine (Signal Layer).

Computes orthogonal pixel, frequency, compression, keypoint, and metadata signals:
1. Error Level Analysis (ELA) compression mismatch + visual ELA heatmap.
2. SRM-style high-pass noise residual inconsistency & micro-texture entropy.
3. 2D Discrete Fourier Transform (FFT) periodic grid & spectral decay analysis.
4. ORB Copy-Move patch duplication detection.
5. Bayer cross-channel high-frequency correlation.
6. EXIF / PNG chunk software & camera provenance inspection.
"""

import base64
import io
import math
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import ExifTags, Image


AI_METADATA_KEYWORDS = (
    "stable diffusion",
    "automatic1111",
    "comfyui",
    "midjourney",
    "dall-e",
    "dalle",
    "flux",
    "firefly",
    "leonardo",
    "novelai",
    "invokeai",
    "bing image creator",
    "imagen",
    "sora",
    "kling",
    "gen-2",
    "runway",
    "c2pa",
)

EDITING_METADATA_KEYWORDS = (
    "photoshop",
    "gimp",
    "lightroom",
    "canva",
    "snapseed",
    "picsart",
    "remini",
    "faceapp",
    "facetune",
    "affinity",
    "pixelmator",
)


def encode_preview_b64(bgr_img: np.ndarray, max_dim: int = 480, quality: int = 82) -> str:
    """Encodes a BGR numpy image to a compact base64 JPEG data URL."""
    h, w = bgr_img.shape[:2]
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        bgr_img = cv2.resize(bgr_img, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", bgr_img, [cv2.IMWRITE_JPEG_QUALITY, quality])
    if not ok:
        return ""
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode("ascii")


def quadrant_name(cx_pct: float, cy_pct: float) -> str:
    """Converts normalized (0-100) center coordinates to plain human location words."""
    v = "Top" if cy_pct < 34 else ("Bottom" if cy_pct > 66 else "Middle")
    h = "Left" if cx_pct < 34 else ("Right" if cx_pct > 66 else "Center")
    if v == "Middle" and h == "Center":
        return "Center"
    return f"{v}-{h}"


def _extract_metadata(pil_img: Image.Image) -> Dict[str, Any]:
    """Extracts camera provenance and AI/editing software tags from EXIF and PNG chunks."""
    info_strings: List[str] = []
    camera_make = None
    camera_model = None
    software = None

    for k, v in (pil_img.info or {}).items():
        if isinstance(v, (str, bytes)):
            val = v.decode("utf-8", errors="ignore") if isinstance(v, bytes) else v
            if val.strip():
                info_strings.append(f"{k}: {val[:240]}")

    try:
        exif = pil_img.getexif()
        if exif:
            for tag_id, value in exif.items():
                tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
                val_str = str(value).strip()
                if not val_str:
                    continue
                if tag_name == "Make":
                    camera_make = val_str
                elif tag_name == "Model":
                    camera_model = val_str
                elif tag_name == "Software":
                    software = val_str
                if tag_name in {"Make", "Model", "Software", "ImageDescription", "Artist"}:
                    info_strings.append(f"{tag_name}: {val_str[:160]}")
    except Exception:
        pass

    joined = " | ".join(info_strings).lower()
    ai_hits = [kw for kw in AI_METADATA_KEYWORDS if kw in joined]
    edit_hits = [kw for kw in EDITING_METADATA_KEYWORDS if kw in joined]

    return {
        "hasCameraExif": bool(camera_make or camera_model),
        "cameraModel": " ".join(x for x in [camera_make, camera_model] if x) or None,
        "software": software,
        "aiTags": ai_hits,
        "editingTags": edit_hits,
        "rawSummary": info_strings[:6],
    }


def _compute_ela(rgb: np.ndarray) -> Tuple[np.ndarray, float, float, List[Dict[str, Any]]]:
    """Performs Error Level Analysis (JPEG Q=90 re-compression) and localizes hotspot boxes."""
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    ok, encoded = cv2.imencode(".jpg", bgr, [cv2.IMWRITE_JPEG_QUALITY, 90])
    if not ok:
        return bgr, 0.0, 90.0, []

    recompressed = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    diff = cv2.absdiff(bgr, recompressed).astype(np.float32)
    ela_gray = np.mean(diff, axis=2)

    p99 = float(np.percentile(ela_gray, 99.2)) if ela_gray.size else 1.0
    scale = 255.0 / max(p99, 6.0)
    ela_u8 = np.clip(ela_gray * scale, 0, 255).astype(np.uint8)
    ela_heatmap_bgr = cv2.applyColorMap(ela_u8, cv2.COLORMAP_INFERNO)

    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    sobel_x = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    sobel_y = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    edge_mag = np.sqrt(sobel_x ** 2 + sobel_y ** 2)

    h, w = ela_gray.shape
    rows, cols = 8, 8
    cell_h, cell_w = max(1, h // rows), max(1, w // cols)
    cell_scores = np.zeros((rows, cols), dtype=np.float32)

    for r in range(rows):
        for c in range(cols):
            y0, y1 = r * cell_h, (r + 1) * cell_h if r < rows - 1 else h
            x0, x1 = c * cell_w, (c + 1) * cell_w if c < cols - 1 else w
            patch_ela = ela_gray[y0:y1, x0:x1]
            patch_edge = edge_mag[y0:y1, x0:x1]
            # Use 92nd-percentile ELA with mild edge compensation to catch pasted/edited boxes while avoiding webcam wall false alarms
            norm_ela = float(np.percentile(patch_ela, 92)) / (1.0 + 0.003 * float(np.mean(patch_edge)))
            cell_scores[r, c] = norm_ela

    med = float(np.median(cell_scores))
    mad = float(np.median(np.abs(cell_scores - med)))
    scale_mad = max(1.4826 * mad, 0.20 * med, 0.90)
    z_grid = (cell_scores - med) / scale_mad

    max_z = float(np.max(z_grid))
    # Require both relative z-score AND meaningful absolute ELA delta (> 1.8 intensity)
    hotspot_cells = np.argwhere((z_grid > 2.6) & ((cell_scores - med) > 1.8))

    hotspots: List[Dict[str, Any]] = []
    if len(hotspot_cells) > 0:
        ranked = sorted([(float(z_grid[r, c]), int(r), int(c)) for r, c in hotspot_cells], reverse=True)
        taken: List[Tuple[int, int]] = []
        for z_val, r, c in ranked:
            if any(abs(r - tr) <= 1 and abs(c - tc) <= 1 for tr, tc in taken):
                continue
            taken.append((r, c))
            x_pct = round(max(2.0, (c / cols) * 100.0 - 2.0), 1)
            y_pct = round(max(2.0, (r / rows) * 100.0 - 2.0), 1)
            w_pct = round(min(100.0 - x_pct, (1.0 / cols) * 100.0 + 6.0), 1)
            h_pct = round(min(100.0 - y_pct, (1.0 / rows) * 100.0 + 6.0), 1)
            loc = quadrant_name(x_pct + w_pct / 2.0, y_pct + h_pct / 2.0)
            hotspots.append({
                "id": f"ela-{len(hotspots) + 1}",
                "x": x_pct,
                "y": y_pct,
                "width": w_pct,
                "height": h_pct,
                "locationName": loc,
                "label": f"Compression Mismatch ({loc})",
                "severity": "HIGH" if z_val >= 3.8 else "MEDIUM",
                "description": (
                    f"JPEG error level in the {loc.lower()} area is {z_val:.1f}x above baseline, "
                    "indicating possible pasting, object removal, or localized retouching."
                ),
                "humanReason": (
                    f"The {loc.lower()} section compressed differently from the rest of the photo, "
                    "which commonly happens when an object, face, or text is added, erased, or edited."
                ),
            })
            if len(hotspots) >= 3:
                break

    ela_spike_score = float(np.clip((max_z - 2.4) * 16.0 + len(hotspot_cells) * 5.0, 0.0, 95.0)) if len(hotspot_cells) > 0 else float(np.clip((max_z - 2.8) * 10.0, 0.0, 30.0))
    ela_uniformity = float(np.clip(100.0 - ela_spike_score, 5.0, 99.0))
    return ela_heatmap_bgr, ela_spike_score, ela_uniformity, hotspots


def _compute_noise_and_bayer(rgb: np.ndarray) -> Tuple[float, float, float, Optional[Dict[str, Any]]]:
    """Evaluates SRM high-pass sensor noise residual uniformity (edge-masked) and Bayer RGB correlation."""
    img_f = rgb.astype(np.float32)
    kernel = np.array([[-1, 2, -1], [2, -4, 2], [-1, 2, -1]], dtype=np.float32) / 4.0
    res_r = cv2.filter2D(img_f[:, :, 0], -1, kernel)
    res_g = cv2.filter2D(img_f[:, :, 1], -1, kernel)
    res_b = cv2.filter2D(img_f[:, :, 2], -1, kernel)
    residual = (res_r + res_g + res_b) / 3.0

    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    edge_mag = np.sqrt(cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3) ** 2 + cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3) ** 2)
    edge_thresh = float(np.percentile(edge_mag, 72)) if edge_mag.size else 20.0

    flat_r, flat_g, flat_b = res_r.ravel(), res_g.ravel(), res_b.ravel()
    corr_rg = float(np.corrcoef(flat_r, flat_g)[0, 1]) if np.std(flat_r) > 1e-4 and np.std(flat_g) > 1e-4 else 0.5
    corr_bg = float(np.corrcoef(flat_b, flat_g)[0, 1]) if np.std(flat_b) > 1e-4 and np.std(flat_g) > 1e-4 else 0.5
    bayer_corr = float(np.clip((corr_rg + corr_bg) * 50.0, 0.0, 100.0))

    h, w = residual.shape
    rows, cols = 6, 6
    ch, cw = max(1, h // rows), max(1, w // cols)
    patch_stds = np.zeros((rows, cols), dtype=np.float32)
    for r in range(rows):
        for c in range(cols):
            y0, y1 = r * ch, (r + 1) * ch if r < rows - 1 else h
            x0, x1 = c * cw, (c + 1) * cw if c < cols - 1 else w
            p_res = residual[y0:y1, x0:x1]
            p_edge = edge_mag[y0:y1, x0:x1]
            # Evaluate grain on non-edge pixels so natural face/hair outlines don't mimic noise spikes
            smooth_vals = p_res[p_edge <= edge_thresh]
            patch_stds[r, c] = float(np.std(smooth_vals)) if smooth_vals.size >= 16 else float(np.std(p_res))

    med_std = float(np.median(patch_stds))
    mad_std = float(np.median(np.abs(patch_stds - med_std)))
    scale_std = max(1.4826 * mad_std, 0.18 * med_std, 0.70)
    z_noise = np.abs(patch_stds - med_std) / scale_std
    abs_noise_diff = np.abs(patch_stds - med_std)
    noise_anomaly_ratio = float(np.mean((z_noise > 2.2) & (abs_noise_diff > 1.15)))
    max_nz = float(np.max(z_noise))

    noise_hotspot = None
    if max_nz > 2.2 and float(np.max(abs_noise_diff)) > 1.15:
        r_idx, c_idx = np.unravel_index(np.argmax(z_noise), z_noise.shape)
        x_pct = round((c_idx / cols) * 100.0, 1)
        y_pct = round((r_idx / rows) * 100.0, 1)
        w_pct = round(100.0 / cols + 4.0, 1)
        h_pct = round(100.0 / rows + 4.0, 1)
        loc = quadrant_name(x_pct + w_pct / 2.0, y_pct + h_pct / 2.0)
        noise_hotspot = {
            "id": "noise-1",
            "x": x_pct,
            "y": y_pct,
            "width": min(100.0 - x_pct, w_pct),
            "height": min(100.0 - y_pct, h_pct),
            "locationName": loc,
            "label": f"Sensor Grain Mismatch ({loc})",
            "severity": "HIGH" if max_nz > 3.2 else "MEDIUM",
            "description": (
                f"Noise floor in the {loc.lower()} region deviates from global sensor grain (z={max_nz:.1f}), "
                "indicative of inpainting or pasted content."
            ),
            "humanReason": (
                f"The camera grain in the {loc.lower()} area does not match the surrounding background, "
                "which happens when something is erased, smoothed over, or pasted in."
            ),
        }

    global_noise = float(np.std(residual))
    flagged_z = z_noise[(z_noise > 2.2) & (abs_noise_diff > 1.15)]
    peak_z = float(np.max(flagged_z)) if flagged_z.size else 0.0
    noise_mismatch_score = float(
        np.clip(noise_anomaly_ratio * 220.0 + max(0.0, peak_z - 1.2) * 24.0, 0.0, 95.0)
    )
    return noise_mismatch_score, bayer_corr, global_noise, noise_hotspot


def _compute_fft_metrics(gray: np.ndarray) -> Tuple[str, float, float, float]:
    """Computes 2D FFT power spectrum visualization and periodic upsampling spike score."""
    h, w = gray.shape
    scale = min(1.0, 512.0 / max(h, w))
    gray_s = (
        cv2.resize(gray, (max(16, int(w * scale)), max(16, int(h * scale))), interpolation=cv2.INTER_AREA)
        if scale < 1.0
        else gray
    )

    f = np.fft.fft2(gray_s.astype(np.float32))
    fshift = np.fft.fftshift(f)
    mag = 20.0 * np.log(np.abs(fshift) + 1e-6)

    mag_norm = cv2.normalize(mag, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    fft_vis = cv2.applyColorMap(mag_norm, cv2.COLORMAP_VIRIDIS)
    fft_b64 = encode_preview_b64(fft_vis, max_dim=360)

    sh, sw = mag.shape
    cy, cx = sh // 2, sw // 2
    yy, xx = np.ogrid[:sh, :sw]
    dist = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    max_r = min(cy, cx)

    low_mask = dist <= (0.18 * max_r)
    high_mask = dist >= (0.45 * max_r)
    low_mean = float(np.mean(mag[low_mask])) if np.any(low_mask) else 1.0
    high_mean = float(np.mean(mag[high_mask])) if np.any(high_mask) else 0.5
    fft_high_ratio = high_mean / (low_mean + 1e-6)

    outer_mag = mag.copy()
    med_mag = float(np.median(mag))
    outer_mag[dist < 0.25 * max_r] = med_mag
    outer_mag[max(0, cy - 2):min(sh, cy + 3), :] = med_mag
    outer_mag[:, max(0, cx - 2):min(sw, cx + 3)] = med_mag
    for k in range(1, 5):
        gy, gy_neg = int(round(cy + (k / 8.0) * sh)), int(round(cy - (k / 8.0) * sh))
        gx, gx_neg = int(round(cx + (k / 8.0) * sw)), int(round(cx - (k / 8.0) * sw))
        for ry in (gy, gy_neg):
            if 0 <= ry < sh:
                outer_mag[max(0, ry - 1):min(sh, ry + 2), :] = med_mag
        for rx in (gx, gx_neg):
            if 0 <= rx < sw:
                outer_mag[:, max(0, rx - 1):min(sw, rx + 2)] = med_mag

    blurred_mag = cv2.GaussianBlur(outer_mag.astype(np.float32), (11, 11), 2.5)
    spike_residual = outer_mag - blurred_mag
    p998 = float(np.percentile(spike_residual, 99.8))
    periodic_spike_score = float(np.clip((p998 - 42.0) * 3.2, 0.0, 90.0))

    lap_var = float(cv2.Laplacian(gray_s, cv2.CV_64F).var())
    return fft_b64, fft_high_ratio, periodic_spike_score, lap_var


def _detect_copy_move(gray: np.ndarray) -> Tuple[int, Optional[Dict[str, Any]]]:
    """Detects spatially separated cloned regions using ORB keypoint self-matching."""
    h, w = gray.shape
    min_dim = min(h, w)
    if min_dim < 64:
        return 0, None

    orb = cv2.ORB_create(nfeatures=600)
    keypoints, descriptors = orb.detectAndCompute(gray, None)
    if descriptors is None or len(keypoints) < 12:
        return 0, None

    bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=False)
    matches = bf.knnMatch(descriptors, descriptors, k=4)

    min_spatial_dist = max(24.0, min_dim * 0.08)
    valid_pairs: List[Tuple[Tuple[float, float], Tuple[float, float]]] = []
    shift_vectors: List[Tuple[int, int]] = []

    for m_list in matches:
        non_self = [m for m in m_list if m.queryIdx != m.trainIdx]
        if len(non_self) < 2:
            continue
        best, second = non_self[0], non_self[1]
        if best.distance < 28 and best.distance < 0.78 * second.distance:
            p1 = keypoints[best.queryIdx].pt
            p2 = keypoints[best.trainIdx].pt
            if math.hypot(p1[0] - p2[0], p1[1] - p2[1]) >= min_spatial_dist:
                valid_pairs.append((p1, p2))
                shift_vectors.append((int(round((p2[0] - p1[0]) / 16.0)), int(round((p2[1] - p1[1]) / 16.0))))

    if len(shift_vectors) < 5:
        return 0, None

    counts: Dict[Tuple[int, int], int] = {}
    for sv in shift_vectors:
        counts[sv] = counts.get(sv, 0) + 1
    top_shift, cluster_count = max(counts.items(), key=lambda kv: kv[1])

    if cluster_count < 5:
        return 0, None

    cluster_pts = [p2 for (_, p2), sv in zip(valid_pairs, shift_vectors) if sv == top_shift]
    xs = [p[0] / w * 100.0 for p in cluster_pts]
    ys = [p[1] / h * 100.0 for p in cluster_pts]
    x_min, x_max = max(0.0, min(xs) - 4.0), min(100.0, max(xs) + 4.0)
    y_min, y_max = max(0.0, min(ys) - 4.0), min(100.0, max(ys) + 4.0)
    loc = quadrant_name((x_min + x_max) / 2.0, (y_min + y_max) / 2.0)

    region = {
        "id": "copymove-1",
        "x": round(x_min, 1),
        "y": round(y_min, 1),
        "width": round(max(12.0, x_max - x_min), 1),
        "height": round(max(12.0, y_max - y_min), 1),
        "locationName": loc,
        "label": f"Duplicated Clone Patch ({loc})",
        "severity": "HIGH",
        "description": f"Detected {cluster_count} geometrically consistent cloned keypoints in the {loc.lower()} region.",
        "humanReason": (
            f"A patch in the {loc.lower()} area appears to be copied from elsewhere in the same photo—often done to cover up an object or erase something."
        ),
    }
    return cluster_count, region


def analyze_image_signals(file_bytes: bytes, filename: str = "image.png") -> Dict[str, Any]:
    """Runs deterministic multi-signal digital forensics on raw image bytes."""
    if not file_bytes or len(file_bytes) < 64:
        raise ValueError("Image file is empty or too small to analyze.")

    try:
        pil_img = Image.open(io.BytesIO(file_bytes))
        metadata = _extract_metadata(pil_img)
        pil_rgb = pil_img.convert("RGB")
        rgb = np.array(pil_rgb)
    except Exception as exc:
        raise ValueError(f"Unable to decode image file '{filename}': {exc}") from exc

    h, w = rgb.shape[:2]
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)

    ela_vis_bgr, ela_spike_score, ela_uniformity, ela_hotspots = _compute_ela(rgb)
    noise_mismatch_score, bayer_corr, global_noise, noise_hotspot = _compute_noise_and_bayer(rgb)
    fft_b64, fft_high_ratio, periodic_spike_score, lap_var = _compute_fft_metrics(gray)
    clone_count, clone_region = _detect_copy_move(gray)

    ela_b64 = encode_preview_b64(ela_vis_bgr, max_dim=480)
    preview_b64 = encode_preview_b64(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), max_dim=420, quality=72)

    anomaly_regions: List[Dict[str, Any]] = []
    if clone_region:
        anomaly_regions.append(clone_region)
    anomaly_regions.extend(ela_hotspots)
    if noise_hotspot and len(anomaly_regions) < 4:
        anomaly_regions.append(noise_hotspot)

    signal_tags: List[str] = []
    if metadata["aiTags"]:
        signal_tags.extend(["AI_METADATA_TAG", "DIFFUSION"])
    if metadata["editingTags"]:
        signal_tags.extend(["EDITING_SOFTWARE", "TAMPERING"])
    if clone_count >= 5:
        signal_tags.extend(["COPY_MOVE", "CLONE_STAMP"])
    if ela_spike_score >= 38.0:
        signal_tags.extend(["ELA_MISMATCH", "SPLICING", "TAMPERING"])
    if noise_mismatch_score >= 38.0:
        signal_tags.extend(["NOISE_MISMATCH", "INPAINTING"])
    if periodic_spike_score >= 35.0 or fft_high_ratio > 0.78:
        signal_tags.extend(["FFT_GRID_ARTIFACT", "DIFFUSION"])
    if global_noise < 1.1:
        signal_tags.append("LOW_TEXTURE_ENTROPY")
    if bayer_corr < 38.0:
        signal_tags.append("BAYER_CORRELATION_BREAK")

    # Soften Bayer penalty so YUV420 webcam/PNG compression does not trigger false positives alone
    bayer_risk = float(np.clip((35.0 - bayer_corr) * 0.65, 0.0, 22.0))
    component_risks = sorted([ela_spike_score, noise_mismatch_score, periodic_spike_score, bayer_risk], reverse=True)
    p_or = 1.0 - float(np.prod([1.0 - (r / 100.0) * 0.85 for r in component_risks]))
    risk = max(p_or * 100.0, 0.72 * component_risks[0] + 0.28 * component_risks[1])

    if clone_count >= 5:
        risk = max(risk, 68.0 + min(25.0, (clone_count - 5) * 2.5))
    if metadata["aiTags"]:
        risk = max(risk, 86.0)
    elif metadata["editingTags"]:
        risk = max(risk, 55.0)
    if metadata["hasCameraExif"] and not metadata["aiTags"] and not metadata["editingTags"] and clone_count == 0:
        risk *= 0.85

    signal_probability = int(round(float(np.clip(risk, 3.0, 98.0))))
    verdict = "DEEPFAKE" if signal_probability >= 65 else ("SUSPICIOUS" if signal_probability >= 40 else "AUTHENTIC")

    if not signal_tags and verdict == "AUTHENTIC":
        signal_tags = ["AUTHENTIC_SENSOR", "CONSISTENT_ELA"]

    edge_blending_score = round(float(np.clip(ela_uniformity, 5.0, 99.0)), 1)
    noise_correlation_score = round(float(np.clip(100.0 - noise_mismatch_score, 5.0, 99.0)), 1)
    spectral_authenticity_score = round(float(np.clip(100.0 - periodic_spike_score, 5.0, 99.0)), 1)
    color_physics_score = round(float(np.clip(bayer_corr, 5.0, 99.0)), 1)

    ai_sig = None
    if metadata["aiTags"]:
        ai_sig = f"Metadata tag: {', '.join(metadata['aiTags'])}"
    elif metadata["editingTags"]:
        ai_sig = f"Editing software tag: {', '.join(metadata['editingTags'])}"
    elif periodic_spike_score >= 45.0:
        ai_sig = "Periodic Diffusion / GAN Spectral Peaks"

    if verdict == "AUTHENTIC":
        primary_artifact = "Consistent compression, sensor grain, and Bayer color correlation across frame"
    elif clone_count >= 5:
        primary_artifact = f"Duplicated copy-move patch detected ({clone_count} matched keypoints)"
    elif metadata["aiTags"]:
        primary_artifact = f"Embedded AI generator metadata detected ({', '.join(metadata['aiTags'])})"
    elif ela_spike_score >= 30.0 and ela_spike_score >= noise_mismatch_score:
        primary_artifact = "Localized JPEG compression mismatch (possible splice, edit, or object removal)"
    elif noise_mismatch_score >= 30.0:
        primary_artifact = "Sensor noise discontinuity or synthetic smoothness detected"
    else:
        primary_artifact = "Periodic frequency-domain or color channel physics anomaly detected"

    confidence = round(float(np.clip(72.0 + abs(signal_probability - 50.0) * 0.52, 68.0, 97.5)), 1)

    technical_breakdown = [
        f"Image dimensions: {w}x{h} px; Laplacian sharpness variance: {lap_var:.1f}.",
        f"Error Level Analysis (ELA Q=90) uniformity: {edge_blending_score}% (anomaly spike score: {ela_spike_score:.1f}/100).",
        f"SRM high-pass noise residual consistency: {noise_correlation_score}% (global residual std: {global_noise:.2f}).",
        f"2D FFT high-frequency energy ratio: {fft_high_ratio:.3f}; periodic grid spike score: {periodic_spike_score:.1f}/100.",
        f"Bayer R-G/B-G residual correlation: {color_physics_score}%; Copy-move clone cluster size: {clone_count} keypoints.",
    ]
    if metadata["cameraModel"]:
        technical_breakdown.append(f"EXIF camera device found: {metadata['cameraModel']}.")
    if metadata["software"]:
        technical_breakdown.append(f"EXIF Software header: {metadata['software']}.")

    return {
        "deepfakeProbability": signal_probability,
        "verdict": verdict,
        "confidence": confidence,
        "primaryArtifact": primary_artifact,
        "facialSymmetryScore": spectral_authenticity_score,
        "lightingConsistencyScore": color_physics_score,
        "edgeBlendingScore": edge_blending_score,
        "noisePatternCorrelation": noise_correlation_score,
        "aiGeneratorSignature": ai_sig,
        "anomalyRegions": anomaly_regions,
        "technicalBreakdown": technical_breakdown,
        "previewImageBase64": preview_b64,
        "elaHeatmapBase64": ela_b64,
        "fftSpectrumBase64": fft_b64,
        "metadataFindings": metadata,
        "signalTags": signal_tags,
        "signalMetrics": {
            "width": w,
            "height": h,
            "elaSpikeScore": round(ela_spike_score, 2),
            "noiseMismatchScore": round(noise_mismatch_score, 2),
            "periodicSpikeScore": round(periodic_spike_score, 2),
            "fftHighRatio": round(fft_high_ratio, 4),
            "bayerCorrelation": round(bayer_corr, 2),
            "cloneKeypoints": clone_count,
        },
        "_pilRgb": pil_rgb,
    }
