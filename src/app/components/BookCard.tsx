import { useState } from 'react';
import { Bookmark, Highlighter, FileText, Edit2, Check, X } from 'lucide-react';
import { PdfThumbnail } from './PdfThumbnail';

interface Props {
  id: string;
  title: string;
  category: string;
  lastPage: number;
  totalPages: number;
  progress: number;
  highlights: number;
  notes: number;
  bookmarks: number;
  lastStudied?: string;
  onClick: () => void;
  onRename?: (newTitle: string) => void;
}

export function BookCard({
  id, title, category, lastPage, totalPages, progress,
  highlights, notes, bookmarks, lastStudied, onClick, onRename,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);

  return (
    <button
      type="button"
      onClick={() => !editing && onClick()}
      className="book-card"
      aria-label={`Open ${title}`}
    >
      <PdfThumbnail bookId={id} title={title} category={category} />
      <div className="book-meta">
        <div className="flex items-center justify-between gap-2">
          <span className="mono-label text-muted-foreground">{lastStudied ?? 'PDF'}</span>
          <span
            className="mono-label rounded-md px-2 py-0.5"
            style={{
              background: progress >= 75
                ? 'color-mix(in oklch, var(--accent) 22%, transparent)'
                : progress >= 40
                  ? 'color-mix(in oklch, var(--accent) 14%, transparent)'
                  : 'var(--secondary)',
              color: 'var(--foreground)',
              fontSize: '0.6rem',
            }}
          >
            {progress}%
          </span>
        </div>
        {editing ? (
          <form
            className="flex items-center gap-1"
            onSubmit={event => {
              event.preventDefault();
              event.stopPropagation();
              if (draft.trim() && draft !== title) onRename?.(draft.trim());
              setEditing(false);
            }}
            onClick={event => event.stopPropagation()}
          >
            <input
              autoFocus
              value={draft}
              onChange={event => setDraft(event.target.value)}
              className="glass-input w-full"
              style={{ height: 30, fontSize: '0.92rem', fontWeight: 600 }}
            />
            <button type="submit" className="reader-icon-button"><Check className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => setEditing(false)} className="reader-icon-button"><X className="w-3.5 h-3.5" /></button>
          </form>
        ) : (
          <div className="flex items-start gap-2">
            <h3 title={title} style={{ flex: 1, minWidth: 0 }}>{title}</h3>
            {onRename && (
              <button
                onClick={event => { event.stopPropagation(); setDraft(title); setEditing(true); }}
                className="reader-icon-button"
                aria-label="Rename"
                title="Rename"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
        <div className="book-progress" aria-label={`Progress: ${progress}%`} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${progress}%` }} />
        </div>
        <div className="book-stats">
          <span title="Page progress">P{lastPage}/{totalPages || 1}</span>
          <span title="Highlights"><Highlighter className="w-3 h-3" />{highlights}</span>
          <span title="Notes"><FileText className="w-3 h-3" />{notes}</span>
          <span title="Bookmarks"><Bookmark className="w-3 h-3" />{bookmarks}</span>
        </div>
      </div>
    </button>
  );
}
