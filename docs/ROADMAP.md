# Roadmap

## Done in this iteration (v0.2)

- Liquid-glass design language with five themes (Daylight, Sepia, Ink, Midnight, OLED) and pickable accent
- Reader split into `ReaderToolbar`, `ReaderSearchOverlay`, `VirtualPdfList`, and pure hooks (`useReaderZoom`, `useReaderScroll`, `usePdfFullTextSearch`, `usePdfThumbnail`, `useKeyboardShortcuts`, `useReadingTime`)
- Browser-style continuous scroll with anchored zoom (toolbar / `Ctrl±` / `Ctrl+wheel` / pinch)
- Virtualized continuous render — 1000-page PDFs stay smooth
- Full-text in-document search via pdf.js text content with cached extraction
- Vault-wide command palette (`Cmd/Ctrl+K`) over highlights, notes, bookmarks, OCR
- Study analytics dashboard with mistake density and weak-topic detection
- NotebookLM export — one consolidated Markdown per book to `<vault>/NotebookLM/`
- PDF thumbnails on the library grid, cached in IndexedDB
- Conflict detection on the vault sidecar with reload/overwrite UI
- Cross-platform vault path defaults; legacy `D:\RudyOS\06_Study_Cockpit` honored when present
- Browser dev fallback: drag-drop / click-to-import PDFs into IndexedDB so `npm run dev` is fully functional
- Removed unused shadcn/ui scaffolding and 60+ unused dependencies
- Persistence unified: vault sidecar is the truth on desktop, IndexedDB hot cache for instant first paint
- Reading-time tracking per book (idle and tab-blur aware)
- Keyboard shortcuts everywhere: `Cmd/Ctrl+K`, `/`, `←/→`, `Home/End`, `PgUp/PgDn`, `B`, `Ctrl+F`, `Ctrl+= / -- / 0`, `Esc`

## Next up (v0.3 candidate)

- Spaced-repetition flashcards generated from highlights
- Cross-PDF concept graph (see what topics link across books)
- Sync watcher: live reload on any vault file change (not just on save)
- Annotation toolbar shortcut customization
- Print / share clean Markdown bundles
- Per-theme highlight palette tuning

## Later

- Mobile companion (iOS / iPadOS)
- Live collaboration on a shared vault
- Optional cloud encrypted backup
- AI-driven study plan generation grounded on your highlights

## Build & ship

The Tauri config (`src-tauri/tauri.conf.json`) is set up for cross-platform bundles. To produce signed installers:

- macOS: configure `bundle.macOS.signingIdentity` and `bundle.macOS.entitlements` in `tauri.conf.json` and notarize with `xcrun notarytool`.
- Windows: provide `WINDOWS_CERTIFICATE` + `WINDOWS_CERTIFICATE_PASSWORD` env vars to the GitHub Action, or sign locally via `signtool`.
- Auto-update: enable `tauri-plugin-updater`, host the `latest.json` manifest on your update server, and add the public update key to `tauri.conf.json` under `plugins.updater`. (Not enabled by default to keep first-time setup zero-config.)
