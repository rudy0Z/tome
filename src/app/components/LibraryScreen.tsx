import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import {
  Search, Library, BookOpen, Highlighter, FileText, Plus, FolderOpen,
  Bookmark as BookmarkIcon, Clock3, PanelRight, RefreshCw, Sparkles,
  Palette, Settings,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { BookCard } from './BookCard';
import { GlassPanel } from './GlassPanel';
import { CommandPalette } from './CommandPalette';
import { StudyAnalytics } from './StudyAnalytics';
import { NotebookLmExportDialog } from './NotebookLmExportDialog';
import { ThemePicker } from './ThemePicker';
import { BrowserDropZone } from './BrowserDropZone';
import { PdfThumbnail } from './PdfThumbnail';
import { OnboardingGuide } from './OnboardingGuide';

import { listBooks, importPdf, renamePdf, getVaultPath, pickVaultFolder, setVaultPath } from '../../lib/vault';
import { isTauri } from '../../lib/persistence';
import { getBookProgress, getLibraryMetrics } from '../../lib/library-utils.mjs';
import { useTheme } from '../theme/ThemeProvider';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import type { Highlight, Bookmark, Note, OcrPage, BookSession, VaultBook } from '../types';

interface Props {
  onBookClick: (bookId: string, title: string, page?: number) => void;
  highlights: Highlight[];
  bookmarks: Bookmark[];
  notes: Note[];
  ocrPages: OcrPage[];
  sessions: Record<string, BookSession>;
}

interface LibraryRow {
  id: string;
  title: string;
  category: string;
  lastPage: number;
  totalPages: number;
  progress: number;
  pagesRead: number;
  highlights: number;
  notes: number;
  bookmarks: number;
  lastStudied: string;
}

export function LibraryScreen({
  onBookClick, highlights, bookmarks, notes, ocrPages, sessions,
}: Props) {
  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultBooks, setVaultBooks] = useState<VaultBook[]>([]);
  const [vaultPath, setVaultPathState] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const themeButtonRef = useRef<HTMLButtonElement>(null);
  const { isDark } = useTheme();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }, []);

  const loadBooks = useCallback(async () => {
    setIsLoading(true);
    try {
      const [list, path] = await Promise.all([listBooks(), getVaultPath()]);
      setVaultBooks(list);
      setVaultPathState(path);
      setSelectedId(prev => prev && list.some(b => b.relativePath === prev) ? prev : list[0]?.relativePath ?? null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadBooks(); }, [loadBooks]);

  useKeyboardShortcuts(useMemo(() => [
    { key: 'k', ctrl: true, allowInInput: true, handler: () => setPaletteOpen(true) },
    { key: 'k', meta: true, allowInInput: true, handler: () => setPaletteOpen(true) },
    { key: '/', handler: () => {
      const input = document.querySelector<HTMLInputElement>('.library-searchbar input');
      input?.focus();
    } },
  ], []));

  const handleImport = async () => {
    const path = await importPdf(category === 'all' ? 'Uncategorized' : category);
    if (path) {
      showToast('PDF imported to vault');
      await loadBooks();
      const book = (await listBooks()).find(b => b.relativePath === path);
      if (book) onBookClick(book.relativePath, book.title);
    }
  };

  const handleChangeVault = async () => {
    const next = await pickVaultFolder();
    if (next) {
      await setVaultPath(next);
      showToast('Vault folder updated');
      await loadBooks();
    }
  };

  const handleRename = async (oldPath: string, newTitle: string) => {
    const newPath = await renamePdf(oldPath, newTitle);
    if (newPath) {
      showToast('PDF renamed');
      await loadBooks();
    }
  };

  const rows = useMemo<LibraryRow[]>(() => vaultBooks.map(book => {
    const reading = getBookProgress(book, sessions[book.relativePath]);
    return {
      id: book.relativePath,
      title: book.title,
      category: book.category || 'Uncategorized',
      ...reading,
      highlights: highlights.filter(h => h.bookId === book.relativePath).length,
      notes: notes.filter(n => n.bookId === book.relativePath).length,
      bookmarks: bookmarks.filter(b => b.bookId === book.relativePath).length,
    };
  }), [vaultBooks, sessions, highlights, bookmarks, notes]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const book of rows) counts.set(book.category, (counts.get(book.category) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  const sortedRows = useMemo(() => [...rows].sort((a, b) => {
    if (b.progress !== a.progress) return b.progress - a.progress;
    return a.title.localeCompare(b.title);
  }), [rows]);

  const filtered = sortedRows.filter(book => {
    const byCategory = category === 'all' || book.category === category;
    const q = searchQuery.trim().toLowerCase();
    const bySearch = !q || book.title.toLowerCase().includes(q) || book.category.toLowerCase().includes(q);
    return byCategory && bySearch;
  });

  const metrics = getLibraryMetrics(sortedRows);
  const selectedBook = filtered.find(b => b.id === selectedId)
    ?? sortedRows.find(b => b.id === selectedId)
    ?? filtered[0]
    ?? sortedRows[0]
    ?? null;

  const recentNotes = notes.slice(0, 4);
  const isEmptyVault = !rows.length && !isLoading;

  return (
    <div className="library-workspace">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] glass-strong rounded-xl px-4 py-2.5 mono-label" role="status">
          {toast}
        </div>
      )}

      <aside className="library-sidebar" aria-label="Library navigation">
        <div className="library-brand">
          <div className="library-brand-mark"><Library className="w-4 h-4" strokeWidth={2.5} /></div>
          <div>
            <div className="library-brand-name">Tome</div>
            <div className="mono-label text-muted-foreground">PDF Reader</div>
          </div>
        </div>

        <button onClick={handleImport} className="btn-primary library-import">
          <Plus className="w-4 h-4" strokeWidth={2.4} />
          Import PDF
        </button>

        <button onClick={() => setPaletteOpen(true)} className="btn-accent library-import" title="Cmd/Ctrl + K">
          <Search className="w-4 h-4" />
          Search vault
          <span className="ml-auto mono-label" style={{ fontSize: '0.6rem', padding: '2px 6px', borderRadius: 6, background: 'rgba(0,0,0,0.18)' }}>⌘K</span>
        </button>

        <nav className="library-nav" aria-label="Shelves">
          <ShelfButton active={category === 'all'} icon={<FolderOpen className="w-4 h-4" />} label="All documents" count={rows.length} onClick={() => setCategory('all')} />
          {categories.map(([name, count]) => (
            <ShelfButton key={name} active={category === name} icon={<BookOpen className="w-4 h-4" />} label={name} count={count} onClick={() => setCategory(name)} />
          ))}
        </nav>

        <div className="library-sidebar-footer">
          <div className="mono-label text-muted-foreground">Vault</div>
          <div title={vaultPath}>{vaultPath || 'Scanning…'}</div>
          {isTauri && (
            <button onClick={handleChangeVault} className="mt-2 mono-label" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent)' }}>
              <Settings className="w-3 h-3" /> Change folder
            </button>
          )}
        </div>
      </aside>

      <main className="library-main">
        <header className="library-topbar">
          <div>
            <div className="mono-label text-muted-foreground">Library</div>
            <h1>{category === 'all' ? 'Documents' : category}</h1>
          </div>
          <div className="library-top-actions">
            <button onClick={loadBooks} className="icon-button" title="Rescan vault" aria-label="Rescan vault">
              <RefreshCw className="w-4 h-4" />
            </button>
            <button onClick={() => setExportOpen(true)} className="icon-button" title="Export for NotebookLM" aria-label="Export for NotebookLM">
              <Sparkles className="w-4 h-4" />
            </button>
            <button ref={themeButtonRef} onClick={() => setThemeOpen(true)} className="icon-button" title="Theme" aria-label="Theme picker">
              <Palette className="w-4 h-4" />
            </button>
          </div>
        </header>

        <section className="library-summary" aria-label="Library summary">
          <Metric icon={<FolderOpen className="w-4 h-4" />} value={metrics.totalBooks} label="PDFs" />
          <Metric icon={<Clock3 className="w-4 h-4" />} value={metrics.activeBooks} label="In progress" />
          <Metric icon={<Highlighter className="w-4 h-4" />} value={metrics.annotations} label="Annotations" />
          <Metric icon={<FileText className="w-4 h-4" />} value={metrics.pagesRead} label="Pages visited" />
        </section>

        <label className="library-searchbar">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" strokeWidth={2.25} />
          <input
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            placeholder="Filter by title or category"
            aria-label="Filter library"
          />
          <kbd>/</kbd>
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="mono-label text-muted-foreground hover:text-foreground" aria-label="Clear filter">
              Clear
            </button>
          )}
        </label>

        {selectedBook && selectedBook.progress > 0 && (
          <section className="continue-strip" aria-label="Continue reading">
            <div>
              <div className="mono-label text-muted-foreground">Continue reading</div>
              <strong>{selectedBook.title}</strong>
              <span>Page {selectedBook.lastPage} of {selectedBook.totalPages || 1}</span>
            </div>
            <button onClick={() => onBookClick(selectedBook.id, selectedBook.title)} className="btn-accent">
              Open
            </button>
          </section>
        )}

        {!isTauri && isEmptyVault && (
          <BrowserDropZone onAdded={loadBooks} />
        )}

        <section>
          <div style={{ marginBottom: 10, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1rem' }}>{isLoading ? 'Scanning documents' : `${filtered.length} document${filtered.length === 1 ? '' : 's'}`}</h2>
              <div className="mono-label text-muted-foreground" style={{ marginTop: 2 }}>{rows.filter(b => b.progress > 0 && b.progress < 100).length} in progress</div>
            </div>
          </div>

          {isLoading ? (
            <div className="library-empty">
              <div className="mono-label text-muted-foreground">Scanning vault</div>
              <div className="library-empty-title">Finding PDFs in your Books folder</div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="library-empty">
              {rows.length > 0 ? (
                <>
                  <BookmarkIcon className="w-5 h-5" />
                  <div className="library-empty-title">Nothing matches this filter</div>
                  <p>Change the shelf or clear the search.</p>
                </>
              ) : (
                <>
                  {!isTauri && <BrowserDropZone onAdded={loadBooks} />}
                  {isTauri && (
                    <OnboardingGuide
                      vaultPath={vaultPath}
                      onImport={handleImport}
                    />
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="library-list">
              {filtered.map(book => (
                <div key={book.id} onMouseEnter={() => setSelectedId(book.id)}>
                  <BookCard
                    {...book}
                    onClick={() => onBookClick(book.id, book.title)}
                    onRename={isTauri ? newTitle => handleRename(book.id, newTitle) : undefined}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <aside className="library-inspector" aria-label="Selected book details">
        <div className="flex items-center gap-2 text-muted-foreground mono-label">
          <PanelRight className="w-4 h-4" /> Details
        </div>

        {selectedBook ? (
          <>
            <div className="inspector-cover">
              <PdfThumbnail bookId={selectedBook.id} title={selectedBook.title} />
            </div>
            <div className="inspector-title">{selectedBook.title}</div>
            <div className="mono-label text-muted-foreground" style={{ wordBreak: 'break-word' }} title={selectedBook.id}>{selectedBook.id}</div>

            <button onClick={() => onBookClick(selectedBook.id, selectedBook.title)} className="btn-accent" style={{ width: '100%' }}>
              Open document
            </button>

            <div className="inspector-stats">
              <Stat label="Progress" value={`${selectedBook.progress}%`} />
              <Stat label="Current page" value={`${selectedBook.lastPage}/${selectedBook.totalPages || 1}`} />
              <Stat label="Highlights" value={String(selectedBook.highlights)} />
              <Stat label="Notes" value={String(selectedBook.notes)} />
              <Stat label="Bookmarks" value={String(selectedBook.bookmarks)} />
            </div>

            <StudyAnalytics
              books={vaultBooks}
              highlights={highlights}
              notes={notes}
              bookmarks={bookmarks}
              sessions={sessions}
            />

            {recentNotes.length > 0 && (
              <div>
                <div className="mono-label text-muted-foreground" style={{ marginBottom: 8 }}>Recent notes</div>
                <div className="flex flex-col gap-2">
                  {recentNotes.map(note => (
                    <div key={note.id} className="rounded-xl p-3" style={{ background: 'rgba(var(--glass-tint), 0.42)', border: '1px solid var(--border-soft)' }}>
                      <div className="mono-label text-muted-foreground">P{note.page}</div>
                      <div className="text-sm mt-0.5 line-clamp-2">{note.title || note.content || 'Saved note'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="inspector-empty">
            <Library className="w-6 h-6" />
            <p>Select or import a PDF to start reading.</p>
          </div>
        )}
      </aside>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        highlights={highlights}
        bookmarks={bookmarks}
        notes={notes}
        ocrPages={ocrPages}
        books={vaultBooks}
        onJump={({ bookId, bookTitle, page }) => onBookClick(bookId, bookTitle, page)}
      />

      <NotebookLmExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        books={vaultBooks}
        highlights={highlights}
        notes={notes}
        bookmarks={bookmarks}
        ocrPages={ocrPages}
      />

      <ThemePicker
        open={themeOpen}
        onClose={() => setThemeOpen(false)}
        anchorRect={themeButtonRef.current?.getBoundingClientRect() ?? null}
      />
    </div>
  );
}

function ShelfButton({
  active, icon, label, count, onClick,
}: { active: boolean; icon: ReactNode; label: string; count: number; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`shelf-button${active ? ' active' : ''}`} aria-current={active}>
      <span>{icon}</span>
      <strong>{label}</strong>
      <em>{count}</em>
    </button>
  );
}

function Metric({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <div className="metric-block">
      <div className="metric-icon">{icon}</div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-line">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
