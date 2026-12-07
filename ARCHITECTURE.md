# System Architecture — TruthLens AI v3.0

## 1. High-Level Architecture

```text
+-----------------------------------------------------------------------------+
|                    FRONTEND (React 19 + TypeScript + Vite 6)                |
|  - Image / Video / Audio / Link Inspectors + HD Camera (Photo & Video)      |
|  - Live 16-bit WAV Mic Capture + Instant Pending Preview States             |
|  - View Layers: Original + Boxes | ELA Map | 2D FFT | AI Focus (Attention)  |
|  - Plain-Language RAG Panel + /api/export-report SHA-256 Certificates       |
+--------------------------------------+--------------------------------------+
                                       |  HTTP (multipart/form-data & JSON)
                                       |  Vite Proxy (/api/* -> 127.0.0.1:BACKEND_PORT)
                                       v
+-----------------------------------------------------------------------------+
|                   FASTAPI APPLICATION LAYER (backend/main.py)               |
|  - Lifespan Pre-Warming of PyTorch Models  - asyncio.to_thread() Offloading |
|  - Upload Size Validation (MAX_UPLOAD_MB)  - Production SPA Static Serving  |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                 ORCHESTRATOR ENGINE (backend/detector.py)                   |
|                                                                             |
|  1. Pre-trained PyTorch / Transformers DL Layer (backend/models/)           |
|     +-- image_dl.py  : prithivMLmods/Deep-Fake-Detector-v2-Model (ViT)      |
|     |                  + Organika/sdxl-detector (Swin)                      |
|     |                  + Multi-Crop (Full + Center 68%) + CLS Attention Map |
|     +-- video_dl.py  : Batched Keyframe ViT + Swin Temporal Evaluator       |
|     +-- audio_dl.py  : MelodyMachine/Deepfake-audio-detection-V2 (Wav2Vec2) |
|     +-- registry.py  : Thread-safe Singleton Cache + Custom Weights Hook    |
|                                                                             |
|  2. Signal Forensics Layer (backend/forensics/)                             |
|     +-- image_signals.py : ELA Q=90 (p92), Edge-Masked SRM Noise, ORB Clone,|
|     |                      2D FFT (8x8 DCT Masked), Bayer, EXIF/PNG         |
|     +-- video_signals.py : 16-Frame Sampling, Flicker, Edge-Masked Disparity|
|     +-- audio_signals.py : STFT Bands, 85% Roll-off, YIN F0 Jitter, 16kHz   |
|     +-- link_signals.py  : SSRF Check, oEmbed/OG Scrape, Thumb Forensics    |
|                                                                             |
|  3. Forensic RAG Layer (backend/rag.py + backend/data/forensic_kb.json)     |
|     +-- Hybrid TF-IDF Cosine Similarity + Signal-Tag Overlap Ranking        |
|                                                                             |
|  4. Optional Multimodal Gemini LLM (GEMINI_API_KEY)                         |
|     +-- Grounded by DL + Signal Telemetry + RAG Context                     |
+-----------------------------------------------------------------------------+
```

---

## 2. Anti-False-Positive Calibration
To avoid false alarms on genuine camera photos, webcam selfies, videos, and natural speech while catching real deepfakes, AI generations, and localized photo edits:
1. **Multi-Crop Dual-Vision Consensus (`image_dl.py` + `detector.py`):** Evaluates both `[full_frame, center_68%_crop]` in one batch through the DeepFake ViT and SDXL Swin models. When both models agree an image is authentic and no localized tampering triggers, the verdict stays reliably `AUTHENTIC`. Mild split-model noise on clean camera-physics photos (and webcam captures) is damped.
2. **Edge-Masked Signal Guards (`image_signals.py`, `video_signals.py`):**
   - `8x8` ELA (`p92`) and `6x6` SRM noise-floor checks enforce realistic MAD noise floors and edge masking so smooth room walls, hair outlines, and depth-of-field backgrounds do not trigger false spikes.
   - YUV 4:2:0 webcam chroma subsampling is accounted for by capping Bayer correlation risk softly.
3. **Localized Tamper Preservation:** If ELA compression mismatch (`>=48`), SRM noise-floor mismatch (`>=48`), ORB copy-move duplication (`>=5` matched keypoints), or AI generator metadata triggers, localized tampering is never diluted by global image classifiers.
4. **Batched Video Keyframes (`video_dl.py`):** Evaluates up to 8 evenly spaced frames in one vectorized PyTorch batch and requires sustained elevated scores or temporal noise/flicker anomalies to flag a clip.
5. **Chunked Audio Sliding Windows (`audio_dl.py`):** Resamples audio to `16,000 Hz` mono and averages Wav2Vec2 probabilities across up to 4 five-second windows, blended with STFT spectral roll-off and YIN pitch jitter.

---

## 3. Canonical REST API Contract
All backend routes live in Python FastAPI ([backend/main.py](file:///d:/Multimodal-Deepfake-Media-Detection-System-main/backend/main.py)):

| Endpoint | Method | Input | Output Highlights |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | — | `status`, `version`, `geminiConfigured`, `ragKbCount`, `maxUploadMb`, `dlStatus` |
| `/api/detect/image` | `POST` | `UploadFile` or JSON `imageBase64` | `verdict`, `deepfakeProbability`, `dlMetrics`, `anomalyRegions`, `elaHeatmapBase64`, `fftSpectrumBase64`, `aiSaliencyBase64`, `plainSummary`, `ragInsights` |
| `/api/detect/video` | `POST` | `UploadFile` or JSON `videoBase64` | `verdict`, `framePoints`, `flaggedKeyframeBase64`, `elaHeatmapBase64`, `anomalyRegions`, `plainSummary`, `ragInsights` |
| `/api/detect/audio` | `POST` | `UploadFile` or JSON `audioBase64` | `verdict`, `dlMetrics`, `frequencyBins`, `spectralCutoffHz`, `pitchJitter`, `plainSummary`, `ragInsights` |
| `/api/detect/link` | `POST` | JSON `{ "url": "..." }` | `verdict`, `overallScore`, `thumbnailUrl`, `elaHeatmapBase64`, `anomalyRegions`, `plainSummary`, `ragInsights` |
| `/api/export-report` | `POST` | JSON `{ "record": {...} }` | Deterministic SHA-256 `certificateId`, `generatedAt`, `legalDisclaimer` |
