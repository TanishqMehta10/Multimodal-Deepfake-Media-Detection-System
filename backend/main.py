import os
import base64
import dotenv
from typing import Optional, Dict, Any
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

from backend.detector import DeepfakeDetectorEngine

# Load environment variables
dotenv.load_dotenv()

app = FastAPI(
    title="TruthLens AI - FastAPI Multimodal Deepfake Detection Backend",
    description="High-performance deep learning REST API for Image, Video, Audio, and Social Media Link Deepfake Detection.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Enable CORS for frontend cross-origin requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = DeepfakeDetectorEngine()

# Request Models
class LinkRequest(BaseModel):
    url: str

class ImageJsonRequest(BaseModel):
    imageBase64: Optional[str] = None
    filename: Optional[str] = None
    sampleId: Optional[str] = None

class VideoJsonRequest(BaseModel):
    videoBase64: Optional[str] = None
    filename: Optional[str] = None
    sampleId: Optional[str] = None

class AudioJsonRequest(BaseModel):
    audioBase64: Optional[str] = None
    filename: Optional[str] = None
    sampleId: Optional[str] = None

class ReportRequest(BaseModel):
    record: Dict[str, Any]


@app.get("/")
@app.get("/api/health")
def health_check():
    gemini_configured = bool(os.getenv("GEMINI_API_KEY")) and os.getenv("GEMINI_API_KEY") != "MY_GEMINI_API_KEY"
    return {
        "status": "online",
        "service": "TruthLens AI Multimodal Detection Engine",
        "version": "2.0.0",
        "geminiConfigured": gemini_configured,
        "supportedFeatures": ["image", "video", "audio", "link", "report"]
    }


# Helper to extract bytes from base64 string or file upload
def parse_media_input(data_base64: Optional[str], file: Optional[UploadFile]) -> tuple[bytes, str]:
    file_bytes = b""
    filename = "media_file"

    if file:
        file_bytes = file.file.read()
        filename = file.filename or "uploaded_media"
    elif data_base64:
        filename = "base64_media"
        if "base64," in data_base64:
            b64_str = data_base64.split("base64,")[1]
            file_bytes = base64.b64decode(b64_str)
        else:
            try:
                file_bytes = base64.b64decode(data_base64)
            except Exception:
                file_bytes = b""

    return file_bytes, filename


# IMAGE DETECTION ENDPOINTS
@app.post("/api/detect/image")
@app.post("/detect/image")
async def detect_image(
    request: Request,
    file: Optional[UploadFile] = File(None),
    sample_id: Optional[str] = Form(None),
    filename: Optional[str] = Form(None)
):
    try:
        file_bytes = b""
        fname = filename or (file.filename if file else (sample_id or "image.png"))

        if request.headers.get("content-type", "").startswith("application/json"):
            body = await request.json()
            b64 = body.get("imageBase64")
            fname = body.get("filename") or body.get("sampleId") or fname
            if b64:
                file_bytes, _ = parse_media_input(b64, None)
        elif file:
            file_bytes = await file.read()

        result = engine.analyze_image(file_bytes, fname)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# VIDEO DETECTION ENDPOINTS
@app.post("/api/detect/video")
@app.post("/detect/video")
async def detect_video(
    request: Request,
    file: Optional[UploadFile] = File(None),
    sample_id: Optional[str] = Form(None),
    filename: Optional[str] = Form(None)
):
    try:
        file_bytes = b""
        fname = filename or (file.filename if file else (sample_id or "video.mp4"))

        if request.headers.get("content-type", "").startswith("application/json"):
            body = await request.json()
            b64 = body.get("videoBase64")
            fname = body.get("filename") or body.get("sampleId") or fname
            if b64:
                file_bytes, _ = parse_media_input(b64, None)
        elif file:
            file_bytes = await file.read()

        result = engine.analyze_video(file_bytes, fname)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# AUDIO DETECTION ENDPOINTS
@app.post("/api/detect/audio")
@app.post("/detect/audio")
async def detect_audio(
    request: Request,
    file: Optional[UploadFile] = File(None),
    sample_id: Optional[str] = Form(None),
    filename: Optional[str] = Form(None)
):
    try:
        file_bytes = b""
        fname = filename or (file.filename if file else (sample_id or "audio.mp3"))

        if request.headers.get("content-type", "").startswith("application/json"):
            body = await request.json()
            b64 = body.get("audioBase64")
            fname = body.get("filename") or body.get("sampleId") or fname
            if b64:
                file_bytes, _ = parse_media_input(b64, None)
        elif file:
            file_bytes = await file.read()

        result = engine.analyze_audio(file_bytes, fname)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# REEL / LINK DETECTION ENDPOINTS
@app.post("/api/detect/link")
@app.post("/detect/link")
async def detect_link(req: LinkRequest):
    if not req.url or len(req.url.strip()) < 4:
        raise HTTPException(status_code=400, detail="Invalid media URL provided")
    
    try:
        result = engine.analyze_link(req.url)
        return {"success": True, "data": result, "source": "truthlens-fastapi-engine"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# EXPORT FORENSIC REPORT ENDPOINT
@app.post("/api/export-report")
@app.post("/export-report")
async def export_report(req: ReportRequest):
    if not req.record:
        raise HTTPException(status_code=400, detail="Record data is required")
    try:
        report = engine.generate_report(req.record)
        return {"success": True, "certificateId": report["certificateId"], "report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Mount static production frontend build if dist folder exists
dist_dir = os.path.join(os.getcwd(), "dist")
if os.path.exists(dist_dir):
    app.mount("/assets", StaticFiles(directory=os.path.join(dist_dir, "assets")), name="assets")

    @app.get("/{catchall:path}")
    async def serve_react_app(catchall: str):
        file_path = os.path.join(dist_dir, catchall)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(dist_dir, "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
