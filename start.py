import sys
import subprocess
import time
import os
import signal

def main():
    print("=" * 60)
    print("  TruthLens AI - Multimodal Deepfake Detection System")
    print("  Starting FastAPI Backend & Vite Frontend...")
    print("=" * 60)

    # 1. Start FastAPI Backend
    backend_cmd = [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
    print("\n[Start] Launching Python FastAPI Backend on http://127.0.0.1:8000...")
    backend_process = subprocess.Popen(backend_cmd)

    # Give backend a moment to boot
    time.sleep(2)

    # 2. Start Vite Frontend
    npm_cmd = "npx.cmd" if sys.platform == "win32" else "npx"
    frontend_cmd = [npm_cmd, "vite"]
    print("\n[Start] Launching Vite Frontend Dev Server...")
    frontend_process = subprocess.Popen(frontend_cmd)

    def signal_handler(sig, frame):
        print("\n\n[Stop] Shutting down TruthLens AI services...")
        try:
            frontend_process.terminate()
            backend_process.terminate()
        except Exception:
            pass
        sys.exit(0)

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    try:
        while True:
            time.sleep(1)
            # If both processes ended, exit loop
            if backend_process.poll() is not None and frontend_process.poll() is not None:
                break
    except KeyboardInterrupt:
        signal_handler(None, None)

if __name__ == "__main__":
    main()
