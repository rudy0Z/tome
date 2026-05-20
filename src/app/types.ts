/**
 * Shared app-wide types. Kept in their own file so the persistence layer
 * and pure helpers can import them without pulling in React.
 */

export interface PageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Highlight {
  id: string;
  type?: 'highlight';
  bookId: string;
  page: number;
  text: string;
  color: string;
  colorName: string;
  category: string;
  rects?: PageRect[];
  source?: 'text' | 'ocr' | 'region';
  tags: string[];
  date: string;
  createdAt?: string;
  /** True while a region highlight is waiting for its background OCR pass. */
  pendingOcr?: boolean;
  /** Tesseract confidence (0–100) for region highlights backed by OCR. */
  ocrConfidence?: number;
}

export interface Bookmark {
  id: string;
  type?: 'bookmark';
  bookId: string;
  page: number;
  label: string;
  category: string;
  note?: string;
  date: string;
}

export type NoteKind = 'page' | 'concept' | 'cat-mistake' | 'ceed-design';

export interface Note {
  id: string;
  type: NoteKind;
  bookId: string;
  page: number;
  content: string;
  tags: string;
  title?: string;
  extra?: Record<string, string>;
  rect?: PageRect;
  selectedText?: string;
  ocrText?: string;
  savedAt: string;
}

export interface OcrPage {
  id: string;
  type: 'ocrPage';
  bookId: string;
  page: number;
  text: string;
  confidence: number;
  rect?: PageRect | null;
  generatedAt: string;
}

export interface BookSession {
  lastPage: number;
  totalPages: number;
  pagesVisited: number[];
  scrollTop?: number;
  zoom?: number;
  viewMode?: ReaderViewMode;
  totalReadingMs?: number;
  lastOpenedAt?: string;
  /** ISO timestamp of the last completed full-book OCR job. */
  ocrJobAt?: string;
  /** Tesseract language code last used for the book's OCR job. */
  ocrLang?: string;
  /** Cached document classification from the last open. */
  documentClass?: 'unknown' | 'text' | 'mixed' | 'scanned';
}

export type ReaderViewMode = 'continuous' | 'book';

export interface VaultBook {
  relativePath: string;
  title: string;
  category: string;
  size?: number;
  modified?: number;
  source?: 'vault' | 'local';
}

export type ThemeName = 'daylight' | 'sepia' | 'ink' | 'midnight' | 'oled';

export interface ThemePreference {
  name: ThemeName;
  accent: string;
}

export interface AppState {
  highlights: Highlight[];
  bookmarks: Bookmark[];
  notes: Note[];
  ocrPages: OcrPage[];
  sessions: Record<string, BookSession>;
}
