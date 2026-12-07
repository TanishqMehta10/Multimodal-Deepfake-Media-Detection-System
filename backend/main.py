"""
TruthLens AI FastAPI Application Entrypoint (v3.0).

Uses:
- FastAPI lifespan hook to warm-load pre-trained PyTorch models on startup.
- asyncio.to_thread() to keep CPU-bound DL inference non-blocking.
- Centralized configuration, upload size guards, and SPA static serving.
"""

import asyncio
import base64
from contextlib import asynccontextmanager
import logging
import os
from typing import Any, Dict, Optional

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.config import settings
from backend.detector import DeepfakeDetectorEngine

logging.basicConfig(
    level=getattr(logging, settings.log_level, logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("truthlens.api")

engine = DeepfakeDetectorEngine()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.preload_models and settings.dl_enabled:
        logger.info("Pre-warming PyTorch deepfake models on %s...", settings.torch_device)
        await asyncio.to_thread(engine.registry.preload_all)
        logger.info("PyTorch models ready: %s", engine.registry.status()["modelsLoaded"])
    yield


app = FastAPI(
    title=settings.app_name,
    description="Production Multimodal Digital Forensics API with Pre-trained PyTorch Vision/Audio Models, Signal Forensics, and Forensic RAG.",
    version=settings.version,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials="*" not in settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LinkRequest(BaseModel):
    url: str


class ReportRequest(BaseModel):
    record: Dict[str, Any]


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    return {
        "status": "online",
        "service": "TruthLens AI Multimodal Forensics Engine",
        "version": settings.version,
        "environment": settings.app_env,
        "geminiConfigured": settings.gemini_configured,
        "ragKbCount": len(engine.rag.documents),
        "maxUploadMb": settings.max_upload_mb,
        "dlStatus": engine.registry.status(),
        "supportedFeatures": ["image", "video", "audio", "link", "report"],
    }


def _decode_base64_payload(data_base64: str) -> bytes:
    if "base64," in data_base64:
        data_base64 = data_base64.split("base64,", 1)[1]
    try:
        decoded = base64.b64decode(data_base64, validate=True)
    except Exception:
        decoded = base64.b64decode(data_base64)
    if len(decoded) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Media payload exceeds maximum limit of {settings.max_upload_mb} MB.",
        )
    return decoded


async def _extract_media_bytes(
    request: Request,
    file: Optional[UploadFile],
    json_b64_key: str,
    default_filename: str,
    form_filename: Optional[str],
) -> tuple[bytes, str]:
    content_type = request.headers.get("content-type", "")
    if content_type.startswith("application/json"):
        body = await request.json()
        fname = str(body.get("filename") or form_filename or default_filename)
        b64 = body.get(json_b64_key)
        if not b64:
            raise HTTPException(status_code=400, detail=f"Missing '{json_b64_key}' in request payload.")
        return _decode_base64_payload(str(b64)), fname

    if file is not None:
        raw = await file.read()
        if len(raw) > settings.max_upload_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Uploaded file exceeds maximum limit of {settings.max_upload_mb} MB.",
            )
        fname = form_filename or file.filename or default_filename
        return raw, fname

    raise HTTPException(status_code=400, detail="No media file or base64 payload provided.")


@app.post("/api/detect/image")
async def detect_image(
    request: Request,
    file: Optional[UploadFile] = File(None),
    filename: Optional[str] = Form(None),
) -> Dict[str, Any]:
    try:
        file_bytes, fname = await _extract_media_bytes(request, file, "imageBase64", "image.png", filename)
        result = await asyncio.to_thread(engine.analyze_image, file_bytes, fname)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Image analysis failed")
        raise HTTPException(status_code=500, detail=f"Image analysis error: {exc}") from exc


@app.post("/api/detect/video")
async def detect_video(
    request: Request,
    file: Optional[UploadFile] = File(None),
    filename: Optional[str] = Form(None),
) -> Dict[str, Any]:
    try:
        file_bytes, fname = await _extract_media_bytes(request, file, "videoBase64", "video.mp4", filename)
        result = await asyncio.to_thread(engine.analyze_video, file_bytes, fname)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Video analysis failed")
        raise HTTPException(status_code=500, detail=f"Video analysis error: {exc}") from exc


@app.post("/api/detect/audio")
async def detect_audio(
    request: Request,
    file: Optional[UploadFile] = File(None),
    filename: Optional[str] = Form(None),
) -> Dict[str, Any]:
    try:
        file_bytes, fname = await _extract_media_bytes(request, file, "audioBase64", "audio.wav", filename)
        result = await asyncio.to_thread(engine.analyze_audio, file_bytes, fname)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Audio analysis failed")
        raise HTTPException(status_code=500, detail=f"Audio analysis error: {exc}") from exc


@app.post("/api/detect/link")
async def detect_link(req: LinkRequest) -> Dict[str, Any]:
    if not req.url or len(req.url.strip()) < 4:
        raise HTTPException(status_code=400, detail="Please enter a valid http/https media URL.")
    try:
        result = await asyncio.to_thread(engine.analyze_link, req.url)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Link analysis failed")
        raise HTTPException(status_code=500, detail=f"Link analysis error: {exc}") from exc


@app.post("/api/export-report")
async def export_report(req: ReportRequest) -> Dict[str, Any]:
    if not req.record:
        raise HTTPException(status_code=400, detail="Record data is required.")
    try:
        report = engine.generate_report(req.record)
        return {"success": True, "certificateId": report["certificateId"], "report": report}
    except Exception as exc:
        logger.exception("Report export failed")
        raise HTTPException(status_code=500, detail=f"Report export error: {exc}") from exc


dist_dir = os.path.join(os.getcwd(), "dist")
if settings.app_env == "production" and os.path.exists(dist_dir):
    assets_dir = os.path.join(dist_dir, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    async def serve_index():
        return FileResponse(os.path.join(dist_dir, "index.html"))

    @app.get("/{catchall:path}")
    async def serve_react_app(catchall: str):
        if catchall.startswith(("api/", "docs", "redoc", "openapi.json")):
            raise HTTPException(status_code=404, detail="Endpoint not found")
        file_path = os.path.normpath(os.path.join(dist_dir, catchall))
        if file_path.startswith(os.path.normpath(dist_dir)) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(dist_dir, "index.html"))
else:
    @app.get("/", include_in_schema=False)
    async def backend_root():
        return RedirectResponse(url="/docs")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
