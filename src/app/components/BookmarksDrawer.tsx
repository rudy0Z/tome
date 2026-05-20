import { X, Bookmark, Trash2, ArrowRight, Plus } from 'lucide-react';
import type { Bookmark as BookmarkType } from '../types';

interface BookmarksDrawerProps {
  onClose: () => void;
  bookmarks: BookmarkType[];
  currentPage: number;
  onDelete: (id: string) => void;
  onNavigate: (page: number) => void;
  onAddBookmark: () => void;
}

const categoryColors: Record<string, string> = {
  Important: 'var(--highlight-yellow)',
  Revise: 'var(--highlight-blue)',
  Doubt: 'var(--highlight-pink)',
  Formula: 'var(--highlight-green)',
  'Visual Reference': 'var(--highlight-purple)',
  Reattempt: 'var(--secondary)',
  Mistake: 'var(--highlight-red)',
};

export function BookmarksDrawer({ onClose, bookmarks, currentPage, onDelete, onNavigate, onAddBookmark }: BookmarksDrawerProps) {
  const isCurrentPageBookmarked = bookmarks.some(b => b.page === currentPage);
  const sorted = [...bookmarks].sort((a, b) => a.page - b.page);

  return (
    <div className="w-[400px] flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border-soft px-5 py-3.5 flex items-center justify-between shrink-0">
        <div>
          <div className="font-bold text-foreground" style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', letterSpacing: 0 }}>Bookmarks</div>
          <div className="mono-label text-muted-foreground -mt-0.5">{bookmarks.length} saved</div>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
            <Bookmark className="w-10 h-10 text-muted-foreground/30" strokeWidth={1.5} />
            <p className="mono-label text-muted-foreground">
              No bookmarks yet. Use the bookmark button in the header or below to mark pages.
            </p>
          </div>
        ) : (
          sorted.map(b => (
            <div
              key={b.id}
              className="group flex items-start gap-3 p-3.5 bg-background/60 border border-border-soft rounded-xl hover:border-foreground/30 transition-colors"
            >
              {/* Page number chip */}
              <div className="shrink-0 w-10 h-10 rounded-lg bg-foreground text-background flex items-center justify-center font-bold tabular-nums" style={{ fontSize: '0.8125rem' }}>
                {b.page}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-foreground truncate" style={{ fontSize: '0.875rem' }}>{b.label}</span>
                  <span
                    className="shrink-0 mono-label px-1.5 py-0.5 rounded"
                    style={{ background: categoryColors[b.category] ?? 'var(--secondary)', fontSize: '0.6rem' }}
                  >
                    {b.category}
                  </span>
                </div>
                {b.note && (
                  <p className="mono-label text-muted-foreground line-clamp-2 leading-relaxed">{b.note}</p>
                )}
                <div className="mono-label text-muted-foreground mt-1">{b.date}</div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  onClick={() => onNavigate(b.page)}
                  title="Go to page"
                  className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
                <button
                  onClick={() => onDelete(b.id)}
                  title="Delete bookmark"
                  className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer — Bookmark current page */}
      <div className="border-t border-border-soft px-5 py-3.5 shrink-0 bg-secondary/20">
        <button
          onClick={onAddBookmark}
          disabled={isCurrentPageBookmarked}
          className="btn-primary w-full py-2.5 flex items-center justify-center gap-2 rounded-[var(--radius)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isCurrentPageBookmarked ? (
            <>
              <Bookmark className="w-3.5 h-3.5" strokeWidth={2.5} fill="currentColor" />
              <span className="mono-label">Page {currentPage} bookmarked</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" strokeWidth={2.75} />
              <span className="mono-label">Bookmark page {currentPage}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
