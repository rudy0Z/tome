# Contributing to Tome

Thanks for your interest. Tome is a focused personal project — contributions that keep it focused and clean are welcome.

## Prerequisites

- **Node.js** 20+
- **Rust** stable (for the desktop build only)

## Running locally

```bash
# Install JS dependencies
npm install

# Browser-only dev server (no Rust required)
npm run dev

# Full desktop app with Tauri
npm run tauri:dev
```

## Running tests

Pure-logic unit tests (no browser, no Tauri):

```bash
npm test
```

TypeScript check:

```bash
npx tsc --noEmit
```

## Project layout

```
src/
  app/          React UI — screens, components, hooks
  lib/          Pure logic — .mjs modules with .d.mts types
  styles/       Tailwind + glass + theme CSS
src-tauri/      Rust backend (Tauri 2)
```

All shared business logic (annotation math, OCR helpers, vault layout, conflict detection) lives in `src/lib/` as plain `.mjs` modules so it can be unit-tested without a browser.

## Pull request checklist

- [ ] `npm test` passes
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run build` succeeds
- [ ] No new console warnings introduced
- [ ] If adding a feature: update `docs/ROADMAP.md`

## What fits

- Bug fixes
- Performance improvements to the reader or library
- Better OCR accuracy or language support
- Accessibility improvements

## What doesn't fit

- Backend cloud services or user accounts — Tome is intentionally local-first
- Replacing the Obsidian/NotebookLM workflow with a different notes system
- Major UI framework changes
