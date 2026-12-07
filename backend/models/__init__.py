"""Pre-trained PyTorch & Transformers Deepfake Detection Models."""

from backend.models.audio_dl import predict_audio_dl
from backend.models.image_dl import predict_image_dl
from backend.models.registry import ModelRegistry, model_registry
from backend.models.video_dl import predict_video_dl

__all__ = [
    "ModelRegistry",
    "model_registry",
    "predict_audio_dl",
    "predict_image_dl",
    "predict_video_dl",
]
