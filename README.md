# TruthLens AI — Multimodal Deepfake & Media Forensics Platform (v3.0)

**TruthLens AI** is a 100% Python-backed digital forensics platform that analyzes **Images, Videos, Voice Audio, Live Camera Captures, and Public Social Links** using an ensemble of **pre-trained PyTorch Vision & Audio Transformers**, deterministic **CV/DSP Signal Forensics**, a **Forensic RAG Knowledge Base**, and optional **Google Gemini Multimodal Vision/Audio**.

It identifies whether media is authentic, edited/tampered, or AI-generated, highlights **where** the issue occurs (ELA heatmaps, ViT neural attention overlays, copy-move regions, and video timestamps), and explains **why** in plain human language.

---

## Core Architecture

- **Pre-trained PyTorch Deep Learning (`backend/models/`):**
  - **Image & Video:** Multi-crop (`full + center 68%/78%`) **3-Model Vision Transformer Ensemble** combining `dima806/deepfake_vs_real_image_detection` (`ViT-Base`), `Organika/sdxl-detector` (`SwinForImageClassification`), and `prithivMLmods/Deep-Fake-Detector-v2-Model` (`ViTForImageClassification` with CLS Attention Rollout saliency maps), using 2-of-3 majority voting + brightness-normalized temporal signal calibration to prevent indoor webcam false positives.
  - **Voice Audio:** `MelodyMachine/Deepfake-audio-detection-V2` (`Wav2Vec2ForSequenceClassification`) running sliding-window inference at 16 kHz mono.
- **Signal Forensics (`backend/forensics/`):**
  - **Image:** JPEG Error Level Analysis (ELA Q=90), edge-masked SRM high-pass noise residual mapping, ORB copy-move clone detection, 2D FFT spectrum (with JPEG 8x8 DCT masking), Bayer RGB correlation, and EXIF/PNG provenance inspection.
  - **Video:** Full-timeline keyframe sampling (16 frames), inter-frame structural flicker, edge-masked center-vs-border grain disparity, and peak-frame spatial + ELA inspection.
  - **Audio:** Real STFT spectral band power (`250Hz`–`16kHz`), 85% spectral roll-off, YIN $F_0$ pitch jitter, and silence-gate ratio.
  - **Links:** SSRF-safe public oEmbed/OpenGraph metadata extraction + full DL/signal forensics on fetched preview thumbnails.
- **Live Capture & Reporting (`src/components/`):**
  - **HD Live Camera:** Captures 720p JPEG snapshots or records live `video/webm` clips (`MediaRecorder`) directly into the Image/Video inspectors.
  - **Live Mic:** Records uncompressed 16-bit mono PCM WAV in the browser.
- **Evidence-Backed Archive & Certified Reports (`src/components/`):**
  - **History & Proof Persistence:** Every saved scan retains modality proof in local history (analyzed image preview, 3–5 chronological video snapshots, public link URL + thumbnail, and audio waveform proof + STFT bins).
  - **Certified Reports:** Generates deterministic server-certified SHA-256 certificates (`POST /api/export-report`), printable PDF views, and evidence-embedded JSON exports via `ForensicReportModal`.
  - **Midnight Navy AI UI Theme:** Full Dark & Light mode support built with Midnight Navy (`#101A3C`), Electric Blue (`#2563EB`), Violet (`#7C3AED`), Cyan (`#06B6D4`), Teal (`#0D9488`), and Orange (`#F97316`) semantic module tokens.
- **Forensic RAG (`backend/rag.py` + `backend/data/forensic_kb.json`):** Hybrid TF-IDF + signal-tag retrieval grounding explanations in 20 curated digital-forensic patterns.

---

## Documentation
- [Product Requirements Document (`PRD.md`)](./PRD.md)
- [System Architecture (`ARCHITECTURE.md`)](./ARCHITECTURE.md)
- [Project Structure (`PROJECT_STRUCTURE.md`)](./PROJECT_STRUCTURE.md)

---

## Quickstart (Windows PowerShell)

### 1. Install Dependencies
```powershell
cd D:\Multimodal-Deepfake-Media-Detection-System-main
pip install -r backend/requirements.txt
npm install
```

### 2. Optional Environment Configuration
```powershell
Copy-Item .env.example .env
notepad .env
```
Leave `GEMINI_API_KEY` blank to run fully locally with the PyTorch DL + Signal Forensics + RAG pipeline.

### 3. Run Both Backend & Frontend
```powershell
python start.py
```
`start.py` automatically detects if port `8000` is busy, selects a free port, and passes `BACKEND_PORT` to Vite's `/api` proxy. Or run them separately:
```powershell
# Terminal 1 — FastAPI Backend
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — Vite Frontend
npx vite
```

### 4. Production Build & Docker
```powershell
npm run build
npm run start
# OR via Docker:
docker compose up --build -d
```

### 5. Verification & Tests
```powershell
python -m ruff check backend
npx tsc --noEmit --noUnusedLocals --noUnusedParameters
npm run build
python -m pytest backend/tests -v
```
