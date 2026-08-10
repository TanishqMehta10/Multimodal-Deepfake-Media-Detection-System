# 🛡️ TruthLens AI — Multimodal Deepfake Media Detection System

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.13+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PyTorch-2.2+-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" />
  <img src="https://img.shields.io/badge/OpenCV-4.9+-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white" alt="OpenCV" />
  <img src="https://img.shields.io/badge/Google_Gemini-3.6_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4.0-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/UI_Theme-Glass_Max_Morphism-8B5CF6?style=for-the-badge" alt="Glass Max Morphism" />
</p>

---

## 📌 Executive Overview

**TruthLens AI** is a state-of-the-art, production-ready **Multimodal Deepfake Media Detection Platform**. Designed for digital forensics, media verification, social media analysis, and misinformation defense, TruthLens AI analyzes **Images**, **Videos**, **Voice Audio clips**, and **Social Media Links** (Instagram Reels, YouTube Shorts, YouTube Videos, TikTok, X/Twitter clips) to instantly verify media authenticity.

The architecture combines **PyTorch tensor signal processing**, **OpenCV spatial 2D Fourier Transforms (FFT)**, **Librosa STFT acoustic spectral roll-off analysis**, and **Google Gemini 3.6 Flash Multimodal Vision & Speech AI**.

---

## 🏗️ System Architecture

```text
 ┌─────────────────────────────────────────────────────────────────────────────────┐
 │                        FRONTEND: GLASS MAX MORPHISM UI                         │
 │        React 19 + Vite 6 + Tailwind CSS v4 + Motion + Recharts Telemetry        │
 └──────────────────────────────────────┬──────────────────────────────────────────┘
                                        │
                         HTTP / JSON API Proxy (/api/*)
                                        │
 ┌──────────────────────────────────────▼──────────────────────────────────────────┐
 │                        BACKEND: PYTHON FASTAPI SERVER                           │
 │                     (backend/main.py — Uvicorn @ Port 8000)                     │
 └──────┬───────────────────────────────┬───────────────────────────┬──────────────┘
        │                               │                           │
 ┌──────▼──────────────────┐   ┌────────▼──────────────────┐   ┌────▼────────────────────┐
 │  PYTORCH & OPENCV ML    │   │  LIBROSA ACOUSTIC STFT    │   │  GOOGLE GEMINI 3.6 API  │
 │ • 2D Discrete Fourier   │   │ • 14.2kHz Spectral Roll-off│   │ • Gemini 2.5/3.6 Flash  │
 │   Transform (FFT)       │   │   (ElevenLabs/RVC Check)  │   │ • Multimodal Reasoning  │
 │ • Laplacian Edge Var    │   │ • Pitch Jitter & Shimmer  │   │ • Anomaly Bounding Box  │
 │ • SSIM Optical Flow     │   │ • Phase Discontinuity     │   │ • Natural Language      │
 │ • Facial Landmark Mesh  │   │ • Formant F0 Calculation  │   │   Forensic Explanation  │
 └─────────────────────────┘   └─────────────────────────┘   └─────────────────────────┘
```

---

## ✨ Core Features & Forensic Capabilities

### 🖼️ 1. Image Deepfake Detector
- **2D Discrete Fourier Transform (FFT)**: Computes spatial high-frequency magnitude power spectrum ratios to identify latent diffusion grid artifacts (Midjourney, DALL-E 3, FLUX, Stable Diffusion).
- **Facial Landmark & Specular Highlights**: Detects asymmetry between left/right iris reflections and light source vectors.
- **Laplacian Edge Variance**: Measures edge smoothing and subsurface skin scattering translucency.
- **Anomaly Heatmap Bounding Box**: Highlights suspicious regions (eye reflection mismatch, lip contour blurring).

### 📹 2. Video Deepfake Detector
- **Frame-by-Frame Optical Flow & SSIM**: Decodes MP4/WebM streams via OpenCV (`cv2.VideoCapture`) to compute spatiotemporal frame-to-frame difference variance.
- **Face Swap Boundary Seam Inspection**: Tracks micro-flickering along hairline and jaw contours across keyframes.
- **Audio-Visual Lip-Sync Mismatch**: Measures latency drift (in ms) between phoneme audio pulses and viseme lip movements.
- **Temporal Consistency Timeline**: Renders interactive telemetry charts tracking anomaly scores frame by frame.

### 🎙️ 3. Voice Audio Deepfake Detector
- **STFT Spectrogram & Spectral Roll-off**: Measures 85th percentile spectral roll-off frequency. Steep cutoff at ~14.2kHz highlights neural voice clone compression (ElevenLabs, RVC v2, VALL-E).
- **Pitch Jitter & Shimmer**: Evaluates fundamental frequency ($F_0$) stability to detect unnatural robotic pitch flattening versus organic human micro-tremors.
- **Phase Discontinuity & Background Ambience**: Identifies abrupt background room noise dropouts during vocal pauses.

### 🔗 4. Reel & Social Link Forensic Analyzer
- **Cross-Platform Link Parsing**: Supports **Instagram Reels**, **YouTube Shorts**, **YouTube Videos**, **TikTok**, and **X (Twitter)** URLs.
- **Multimodal Risk Rating**: Aggregates image, video, and audio forensic scores to evaluate viral misinformation risk (`CRITICAL`, `HIGH`, `LOW`).

### 🛡️ 5. Forensic Report & Archive
- **Certified PDF/JSON Export**: Generates cryptographically unique verification certificates (`TL-XXXXXX`) with legal disclaimers and complete forensic breakdowns.
- **Live Camera & Live Mic Sampling**: Real-time snapshot analysis from webcam or microphone.

---

## ⚡ Quickstart & Installation Guide

### Prerequisites
- **Python 3.10+** (Python 3.13 recommended)
- **Node.js 18+** & `npm`

### 1. Clone & Install Dependencies

```bash
# Clone repository
git clone https://github.com/TanishqMehta10/Multimodal-Deepfake-Media-Detection-System.git
cd Multimodal-Deepfake-Media-Detection-System

# Install Python backend requirements
pip install -r backend/requirements.txt

# Install Node.js frontend dependencies
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root directory:

```env
# Optional: Google Gemini API Key for AI-driven Multimodal Analysis
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

> **Note**: If `GEMINI_API_KEY` is not set or left blank, TruthLens AI seamlessly falls back to Python PyTorch/OpenCV/Librosa signal processing algorithms.

### 3. Launch Full-Stack Application

Run the cross-platform python orchestrator:

```bash
python start.py
```

This launches both services concurrently:
- 🐍 **FastAPI Backend**: `http://127.0.0.1:8000`
- ⚡ **Vite Frontend**: `http://localhost:5173` (or port 3000)

Alternatively, launch services individually:

```bash
# Terminal 1: FastAPI Backend
npm run dev:backend

# Terminal 2: Vite Frontend
npm run dev:frontend
```

---

## 📡 REST API Endpoint Documentation

FastAPI automatically serves interactive Swagger UI documentation at **`http://127.0.0.1:8000/docs`** and ReDoc at **`http://127.0.0.1:8000/redoc`**.

| Endpoint | Method | Description | Request Payload | Response |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | System health check & active model status | None | `{"status": "online", "geminiConfigured": true}` |
| `/api/detect/image` | `POST` | Image spatial FFT & facial anomaly scan | `{"imageBase64": "..."}` or `UploadFile` | `{"success": true, "data": ImageAnalysis}` |
| `/api/detect/video` | `POST` | Video frame SSIM & lip-sync offset check | `{"videoBase64": "..."}` or `UploadFile` | `{"success": true, "data": VideoAnalysis}` |
| `/api/detect/audio` | `POST` | Voice STFT spectral roll-off & pitch jitter | `{"audioBase64": "..."}` or `UploadFile` | `{"success": true, "data": AudioAnalysis}` |
| `/api/detect/link` | `POST` | Instagram Reel, YT Shorts & TikTok URL analysis | `{"url": "https://instagram.com/reel/..."}` | `{"success": true, "data": LinkAnalysis}` |
| `/api/export-report` | `POST` | Generates certified forensic report | `{"record": DetectionRecord}` | `{"success": true, "certificateId": "TL-849201"}` |

---

## 🎨 UI Design System — Glass Max Morphism

The user interface is crafted with a **Glass Max Morphism** theme:
- **Frosted Glass Containers**: Dual-layer `backdrop-blur-xl` panels with semi-transparent HSL color tokens.
- **Cyber Glow Accents**: Dynamic cyan, emerald, and rose neon glow highlights (`cyber-glow-cyan`).
- **Telemetry Visualizations**: Real-time Recharts line graphs for temporal video frame scores and audio spectral frequency deltas.
- **Dark/Light Mode Toggle**: Seamless HSL color transitions with high-contrast readability.

---

## 🧪 Technology Stack Details

- **Backend**: FastAPI, Uvicorn, Pydantic v2, Google GenAI SDK (`google-genai`), PyTorch, OpenCV (`opencv-python-headless`), Librosa, SciPy, NumPy, Pillow, SoundFile.
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Motion (Framer Motion), Lucide Icons, Recharts.

---

## 📜 License & Legal Disclaimer

This repository is licensed under the **MIT License**.

*Legal Disclaimer: TruthLens AI provides deep learning statistical estimations based on visual, temporal, and acoustic anomaly metrics. Forensic reports should be evaluated alongside contextual evidence in legal settings.*
