"""Automated integration, PyTorch DL & forensic accuracy tests for TruthLens AI v3.0."""

import io
import os
import tempfile

import cv2
import numpy as np
import soundfile as sf
from fastapi.testclient import TestClient
from PIL import Image

from backend.main import app

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "online"
    assert body["ragKbCount"] >= 18
    assert body["dlStatus"]["dlEnabled"] is True
    assert "imageDima" in body["dlStatus"]["modelsLoaded"]
    assert "image" in body["supportedFeatures"]


def test_image_tampering_localization():
    """Verify spliced/recompressed patch is detected and localized in anomalyRegions."""
    rng = np.random.default_rng(42)
    base = np.zeros((320, 320, 3), dtype=np.uint8)
    for y in range(320):
        base[y, :, 0] = int(40 + y * 0.4)
        base[y, :, 1] = int(80 + y * 0.3)
        base[y, :, 2] = 120
    noise = rng.normal(0, 4.0, base.shape)
    clean_img = np.clip(base.astype(np.float32) + noise, 0, 255).astype(np.uint8)

    buf1 = io.BytesIO()
    Image.fromarray(clean_img).save(buf1, format="JPEG", quality=95)
    reloaded = np.array(Image.open(io.BytesIO(buf1.getvalue())).convert("RGB"))

    patch = np.full((90, 90, 3), 230, dtype=np.uint8)
    cv2.rectangle(patch, (10, 10), (80, 80), (20, 30, 200), 3)
    cv2.putText(patch, "EDIT", (16, 55), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (10, 10, 10), 2)
    p_buf = io.BytesIO()
    Image.fromarray(patch).save(p_buf, format="JPEG", quality=35)
    compressed_patch = np.array(Image.open(io.BytesIO(p_buf.getvalue())).convert("RGB"))

    reloaded[15:105, 15:105] = compressed_patch
    final_buf = io.BytesIO()
    Image.fromarray(reloaded).save(final_buf, format="PNG")

    resp = client.post(
        "/api/detect/image",
        files={"file": ("tampered_doc.png", final_buf.getvalue(), "image/png")},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["verdict"] in {"DEEPFAKE", "SUSPICIOUS"}
    assert data["deepfakeProbability"] >= 40
    assert len(data["anomalyRegions"]) >= 1
    assert data["previewImageBase64"].startswith("data:image/jpeg;base64,")
    assert data["elaHeatmapBase64"].startswith("data:image/jpeg;base64,")
    assert data["fftSpectrumBase64"].startswith("data:image/jpeg;base64,")
    assert data["aiSaliencyBase64"].startswith("data:image/jpeg;base64,")
    assert "dlMetrics" in data
    assert len(data["ragInsights"]) >= 1
    assert len(data["plainSummary"]) > 20


def test_clean_authentic_image():
    """Verify an unedited uniform-compression image with natural sensor grain does not false-positive."""
    rng = np.random.default_rng(101)
    y_grad = np.linspace(40, 180, 320, dtype=np.float32)[:, None]
    x_grad = np.linspace(20, 120, 320, dtype=np.float32)[None, :]
    clean = np.zeros((320, 320, 3), dtype=np.float32)
    clean[:, :, 0] = y_grad
    clean[:, :, 1] = 0.5 * y_grad + 0.4 * x_grad
    clean[:, :, 2] = x_grad + 50.0
    shared_grain = rng.normal(0, 3.0, (320, 320, 1)).astype(np.float32)
    indep_grain = rng.normal(0, 1.2, (320, 320, 3)).astype(np.float32)
    img_u8 = np.clip(clean + shared_grain + indep_grain, 0, 255).astype(np.uint8)

    buf = io.BytesIO()
    Image.fromarray(img_u8).save(buf, format="JPEG", quality=92)
    resp = client.post(
        "/api/detect/image",
        files={"file": ("camera_photo.jpg", buf.getvalue(), "image/jpeg")},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["verdict"] != "DEEPFAKE", f"False positive DEEPFAKE: {data['deepfakeProbability']}% ({data.get('dlMetrics')})"


def test_webcam_portrait_not_false_positive():
    """Verify webcam selfie (smooth wall + textured central subject) is classified AUTHENTIC."""
    rng = np.random.default_rng(7)
    img = np.full((480, 640, 3), [195, 198, 202], dtype=np.float32)
    for y in range(480):
        img[y, :, :] -= y * 0.08
    cv2.ellipse(img, (320, 220), (85, 110), 0, 0, 360, (190, 155, 135), -1)
    cv2.ellipse(img, (320, 420), (160, 110), 0, 0, 360, (45, 55, 75), -1)
    cv2.circle(img, (290, 200), 10, (40, 35, 30), -1)
    cv2.circle(img, (350, 200), 10, (40, 35, 30), -1)
    img = cv2.GaussianBlur(img, (3, 3), 0.7) + rng.normal(0, 1.8, img.shape)
    u8 = np.clip(img, 0, 255).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(u8).save(buf, format="JPEG", quality=95)

    resp = client.post(
        "/api/detect/image",
        files={"file": ("webcam_capture.jpg", buf.getvalue(), "image/jpeg")},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["verdict"] == "AUTHENTIC", f"Webcam false positive: {data['verdict']} ({data['deepfakeProbability']}%)"


def test_audio_stft_and_wav2vec_forensics():
    """Verify real WAV audio runs Wav2Vec2 + STFT + RAG and returns measured bins."""
    sr = 22050
    t = np.linspace(0, 1.5, int(sr * 1.5), endpoint=False)
    rng = np.random.default_rng(7)
    sig = (
        0.4 * np.sin(2 * np.pi * 180 * t)
        + 0.2 * np.sin(2 * np.pi * 540 * t)
        + 0.08 * np.sin(2 * np.pi * 2400 * t)
        + rng.normal(0, 0.01, t.shape)
    ).astype(np.float32)

    buf = io.BytesIO()
    sf.write(buf, sig, sr, format="WAV")
    resp = client.post(
        "/api/detect/audio",
        files={"file": ("voice_test.wav", buf.getvalue(), "audio/wav")},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert len(data["frequencyBins"]) == 5
    assert data["spectralCutoffHz"] > 0
    assert data["durationSeconds"] > 0
    assert data["sampleRateHz"] == 22050
    assert data["waveformPreviewBase64"].startswith("data:image/jpeg;base64,")
    assert "dlMetrics" in data
    assert len(data["ragInsights"]) >= 1
    assert len(data["plainSummary"]) > 15


def test_video_batched_dl_and_keyframe_forensics():
    """Verify video pipeline runs batched PyTorch DL + temporal signals + keyframe ELA."""
    fd, tmp_path = tempfile.mkstemp(suffix=".avi")
    os.close(fd)
    try:
        fourcc = cv2.VideoWriter_fourcc(*"MJPG")
        writer = cv2.VideoWriter(tmp_path, fourcc, 10.0, (160, 120))
        rng = np.random.default_rng(11)
        for i in range(15):
            frame = np.clip(rng.normal(120, 8, (120, 160, 3)), 0, 255).astype(np.uint8)
            cv2.circle(frame, (80, 60), 20 + i % 4, (50, 180, 220), -1)
            writer.write(frame)
        writer.release()

        with open(tmp_path, "rb") as f:
            video_bytes = f.read()

        resp = client.post(
            "/api/detect/video",
            files={"file": ("clip.avi", video_bytes, "video/x-msvideo")},
        )
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert len(data["framePoints"]) >= 5
        assert data["flaggedKeyframeBase64"].startswith("data:image/jpeg;base64,")
        assert 3 <= len(data["videoSnapshots"]) <= 5
        assert all(
            s["imageBase64"].startswith("data:image/jpeg;base64,") and "timestamp" in s and "anomalyScore" in s
            for s in data["videoSnapshots"]
        )
        assert "PyTorch" in data["analysisMode"]
        assert len(data["ragInsights"]) >= 1
        assert len(data["plainSummary"]) > 15
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def test_webcam_lowlight_video_not_false_positive():
    """Verify backlit indoor video signals + 3-model majority voting prevent false splice/disparity/ViT positives."""
    from backend.forensics.video_signals import analyze_video_signals
    from backend.models.image_dl import fuse_three_vision_probs

    fd, tmp_path = tempfile.mkstemp(suffix=".avi")
    os.close(fd)
    try:
        fourcc = cv2.VideoWriter_fourcc(*"MJPG")
        writer = cv2.VideoWriter(tmp_path, fourcc, 15.0, (640, 480))
        rng = np.random.default_rng(2026)

        # Static backlit room backdrop (dim room + bright right window + natural camera grain)
        bg = np.full((480, 640, 3), [42, 46, 52], dtype=np.float32)
        bg[:, 510:, :] = [215, 225, 230]
        for y in range(480):
            bg[y, :510, :] += (y / 480.0) * 18.0

        for i in range(16):
            frame = bg.copy()
            dx = int(round(4.0 * np.sin(i * 0.45)))
            dy = int(round(3.0 * np.cos(i * 0.35)))
            cv2.ellipse(frame, (315 + dx, 415 + dy), (155, 110), 0, 0, 360, (70, 74, 78), -1)
            cv2.ellipse(frame, (315 + dx, 235 + dy), (74, 96), 0, 0, 360, (112, 132, 168), -1)
            frame = cv2.GaussianBlur(frame, (3, 3), 0.7) + rng.normal(0, 1.4, frame.shape)
            writer.write(np.clip(frame, 0, 255).astype(np.uint8))
        writer.release()

        with open(tmp_path, "rb") as f:
            video_bytes = f.read()

        signal_res = analyze_video_signals(video_bytes, "live_camera_webcam.avi")
        assert signal_res["verdict"] == "AUTHENTIC", (
            f"Backlit signal false positive: {signal_res['verdict']} ({signal_res['deepfakeProbability']}%)"
        )
        assert signal_res["temporalConsistencyScore"] >= 75.0
        assert signal_res["faceSwapDetected"] is False
        assert signal_res["lipSyncMismatch"] is False

        # Verify 2-of-3 consensus suppresses single biased model (e.g. dima=0.001, swin=0.02, vit=0.85)
        fused_prob, consensus = fuse_three_vision_probs([0.001, 0.02, 0.85])
        assert consensus == "MAJORITY_REAL"
        assert fused_prob < 0.05

        # Verify 2-of-3 consensus still flags real deepfakes cleanly (dima=0.91, swin=0.78, vit=0.12)
        fake_prob, fake_consensus = fuse_three_vision_probs([0.91, 0.78, 0.12])
        assert fake_consensus == "MAJORITY_FAKE"
        assert fake_prob >= 0.75
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def test_link_ssrf_protection():
    """Ensure localhost and private network URLs are blocked."""
    for bad_url in ["http://127.0.0.1:8000/api/health", "http://localhost:5173", "http://192.168.1.1/admin"]:
        resp = client.post("/api/detect/link", json={"url": bad_url})
        assert resp.status_code == 400


def test_export_report_deterministic():
    record = {"title": "sample.png", "type": "image", "verdict": "AUTHENTIC", "probability": 12}
    r1 = client.post("/api/export-report", json={"record": record}).json()
    r2 = client.post("/api/export-report", json={"record": record}).json()
    assert r1["success"] is True
    assert r1["certificateId"] == r2["certificateId"]
