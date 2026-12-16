#!/usr/bin/env python3
"""Smoke test: serve dist/, render at 390x844, dump labels and a screenshot."""
from __future__ import annotations

import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT = ROOT / "screenshots"
PORT = 8093


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def do_GET(self):
        path = self.path.split("?")[0].split("#")[0]
        if path != "/" and not (DIST / path.lstrip("/")).exists():
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, *args):
        pass


def main() -> int:
    OUT.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    errors: list[str] = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
            context = browser.new_context(
                viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True
            )
            page = context.new_page()
            page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.goto(f"http://127.0.0.1:{PORT}/", wait_until="networkidle")
            page.wait_for_selector("text=Your notes", timeout=25000)
            page.wait_for_timeout(1500)
            page.screenshot(path=str(OUT / "smoke-list.png"))
            labels = page.evaluate(
                """() => Array.from(document.querySelectorAll('[aria-label]')).map(el => el.tagName + ':' + el.getAttribute('aria-label')).slice(0, 60)"""
            )
            print("fonts:", page.evaluate("() => document.fonts.check('16px Inter_400Regular')"))
            print("labels:", labels)
            print("errors:", errors)
            browser.close()
    finally:
        server.shutdown()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
