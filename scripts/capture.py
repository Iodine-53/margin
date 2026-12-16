#!/usr/bin/env python3
"""Exercise the exported Margin web build at 390x844 and capture screenshots.

Serves dist/ from a thread, drives the app with Playwright Chromium (mobile
viewport, DPR 2), and writes:
  screenshots/01-notes-list.png
  screenshots/02-note-editor-code-image.png
  screenshots/03-new-note-blocks.png
  screenshots/04-dark-mode.png
  screenshots/05-dark-editor.png
  screenshots/report.json   (console errors, overflow checks, interaction results)
"""
from __future__ import annotations

import json
import re
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
SHOTS = ROOT / "screenshots"
TEST_IMAGE = ROOT / "scripts" / "fixtures" / "test-image.png"
PORT = 8093
BASE_URL = f"http://127.0.0.1:{PORT}"
VIEWPORT = {"width": 390, "height": 844}

console_errors: list[str] = []
page_errors: list[str] = []
failed_requests: list[str] = []
checks: dict = {}
screenshots: list[str] = []

NEW_TITLE = "Shopora launch — Friday handover"
NEW_TEXT = (
    "Ade wants the store live on Friday. Cart badge is in the header, so the only "
    "thing left is a checkout pass on his Android before I send the invoice."
)
SECOND_TEXT = "Attached the drawer screenshot — the badge sits in the sticky header now."
NEW_CODE = """export async function checkout(items, coupon) {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = coupon === 'LAUNCH10' ? subtotal * 0.1 : 0;
  return { subtotal, discount, total: subtotal - discount };
}"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def do_GET(self) -> None:  # noqa: N802
        path = self.path.split("?")[0].split("#")[0]
        if path != "/" and not (DIST / path.lstrip("/")).exists():
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        pass


def attach(page: Page) -> None:
    def on_console(message) -> None:
        if message.type == "error":
            console_errors.append(message.text)

    page.on("console", on_console)
    page.on("pageerror", lambda error: page_errors.append(str(error)))
    page.on("requestfailed", lambda request: failed_requests.append(f"{request.url} :: {request.failure}"))


def shot(page: Page, name: str) -> None:
    SHOTS.mkdir(parents=True, exist_ok=True)
    path = SHOTS / f"{name}.png"
    page.screenshot(path=str(path))
    screenshots.append(str(path))


def overflow(page: Page) -> dict:
    return page.evaluate(
        """() => {
          const width = window.innerWidth;
          const offenders = [];
          document.querySelectorAll('div, span, button, a, img, input, textarea').forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.width < 2 || rect.height < 2) return;
            let node = el.parentElement;
            while (node) {
              const style = getComputedStyle(node);
              if (style.overflowX === 'auto' || style.overflowX === 'scroll') return;
              node = node.parentElement;
            }
            if (rect.right > width + 1 || rect.left < -1) {
              offenders.push({
                tag: el.tagName,
                text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40),
                left: Math.round(rect.left),
                right: Math.round(rect.right),
              });
            }
          });
          return {
            viewport: width,
            documentScrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body.scrollWidth,
            overflow: document.documentElement.scrollWidth > width + 1,
            offenders: offenders.slice(0, 8),
          };
        }"""
    )


def stored(page: Page) -> dict:
    raw = page.evaluate("() => window.localStorage.getItem('margin.state.v1')")
    return json.loads(raw) if raw else {}


def wait_ready(page: Page, text: str = "Your notes") -> None:
    page.wait_for_selector(f"text={text}", timeout=25000)
    page.wait_for_timeout(600)


def main() -> int:
    SHOTS.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
            context = browser.new_context(
                viewport=VIEWPORT,
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
                permissions=["clipboard-read", "clipboard-write"],
            )
            page = context.new_page()
            attach(page)

            # ---------------------------------------------------------------- list
            page.goto(BASE_URL, wait_until="networkidle")
            wait_ready(page)
            page.wait_for_function(
                "() => document.fonts.check('16px Inter_400Regular') && document.fonts.check('16px Fraunces_600SemiBold')",
                timeout=15000,
            )
            page.wait_for_timeout(900)

            checks["fonts_loaded"] = True
            checks["seed_note_cards"] = page.get_by_role("button", name=re.compile("^Open note ")).count()
            checks["seed_pinned_badge"] = page.get_by_text("Pinned", exact=True).count() > 0
            checks["seed_code_badge"] = page.locator("text=2/3").count() > 0
            checks["list_overflow"] = overflow(page)
            shot(page, "01-notes-list")

            # a seeded note: heading + code + checklist, the "lived-in" starting point
            page.get_by_label("Open note Expo ImagePicker — Android permission fix").click()
            page.wait_for_timeout(1200)
            shot(page, "09-seed-note-code-checklist")
            page.get_by_label("Back to notes").click()
            wait_ready(page)

            # -------------------------------------------------------------- search
            page.get_by_label("Search notes").fill("shopora")
            page.wait_for_timeout(600)
            shot(page, "06-search")
            checks["search_shopora"] = (
                page.get_by_role("button", name=re.compile("^Open note Shopora")).count(),
                page.get_by_role("button", name=re.compile("^Open note Expo")).count(),
            )
            page.get_by_label("Search notes").fill("localStorage")
            page.wait_for_timeout(400)
            checks["search_no_results"] = page.get_by_text("No notes match").count() > 0
            page.get_by_label("Reset search").click()
            page.wait_for_timeout(400)

            # -------------------------------------------------------------- filters
            page.get_by_label("Filter expo").click()
            page.wait_for_timeout(400)
            checks["filter_expo_cards"] = page.get_by_role("button", name=re.compile("^Open note ")).count()
            page.get_by_label("Filter All notes").click()
            page.wait_for_timeout(300)

            # -------------------------------------------------------- pin via sheet
            page.get_by_label("Actions for Shopora — home page, first pass").click()
            page.wait_for_selector("text=Note actions", timeout=4000)
            page.wait_for_timeout(400)
            shot(page, "07-note-actions")
            page.get_by_role("button", name="Pin note", exact=True).click()
            page.wait_for_timeout(600)
            checks["pin_toast"] = page.get_by_text("Pinned to the top").count() > 0
            checks["pinned_after_pin"] = len(
                [n for n in stored(page).get("notes", []) if n.get("pinned")]
            )
            # put it back so the list keeps its seeded shape
            page.get_by_label("Actions for Shopora — home page, first pass").click()
            page.wait_for_selector("text=Note actions", timeout=4000)
            page.get_by_role("button", name="Unpin note", exact=True).click()
            page.wait_for_timeout(600)

            # --------------------------------------------------------- new note flow
            page.get_by_role("button", name="New note").click()
            page.wait_for_selector('input[aria-label="Note title"], textarea[aria-label="Note title"]', timeout=6000)
            page.get_by_label("Note title").fill(NEW_TITLE)
            page.wait_for_timeout(300)
            page.get_by_label("Text block content").fill(NEW_TEXT)
            page.wait_for_timeout(300)

            # a second text block added through the block bar
            page.get_by_label("Add text block").click()
            page.wait_for_timeout(600)
            checks["text_blocks_after_add"] = page.get_by_label("Text block content").count()
            page.get_by_label("Text block content").last.fill(SECOND_TEXT)
            page.wait_for_timeout(400)

            page.get_by_label("Add code block").click()
            page.wait_for_timeout(500)
            page.get_by_label("Code content").fill(NEW_CODE)
            page.wait_for_timeout(400)
            page.get_by_label("Set language TypeScript").click()
            page.get_by_label("Preview code").click()
            page.wait_for_timeout(700)
            checks["code_preview_lines"] = page.locator("text=/^[0-9]+$/").count() >= 5
            checks["code_tokens_coloured"] = page.evaluate(
                """() => {
                  const nodes = Array.from(document.querySelectorAll('div, span'));
                  const wanted = new Set(['rgb(201, 166, 240)', 'rgb(169, 216, 181)', 'rgb(143, 197, 240)']);
                  return nodes.filter((node) => wanted.has(getComputedStyle(node).color)).length;
                }"""
            )

            # copy the code block
            page.get_by_label("Copy code").click()
            page.wait_for_timeout(600)
            checks["copy_toast"] = page.get_by_text("TypeScript copied").count() > 0
            try:
                checks["clipboard_matches"] = page.evaluate("() => navigator.clipboard.readText()") == NEW_CODE
            except Exception as error:  # noqa: BLE001
                checks["clipboard_matches"] = f"unavailable: {error}"

            # add the image through the Expo image picker (file chooser on web)
            with page.expect_file_chooser(timeout=8000) as chooser_info:
                page.get_by_label("Add image block").click()
            chooser_info.value.set_files(str(TEST_IMAGE))
            page.wait_for_timeout(1800)
            checks["image_block_present"] = page.locator('img[src^="data:image"]').count() > 0
            checks["image_block_src_prefix"] = page.evaluate(
                "() => { const img = document.querySelector('img'); return img ? img.src.slice(0, 22) : null; }"
            )

            page.wait_for_timeout(400)
            shot(page, "03-new-note-blocks")

            # -------------------------------------------------------------- reorder
            page.get_by_label("Text block content").first.click()
            page.wait_for_timeout(500)
            checks["toolbar_visible"] = page.get_by_label("Move block down").count() > 0
            order_before = [block["id"] for block in stored(page)["notes"][0]["blocks"]]
            page.get_by_label("Move block down").first.click()
            page.wait_for_timeout(900)
            order_after = [block["id"] for block in stored(page)["notes"][0]["blocks"]]
            checks["block_order"] = {
                "kinds": [block["kind"] for block in stored(page)["notes"][0]["blocks"]],
                "swapped_first_two": order_before[0] == order_after[1] and order_before[1] == order_after[0],
                "before": order_before,
                "after": order_after,
            }
            page.get_by_label("Move block up").first.click()
            page.wait_for_timeout(800)

            # toggle a text block to a checklist and back (kind switch)
            page.get_by_label("Text block content").first.click()
            page.wait_for_timeout(400)
            page.get_by_label("Turn block into List").click()
            page.wait_for_timeout(700)
            checks["kind_switch_checklist"] = any(
                block["kind"] == "checklist" for block in stored(page)["notes"][0]["blocks"]
            )
            shot(page, "03b-checklist-switch")
            page.get_by_label("Turn block into Text").click()
            page.wait_for_timeout(700)

            # ---------------------------------------------------------- scroll shot
            page.get_by_label("Copy code").scroll_into_view_if_needed()
            page.wait_for_timeout(900)
            shot(page, "02-note-editor-code-image")
            checks["editor_overflow"] = overflow(page)

            # ------------------------------------------------------------- persist
            note_id = stored(page)["notes"][0]["id"]
            page.reload()
            wait_ready(page)
            page.wait_for_timeout(800)
            checks["persisted_card_in_list"] = page.get_by_text(NEW_TITLE).count() > 0
            page.get_by_label(f"Open note {NEW_TITLE}").click()
            page.wait_for_timeout(1400)
            checks["persisted_title"] = page.get_by_label("Note title").input_value() == NEW_TITLE
            checks["persisted_text"] = page.get_by_label("Text block content").first.input_value() == NEW_TEXT
            checks["persisted_second_text"] = SECOND_TEXT in page.content()
            blocks_now = stored(page)["notes"][0]["blocks"]
            checks["persisted_code"] = any(
                block["kind"] == "code" and block["code"] == NEW_CODE for block in blocks_now
            )
            checks["persisted_image"] = page.locator('img[src^="data:image"]').count() > 0
            checks["persisted_note_id"] = stored(page)["notes"][0]["id"] == note_id
            checks["persisted_blocks"] = [block["kind"] for block in stored(page)["notes"][0]["blocks"]]

            # ----------------------------------------------------------- dark mode
            page.get_by_label("Back to notes").click()
            wait_ready(page)
            page.get_by_label("Switch to dark theme").click()
            page.wait_for_timeout(900)
            checks["theme_in_storage"] = stored(page)["settings"]["theme"]
            checks["dark_list_overflow"] = overflow(page)
            shot(page, "04-dark-mode")

            page.get_by_label(f"Open note {NEW_TITLE}").click()
            page.wait_for_timeout(1200)
            checks["dark_editor_overflow"] = overflow(page)
            shot(page, "05-dark-editor")

            page.get_by_label("Back to notes").click()
            page.wait_for_timeout(600)
            page.reload()
            wait_ready(page)
            checks["theme_persisted"] = page.evaluate(
                "() => document.body.style.backgroundColor"
            )
            # back to paper for a clean handover
            page.get_by_label("Switch to light theme").click()
            page.wait_for_timeout(700)

            # --------------------------------------------------------------- delete
            page.get_by_role("button", name="New note").click()
            page.wait_for_timeout(800)
            page.get_by_label("Note title").fill("Throwaway note")
            page.wait_for_timeout(600)
            # block delete: add a code block, select it, delete it
            page.get_by_label("Add code block").click()
            page.wait_for_timeout(700)
            page.get_by_label("Code content").fill("@deleteme")
            page.wait_for_timeout(400)
            blocks_before_delete = len(stored(page)["notes"][0]["blocks"])
            page.get_by_label("Delete block").first.click()
            page.wait_for_timeout(700)
            checks["block_delete"] = {
                "before": blocks_before_delete,
                "after": len(stored(page)["notes"][0]["blocks"]),
            }
            page.get_by_label("Back to notes").click()
            wait_ready(page)
            before_delete = page.get_by_role("button", name=re.compile("^Open note ")).count()
            page.get_by_label("Actions for Throwaway note").click()
            page.wait_for_selector("text=Note actions", timeout=4000)
            page.get_by_role("button", name="Delete note", exact=True).click()
            page.wait_for_timeout(400)
            page.get_by_role("button", name="Delete note", exact=True).click()
            page.wait_for_timeout(800)
            after_delete = page.get_by_role("button", name=re.compile("^Open note ")).count()
            checks["delete_flow"] = {"before": before_delete, "after": after_delete}
            checks["delete_toast"] = page.get_by_text("Note deleted").count() > 0
            checks["final_overflow"] = overflow(page)

            page.get_by_label(f"Open note {NEW_TITLE}").click()
            page.wait_for_timeout(900)
            checks["save_state_after_reload"] = page.get_by_text(re.compile("^Saved")).count() > 0
            page.get_by_label("Back to notes").click()
            page.wait_for_timeout(600)

            # ------------------------------------------- wide viewport sanity check
            wide = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            wide_page = wide.new_page()
            attach(wide_page)
            wide_page.goto(BASE_URL, wait_until="networkidle")
            wait_ready(wide_page)
            wide_page.wait_for_timeout(900)
            checks["desktop_overflow"] = overflow(wide_page)
            checks["desktop_column_width"] = wide_page.evaluate(
                "() => { const el = document.querySelector('[aria-label=\"New note\"]'); return el ? Math.round(el.getBoundingClientRect().width) : null; }"
            )
            wide_page.screenshot(path=str(SHOTS / "08-wide-viewport.png"))
            screenshots.append(str(SHOTS / "08-wide-viewport.png"))
            wide.close()
            checks["screenshot_count"] = len(screenshots)
            checks["console"] = {
                "errors": console_errors,
                "pageErrors": page_errors,
                "failedRequests": failed_requests,
            }
            checks["zero_console_errors"] = not console_errors and not page_errors and not failed_requests

            browser.close()
    finally:
        server.shutdown()

    report = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "viewport": VIEWPORT,
        "screenshots": screenshots,
        "checks": checks,
    }
    out = SHOTS / "report.json"
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(checks, indent=2, ensure_ascii=False)[:4000])
    print(f"report -> {out}")
    return 0 if checks.get("zero_console_errors") else 1


if __name__ == "__main__":
    raise SystemExit(main())
