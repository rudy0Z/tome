import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, FileText, Highlighter, Bookmark, ScanText, Hash } from 'lucide-react';
import { buildVaultIndex, searchVault } from '../../lib/library-search.mjs';
import type { Bookmark as BookmarkType, Highlight, Note, OcrPage, VaultBook } from '../types';
import { GlassPanel } from './GlassPanel';

interface Props {
  open: boolean;
  onClose: () => void;
  highlights: Highlight[];
  bookmarks: BookmarkType[];
  notes: Note[];
  ocrPages: OcrPage[];
  books: VaultBook[];
  onJump: (target: { bookId: string; bookTitle: string; page: number }) => void;
}

const TYPE_ICONS = {
  highlight: Highlighter,
  note: FileText,
  bookmark: Bookmark,
  ocr: ScanText,
} as const;

export function CommandPalette({ open, onClose, highlights, bookmarks, notes, ocrPages, books, onJump }: Props) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const index = useMemo(
    () => buildVaultIndex({
      highlights,
      bookmarks,
      notes,
      ocrPages,
      books,
    }),
    [highlights, bookmarks, notes, ocrPages, books],
  );

  const hits = useMemo(() => searchVault(index, query, { limit: 60 }), [index, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive(a => Math.min(hits.length - 1, a + 1));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive(a => Math.max(0, a - 1));
      } else if (event.key === 'Enter') {
        const hit = hits[active];
        if (hit) {
          event.preventDefault();
          onJump({ bookId: hit.bookId, bookTitle: hit.bookTitle, page: hit.page });
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, hits, onClose, onJump, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="palette"
          className="command-palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={onClose}
          aria-modal="true"
          role="dialog"
        >
          <div className="glass-scrim" />
          <motion.div
            initial={{ y: 8, opacity: 0, scale: 0.985 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 8, opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.15 }}
            onMouseDown={event => event.stopPropagation()}
          >
            <GlassPanel variant="strong" className="command-palette-panel">
              <label className="flex items-center gap-3 px-3 pt-2">
                <Search className="w-4 h-4 text-muted-foreground" strokeWidth={2.25} />
                <input
                  ref={inputRef}
                  className="command-palette-input"
                  value={query}
                  placeholder="Search every highlight, note, bookmark, OCR extract…"
                  onChange={event => setQuery(event.target.value)}
                  aria-label="Search vault"
                />
                <kbd className="mono-label" style={{ padding: '2px 6px', borderRadius: 6, background: 'rgba(0,0,0,0.06)' }}>Esc</kbd>
              </label>
              <div className="command-palette-list" role="listbox">
                {hits.length === 0 && query.trim() ? (
                  <div className="command-palette-empty">No matches in your vault yet.</div>
                ) : hits.length === 0 ? (
                  <div className="command-palette-empty">Type to search across your study vault.</div>
                ) : (
                  hits.map((hit, i) => {
                    const Icon = TYPE_ICONS[hit.type as keyof typeof TYPE_ICONS] ?? Hash;
                    return (
                      <button
                        key={hit.id}
                        className="command-palette-item"
                        data-active={i === active}
                        role="option"
                        aria-selected={i === active}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => {
                          onJump({ bookId: hit.bookId, bookTitle: hit.bookTitle, page: hit.page });
                          onClose();
                        }}
                      >
                        <span className="grid place-items-center w-7 h-7 rounded-lg" style={{ background: 'color-mix(in oklch, var(--accent) 16%, transparent)' }}>
                          <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                        </span>
                        <span>
                          <strong dangerouslySetInnerHTML={{ __html: highlightMatch(hit.title, query) }} />
                          <span dangerouslySetInnerHTML={{ __html: highlightMatch(hit.preview, query) }} />
                        </span>
                        <span className="mono-label text-muted-foreground" aria-hidden>
                          {hit.bookTitle.split('/').pop()} · P{hit.page}
                          {hit.type === 'ocr' && hitConfidence(hit) != null
                            ? ` · ${hitConfidence(hit)}%`
                            : ''}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function highlightMatch(text: string, query: string) {
  const escaped = escapeHtml(text);
  const term = query.trim();
  if (!term) return escaped;
  const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped.replace(new RegExp(safe, 'gi'), match => `<mark>${match}</mark>`);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function hitConfidence(hit: { source: unknown }): number | null {
  if (!hit.source || typeof hit.source !== 'object') return null;
  const value = (hit.source as { confidence?: unknown }).confidence;
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null;
}
