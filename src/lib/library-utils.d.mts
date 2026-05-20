import type { BookSession, VaultBook } from '../app/types';

export interface BookProgress {
  lastPage: number;
  totalPages: number;
  progress: number;
  pagesRead: number;
  lastStudied: string;
}

export function getBookProgress(book: VaultBook, session?: BookSession | null): BookProgress;

export function getLibraryMetrics(books: Array<{
  progress: number;
  pagesRead: number;
  highlights: number;
  notes: number;
  bookmarks: number;
  id: string;
}>): {
  totalBooks: number;
  activeBooks: number;
  pagesRead: number;
  annotations: number;
  nextBookId: string | null;
};
