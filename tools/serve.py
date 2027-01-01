"""Serve the built game (dist/) on a local port for Playwright scripts."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading

from playwright.sync_api import Error

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(directory=DIST):
    if not (Path(directory) / "index.html").exists():
        raise SystemExit("Run `npm run build` first.")
    ThreadingHTTPServer.request_queue_size = 64
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(directory)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_address[1]}/"
    finally:
        server.shutdown()


def launch(pw, **options):
    """Google Chrome, or the browser that Playwright installs."""
    try:
        return pw.chromium.launch(channel="chrome", **options)
    except Error:
        return pw.chromium.launch(**options)
