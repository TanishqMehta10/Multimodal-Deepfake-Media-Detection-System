# Project Structure — TruthLens AI (v3.0)

```text
Multimodal-Deepfake-Media-Detection-System-main/
├── .dockerignore                     # Excludes node_modules, venv, .env, caches from Docker builds
├── .env.example                      # Safe environment configuration template (no secrets)
├── .gitignore                        # Git ignore rules for Node, Python, weights, and .env files
├── ARCHITECTURE.md                   # System architecture, DL ensemble, CV/DSP math & API spec
├── Dockerfile                        # Multi-stage production container (Node build + Python CPU PyTorch)
├── PRD.md                            # Product Requirements Document
├── PROJECT_STRUCTURE.md              # Directory & file reference (this document)
├── README.md                         # Setup, PowerShell commands, Docker & verification guide
├── docker-compose.yml                # Container orchestration on port 8000
├── index.html                        # Root HTML shell for Vite + React
├── package.json                      # Frontend scripts & dependencies + backend test shortcut
├── package-lock.json                 # Locked npm dependency graph
├── start.py                          # Dev orchestrator with auto-port selection & BACKEND_PORT sync
├── tsconfig.json                     # TypeScript compiler configuration
├── vite.config.ts                    # Vite config with vendor chunk splitting & dynamic /api proxy
│
├── backend/                          # 100% Python FastAPI, PyTorch DL & Forensics Engine
│   ├── __init__.py
│   ├── config.py                     # Env-based settings (Torch device/threads, HF models, CORS, limits)
│   ├── main.py                       # FastAPI lifespan pre-warming, asyncio.to_thread inference, SPA serving
│   ├── detector.py                   # Multimodal orchestrator fusing PyTorch DL + Signals + RAG + Gemini
│   ├── rag.py                        # TF-IDF + signal-tag Forensic RAG retriever & explainer
│   ├── requirements.txt              # Python runtime dependencies (incl. torch, torchvision, transformers)
│   ├── data/
│   │   └── forensic_kb.json          # Curated 20-document Forensic Knowledge Base for RAG
│   ├── forensics/                    # Classical CV & DSP Signal Forensics
│   │   ├── __init__.py
│   │   ├── image_signals.py          # ELA Q=90 (p92), edge-masked SRM noise, ORB clone, 2D FFT, Bayer, EXIF
│   │   ├── video_signals.py          # Keyframe sampling, flicker, edge-masked disparity, peak-frame ELA
│   │   ├── audio_signals.py          # STFT bands, 85% roll-off, YIN pitch jitter, 16kHz resample
│   │   └── link_signals.py           # SSRF-safe URL validation, oEmbed/OG fetch, thumb forensics
│   ├── models/                       # Pre-trained PyTorch / Transformers DL Inference
│   │   ├── __init__.py
│   │   ├── registry.py               # Thread-safe singleton model cache & custom checkpoint discovery
│   │   ├── image_dl.py               # Multi-crop Dual Vision Ensemble (ViT + Swin) + CLS Attention Rollout
│   │   ├── video_dl.py               # Batched Keyframe Vision Ensemble across video timeline
│   │   └── audio_dl.py               # Chunked Wav2Vec2 Deepfake Audio Classifier
│   ├── weights/                      # Optional drop-in folder for custom trained .pt/.pth checkpoints
│   │   └── README.md
│   └── tests/
│       └── test_forensics.py         # 8-test Pytest integration, DL inference & webcam calibration suite
│
└── src/                              # React 19 + TypeScript Frontend
    ├── App.tsx                       # Root state, FormData/JSON API client, pending live preview, localStorage
    ├── index.css                     # Tailwind CSS v4 entry & print rules
    ├── main.tsx                      # React DOM bootstrap
    ├── types.ts                      # Shared TypeScript interfaces matching FastAPI responses
    ├── context/
    │   └── ThemeContext.tsx          # Light/Dark theme state provider
    └── components/
        ├── AudioDetector.tsx         # Audio upload/live WAV scan + STFT chart + RAG panel
        ├── ErrorBoundary.tsx         # React runtime error boundary
        ├── FastApiDocViewer.tsx      # In-app REST API & curl reference modal
        ├── ForensicExplainPanel.tsx  # Plain-language summary, region list & RAG cards
        ├── ForensicReportModal.tsx   # Server-certified (/api/export-report) printable & JSON certificate
        ├── GlassCard.tsx             # Surface card wrapper
        ├── Header.tsx                # Navigation bar, live /api/health DL+RAG badge, theme toggle
        ├── HistoryLog.tsx            # Searchable/filterable forensic scan archive
        ├── ImageDetector.tsx         # Image inspector (Original / ELA / 2D FFT / AI Focus) + boxes
        ├── LinkDetector.tsx          # Public URL inspector with thumbnail & ELA toggle
        ├── LiveCameraModal.tsx       # HD 720p webcam modal supporting Photo Snapshot & Live Video Recording
        ├── LiveMicModal.tsx          # Microphone recorder encoding 16-bit PCM WAV in browser
        ├── OverviewDashboard.tsx     # Workstation landing page & live DL/RAG readiness panel
        ├── VerdictBanner.tsx         # Shared 4-tier verdict banner
        └── VideoDetector.tsx         # Video player, Live Camera trigger, keyframe ELA, timeline & RAG panel
```
