# Margin

A note-taking app for people who write code in their notes. Notes hold **text**, **headings**, **checklists**, **images** and **syntax-highlighted code blocks**, saved on the device with AsyncStorage. Built with **Expo SDK 58 + React Native 0.88 + TypeScript**, running on Android, iOS and the web from one codebase.

**Live demo:** https://iodine-53.github.io/margin/ — open it on a phone or in a narrow browser window; everything is stored locally in your browser (no account, no backend).

Repo: https://github.com/Iodine-53/margin

<p align="center">
  <img src="screenshots/01-notes-list.png" width="270" alt="Notes list" />
  <img src="screenshots/02-note-editor-code-image.png" width="270" alt="Editor with code and image blocks" />
  <img src="screenshots/04-dark-mode.png" width="270" alt="Dark mode" />
</p>

## What it does

**Notes list** — pinned notes on top, then the rest by last edit. Every card carries a preview snippet, relative time, up to two tags, a pin badge, the checklist progress (`2/3`) and code/image indicators. Instant search runs across titles, tags, note text, checklist items **and code**, so searching `localStorage` or `shopora` finds the right note. Tag pills filter the list; `Pinned` shows only pinned notes. A card's `⋯` sheet holds pin/unpin and delete (with a confirmation step). `+ New note` is a thumb-sized pill at the bottom.

**Editor** — editable title, tag chips (tap to remove, `Tag` to add), and a stack of blocks:

| Block | What you can do |
| --- | --- |
| Text | Multiline writing, auto-growing input |
| Heading | Same, in the display serif |
| Checklist | Tap to tick, strikethrough when done, `Add item`, Enter adds the next item, per-item delete, `done/total` counter |
| Code | Language chips (TS, JS, PHP, PY, SH, JSON), dark card, line numbers, token colouring, horizontal scroll, one-tap **Copy**, edit/preview toggle |
| Image | `expo-image-picker` (photo library on device, file picker on the web), full-width rounded preview, replace and remove |

Removing or reordering blocks: tap a block to select it, then the toolbar under it offers **move up / down**, **delete**, and for text blocks a `Text · Heading · List` switch that converts the block without losing what you typed. Everything autosaves (220 ms debounce) — the header shows `Saving… / Saved 14:32` and stays honest if storage fails.

**Themes** — warm paper (`#F4F1E8`) with deep pine accents, and a night theme. Code cards stay dark in both. The toggle lives in the list header and the choice is persisted.

**Seed content** — four notes ship on first run so the app looks lived-in: an Expo ImagePicker permission fix (text + TypeScript + checklist), a Shopora client build (text + real screenshot + tasks), InfinityFree deploy notes (bash + checklist) and a HavenCare quote (PHP).

## Screenshots (390 × 844, DPR 2)

| | |
| --- | --- |
| ![Notes list](screenshots/01-notes-list.png) | ![Search](screenshots/06-search.png) |
| ![Card actions](screenshots/07-note-actions.png) | ![New note blocks](screenshots/03-new-note-blocks.png) |
| ![Code and image](screenshots/02-note-editor-code-image.png) | ![Checklist block](screenshots/03b-checklist-switch.png) |
| ![Seed note](screenshots/09-seed-note-code-checklist.png) | ![Dark editor](screenshots/05-dark-editor.png) |
| ![Dark list](screenshots/04-dark-mode.png) | ![Wide viewport](screenshots/08-wide-viewport.png) |

## Stack

- Expo SDK 58 (`expo@58.1.3`), React Native 0.88.2, React 19.3.0, TypeScript 6.0.3 (strict, `tsc --noEmit` clean)
- `@react-native-async-storage/async-storage@2.2.0` — one JSON document under `margin.state.v1` (localStorage on web, native storage on device)
- `expo-image-picker@58.0.10`, `expo-clipboard@58.0.4`, `expo-linear-gradient@58.0.4`, `expo-asset@58.0.21`, `@expo/vector-icons@15.1.1` (Ionicons)
- Fonts via `@expo-google-fonts/*`: Fraunces 600 (display), Inter 400/500/600 (UI), JetBrains Mono 400/500 (code)
- No navigation library, no state library: one context store plus a two-route shell (`src/screens/`)

## Run it

```bash
npm install

npm run web        # http://localhost:8081
npm run android    # device or emulator
npm run ios        # simulator (macOS) or Expo Go
npm run typecheck  # tsc --noEmit
```

Static web build, plus the automated 390 × 844 pass:

```bash
npx expo export -p web --max-workers 1   # writes dist/ with baseUrl /margin
python3 scripts/serve-web.py             # serves dist/ on :8093 with SPA fallback
python3 scripts/capture.py               # Playwright: drives the app, writes screenshots/ + report.json
```

## Deploy (GitHub Pages)

The live site is served from the `gh-pages` branch at https://iodine-53.github.io/margin/. `app.json` sets `expo.experiments.baseUrl` to `/margin` so the HTML, JS bundle and font/image assets resolve under that subpath. `dist/` is pushed as the branch root with `.nojekyll` (so Metro's `_expo/` folder is not hidden by Jekyll) and a copy of `index.html` as `404.html`.

> In a low-memory container Metro's worker pool can die with `Fatal process out of memory`; this build was produced with
> `NODE_OPTIONS=--max-old-space-size=3072 npx expo export -p web --max-workers 1`. On a normal machine the plain command is fine.

`scripts/capture.py` clicks through the real UI: search, filters, pin/unpin, creating a note, adding a text block, a code block and an image (through the actual file picker), copying code to the clipboard, reordering and converting blocks, reloading to prove persistence, switching theme, and deleting a note.

## Verification (latest run, 390 × 844)

- `npx tsc --noEmit` — **0 errors**
- `npx expo export -p web` — builds; bundle ~1.2 MB JS + fonts
- Browser run — **0 console errors, 0 page errors, 0 failed requests**
- Layout — `document.scrollWidth === window.innerWidth` (390) on the list, the editor, both themes and the empty-search state; 1280 px wide viewport keeps a centred 560 px column with no overflow
- Creation flow — new note → title, text block, code block (TS), image picked from the file dialog; all four persisted through `page.reload()`: title, text, code source (exact string match in storage) and the image data URL
- Copy button — clipboard content matched the code block exactly, toast confirmed
- Reorder — block order in storage went `text, code, image` → `code, text, image` and back; kind switch text → checklist → text held the text
- Pin — sheet pin/unpin updated the badge and the stored `pinned` flag; delete flow removed exactly one note and showed the toast
- Theme — `night` written to storage, survives reload, `body` background follows the palette

## Structure

```
App.tsx                      fonts, providers, list ⇄ editor shell
src/
  screens/NotesListScreen.tsx    search, filters, cards, new note
  screens/NoteEditorScreen.tsx   title, tags, blocks, toolbar, autosave status
  components/                    NoteCard, NoteActionsSheet, Sheet, Toast, AddBlockBar,
                                 BlockToolbar, AutoTextInput, primitives
  components/blocks/             TextBlockView, ChecklistBlockView, CodeBlockView, ImageBlockView
  lib/highlight.ts               per-language tokeniser + token colours
  lib/notes.ts                   note/block helpers (search, summary, reorder, convert)
  lib/images.ts                  picker wrapper: base64 + downscale on web, file URI on device
  store/app-store.tsx            notes + theme, hydrating, debounced persistence
  data/seed.ts                   the four starter notes
  theme/                         palettes and type scale
scripts/                       serve-web.py, capture.py, smoke.py, fixtures/
```

## Worth knowing

- **Images on the web** are stored as data URLs (downscaled to 1400 px, JPEG 0.82) because a blob URL dies on reload. Web storage is localStorage, so the practical budget is a few images per note; on Android/iOS the picker returns a `file://` URI in the app sandbox, which persists but is not portable to another device (no backup/export yet).
- **No backend, no sync.** Everything lives in one AsyncStorage document; clearing site data or app storage resets to the seeded notes.
- **Reordering** uses the block toolbar (up/down) rather than drag-and-drop: it is reliable on web and touch, and does not need a gesture library.
- The web build is an SPA (`expo.web.output: "single"`), so it needs a server with an index.html fallback — `scripts/serve-web.py` does that for local use.
