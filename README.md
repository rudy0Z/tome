# Tome

> A focused PDF reader that writes to your Obsidian vault and exports directly to NotebookLM.
> Part of the [Obsidian Study Stack](#obsidian-study-stack).

![Tauri](https://img.shields.io/badge/Tauri_2-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React_18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-CE422B?logo=rust&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Why

Every PDF reader treats the document as the endpoint. Tome treats it as the **start of a study graph**:

```
PDF → Read → Highlight / Note / Bookmark → Vault (Obsidian Markdown) → Sync (Drive / iCloud) → NotebookLM
```

Everything you do is saved as plain Markdown in a folder you own. Sync that folder to Google Drive, drop it into NotebookLM as a source, and your highlights and notes become first-class AI study material — not locked inside a proprietary annotation file.

The UI is Apple-style **liquid glass**: frosted chrome over a calm reading surface. Less distraction while reading.

---

## Features

### Reader
- Browser-style continuous scroll (default) and two-page book mode
- Stable anchored zoom — toolbar, `Ctrl+=` / `Ctrl+-`, scroll wheel, trackpad pinch
- Per-PDF memory: last page, scroll position, zoom, view mode
- Right-click selection menu: highlight, note, copy, search, OCR region
- Full-text in-document search with result jumps
- Region OCR (Tesseract.js) for scanned PDFs — runs in a Web Worker
- Six semantic highlight colors mapped to study categories
- Virtualized render — 1000-page PDFs stay smooth

### Library
- Auto-scan a vault folder you choose on first launch
- Live PDF thumbnails as covers, cached in IndexedDB
- Folder structure becomes categories automatically
- Vault-wide command palette (`Ctrl+K`) — searches across every highlight, note, and OCR extract in every book, with deep-link to the page
- Study analytics: pages read, completion %, mistake density, weakest topics

### Vault sync (Obsidian-compatible)
- Highlights → `Annotations/Highlights/<Book>.md`
- Bookmarks → `Annotations/Bookmarks/<Book>.md`
- Page notes / concepts / mistakes → `Notes/<Type>/<Book> — P<N>.md`
- OCR extracts → `Notes/OCR Extracts/<Book>/Page <N>.md`
- `tome_annotations.json` sidecar holds the structured truth
- Conflict detection: if Obsidian edits a sidecar while the app is open, you get prompted to reload or overwrite

### NotebookLM workflow
- One-click **Export for NotebookLM** on any book or the whole vault
- Produces consolidated Markdown sources sized for NotebookLM ingest
- Point at a Google Drive-synced folder and Drive handles the rest

### Scanned PDF support
- Auto-detects scanned (image-only) PDFs on open
- Whole-book OCR job with language selection and progress bar
- Highlighted regions get background OCR text fill
- OCR confidence chips in the highlights drawer and search results

### Themes
Five reading palettes: **Daylight**, **Sepia**, **Ink**, **Midnight**, **OLED**. Pick an accent color separately.

---

## Quick start

### Prerequisites

- **Node.js** 20+
- **Rust** (stable) — only needed for the desktop build. Install from [rustup.rs](https://rustup.rs).

### Install

```bash
git clone https://github.com/your-username/tome.git
cd tome
npm install
```

### Run as a desktop app (full features)

```bash
npm run tauri:dev
```

First launch shows a vault setup screen — pick any folder or use the default (`~/Documents/TomeVault`). Drop PDFs into its `Books/` subfolder and they appear in the library.

### Run in the browser (UI / quick preview)

```bash
npm run dev
```

All UI, theming, and PDF reading work via local file picker or drag-drop. Vault sync and Obsidian export only work in the desktop build.

### Build a desktop installer

```bash
npm run tauri:build
```

Produces a platform-native installer in `src-tauri/target/release/bundle/`.

### Run tests

```bash
npm test
```

---

## Vault layout

```
<your vault>/
├── Books/                              # drop PDFs here; sub-folders become categories
│   ├── Physics/
│   │   └── Griffiths.pdf
│   └── Design/
│       └── Design of Everyday Things.pdf
├── Annotations/
│   ├── Highlights/<Book>.md
│   └── Bookmarks/<Book>.md
├── Notes/
│   ├── Page Notes/<Book> — P<N>.md
│   ├── Concept Notes/<Book> — P<N>.md
│   ├── Mistake Notes/<Book> — P<N>.md
│   └── OCR Extracts/<Book>/Page <N>.md
├── NotebookLM/                         # generated on export
│   └── <Book>/
│       └── <Book>.md
├── tome_annotations.json               # structured annotation store
└── tome_meta.json                      # session cache
```

Open the vault folder in Obsidian. Every Markdown file Tome writes is hand-readable, link-friendly (`[[wiki-link]]` ready), and behaves like a normal Obsidian note.

---

## NotebookLM pipeline

1. Point Tome at a folder synced by **Google Drive Desktop** as your vault.
2. Read and annotate normally.
3. Hit **Export for NotebookLM** in the library or any open book — Tome writes a consolidated `.md` per book to `<vault>/NotebookLM/`.
4. Drive syncs that folder to the cloud automatically.
5. In NotebookLM, **Add source → Google Drive** and pick the `NotebookLM/` folder. Refresh the source as you add more notes.

You now have an AI that knows everything you highlighted, every note you wrote, and every OCR extract you made — without copy-pasting anything.

---

## Architecture

| Layer | Tech |
|---|---|
| UI | React 18 + TypeScript + Tailwind 4 |
| PDF rendering | `react-pdf` + `pdfjs-dist` |
| OCR | `tesseract.js` (Web Worker) |
| Desktop shell | Tauri 2 (Rust) |
| State | Local reducer + IndexedDB cache |
| Persistence | Vault JSON (truth) + Markdown sidecars |
| Style | Apple liquid-glass over paper surfaces |
| Build | Vite |

Pure logic (zoom math, annotation normalization, OCR helpers, conflict detection) lives in `src/lib/` as `.mjs` modules and is unit-tested with plain Node.js.

---

## Obsidian Study Stack

Tome is the first tool in a personal collection built around a single workflow: read deeply, capture cleanly, and study with AI.

| Tool | What it does | Status |
|---|---|---|
| **Tome** — PDF Reader | Read PDFs, OCR scans, sync to Obsidian vault, export to NotebookLM | Live |
| *(next tool)* | *(coming soon)* | Planned |

---

## Roadmap

See [`docs/ROADMAP.md`](docs/ROADMAP.md).

- [x] Browser-style reader, anchored zoom, liquid-glass UI
- [x] Vault sync, conflict detection, NotebookLM export
- [x] Library-wide search, study analytics, PDF thumbnails
- [x] Scanned PDF detection, whole-book OCR, region OCR
- [ ] Spaced-repetition flashcards generated from highlights
- [ ] Cross-PDF concept graph
- [ ] Mobile companion

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE). Ships with PDF.js (Apache 2.0) and Tesseract.js (Apache 2.0).
