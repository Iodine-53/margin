#!/usr/bin/env python3
"""Static server for the exported web build, with SPA fallback."""
from __future__ import annotations

import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
PORT = int(os.environ.get("PORT", "8093"))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def do_GET(self) -> None:  # noqa: N802
        path = self.path.split("?")[0].split("#")[0]
        candidate = DIST / path.lstrip("/")
        if path != "/" and not candidate.exists():
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        if os.environ.get("SERVE_VERBOSE"):
            super().log_message(format, *args)


if __name__ == "__main__":
    if not DIST.exists():
        sys.exit(f"No web build at {DIST}. Run: npx expo export --platform web")
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Serving {DIST} on http://127.0.0.1:{PORT}")
    server.serve_forever()
