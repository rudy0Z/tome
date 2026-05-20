import type { Highlight, OcrPage, PageRect } from '../app/types';

export const ANNOTATION_STORE_VERSION: number;

export interface AnnotationStoreNormalised {
  version: number;
  highlights: Highlight[];
  notes: any[];
  bookmarks: any[];
  ocrPages: OcrPage[];
  updatedAt: string;
}

export function normalizeAnnotationStore(value: unknown): AnnotationStoreNormalised;
export function clampPageRect(rect?: PageRect | null): PageRect;
export function createHighlightAnnotation(input: {
  bookId: string;
  page: number;
  text: string;
  color: string;
  colorName: string;
  category: string;
  rects?: PageRect[];
  source?: 'text' | 'ocr' | 'region';
}): Highlight;
export function createOcrPage(input: {
  bookId: string;
  page: number;
  text: string;
  confidence?: number;
  rect?: PageRect | null;
}): OcrPage;
export function upsertByBookAndPage<T extends { bookId: string; page: number; type?: string }>(
  items: T[],
  next: T,
): T[];
export function toNotebookLmMarkdown(input: {
  bookTitle: string;
  page: number;
  selectedText?: string;
  ocrText?: string;
  note?: string;
}): string;
