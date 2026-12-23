"""Run the prebuilt site and local API together. No Node or internet needed after setup."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import subprocess
import sys
import time
from urllib.request import urlopen
import webbrowser

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "frontend/dist"
URL = "http://127.0.0.1:4173"
API = "http://127.0.0.1:8000"


def main():
    if not (WEB / "index.html").is_file():
        raise SystemExit("Build the frontend first. See README.md.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(WEB))
    with ThreadingHTTPServer(("127.0.0.1", 4173), handler) as server:
        backend = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
            cwd=ROOT / "backend",
            env={**os.environ, "CORS_ORIGINS": URL},
        )
        try:
            for _ in range(300):
                if backend.poll() is not None:
                    raise SystemExit("The API stopped. Check dependencies and port 8000.")
                try:
                    with urlopen(API + "/health", timeout=1) as response:
                        if response.status == 200:
                            break
                except OSError:
                    time.sleep(0.2)
            else:
                raise SystemExit("The API did not start within one minute.")
            print(f"Open {URL} in your browser. Press Ctrl+C here to stop.", flush=True)
            if "--no-browser" not in sys.argv:
                webbrowser.open(URL)
            server.serve_forever()
        except KeyboardInterrupt:
            print("Stopping CineSense.")
        finally:
            backend.terminate()
            backend.wait()


if __name__ == "__main__":
    main()
