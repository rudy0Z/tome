import type { Bookmark, Highlight, Note, OcrPage, VaultBook } from '../app/types';

export const NOTEBOOK_LM_DIR: string;

export interface BookExportFile {
  filename: string;
  content: string;
}

export function buildBookExport(input: {
  book: VaultBook;
  highlights?: Highlight[];
  notes?: Note[];
  bookmarks?: Bookmark[];
  ocrPages?: OcrPage[];
}): BookExportFile;

export function buildVaultExport(input: {
  books: VaultBook[];
  highlights?: Highlight[];
  notes?: Note[];
  bookmarks?: Bookmark[];
  ocrPages?: OcrPage[];
}): BookExportFile[];
