import type { Bookmark, Highlight, Note, BookSession, VaultBook } from '../app/types';

export interface BookAnalytics {
  bookId: string;
  title: string;
  totalPages: number;
  lastPage: number;
  pagesVisited: number;
  progressPct: number;
  coveragePct: number;
  highlights: number;
  notes: number;
  bookmarks: number;
  mistakes: number;
  doubts: number;
  mistakeDensity: number;
}

export interface VaultAnalytics {
  perBook: BookAnalytics[];
  totals: {
    pages: number;
    highlights: number;
    notes: number;
    bookmarks: number;
    mistakes: number;
    doubts: number;
    completed: number;
    inProgress: number;
  };
  weakestBooks: BookAnalytics[];
  weakestTopics: Array<{ tag: string; count: number }>;
  streakDays: number;
}

export function bookAnalytics(
  book: VaultBook & { totalPages?: number },
  payload: {
    highlights?: Highlight[];
    notes?: Note[];
    bookmarks?: Bookmark[];
    session?: BookSession;
  },
): BookAnalytics;

export function vaultAnalytics(
  books: Array<VaultBook & { totalPages?: number }>,
  payload: {
    highlights?: Highlight[];
    notes?: Note[];
    bookmarks?: Bookmark[];
    sessionsArr?: Array<BookSession & { bookId: string }>;
  },
): VaultAnalytics;

export function topTags(
  highlights: Highlight[],
  notes: Note[],
  options?: { limit?: number; onlyDoubtful?: boolean },
): Array<{ tag: string; count: number }>;

export function computeStreak(notes: Note[], highlights: Highlight[]): number;
