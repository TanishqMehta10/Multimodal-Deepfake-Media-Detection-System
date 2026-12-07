# Custom Trained PyTorch Weights Directory

TruthLens AI runs out-of-the-box using pre-trained HuggingFace PyTorch models (`Deep-Fake-Detector-v2-Model`, `Organika/sdxl-detector`, and `MelodyMachine/Deepfake-audio-detection-V2`) fused with CV/DSP signal forensics and Forensic RAG.

If you train your own custom checkpoints later:
- `efficientnet_b0_image.pt`
- `cnn_gru_video.pt`
- `lfcc_cnn_audio.pt`

Place them in this folder (`backend/weights/`). `backend/models/registry.py` automatically detects `.pt`, `.pth`, `.safetensors`, and `.onnx` files here and surfaces them in `/api/health`.
