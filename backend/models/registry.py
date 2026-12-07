"""
Thread-safe singleton PyTorch & HuggingFace Model Registry.

Manages 4 pre-trained models:
1. dima806/deepfake_vs_real_image_detection (ViT-Base)
2. Organika/sdxl-detector (Swin Transformer)
3. prithivMLmods/Deep-Fake-Detector-v2-Model (ViT-Base with CLS Attention Rollout)
4. MelodyMachine/Deepfake-audio-detection-V2 (Wav2Vec2-Base)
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

        self._dima_bundle: Optional[Tuple[Any, Any, int]] = None
        self._vit_bundle: Optional[Tuple[Any, Any, int]] = None
        self._swin_bundle: Optional[Tuple[Any, Any, int]] = None
        self._audio_bundle: Optional[Tuple[Any, Any, int]] = None
        self._load_errors: Dict[str, str] = {}

    def _load_vision_model(self, model_id: str, cache_key: str, eager_attn: bool = False) -> Optional[Tuple[Any, Any, int]]:
        try:
            logger.info("Loading Vision model: %s", model_id)
            processor = AutoImageProcessor.from_pretrained(model_id, use_fast=True)
            kwargs: Dict[str, Any] = {}
            if eager_attn:
                kwargs["attn_implementation"] = "eager"
            model = AutoModelForImageClassification.from_pretrained(model_id, **kwargs)
            model.to(self.device).eval()
            fake_idx = _resolve_fake_index(model.config.id2label)
            return (processor, model, fake_idx)
        except Exception as exc:
            self._load_errors[cache_key] = str(exc)
            logger.warning("Failed to load %s: %s", model_id, exc)
            return None

    def get_image_dima(self) -> Optional[Tuple[Any, Any, int]]:
        if not settings.dl_enabled:
            return None
        if self._dima_bundle is not None:
            return self._dima_bundle
        with self._lock:
            if self._dima_bundle is None:
                self._dima_bundle = self._load_vision_model(settings.dima_deepfake_model_id, "image_dima")
        return self._dima_bundle

    def get_image_vit(self) -> Optional[Tuple[Any, Any, int]]:
        if not settings.dl_enabled:
            return None
        if self._vit_bundle is not None:
            return self._vit_bundle
        with self._lock:
            if self._vit_bundle is None:
                self._vit_bundle = self._load_vision_model(settings.deepfake_vit_model_id, "image_vit", eager_attn=True)
        return self._vit_bundle

    def get_image_swin(self) -> Optional[Tuple[Any, Any, int]]:
        if not settings.dl_enabled:
            return None
        if self._swin_bundle is not None:
            return self._swin_bundle
        with self._lock:
            if self._swin_bundle is None:
                self._swin_bundle = self._load_vision_model(settings.ai_image_swin_model_id, "image_swin")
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
        self.get_image_dima()
        self.get_image_swin()
        self.get_image_vit()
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
                "imageDima": self._dima_bundle is not None,
                "imageVit": self._vit_bundle is not None,
                "imageSwin": self._swin_bundle is not None,
                "audioWav2vec": self._audio_bundle is not None,
            },
            "modelIds": {
                "imageDima": settings.dima_deepfake_model_id,
                "imageVit": settings.deepfake_vit_model_id,
                "imageSwin": settings.ai_image_swin_model_id,
                "audioWav2vec": settings.audio_wav2vec_model_id,
            },
            "customWeightsDetected": custom_files,
            "loadErrors": self._load_errors,
        }


model_registry = ModelRegistry()
