import os
import signal
import socket
import subprocess
import sys
import time


def _is_port_in_use(port: int, host: str = "127.0.0.1") -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.4)
        return s.connect_ex((host, port)) == 0


def _pick_backend_port(preferred: int = 8000) -> int:
    port = preferred
    while _is_port_in_use(port):
        port += 1
    return port


def main():
    print("=" * 60)
    print("  TruthLens AI - Multimodal Deepfake Detection System")
    print("  Starting Python FastAPI Backend & Vite Frontend...")
    print("=" * 60)

    preferred_port = int(os.getenv("BACKEND_PORT", "8000"))
    backend_port = _pick_backend_port(preferred_port)
    if backend_port != preferred_port:
        print(f"\n[Notice] Port {preferred_port} is busy; binding backend to free port {backend_port}.")

    env = os.environ.copy()
    env["BACKEND_PORT"] = str(backend_port)

    # 1. Start Python FastAPI Backend
    backend_cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "backend.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        str(backend_port),
        "--reload",
    ]
    print(f"\n[Start] Launching Python FastAPI Backend on http://127.0.0.1:{backend_port}...")
    backend_process = subprocess.Popen(backend_cmd, env=env)

    time.sleep(2)

    # 2. Start Vite Frontend (proxying /api to BACKEND_PORT)
    npm_cmd = "npx.cmd" if sys.platform == "win32" else "npx"
    frontend_cmd = [npm_cmd, "vite"]
    print(f"\n[Start] Launching Vite Frontend Dev Server (proxy -> 127.0.0.1:{backend_port})...")
    frontend_process = subprocess.Popen(frontend_cmd, env=env)

    def signal_handler(sig, frame):
        print("\n\n[Stop] Shutting down TruthLens AI services...")
        for proc in (frontend_process, backend_process):
            try:
                proc.terminate()
            except Exception:
                pass
        sys.exit(0)

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    try:
        while True:
            time.sleep(1)
            if backend_process.poll() is not None and frontend_process.poll() is not None:
                break
    except KeyboardInterrupt:
        signal_handler(None, None)


if __name__ == "__main__":
    main()
