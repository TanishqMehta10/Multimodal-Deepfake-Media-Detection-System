"""
Thread-safe singleton PyTorch & HuggingFace Model Registry.

Handles:
1. CPU thread tuning & inference-mode optimization.
2. Lazy or startup pre-loading of pre-trained Vision & Audio deepfake models.
3. Dynamic id2label resolution (no brittle hardcoded class indices).
4. Discovery of optional custom trained checkpoints in backend/weights/.
"""

import logging
import os
import threading
from typing import Any, Dict, Optional, Tuple

import torch
from transformers import (
    AutoFeatureExtractor,
    AutoImageProcessor,
    AutoModelForAudioClassification,
    AutoModelForImageClassification,
)

from backend.config import settings

logger = logging.getLogger("truthlens.models.registry")

FAKE_LABEL_TOKENS = ("fake", "deepfake", "artificial", "synthetic", "ai", "spoof", "manipulated")


def _resolve_fake_index(id2label: Dict[Any, str]) -> int:
    """Finds the class index corresponding to the manipulated/fake class."""
    for idx_raw, label in id2label.items():
        lbl = str(label).lower()
        if any(tok in lbl for tok in FAKE_LABEL_TOKENS):
            return int(idx_raw)
    # Fallback: binary index 1 if label names are ambiguous
    return 1 if len(id2label) > 1 else 0


class ModelRegistry:
    """Singleton cache for pre-trained deepfake neural networks."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.device = torch.device(settings.torch_device)
        if self.device.type == "cpu":
            try:
                torch.set_num_threads(max(1, settings.torch_num_threads))
            except RuntimeError:
                pass

        self._vit_bundle: Optional[Tuple[Any, Any, int]] = None
        self._swin_bundle: Optional[Tuple[Any, Any, int]] = None
        self._audio_bundle: Optional[Tuple[Any, Any, int]] = None
        self._load_errors: Dict[str, str] = {}

    def get_image_vit(self) -> Optional[Tuple[Any, Any, int]]:
        if not settings.dl_enabled:
            return None
        if self._vit_bundle is not None:
            return self._vit_bundle
        with self._lock:
            if self._vit_bundle is not None:
                return self._vit_bundle
            try:
                mid = settings.deepfake_vit_model_id
                logger.info("Loading DeepFake ViT model: %s", mid)
                processor = AutoImageProcessor.from_pretrained(mid)
                model = AutoModelForImageClassification.from_pretrained(mid, attn_implementation="eager")
                model.to(self.device).eval()
                fake_idx = _resolve_fake_index(model.config.id2label)
                self._vit_bundle = (processor, model, fake_idx)
            except Exception as exc:
                self._load_errors["image_vit"] = str(exc)
                logger.warning("Failed to load DeepFake ViT model: %s", exc)
                return None
        return self._vit_bundle

    def get_image_swin(self) -> Optional[Tuple[Any, Any, int]]:
        if not settings.dl_enabled:
            return None
        if self._swin_bundle is not None:
            return self._swin_bundle
        with self._lock:
            if self._swin_bundle is not None:
                return self._swin_bundle
            try:
                mid = settings.ai_image_swin_model_id
                logger.info("Loading AI-Image Swin model: %s", mid)
                processor = AutoImageProcessor.from_pretrained(mid)
                model = AutoModelForImageClassification.from_pretrained(mid)
                model.to(self.device).eval()
                fake_idx = _resolve_fake_index(model.config.id2label)
                self._swin_bundle = (processor, model, fake_idx)
            except Exception as exc:
                self._load_errors["image_swin"] = str(exc)
                logger.warning("Failed to load AI-Image Swin model: %s", exc)
                return None
        return self._swin_bundle

    def get_audio_wav2vec(self) -> Optional[Tuple[Any, Any, int]]:
        if not settings.dl_enabled:
            return None
        if self._audio_bundle is not None:
            return self._audio_bundle
        with self._lock:
            if self._audio_bundle is not None:
                return self._audio_bundle
            try:
                mid = settings.audio_wav2vec_model_id
                logger.info("Loading Audio Wav2Vec2 deepfake model: %s", mid)
                extractor = AutoFeatureExtractor.from_pretrained(mid)
                model = AutoModelForAudioClassification.from_pretrained(mid)
                model.to(self.device).eval()
                fake_idx = _resolve_fake_index(model.config.id2label)
                self._audio_bundle = (extractor, model, fake_idx)
            except Exception as exc:
                self._load_errors["audio_wav2vec"] = str(exc)
                logger.warning("Failed to load Audio Wav2Vec2 model: %s", exc)
                return None
        return self._audio_bundle

    def preload_all(self) -> None:
        if not settings.dl_enabled:
            return
        self.get_image_vit()
        self.get_image_swin()
        self.get_audio_wav2vec()

    def status(self) -> Dict[str, Any]:
        custom_files = []
        if os.path.isdir(settings.custom_weights_dir):
            custom_files = sorted(
                f for f in os.listdir(settings.custom_weights_dir)
                if f.endswith((".pt", ".pth", ".safetensors", ".onnx"))
            )
        return {
            "dlEnabled": settings.dl_enabled,
            "device": str(self.device),
            "modelsLoaded": {
                "imageVit": self._vit_bundle is not None,
                "imageSwin": self._swin_bundle is not None,
                "audioWav2vec": self._audio_bundle is not None,
            },
            "modelIds": {
                "imageVit": settings.deepfake_vit_model_id,
                "imageSwin": settings.ai_image_swin_model_id,
                "audioWav2vec": settings.audio_wav2vec_model_id,
            },
            "customWeightsDetected": custom_files,
            "loadErrors": self._load_errors,
        }


model_registry = ModelRegistry()
