import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, FolderOpen, Sparkles, X } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { buildBookExport, NOTEBOOK_LM_DIR } from '../../lib/notebooklm-export.mjs';
import { revealInOs, writeNotebookLmFile } from '../../lib/vault';
import type { Bookmark, Highlight, Note, OcrPage, VaultBook } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  books: VaultBook[];
  highlights: Highlight[];
  notes: Note[];
  bookmarks: Bookmark[];
  ocrPages: OcrPage[];
  /** If set, the dialog defaults to exporting just this book. */
  initialBookId?: string | null;
}

export function NotebookLmExportDialog({
  open, onClose, books, highlights, notes, bookmarks, ocrPages, initialBookId,
}: Props) {
  const [selected, setSelected] = useState<Set<string>>(() => {
    const ids = initialBookId ? [initialBookId] : books.map(b => b.relativePath);
    return new Set<string>(ids);
  });
  const [progress, setProgress] = useState<{ written: number; total: number } | null>(null);
  const [done, setDone] = useState<{ written: number; folder: string } | null>(null);

  const eligible = useMemo(() => books.filter(b => {
    const has = highlights.some(h => h.bookId === b.relativePath)
      || notes.some(n => n.bookId === b.relativePath)
      || bookmarks.some(bm => bm.bookId === b.relativePath)
      || ocrPages.some(o => o.bookId === b.relativePath);
    return has;
  }), [books, highlights, notes, bookmarks, ocrPages]);

  const toggle = (path: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleExport = async () => {
    const targets = books.filter(b => selected.has(b.relativePath));
    setDone(null);
    setProgress({ written: 0, total: targets.length });
    let written = 0;
    for (const book of targets) {
      const { filename, content } = buildBookExport({ book, highlights, notes, bookmarks, ocrPages });
      const folder = sanitize(book.title);
      try {
        await writeNotebookLmFile(folder, filename, content);
        written += 1;
        setProgress({ written, total: targets.length });
      } catch (error) {
        console.error('NotebookLM export failed for', book.title, error);
      }
    }
    setProgress(null);
    setDone({ written, folder: NOTEBOOK_LM_DIR });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="notebooklm-dialog"
          className="fixed inset-0 z-[85] grid place-items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={onClose}
          aria-modal="true"
          role="dialog"
        >
          <div className="glass-scrim" />
          <motion.div
            initial={{ scale: 0.96, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 12, opacity: 0 }}
            transition={{ duration: 0.16 }}
            onMouseDown={event => event.stopPropagation()}
          >
            <GlassPanel variant="strong" className="w-[560px] max-w-[92vw] rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-9 h-9 grid place-items-center rounded-lg" style={{ background: 'color-mix(in oklch, var(--accent) 22%, transparent)' }}>
                  <Sparkles className="w-4 h-4" strokeWidth={2.25} />
                </span>
                <div className="flex-1">
                  <h2 style={{ margin: 0 }}>Export for NotebookLM</h2>
                  <div className="mono-label text-muted-foreground">One Markdown file per book in <code>{NOTEBOOK_LM_DIR}/</code></div>
                </div>
                <button onClick={onClose} className="icon-button" aria-label="Close dialog">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {done ? (
                <div className="py-4 flex flex-col items-center gap-3 text-center">
                  <CheckCircle2 className="w-10 h-10" style={{ color: 'var(--accent)' }} strokeWidth={2} />
                  <div>
                    <strong>Exported {done.written} {done.written === 1 ? 'book' : 'books'}.</strong>
                    <div className="mono-label text-muted-foreground mt-1">Sync your vault to Drive, then add the {NOTEBOOK_LM_DIR}/ folder as a NotebookLM source.</div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button className="btn-primary" onClick={() => { setDone(null); onClose(); }}>Done</button>
                    <button className="icon-button" onClick={() => revealInOs(NOTEBOOK_LM_DIR)} title="Open in file explorer">
                      <FolderOpen className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="rounded-xl p-1 max-h-[320px] overflow-y-auto" style={{ border: '1px solid var(--glass-border)' }}>
                    {eligible.length === 0 ? (
                      <div className="p-6 text-center text-muted-foreground">No annotations yet — read and highlight a few books first.</div>
                    ) : eligible.map(book => {
                      const checked = selected.has(book.relativePath);
                      const counts = {
                        highlights: highlights.filter(h => h.bookId === book.relativePath).length,
                        notes: notes.filter(n => n.bookId === book.relativePath).length,
                        bookmarks: bookmarks.filter(bm => bm.bookId === book.relativePath).length,
                        ocr: ocrPages.filter(o => o.bookId === book.relativePath).length,
                      };
                      return (
                        <label
                          key={book.relativePath}
                          className="flex items-center gap-3 p-2 rounded-lg cursor-pointer"
                          style={{ background: checked ? 'color-mix(in oklch, var(--accent) 12%, transparent)' : 'transparent' }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(book.relativePath)}
                            aria-label={`Include ${book.title}`}
                          />
                          <span className="flex-1 min-w-0">
                            <strong className="block truncate" style={{ fontSize: '0.92rem' }}>{book.title}</strong>
                            <span className="mono-label text-muted-foreground">
                              {counts.highlights}H · {counts.notes}N · {counts.bookmarks}B · {counts.ocr}O
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {progress && (
                    <div className="mt-3 mono-label text-muted-foreground">
                      Writing {progress.written} / {progress.total}…
                    </div>
                  )}

                  <div className="flex justify-end gap-2 mt-4">
                    <button className="icon-button" onClick={onClose} aria-label="Cancel" style={{ width: 'auto', padding: '0 14px' }}>
                      Cancel
                    </button>
                    <button
                      className="btn-accent"
                      onClick={handleExport}
                      disabled={!selected.size || !!progress}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Export {selected.size} {selected.size === 1 ? 'book' : 'books'}
                    </button>
                  </div>
                </>
              )}
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function sanitize(name: string) {
  return String(name).replace(/[^A-Za-z0-9 \-_]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80);
}
