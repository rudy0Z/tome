# Leafline Reader — Product Requirements Document and Phase-wise Build Prompts

## Product Name

**Leafline Reader**

Alternative names:

- Vault Reader
- Margin
- StudyGlass
- ReadOS
- Papertrail
- Kitaab

---

## 1. One-line Product Definition

Leafline Reader is a premium PDF-first study reader for CAT and CEED preparation that lets the user read books deeply, highlight text, create notes, bookmark pages, track study markers, and save everything as clean Obsidian-compatible Markdown inside a local vault.

---

## 2. Product Vision

Build a beautiful, calm, and highly functional desktop PDF reader for serious self-study.

The app should feel like a premium reading cockpit: focused, spacious, elegant, and academic. It should support different PDF reading styles such as single-page reading, two-page book view, continuous scroll, and distraction-free focus mode.

Notes, highlights, bookmarks, syllabus links, mistake logs, and NotebookLM preparation should exist around the reader, but they should never overpower the main reading experience.

The app is not primarily a two-panel notes app.

The app is not a Notion clone.

The app is not a database-heavy LMS.

The app is a **beautiful PDF reader first**, with Obsidian-powered notes underneath.

---

## 3. Core Philosophy

### PDF first. Notes second. Vault always.

The default user experience should be reading.

Notes should appear only when needed:

- When the user selects text
- When the user clicks a highlight
- When the user opens the notes drawer
- When the user creates a page note
- When the user adds a concept note
- When the user reviews bookmarks or mistakes

The Obsidian vault acts as the source of truth. The app should read and write plain Markdown files, PDF files, attachments, and metadata inside the vault.

Google Drive can sync the vault later.

NotebookLM can read the same synced vault later.

---

## 4. Target User

The primary user is a self-taught CAT and CEED aspirant who studies from PDFs, textbooks, design references, mock papers, coaching material, and personal notes.

The user needs:

- Deep PDF reading
- Clean book-like reading modes
- Fast text selection
- Highlights
- Bookmarks
- Page notes
- Concept notes
- Mistake notes
- Design-reference markers
- CAT problem-solving markers
- Obsidian-compatible Markdown storage
- A beautiful UI layer over study material
- A future-ready structure for NotebookLM

---

## 5. Core Product Goals

1. Create the best possible reading experience for study PDFs.
2. Allow the user to capture selected PDF text into notes quickly.
3. Support highlights, bookmarks, page markers, and mistake logging.
4. Store all important user-generated content as Markdown inside an Obsidian vault.
5. Keep the interface beautiful, calm, and minimal.
6. Support CAT and CEED-specific study workflows.
7. Prepare files in a format that can later be synced to Google Drive and used inside NotebookLM.

---

## 6. Non-goals for Version 1

Do not build these in the first version:

- AI chat inside the app
- NotebookLM API integration
- Video player
- YouTube timestamp capture
- Spaced repetition
- Collaboration
- Cloud accounts
- Proprietary database as source of truth
- Complex OCR
- Full Obsidian replacement
- Mobile app

---

## 7. App Structure

The app has four main areas:

1. Library / Home
2. PDF Reader
3. Notes and Annotation Drawers
4. Settings / Vault Connection

The PDF Reader is the core of the product.

---

## 8. Primary Layout

### Default Reader Layout

The default reader should be clean and full-screen.

```text
┌──────────────────────────────────────────────┐
│ Top Bar                                      │
│ Back / Book title / Search / View / Notes    │
├──────────────────────────────────────────────┤
│                                              │
│              PDF Reading Area                │
│                                              │
│      Single Page / Book View / Scroll        │
│                                              │
├──────────────────────────────────────────────┤
│ Bottom Reading Controls                      │
│ Page / Slider / Zoom / Progress / Mode       │
└──────────────────────────────────────────────┘
```

### Reader with Notes Drawer

Notes are hidden by default and open as a right-side drawer.

```text
┌───────────────────────────────┬──────────────┐
│                               │              │
│        PDF Reading Area       │  Notes Panel │
│                               │              │
└───────────────────────────────┴──────────────┘
```

The notes drawer should feel temporary and contextual, not like a permanent split screen.

---

## 9. Screen Requirements

## 9.1 Library / Home Screen

### Purpose

Show all study PDFs from the Obsidian vault in a beautiful, organized library.

### Sections

- Continue Reading
- CAT Books
- CEED Books
- Mock Papers
- Design References
- Recently Highlighted
- Bookmarked Pages
- Daily Study Notes

### Book Card Content

Each PDF should appear as a card with:

- Cover thumbnail
- Book title
- Category
- Subject
- Last opened page
- Reading progress
- Number of highlights
- Number of notes
- Number of bookmarks
- Last studied date

### Empty State

Text:

> Add your first PDF from your Obsidian vault.

Primary actions:

- Connect Obsidian Vault
- Import PDF
- Open Folder

### Visual Style

- Warm off-white background
- Soft cards
- Rounded corners
- Subtle shadows
- Editorial typography
- Calm academic tone

---

## 9.2 PDF Reader Screen

### Purpose

Provide a beautiful, powerful PDF reading experience.

### Core Features

- Open PDF
- Single-page view
- Two-page book view
- Continuous scroll
- Focus mode
- Zoom in/out
- Fit to width
- Fit to height
- Page jump
- PDF search
- Text selection
- Highlight selected text
- Create note from selected text
- Bookmark page
- Add page marker
- Open notes drawer
- Open highlights drawer
- Open bookmarks drawer

---

## 9.3 Text Selection State

When the user selects text in the PDF, show a floating contextual toolbar.

### Toolbar Actions

- Highlight
- Note
- Copy
- Tag
- More

### Toolbar Style

- Floating pill
- Soft shadow
- Rounded corners
- Minimal icons
- Smooth animation
- Premium feeling

### Interaction

1. User selects text.
2. Floating toolbar appears near selection.
3. User clicks Highlight or Note.
4. App saves highlight or opens note composer.
5. Annotation is saved into the vault.

---

## 9.4 Notes Drawer

### Purpose

Allow the user to take contextual Markdown notes without leaving the reading flow.

### Drawer Behavior

- Opens from the right
- Hidden by default
- Resizable
- Default width: 380px
- Minimum width: 320px
- Maximum width: 560px

### Tabs

- Page Note
- Concept Note
- Highlights
- Bookmarks
- Mistakes

### Editor Features

- Markdown writing
- Bold
- Italic
- Headings
- Bullet lists
- Numbered lists
- Checkboxes
- Blockquotes
- Tags
- Obsidian-style internal links
- Image embeds later

### Save Status

Examples:

- Saved to Obsidian
- Saving...
- Offline
- Error saving

---

## 9.5 Highlights Drawer

### Purpose

Show all highlights from the current PDF.

### Highlight Card Content

- Highlighted text preview
- Page number
- Color label
- User note preview
- Tags
- Created date

### Filters

- All
- Important
- Doubts
- Formulas
- Examples
- Mistakes
- CEED References

### Behavior

Clicking a highlight should:

1. Jump to the correct PDF page.
2. Scroll to the selected highlight if possible.
3. Open related note if available.

---

## 9.6 Bookmark Drawer

### Purpose

Show important saved pages.

### Bookmark Card Content

- Page number
- Label
- Category
- Optional note preview
- Created date

### Bookmark Examples

- Page 112 — Important DILR set
- Page 48 — Bauhaus visual reference
- Page 209 — Tough geometry problem
- Page 14 — Formula summary

### Behavior

Clicking a bookmark should jump to the bookmarked page.

---

## 9.7 Focus Mode

### Purpose

Create a distraction-free reading experience.

### Behavior

- Hide top bar
- Hide bottom bar
- Hide all drawers
- Show only the PDF page
- Show tiny floating page number
- Exit with Escape

---

## 10. Reading Modes

## 10.1 Single Page View

Best for CAT problem solving and mock papers.

### Requirements

- One PDF page centered
- Soft page shadow
- Large margins
- Keyboard navigation
- Page number visible

### Use Cases

- CAT Quant problem sets
- DILR sets
- Mock test PDFs
- Worksheet solving

---

## 10.2 Two-page Book View

Best for textbooks and design books.

### Requirements

- Two pages side by side
- Center gutter
- Book-like layout
- Soft paper background
- Optional subtle page shadow
- Minimal page-turn animation

### Controls

- Toggle book view
- Start spread with left page or right page
- Fit spread to width
- Fit spread to height

### Use Cases

- CEED theory books
- Art history references
- Design theory PDFs
- Long-form textbooks

---

## 10.3 Continuous Scroll View

Best for scanning and revision.

### Requirements

- Vertical scroll
- Multiple pages stacked
- Smooth scroll
- Floating page indicator
- Search-friendly layout

### Use Cases

- Fast revision
- Searching coaching material
- Reviewing marked pages

---

## 10.4 Focus Mode

Best for deep reading.

### Requirements

- Hide all UI controls
- Keep only the PDF visible
- Tiny floating page number
- Escape exits focus mode

---

## 10.5 Study Mode

Best for active note-making.

### Requirements

- PDF remains dominant
- Notes drawer opens on right
- PDF should still have more space than notes
- Selection-to-note flow should be very fast

---

## 11. Highlight System

### Highlight Colors and Meanings

- Yellow: Important concept
- Blue: Formula or rule
- Pink: Doubt
- Green: Example
- Purple: CEED design reference
- Red: Mistake or danger area

### Highlight Behavior

When a user highlights selected text:

1. The selected text is visually highlighted in the PDF.
2. Highlight data is saved.
3. A Markdown entry is created or updated.
4. Highlight appears in the Highlights Drawer.
5. Page slider receives a small mark.

### Highlight Markdown Format

```md
## Highlight from Page 42

> The selected text from the PDF appears here.

My note:
This is my explanation or observation.

Source:
- Book: CAT Quant Book
- Page: 42
- Created: 2026-05-14
- Tags: #cat #quant #counting
```

---

## 12. Bookmark System

Bookmarks mark important pages or locations.

### Bookmark Fields

- Page number
- Label
- Category
- Optional note
- Created date

### Bookmark Categories

- Important
- Revise
- Doubt
- Formula
- Visual Reference
- Reattempt
- Interview Point

### Visual Behavior

- Show a small ribbon icon on bookmarked pages
- Show marks on page slider
- Show bookmark inside Bookmark Drawer

---

## 13. Page Marker System

Markers are quick study anchors.

### General Marker Types

- Important
- Revise
- Doubt
- Solved
- Unsolved
- Mistake
- Beautiful Reference
- Interview Point

### CAT Marker Types

- Formula
- Shortcut
- Trap
- Reattempt
- Calculation Error
- Conceptual Error

### CEED Marker Types

- Visual Reference
- Design Principle
- Portfolio Idea
- Interview Point
- Sketch Practice
- Typography
- UX Law
- Art History

---

## 14. CAT-specific Requirements

CAT workflows should support problem-solving and mistake review.

### Features

- Problem page bookmarks
- Mistake logging
- Reattempt markers
- Formula highlights
- Timer later
- Accuracy notes later

### CAT Mistake Note Template

```md
## CAT Mistake

Book:
Page:
Question:

Mistake Type:
- Conceptual
- Calculation
- Misread question
- Time pressure
- Wrong formula

What I did wrong:

Correct approach:

Reattempt date:

Tags:
#cat #mistake
```

---

## 15. CEED-specific Requirements

CEED workflows should support visual references, theory, and interview preparation.

### Features

- Visual reference bookmarks
- Design principle notes
- Theory highlights
- Sketching reference markers
- Portfolio idea markers
- Interview point markers

### CEED Design Note Template

```md
## CEED Design Note

Topic:
Source:
Page:

Core idea:

Visual observation:

Where I can use this:
- Sketching
- Product design
- UX case study
- Interview answer
- Portfolio project

Related concepts:

Tags:
#ceed #design
```

---

## 16. Obsidian Vault Integration

The app should ask the user to select an Obsidian vault folder.

Once selected, the app should read PDFs from the vault and write notes into the vault.

### Suggested Vault Structure

```text
Obsidian Vault/
├── Books/
│   ├── CAT/
│   ├── CEED/
│   ├── Design/
│   └── Mock Papers/
│
├── Notes/
│   ├── Page Notes/
│   ├── Concept Notes/
│   └── Book Notes/
│
├── Annotations/
│   ├── Highlights/
│   ├── Bookmarks/
│   └── Markers/
│
├── Daily Notes/
│
├── Mistake Log/
│   ├── CAT Mistakes.md
│   └── CEED Mistakes.md
│
├── Attachments/
│
└── syllabus.md
```

### Source of Truth Rule

Plain Markdown files inside the vault are the source of truth.

JSON metadata may be used only for performance and UI caching.

---

## 17. Annotation File Format

Each PDF should have an annotation Markdown file.

Example:

```md
# CAT Quant Book - Annotations

Book: CAT Quant Book.pdf
Path: Books/CAT/CAT Quant Book.pdf
Last opened page: 42
Progress: 13%

---

## Highlights

### Page 42 — Fundamental Counting Principle

> The fundamental principle of counting states that...

My note:
This is the base idea behind arrangement questions.

Tags:
#cat #quant #counting

Created:
2026-05-14

---

## Bookmarks

- Page 48: Tough example on arrangements
- Page 63: Formula summary
- Page 102: Reattempt later

---

## Mistakes

### Page 77 — Question 12

Mistake:
Used permutation instead of combination.

Correction:
Order does not matter here.

Tags:
#mistake #cat #combinatorics
```

---

## 18. Metadata Cache

The app may maintain a JSON metadata file for fast loading.

Example:

```json
{
  "id": "cat-quant-book",
  "title": "CAT Quant Book",
  "path": "Books/CAT/CAT Quant Book.pdf",
  "category": "CAT",
  "subject": "Quant",
  "lastOpenedPage": 42,
  "totalPages": 318,
  "progress": 13,
  "highlights": 24,
  "bookmarks": 8,
  "notes": 11,
  "lastStudied": "2026-05-14"
}
```

This file should never replace Markdown notes.

---

## 19. Syllabus Integration

The app can later parse `syllabus.md`.

Example:

```md
# Study Syllabus

## CAT

### Quant

- [ ] Number System
  - book: Books/CAT/Quant.pdf
  - page: 12
  - note: Notes/Concept Notes/CAT/Number System.md
  - priority: high

- [ ] Permutation and Combination
  - book: Books/CAT/Quant.pdf
  - page: 144
  - note: Notes/Concept Notes/CAT/Permutation and Combination.md
  - priority: high

### DILR

- [ ] Arrangements
  - book: Books/CAT/DILR.pdf
  - page: 40
  - note: Notes/Concept Notes/CAT/Arrangements.md

## CEED

### Design Theory

- [ ] Gestalt Principles
  - book: Books/CEED/Design Theory.pdf
  - page: 22
  - note: Notes/Concept Notes/CEED/Gestalt Principles.md

- [ ] Typography
  - book: Books/CEED/Typography.pdf
  - page: 11
  - note: Notes/Concept Notes/CEED/Typography.md
```

Expected behavior:

- Click topic
- Open mapped PDF
- Jump to mapped page
- Open related note if needed

---

## 20. NotebookLM Preparation

The app should keep notes clean enough for NotebookLM to understand later.

### Rules

- Use clean Markdown
- Use headings clearly
- Include source book and page number
- Use tags
- Keep daily notes and mistake logs human-readable
- Avoid hiding important study data in JSON only

### Useful Generated Index Files

- NotebookLM Index - CAT.md
- NotebookLM Index - CEED.md
- NotebookLM Index - Mistakes.md
- NotebookLM Index - Design Theory.md

Example:

```md
# NotebookLM Index - CEED

## Design Theory
- [[Gestalt Principles]]
- [[Typography]]
- [[Fitts Law]]
- [[Hick's Law]]

## Art History
- [[Bauhaus]]
- [[Modernism]]
- [[Indian Crafts]]

## Portfolio / Interview
- [[Lokai Case Study]]
- [[UX Interview Arguments]]
```

---

## 21. UI Design Direction

### Overall Feeling

The UI should feel:

- Calm
- Premium
- Focused
- Academic
- Warm
- Beautiful
- Minimal
- Slightly editorial
- Designed by a UI/UX designer, not an engineer

### Avoid

- Harsh black and white
- Cluttered panels
- Developer-looking interfaces
- Notion template aesthetic
- Excessive borders
- Loud productivity colors

---

## 22. Visual Theme

### Theme Name

**Warm Scholar**

### Colors

- Background: `#F7F2EA`
- Surface: `#FFFDF8`
- Text Primary: `#1F1F1D`
- Text Secondary: `#6F6A61`
- Border: `#E4DDD2`
- Accent: `#8C5E3C`
- Accent Soft: `#EFE1D2`
- Highlight Yellow: `#FFE89A`
- Highlight Blue: `#BBDDFB`
- Highlight Pink: `#F8C7D8`
- Highlight Green: `#CDEBC7`
- Highlight Purple: `#D9C7FF`
- Mistake Red: `#FFB9B2`

### Dark Theme Name

**Night Desk**

### Dark Colors

- Background: `#171615`
- Surface: `#22201E`
- Elevated Surface: `#2C2926`
- Text Primary: `#F3EEE7`
- Text Secondary: `#AAA39A`
- Border: `#3A3632`
- Accent: `#D1A06B`
- Accent Soft: `#3A2B1D`

---

## 23. Typography

### Interface Font

Use **Inter** for:

- Buttons
- Navigation
- Labels
- Menus
- Metadata
- Controls

### Reading and Notes Font

Use **Literata** or **Lora** for:

- Markdown notes
- Long writing
- Reflection logs
- Page notes

### Display Font

Use **Fraunces** lightly for:

- Library headers
- Empty states
- Section titles

### Type Scale

- Display: 32 / 40
- Title: 24 / 32
- Section: 18 / 26
- Body: 15 / 24
- Small: 13 / 18
- Tiny: 11 / 16

---

## 24. Component System

Required components:

- BookCard
- ReaderTopBar
- ReaderBottomBar
- ViewModeSwitcher
- FloatingSelectionToolbar
- NotesDrawer
- HighlightCard
- BookmarkCard
- MarkerDot
- PageSlider
- SearchPopover
- VaultConnectionModal
- PDFPageCanvas
- LibrarySidebar
- TagPill
- ProgressRing
- SettingsModal
- EmptyState

---

## 25. Keyboard Shortcuts

- Space: Next page
- Shift + Space: Previous page
- Cmd/Ctrl + F: Search
- Cmd/Ctrl + B: Bookmark page
- Cmd/Ctrl + H: Highlight selection
- Cmd/Ctrl + N: Add note
- Cmd/Ctrl + M: Add marker
- Cmd/Ctrl + 1: Single page view
- Cmd/Ctrl + 2: Book view
- Cmd/Ctrl + 3: Continuous scroll
- Cmd/Ctrl + .: Focus mode
- Esc: Close panel or exit focus

---

## 26. Phase-wise Build Plan

# Phase 0 — Product Design in Figma Make

## Goal

Design the full app experience before coding.

## Output

A beautiful clickable prototype showing:

- Library screen
- Reader screen
- Single-page view
- Two-page book view
- Continuous scroll view
- Text selection toolbar
- Notes drawer
- Highlights drawer
- Bookmarks drawer
- Focus mode
- Vault connection modal

## Figma Make Prompt

```text
Design a premium desktop PDF reader app called Leafline Reader.

It is a PDF-first study reader for CAT and CEED preparation. The app connects to an Obsidian vault, but the UI should feel like a beautiful modern reading app, not like a database, Notion clone, or developer tool.

The default experience should be a full-screen PDF reading canvas. Notes are hidden by default and open only when needed as a right-side drawer. The app should support single-page view, two-page book view, continuous scroll, and focus mode.

Create these screens:

1. Library/Home screen
- Warm academic visual style
- Continue Reading section
- CAT Books section
- CEED Books section
- Mock Papers section
- Recently Highlighted section
- Beautiful book cards with cover, title, progress, last page, highlight count, note count

2. PDF Reader screen
- Full reading canvas
- Minimal top bar with back button, book title, search, view mode switcher, notes button, highlights button
- Bottom reading bar with page number, page slider, zoom, progress, reading mode
- Show a centered PDF page on a warm paper background
- Include single-page and two-page book view examples

3. Text selection state
- Show selected text on PDF
- Add a floating contextual toolbar with Highlight, Note, Copy, Tag
- Use a premium floating pill design

4. Notes drawer state
- Right-side drawer opened
- Tabs: Page Note, Concept Note, Highlights, Bookmarks, Mistakes
- Markdown editor with beautiful typography
- Source block showing Book name and Page number
- Save status: Saved to Obsidian

5. Highlights drawer
- List highlight cards
- Each card has highlighted quote, page number, color label, tags, note preview
- Filters: All, Important, Doubts, Formulas, Examples, Mistakes, CEED References

6. Bookmark drawer
- List bookmarked pages
- Bookmark card with page number, label, category, note preview
- Clicking a bookmark should visually imply jumping to that page

7. Focus mode
- Hide all controls
- Only the PDF page remains
- Tiny floating page number
- Calm distraction-free reading

Visual direction:
- Warm, calm, premium, academic, editorial
- Background: #F7F2EA
- Surface: #FFFDF8
- Primary text: #1F1F1D
- Secondary text: #6F6A61
- Border: #E4DDD2
- Accent: #8C5E3C
- Soft accent: #EFE1D2
- Highlight colors: yellow, blue, pink, green, purple, red

Typography:
- Use Inter for UI
- Use Literata or Lora for notes and reading text
- Use Fraunces for display headings if needed

Component style:
- Rounded corners
- Soft shadows
- Thin borders
- Floating controls
- Spacious layout
- Minimal icons
- Smooth drawer interactions
- Beautiful book-card UI
- Avoid clutter
- Avoid harsh black-white contrast
- Avoid looking like a developer tool

The app should feel like Apple Books, Readwise Reader, Craft Docs, and Obsidian had a clean focused child built for serious exam preparation.
```

---

# Phase 1 — App Foundation and Vault Connection

## Goal

Build the desktop app shell and connect it to a local Obsidian vault.

## Features

- Electron + React + Tailwind app setup
- App window layout
- Select Obsidian vault folder
- Save selected vault path locally
- Scan vault for PDF files
- Display PDFs in a basic library
- Create required folders if missing

## Developer Prompt

```text
Build Phase 1 of Leafline Reader.

Tech stack:
- Electron
- React
- Tailwind CSS
- TypeScript if possible
- Node fs module for local file access

Goal:
Create the desktop app shell and Obsidian vault connection.

Requirements:
1. Create an Electron desktop app with React and Tailwind.
2. Create a warm premium UI using the Warm Scholar theme.
3. Add a Library/Home screen.
4. Add a button to select a local Obsidian vault folder.
5. Save the selected vault path in local app settings.
6. Scan the vault recursively for PDF files.
7. Show found PDFs as book cards.
8. Each book card should show title, path, category if detectable, and placeholder progress.
9. Create these folders inside the vault if they do not exist:
   - Books
   - Notes/Page Notes
   - Notes/Concept Notes
   - Notes/Book Notes
   - Annotations/Highlights
   - Annotations/Bookmarks
   - Annotations/Markers
   - Daily Notes
   - Mistake Log
   - Attachments
10. Do not build PDF reading yet.
11. Keep the UI beautiful and close to the Figma design.

Important:
- Markdown files in the vault will be the source of truth.
- Do not create a proprietary database for user notes.
- A JSON metadata cache is allowed only for UI performance.
```

## Acceptance Criteria

- User can select a vault folder.
- App remembers the vault path.
- App finds PDFs in the vault.
- App displays PDFs as cards.
- App creates the required folder structure.

---

# Phase 2 — Core PDF Reader

## Goal

Open PDFs and provide a beautiful reading experience.

## Features

- Open PDF from library
- Single-page view
- Page navigation
- Zoom controls
- Fit width / fit height
- Bottom reading bar
- Top reader bar
- Last opened page tracking

## Developer Prompt

```text
Build Phase 2 of Leafline Reader.

Goal:
Add the core PDF reader experience.

Requirements:
1. When a user clicks a PDF card, open it in the Reader screen.
2. Use PDF.js or react-pdf to render PDF pages.
3. Build a beautiful ReaderTopBar with:
   - Back to Library
   - Book title
   - Search placeholder
   - View mode switcher placeholder
   - Notes button placeholder
   - Highlights button placeholder
4. Build a ReaderBottomBar with:
   - Previous page button
   - Current page input
   - Total pages
   - Next page button
   - Page slider
   - Zoom percentage
   - Progress percentage
5. Implement single-page reading mode.
6. Implement zoom in and zoom out.
7. Implement fit to width and fit to height.
8. Track current page.
9. Save last opened page in metadata JSON.
10. Restore last opened page when reopening the PDF.

Design:
- Warm Scholar theme
- Centered PDF page
- Soft shadow around PDF page
- Calm reading background
- Minimal controls

Do not build highlights or notes yet.
```

## Acceptance Criteria

- User can open a PDF.
- User can go next/previous page.
- User can jump to a page.
- User can zoom.
- App remembers last opened page.

---

# Phase 3 — Reading Modes

## Goal

Add multiple PDF reading styles.

## Features

- Single-page view
- Two-page book view
- Continuous scroll
- Focus mode

## Developer Prompt

```text
Build Phase 3 of Leafline Reader.

Goal:
Add reading modes to the PDF reader.

Requirements:
1. Add a ViewModeSwitcher with these modes:
   - Single Page
   - Book View
   - Continuous Scroll
   - Focus Mode
2. Single Page mode:
   - Show one centered page.
   - Use previous/next page controls.
3. Book View mode:
   - Show two pages side by side.
   - Add subtle center gutter.
   - Page navigation should move by two pages.
   - Handle first page correctly if it appears alone.
4. Continuous Scroll mode:
   - Show vertically stacked pages.
   - Smooth scrolling.
   - Update current page based on scroll position if possible.
5. Focus Mode:
   - Hide top bar.
   - Hide bottom bar.
   - Hide side drawers.
   - Show only PDF page/pages.
   - Show tiny floating page number.
   - Escape exits focus mode.
6. Save the user’s preferred view mode per book if possible.

Design:
- Book View should feel premium and book-like.
- Focus Mode should feel calm and distraction-free.
```

## Acceptance Criteria

- User can switch reading modes.
- Book View shows two pages.
- Continuous Scroll works.
- Focus Mode hides UI.

---

# Phase 4 — Bookmarks and Page Markers

## Goal

Allow the user to save important pages and study markers.

## Features

- Bookmark current page
- Add marker to current page
- Bookmark drawer
- Marker dots on page slider
- Save bookmarks as Markdown

## Developer Prompt

```text
Build Phase 4 of Leafline Reader.

Goal:
Add bookmarks and page markers.

Requirements:
1. Add a Bookmark button in the ReaderTopBar or ReaderBottomBar.
2. User can bookmark the current page.
3. When bookmarking, allow optional:
   - Label
   - Category
   - Note
4. Add a right-side Bookmark Drawer.
5. Bookmark Drawer should list all bookmarks for the current PDF.
6. Each bookmark card should show:
   - Page number
   - Label
   - Category
   - Note preview
   - Created date
7. Clicking a bookmark jumps to that page.
8. Show bookmark marks on the page slider.
9. Add page markers with these types:
   - Important
   - Revise
   - Doubt
   - Solved
   - Unsolved
   - Mistake
   - Visual Reference
   - Interview Point
10. Save bookmarks and markers into Markdown files inside the Obsidian vault.
11. Also update metadata JSON for fast UI rendering.

Markdown location:
- Annotations/Bookmarks/[Book Name] - Bookmarks.md
- Annotations/Markers/[Book Name] - Markers.md

Important:
Markdown is the source of truth. JSON is only a cache.
```

## Acceptance Criteria

- User can bookmark a page.
- Bookmark is saved to Markdown.
- Bookmark drawer displays saved bookmarks.
- Clicking bookmark jumps to page.
- Page slider shows bookmark/marker dots.

---

# Phase 5 — Text Selection and Highlights

## Goal

Allow the user to select PDF text and highlight it.

## Features

- Text selection
- Floating selection toolbar
- Highlight selected text
- Highlight colors
- Highlight drawer
- Save highlights as Markdown

## Developer Prompt

```text
Build Phase 5 of Leafline Reader.

Goal:
Add text selection and highlights.

Requirements:
1. Enable selectable text layer in the PDF renderer.
2. When the user selects text, show a floating contextual toolbar near the selection.
3. Toolbar actions:
   - Highlight
   - Note placeholder
   - Copy
   - Tag placeholder
4. Implement Highlight action.
5. User can choose highlight color/category:
   - Yellow: Important concept
   - Blue: Formula or rule
   - Pink: Doubt
   - Green: Example
   - Purple: CEED design reference
   - Red: Mistake or danger area
6. Visually show the highlight on the PDF.
7. Save highlight data with:
   - Selected text
   - Page number
   - Color/category
   - Created date
   - Optional tags
8. Create a Highlights Drawer.
9. Highlights Drawer should list all highlights for current PDF.
10. Clicking a highlight should jump to the correct page.
11. Save highlights to Markdown inside:
   - Annotations/Highlights/[Book Name] - Highlights.md
12. Update metadata JSON for fast loading.

Important:
If exact PDF text-position persistence is difficult in this phase, save page number and selected text first. Improve exact visual persistence later.
```

## Acceptance Criteria

- User can select text.
- Floating toolbar appears.
- User can highlight selected text.
- Highlight appears in drawer.
- Highlight is saved to Markdown.

---

# Phase 6 — Notes Drawer and Selection-to-Note

## Goal

Allow the user to create Markdown notes from selected PDF text.

## Features

- Notes drawer
- Page note
- Concept note
- Highlight note
- Markdown editor
- Save to Obsidian

## Developer Prompt

```text
Build Phase 6 of Leafline Reader.

Goal:
Add the notes drawer and selection-to-note workflow.

Requirements:
1. Add a Notes button to open a right-side Notes Drawer.
2. Notes Drawer should have tabs:
   - Page Note
   - Concept Note
   - Highlights
   - Bookmarks
   - Mistakes
3. Add a Markdown editor inside the drawer.
4. Page Note:
   - Attached to current PDF page.
   - Saved at Notes/Page Notes/[Book Name]/Page [Number].md
5. Concept Note:
   - User can enter/select a concept title.
   - Saved at Notes/Concept Notes/[Concept Title].md
6. When user selects PDF text and clicks Note:
   - Open a small note composer or Notes Drawer.
   - Include selected text as a blockquote.
   - Let user write their own note below it.
   - Let user save to Page Note or Concept Note.
7. Save status should show:
   - Saving...
   - Saved to Obsidian
   - Error saving
8. Support basic Markdown formatting.
9. Support Obsidian-style links like [[Concept Name]].
10. Keep the drawer visually beautiful and non-intrusive.

Markdown example:

## Note from Page 42

> Selected text from the PDF.

My note:
User-written note here.

Source:
- Book: Book name
- Page: 42
- Created: 2026-05-14
- Tags: #cat #quant
```

## Acceptance Criteria

- User can open notes drawer.
- User can write a page note.
- User can create a note from selected text.
- Notes are saved as Markdown files in the vault.

---

# Phase 7 — CAT and CEED Study Templates

## Goal

Add exam-specific note templates and marker categories.

## Features

- CAT mistake log
- CEED design note
- Marker category presets
- Tags
- Quick note templates

## Developer Prompt

```text
Build Phase 7 of Leafline Reader.

Goal:
Add CAT and CEED-specific study templates.

Requirements:
1. Add quick note templates in the Notes Drawer:
   - CAT Mistake
   - CAT Formula
   - CAT Reattempt
   - CEED Design Note
   - CEED Visual Reference
   - CEED Interview Point
2. CAT Mistake template should include:
   - Book
   - Page
   - Question
   - Mistake Type
   - What I did wrong
   - Correct approach
   - Reattempt date
   - Tags
3. CEED Design Note template should include:
   - Topic
   - Source
   - Page
   - Core idea
   - Visual observation
   - Where I can use this
   - Related concepts
   - Tags
4. Add CAT marker types:
   - Formula
   - Shortcut
   - Trap
   - Reattempt
   - Calculation Error
   - Conceptual Error
5. Add CEED marker types:
   - Visual Reference
   - Design Principle
   - Portfolio Idea
   - Interview Point
   - Sketch Practice
   - Typography
   - UX Law
   - Art History
6. Save CAT mistakes to:
   - Mistake Log/CAT Mistakes.md
7. Save CEED notes to appropriate concept or page notes.
8. Make all templates editable later, but hard-code them for now.
```

## Acceptance Criteria

- User can create CAT mistake notes.
- User can create CEED design notes.
- Marker categories support CAT and CEED workflows.

---

# Phase 8 — Syllabus Integration

## Goal

Parse `syllabus.md` and create a study dashboard.

## Features

- Read syllabus.md
- Show topic checklist
- Map topic to PDF and page
- Open topic directly in reader
- Track progress

## Developer Prompt

```text
Build Phase 8 of Leafline Reader.

Goal:
Add syllabus.md integration and a simple study dashboard.

Requirements:
1. Read syllabus.md from the root of the Obsidian vault.
2. Parse checklist items with metadata fields:
   - book
   - page
   - note
   - priority
3. Create a Study Dashboard screen or Library sidebar section.
4. Show sections:
   - CAT Quant
   - CAT DILR
   - CAT VARC
   - CEED Design Theory
   - CEED Sketching
   - CEED Visual References
5. Show progress per section using checkbox completion.
6. Clicking a topic should:
   - Open the mapped PDF
   - Jump to mapped page
   - Optionally open the mapped note
7. Checking/unchecking a topic should update syllabus.md.
8. Preserve Markdown formatting as much as possible.

Expected syllabus format:

# Study Syllabus

## CAT

### Quant

- [ ] Number System
  - book: Books/CAT/Quant.pdf
  - page: 12
  - note: Notes/Concept Notes/CAT/Number System.md
  - priority: high
```

## Acceptance Criteria

- App reads syllabus.md.
- App displays topic checklist.
- Clicking topic opens correct PDF page.
- Progress updates when topics are checked.

---

# Phase 9 — NotebookLM-ready Indexes

## Goal

Create clean index files for NotebookLM and Google Drive sync.

## Features

- Generate CAT index
- Generate CEED index
- Generate mistake index
- Generate design theory index
- Human-readable Markdown exports

## Developer Prompt

```text
Build Phase 9 of Leafline Reader.

Goal:
Generate NotebookLM-ready index files from the user’s notes and annotations.

Requirements:
1. Add a command called Generate NotebookLM Indexes.
2. Generate these files:
   - NotebookLM Index - CAT.md
   - NotebookLM Index - CEED.md
   - NotebookLM Index - Mistakes.md
   - NotebookLM Index - Design Theory.md
3. Each index should link to relevant Markdown notes using Obsidian-style links.
4. Include sections for:
   - Books
   - Highlights
   - Concept Notes
   - Mistake Logs
   - Daily Notes
   - Bookmarks
5. Keep the output clean and readable.
6. Do not call any NotebookLM API.
7. Do not upload anything automatically.
8. The goal is simply to prepare the vault so Google Drive and NotebookLM can read it easily.
```

## Acceptance Criteria

- User can generate NotebookLM index files.
- Files are saved in the vault.
- Files are readable Markdown.

---

# Phase 10 — Polish, Performance, and Packaging

## Goal

Make the app stable, beautiful, and usable daily.

## Features

- Smooth animations
- Better PDF loading states
- Error handling
- Settings screen
- Theme switcher
- Keyboard shortcut reference
- App packaging

## Developer Prompt

```text
Build Phase 10 of Leafline Reader.

Goal:
Polish the app and prepare it for daily use.

Requirements:
1. Add loading states for PDF opening and vault scanning.
2. Add error states for missing files, broken vault paths, and save failures.
3. Add Settings screen with:
   - Vault path
   - Theme selection
   - Default reading mode
   - Default note location
   - Keyboard shortcuts
4. Add Warm Scholar and Night Desk themes.
5. Improve animations:
   - Drawer open/close
   - Toolbar appearance
   - Book card hover
   - Focus mode transition
6. Optimize PDF rendering performance.
7. Cache thumbnails for book cards.
8. Add keyboard shortcuts reference modal.
9. Package app for desktop.
10. Maintain the rule that Markdown in the vault is the source of truth.
```

## Acceptance Criteria

- App feels polished.
- Settings work.
- Themes work.
- App handles errors gracefully.
- App can be packaged and used as a desktop app.

---

## 27. Recommended Build Order Summary

Build in this order:

1. Figma design prototype
2. Electron app shell
3. Vault connection
4. PDF library
5. PDF reader single-page mode
6. Book view and scroll view
7. Bookmarks and markers
8. Text selection and highlights
9. Notes drawer
10. CAT and CEED templates
11. Syllabus dashboard
12. NotebookLM index generation
13. Polish and packaging

---

## 28. Final Product Rule

Never let the productivity system overpower the reading experience.

Leafline Reader should feel like a quiet study desk, not a control panel.

The PDF should always remain the hero.

