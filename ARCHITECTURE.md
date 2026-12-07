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
|     +-- image_dl.py  : dima806/deepfake_vs_real_image_detection (ViT)       |
|     |                  + Organika/sdxl-detector (Swin)                      |
|     |                  + prithivMLmods/Deep-Fake-Detector-v2-Model (ViT)    |
|     |                  + 2-of-3 Majority Voting + Multi-Crop + Attention    |
|     +-- video_dl.py  : Batched 3-Model Keyframe Temporal Evaluator          |
|     +-- audio_dl.py  : MelodyMachine/Deepfake-audio-detection-V2 (Wav2Vec2) |
|     +-- registry.py  : Thread-safe Singleton Cache + Custom Weights Hook    |
|                                                                             |
|  2. Signal Forensics Layer (backend/forensics/)                             |
|     +-- image_signals.py : ELA Q=90 (p92), Edge-Masked SRM Noise, ORB Clone,|
|     |                      2D FFT (8x8 DCT Masked), Bayer, EXIF/PNG         |
|     +-- video_signals.py : 16-Frame Sampling, Hist-Corr Flicker, Luma-Norm  |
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
1. **Multi-Crop 3-Model Vision Consensus (`image_dl.py` + `detector.py`):** Evaluates `[full_frame, center_crop]` through `dima806`, `SDXL Swin`, and `DeepFake ViT` and aggregates probabilities via 2-of-3 majority voting + median fusion (`fuse_three_vision_probs`), suppressing single-model bias on indoor webcam scenes when no physical tampering triggers.
2. **Edge-Masked & Brightness-Normalized Signal Guards (`image_signals.py`, `video_signals.py`):**
   - `8x8` ELA (`p92`) and `6x6` SRM noise-floor checks enforce realistic MAD noise floors and edge masking so smooth room walls, hair outlines, and depth-of-field backgrounds do not trigger false spikes.
   - `video_signals.py` normalizes center-vs-border noise disparity by local luminance (preventing backlit windows from inflating disparity), measures inter-frame cuts using histogram correlation (`cv2.HISTCMP_CORREL`) + centered structural diff, and computes IQR-based temporal noise stability.
3. **Localized Tamper Preservation:** If ELA compression mismatch (`>=48`), SRM noise-floor mismatch (`>=48`), ORB copy-move duplication (`>=5` matched keypoints), or AI generator metadata triggers, localized tampering is never diluted by global image classifiers.
4. **Batched 3-Model Video Keyframes (`video_dl.py` + `video_signals.py`):** Evaluates up to 8 center-cropped (`78%`) keyframes across the timeline using `fuse_three_vision_probs()`, syncs frame anomaly trajectories, and extracts 3–5 chronological `videoSnapshots` for report proof.
5. **Chunked Audio Sliding Windows (`audio_dl.py`):** Resamples audio to `16,000 Hz` mono and averages Wav2Vec2 probabilities across up to 4 five-second windows, blended with STFT spectral roll-off and YIN pitch jitter.

---

## 3. Canonical REST API Contract
All backend routes live in Python FastAPI ([backend/main.py](file:///d:/Multimodal-Deepfake-Media-Detection-System-main/backend/main.py)):

| Endpoint | Method | Input | Output Highlights |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | — | `status`, `version`, `geminiConfigured`, `ragKbCount`, `maxUploadMb`, `dlStatus` |
| `/api/detect/image` | `POST` | `UploadFile` or JSON `imageBase64` | `verdict`, `deepfakeProbability`, `dlMetrics`, `anomalyRegions`, `previewImageBase64`, `elaHeatmapBase64`, `fftSpectrumBase64`, `aiSaliencyBase64`, `plainSummary`, `ragInsights` |
| `/api/detect/video` | `POST` | `UploadFile` or JSON `videoBase64` | `verdict`, `framePoints`, `videoSnapshots` (3–5), `flaggedKeyframeBase64`, `elaHeatmapBase64`, `anomalyRegions`, `plainSummary`, `ragInsights` |
| `/api/detect/audio` | `POST` | `UploadFile` or JSON `audioBase64` | `verdict`, `dlMetrics`, `durationSeconds`, `sampleRateHz`, `waveformPreviewBase64`, `frequencyBins`, `spectralCutoffHz`, `pitchJitter`, `plainSummary`, `ragInsights` |
| `/api/detect/link` | `POST` | JSON `{ "url": "..." }` | `verdict`, `overallScore`, `url`, `thumbnailUrl`, `previewImageBase64`, `elaHeatmapBase64`, `anomalyRegions`, `plainSummary`, `ragInsights` |
| `/api/export-report` | `POST` | JSON `{ "record": {...} }` | Deterministic SHA-256 `certificateId`, `generatedAt`, `legalDisclaimer` |
