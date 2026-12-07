# Product Requirements Document (PRD) — TruthLens AI v3.0

## 1. Product Vision
**TruthLens AI** is a 100% Python-backed multimodal digital media forensics platform built to verify whether **photos, videos, voice recordings, and social media links** are authentic, edited/tampered (e.g., splicing, object removal/insertion, clone-stamping, document alteration), or AI-generated (diffusion, face-swap, neural voice cloning).

Unlike black-box detectors that only print a single percentage, TruthLens AI combines **pre-trained PyTorch Vision & Audio Transformers**, **signal-level computer vision & acoustics**, a **Forensic Retrieval-Augmented Generation (RAG) knowledge base**, and optional **Multimodal Gemini Vision/Audio reasoning** so everyday users immediately understand:
1. **What** is wrong (calibrated 4-tier verdict + risk score),
2. **Where** the problem is located (region bounding boxes, ELA heatmaps, ViT neural attention overlays, and video timestamps), and
3. **Why** it looks manipulated, explained in **simple, jargon-free human language**.

---

## 2. Target Users & Use Cases
| Persona | Primary Need | Key Capabilities Used |
| :--- | :--- | :--- |
| **Everyday Citizens & Consumers** | Check suspicious viral photos, live webcam captures, clips, or edited receipts/IDs | Plain-language summary, Region problem cards, ELA & AI Focus visual overlays |
| **Journalists & Fact-Checkers** | Triage social media URLs, videos, and voice notes before publishing | Video timeline flicker chart, Keyframe ELA, Link oEmbed/thumbnail scan, Server-certified JSON/PDF reports |
| **Trust & Safety / Fraud Teams** | Detect photo tampering, object removal/concealment, clone-stamping, and cloned voices | 3-model Vision ensemble, Copy-move ORB detector, Wav2Vec2 + STFT, REST API (`/api/detect/*`) |

---

## 3. Core Functional Requirements

### FR-1: Image, Document & Live Photo Forensics
- Accept `multipart/form-data` uploads and base64 HD `1280x720` JPEG live camera snapshots (`.png`, `.jpg`, `.webp`, `.bmp`).
- Run 3 pre-trained Vision Transformers (`dima806/deepfake_vs_real_image_detection`, `Organika/sdxl-detector`, and `prithivMLmods/Deep-Fake-Detector-v2-Model`) with **multi-crop (`full + center 68%`)** batching, 2-of-3 majority voting (`fuse_three_vision_probs`), and **CLS Attention Rollout** (`AI Focus` overlay).
- Compute **Error Level Analysis (ELA)** at JPEG Q=90 across an `8x8` spatial grid (`p92`, noise-floor MAD guard) to detect localized splicing, pasted objects, erased items, or altered text, plus compact `previewImageBase64` source proof.
- Compute **edge-masked SRM high-pass noise residuals** and **Bayer RGB cross-channel correlation** without false-triggering on smooth room walls or webcam YUV420 subsampling.
- Run **ORB Copy-Move detection** to catch clone-stamped/duplicated regions and **2D FFT power spectrum analysis** (masking JPEG 8x8 DCT harmonics) for diffusion upsampling artifacts.
- Inspect **EXIF / PNG metadata chunks** for AI generator prompts/software tags or camera hardware provenance.
- Provide `Original`, `ELA Map`, `2D FFT`, and `AI Focus` visual layer toggles directly in the UI.

### FR-2: Video & Live Camera Video Forensics
- Support uploaded videos (`.mp4`, `.webm`, `.mov`, `.avi`, `.mkv`) AND **live camera video recording** (`MediaRecorder`, `video/webm`, up to 15s) inside `LiveCameraModal`.
- Sample up to 16 evenly spaced keyframes across the **entire duration** and run batched 3-model PyTorch Vision inference over up to 8 `78%` center-subject cropped frames.
- Compute histogram-correlation temporal flicker, brightness-normalized center-vs-border sensor noise disparity, IQR-based inter-frame noise-floor stability, and frame-level ELA variance to stay accurate on low-light/backlit webcam video.
- Render an interactive anomaly timeline chart, isolate the **peak-risk keyframe**, and extract **3 to 5 chronological video snapshots (`videoSnapshots`)** for archive & report verification.

### FR-3: Voice & Audio Acoustic Forensics
- Support uploaded audio (`.wav`, `.mp3`, `.ogg`, `.flac`, `.m4a`) and live microphone capture encoded directly as **16-bit mono PCM WAV** in the browser.
- Run sliding-window **Wav2Vec2** deepfake audio classification (`MelodyMachine/Deepfake-audio-detection-V2`) at `16,000 Hz`.
- Compute real **STFT spectral band power** (`250Hz`, `1kHz`, `4kHz`, `8kHz`, `16kHz`), **85th-percentile spectral roll-off**, **YIN $F_0$ pitch jitter**, **spectral flatness**, **digital silence-gate dropout ratio**, and a compact **Acoustic Waveform Envelope Proof (`waveformPreviewBase64`)**.

### FR-4: Social Media Link & Preview Analysis
- Safely validate public URLs with **SSRF protection** (blocking localhost, loopback, private, and link-local IP ranges).
- Fetch public **oEmbed / OpenGraph** metadata and run full DL + signal forensics on retrieved preview thumbnails without fabricating unverified metrics.

### FR-5: Forensic RAG + Multimodal Vision/Audio Explainability
- Maintain a curated 20-document Forensic Knowledge Base (`backend/data/forensic_kb.json`) indexed via TF-IDF + signal-tag retrieval (`backend/rag.py`).
- Ground both optional **Gemini Multimodal LLM** prompts (`GEMINI_API_KEY`) and **offline deterministic explanations** so every scan outputs `plainSummary`, `simpleExplanation`, localized `anomalyRegions`, and `ragInsights`.

### FR-6: Evidence-Backed Forensic Reporting & Local Archive
- Persist scan history in browser `localStorage` (`truthlens_records_v2`) with quota-safe compaction retaining **primary media evidence** for every scan (source image preview, 3–5 video timeline snapshots, inspected link URL + thumbnail preview, and audio waveform + acoustic metrics).
- Display inline evidence previews in `HistoryLog` and full **Captured Forensic Proof & Media Evidence** inside `ForensicReportModal`, connected to `POST /api/export-report` for server-certified deterministic SHA-256 certificate IDs (`TL-XXXXXXXXXX`), printable PDF reports, and JSON export.

### FR-7: Premium AI Design System (Dark & Light Themes)
- Built around the **TruthLens Midnight Navy & Semantic Accent Palette** (deep Midnight Navy gradient header `#0A112E -> #192D7A`, `#101A3C` cards, `#2563EB` Electric Blue CTAs & Image, `#7C3AED` Violet AI & Video, `#06B6D4` Cyan signal forensics, `#0D9488` Teal audio acoustics, `#F97316` Orange social links) with split holographic Overview hero and persisted Light/Dark toggle (`truthlens_theme_v2`).

---

## 4. Non-Functional Requirements
- **Accuracy & Anti-False-Positive Calibration:** Zero `random` scoring, zero filename-string shortcuts, and zero silent fake UI fallbacks. Three-tier calibrated verdicts (`AUTHENTIC`, `SUSPICIOUS`, `DEEPFAKE`) plus `UNCERTAIN` for restricted links, validated by automated webcam-portrait and tampered-document regression tests.
- **Non-Blocking Inference & Security:** FastAPI `lifespan` model pre-warming, `asyncio.to_thread()` CPU offloading, environment-driven CORS, `MAX_UPLOAD_MB` guards, SSRF IP filtering, and zero exposed secrets.
- **Deployment Readiness:** Smart `start.py` dev orchestrator (auto-avoids busy ports via `BACKEND_PORT`) and multi-stage `Dockerfile` + `docker-compose.yml` for containerized production hosting.
