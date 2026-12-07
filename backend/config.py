"""Centralized runtime configuration for TruthLens AI backend."""

import os
from dataclasses import dataclass, field
from typing import List
from dotenv import load_dotenv

load_dotenv()

# Silence Windows HuggingFace symlink warning before transformers imports
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")


def _parse_cors_origins(raw: str) -> List[str]:
    if not raw or raw.strip() == "*":
        return ["*"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _parse_bool(raw: str, default: bool = True) -> bool:
    if not raw:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    app_name: str = "TruthLens AI — Multimodal Digital Forensics API"
    version: str = "3.0.0"
    app_env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))

    # Optional Gemini Multimodal API
    gemini_api_key: str = field(default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip())
    gemini_model: str = field(default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip())

    # Pre-trained PyTorch / HuggingFace Deep Learning Models
    dl_enabled: bool = field(default_factory=lambda: _parse_bool(os.getenv("DL_ENABLED", "true"), True))
    preload_models: bool = field(default_factory=lambda: _parse_bool(os.getenv("PRELOAD_MODELS", "true"), True))
    torch_device: str = field(default_factory=lambda: os.getenv("TORCH_DEVICE", "cpu").strip())
    torch_num_threads: int = field(
        default_factory=lambda: int(os.getenv("TORCH_NUM_THREADS", str(min(4, os.cpu_count() or 2))))
    )
    deepfake_vit_model_id: str = field(
        default_factory=lambda: os.getenv("DEEPFAKE_VIT_MODEL_ID", "prithivMLmods/Deep-Fake-Detector-v2-Model").strip()
    )
    dima_deepfake_model_id: str = field(
        default_factory=lambda: os.getenv("DIMA_DEEPFAKE_MODEL_ID", "dima806/deepfake_vs_real_image_detection").strip()
    )
    ai_image_swin_model_id: str = field(
        default_factory=lambda: os.getenv("AI_IMAGE_SWIN_MODEL_ID", "Organika/sdxl-detector").strip()
    )
    audio_wav2vec_model_id: str = field(
        default_factory=lambda: os.getenv("AUDIO_WAV2VEC_MODEL_ID", "MelodyMachine/Deepfake-audio-detection-V2").strip()
    )
    custom_weights_dir: str = field(
        default_factory=lambda: os.getenv(
            "CUSTOM_WEIGHTS_DIR",
            os.path.join(os.path.dirname(__file__), "weights"),
        )
    )

    # Security & Server
    cors_origins: List[str] = field(
        default_factory=lambda: _parse_cors_origins(
            os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://127.0.0.1:8000")
        )
    )
    max_upload_mb: int = field(default_factory=lambda: int(os.getenv("MAX_UPLOAD_MB", "50")))
    log_level: str = field(default_factory=lambda: os.getenv("LOG_LEVEL", "INFO").upper())

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key) and self.gemini_api_key not in {
            "MY_GEMINI_API_KEY",
            "YOUR_GEMINI_API_KEY",
        }


settings = Settings()
