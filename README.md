<div align="center">

# 🛡️ TruthLens AI

### Multimodal Deepfake & Digital Media Forensics Platform

[![Python](https://img.shields.io/badge/Python-FastAPI-101A3C?style=for-the-badge&logo=fastapi&logoColor=06B6D4)](./backend/main.py)
[![PyTorch](https://img.shields.io/badge/PyTorch-4%20Transformers-2563EB?style=for-the-badge&logo=pytorch&logoColor=white)](./backend/models/registry.py)
[![React](https://img.shields.io/badge/React%2019-TypeScript%20%2B%20Vite-7C3AED?style=for-the-badge&logo=react&logoColor=white)](./src/App.tsx)
[![TailwindCSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](./src/index.css)
[![Forensic RAG](https://img.shields.io/badge/Forensic%20RAG-20%20Patterns-0D9488?style=for-the-badge)](./backend/rag.py)

*Verify **Images, Videos, Voice Audio, Live Camera/Mic Captures, and Public Social Links** with multi-model PyTorch transformers, deterministic signal forensics, and plain-language region-level proof.*

</div>

---

## ✨ What It Detects & Explains

| Modality | Neural Models | Signal & Forensic Checks | Proof Saved in Archive & Reports |
| :--- | :--- | :--- | :--- |
| 🖼️ **Images & Docs** | 3-Model Majority Ensemble (`dima806` ViT + `SDXL` Swin + `DeepFake` ViT + CLS Attention Rollout) | ELA Q=90 (`8×8` grid), edge-masked SRM noise residuals, ORB copy-move, 2D FFT spectrum, Bayer correlation, EXIF/PNG tags | Source image preview, ELA heatmap, Neural Attention Rollout overlay |
| 🎬 **Videos & Webcam** | Batched 3-Model keyframe inference (up to 8 `78%` center-cropped frames + `majorityFakeFrames`) | 16-frame sampling, histogram-correlation temporal flicker, luminance-normalized grain disparity, IQR noise stability | **3–5 chronological video snapshots** (`@timestamp` & risk score) + peak-risk frame ELA |
| 🎙️ **Voice & Audio** | Sliding-window `Wav2Vec2` (`MelodyMachine/Deepfake-audio-detection-V2` at 16 kHz mono) | STFT band power (`250Hz–16kHz`), 85% spectral roll-off, YIN $F_0$ pitch jitter, spectral flatness, silence-gate ratio | Acoustic waveform envelope preview, duration, sample rate & STFT frequency bins |
| 🔗 **Social Links** | Full 3-Model Vision + Signal forensics executed on fetched public preview thumbnails | SSRF-guarded public URL validation, oEmbed & OpenGraph metadata extraction | Inspected public URL, platform/author metadata & thumbnail ELA heatmap |

---

## 🧠 Core Architecture

```text
React 19 + TypeScript + Tailwind v4 UI  ──▶  FastAPI Async Engine (asyncio.to_thread)
                                                ├── 1. PyTorch Ensemble (4 pre-warmed HF Transformers)
                                                ├── 2. Signal Forensics (ELA / SRM / ORB / FFT / STFT / YIN)
                                                ├── 3. Forensic RAG (20-pattern TF-IDF + Tag Retrieval)
                                                └── 4. Optional Gemini Multimodal Vision / Audio
```

- **Zero-False-Positive Calibration:** Combines multi-crop (`full + center 68%/78%`) **2-of-3 majority voting** with brightness-normalized noise disparity and histogram-correlation temporal checks so indoor backlit webcam photos/videos classify accurately as `AUTHENTIC` while real deepfakes and localized edits remain flagged.
- **Evidence-Backed Archive & Certified Reports:** Quota-safe `localStorage` persistence keeps media proof alongside every scan (`HistoryLog`) and exports deterministic server-certified SHA-256 certificates (`TL-XXXXXXXXXX`), printable PDF views, and self-contained JSON reports (`ForensicReportModal`).
- **Light & Midnight Navy Dark Modes:** Semantic color system (`#101A3C` Midnight Navy, `#2563EB` Electric Blue, `#7C3AED` Violet, `#06B6D4` Cyan, `#0D9488` Teal, `#F97316` Orange) persisted in `localStorage`.

---

## 🔌 REST API Endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Engine status, PyTorch model load state, RAG KB count & config |
| `/api/detect/image` | `POST` | Image & live camera photo forensics + ELA / FFT / Attention overlays |
| `/api/detect/video` | `POST` | Video & live camera clip forensics + 3–5 timeline snapshots |
| `/api/detect/audio` | `POST` | Audio & 16-bit PCM WAV mic forensics + waveform envelope preview |
| `/api/detect/link` | `POST` | SSRF-safe public link metadata & thumbnail inspection |
| `/api/export-report` | `POST` | Deterministic SHA-256 forensic certificate generation |

---

## 🚀 Quickstart

### 1. Install Dependencies
```powershell
git clone https://github.com/TanishqMehta10/Multimodal-Deepfake-Media-Detection-System.git
cd Multimodal-Deepfake-Media-Detection-System
pip install -r backend/requirements.txt
npm install
```

### 2. Optional Environment Config
```powershell
Copy-Item .env.example .env
```
> Leave `GEMINI_API_KEY` empty to run **100% locally** using PyTorch DL + Signal Forensics + Forensic RAG.

### 3. Run Backend & Frontend
```powershell
python start.py
```
`start.py` automatically detects busy ports, binds FastAPI to a free port, pre-warms all 4 PyTorch models, and wires `BACKEND_PORT` into Vite's `/api` proxy.

<details>
<summary>Run backend/frontend manually or with Docker</summary>

```powershell
# Backend (FastAPI)
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Frontend (Vite)
npx vite

# Production build / Docker
npm run build
npm run start
# OR:
docker compose up --build -d
```

</details>

---

## 🧪 Verification & Tests

```powershell
python -m ruff check backend
npx tsc --noEmit --noUnusedLocals --noUnusedParameters
npm run build
python -m pytest backend/tests -v
```

---

## 📚 Project Documentation

- [Product Requirements Document (`PRD.md`)](./PRD.md)
- [System Architecture (`ARCHITECTURE.md`)](./ARCHITECTURE.md)
- [Project Structure (`PROJECT_STRUCTURE.md`)](./PROJECT_STRUCTURE.md)
