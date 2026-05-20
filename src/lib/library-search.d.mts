import type { Bookmark, Highlight, Note, OcrPage, VaultBook } from '../app/types';

export interface SearchEntry {
  id: string;
  type: 'highlight' | 'note' | 'bookmark' | 'ocr';
  bookId: string;
  bookTitle: string;
  page: number;
  title: string;
  body: string;
  tags: string[];
  timestamp: string;
  source: unknown;
}

export interface SearchHit extends SearchEntry {
  score: number;
  preview: string;
}

export function buildVaultIndex(input: {
  highlights?: Highlight[];
  notes?: Note[];
  bookmarks?: Bookmark[];
  ocrPages?: OcrPage[];
  books?: VaultBook[];
}): SearchEntry[];

export function searchVault(
  index: SearchEntry[],
  query: string,
  options?: { limit?: number; types?: Iterable<SearchEntry['type']>; bookId?: string },
): SearchHit[];

export function makePreview(body: string, lowered: string): string;
