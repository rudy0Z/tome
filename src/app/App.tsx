import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { LibraryScreen } from './components/LibraryScreen';
import { ReaderScreen } from './components/ReaderScreen';
import { ConflictBanner } from './components/ConflictBanner';
import { FirstRunScreen } from './components/FirstRunScreen';
import { ThemeProvider } from './theme/ThemeProvider';
import {
  loadInitialState, saveState, ConflictError, pollExternalEdit, reloadFromVault,
} from '../lib/persistence';
import { listBooks, saveBookmarksToVault, saveHighlightsToVault, saveNoteToVault, hasVaultConfig } from '../lib/vault';
import { upsertByBookAndPage } from '../lib/annotation-utils.mjs';
import type {
  AppState, Bookmark, Highlight, Note, OcrPage, ReaderViewMode, VaultBook,
} from './types';

type Screen = 'library' | 'reader';

type AppAction =
  | { type: 'ADD_HIGHLIGHT'; payload: Highlight }
  | { type: 'UPDATE_HIGHLIGHT'; payload: { id: string; patch: Partial<Highlight> } }
  | { type: 'DELETE_HIGHLIGHT'; payload: string }
  | { type: 'ADD_BOOKMARK'; payload: Bookmark }
  | { type: 'DELETE_BOOKMARK'; payload: string }
  | { type: 'SAVE_NOTE'; payload: Note }
  | { type: 'DELETE_NOTE'; payload: string }
  | { type: 'SAVE_OCR_PAGE'; payload: OcrPage }
  | {
      type: 'UPDATE_SESSION';
      payload: {
        bookId: string;
        page: number;
        totalPages?: number;
        scrollTop?: number;
        zoom?: number;
        viewMode?: ReaderViewMode;
      };
    }
  | { type: 'TICK_READING_TIME'; payload: { bookId: string; deltaMs: number } }
  | { type: 'PATCH_SESSION_META'; payload: { bookId: string; patch: Partial<import('./types').BookSession> } }
  | { type: 'LOAD_STATE'; payload: Partial<AppState> };

const EMPTY_STATE: AppState = {
  highlights: [],
  bookmarks: [],
  notes: [],
  ocrPages: [],
  sessions: {},
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'LOAD_STATE': {
      return {
        highlights: action.payload.highlights ?? state.highlights,
        bookmarks: action.payload.bookmarks ?? state.bookmarks,
        notes: action.payload.notes ?? state.notes,
        ocrPages: action.payload.ocrPages ?? state.ocrPages,
        sessions: { ...state.sessions, ...(action.payload.sessions ?? {}) },
      };
    }
    case 'ADD_HIGHLIGHT':
      return { ...state, highlights: [action.payload, ...state.highlights] };
    case 'UPDATE_HIGHLIGHT': {
      const idx = state.highlights.findIndex(h => h.id === action.payload.id);
      if (idx < 0) return state;
      const merged: Highlight = { ...state.highlights[idx], ...action.payload.patch };
      const next = [...state.highlights];
      next[idx] = merged;
      return { ...state, highlights: next };
    }
    case 'DELETE_HIGHLIGHT':
      return { ...state, highlights: state.highlights.filter(h => h.id !== action.payload) };
    case 'ADD_BOOKMARK': {
      const exists = state.bookmarks.some(b => b.bookId === action.payload.bookId && b.page === action.payload.page);
      if (exists) return state;
      return { ...state, bookmarks: [action.payload, ...state.bookmarks] };
    }
    case 'DELETE_BOOKMARK':
      return { ...state, bookmarks: state.bookmarks.filter(b => b.id !== action.payload) };
    case 'SAVE_NOTE': {
      const idx = state.notes.findIndex(
        n => n.bookId === action.payload.bookId && n.page === action.payload.page && n.type === action.payload.type,
      );
      if (idx >= 0) {
        const notes = [...state.notes];
        notes[idx] = action.payload;
        return { ...state, notes };
      }
      return { ...state, notes: [action.payload, ...state.notes] };
    }
    case 'DELETE_NOTE':
      return { ...state, notes: state.notes.filter(n => n.id !== action.payload) };
    case 'SAVE_OCR_PAGE':
      return { ...state, ocrPages: upsertByBookAndPage(state.ocrPages, action.payload) as OcrPage[] };
    case 'UPDATE_SESSION': {
      const { bookId, page, totalPages, scrollTop, zoom, viewMode } = action.payload;
      const prev = state.sessions[bookId] ?? { lastPage: page, totalPages: totalPages ?? 1, pagesVisited: [] };
      const pagesVisited = prev.pagesVisited.includes(page)
        ? prev.pagesVisited
        : [...prev.pagesVisited, page];
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [bookId]: {
            ...prev,
            lastPage: page,
            totalPages: totalPages ?? prev.totalPages,
            pagesVisited,
            scrollTop: scrollTop ?? prev.scrollTop,
            zoom: zoom ?? prev.zoom,
            viewMode: viewMode ?? prev.viewMode,
            lastOpenedAt: new Date().toISOString(),
          },
        },
      };
    }
    case 'TICK_READING_TIME': {
      const session = state.sessions[action.payload.bookId];
      if (!session) return state;
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [action.payload.bookId]: {
            ...session,
            totalReadingMs: (session.totalReadingMs ?? 0) + action.payload.deltaMs,
          },
        },
      };
    }
    case 'PATCH_SESSION_META': {
      const { bookId, patch } = action.payload;
      const prev = state.sessions[bookId] ?? { lastPage: 1, totalPages: 1, pagesVisited: [] };
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [bookId]: { ...prev, ...patch },
        },
      };
    }
    default:
      return state;
  }
}

function AppShell() {
  const [screen, setScreen] = useState<Screen>('library');
  const [selectedBook, setSelectedBook] = useState<{ id: string; title: string; jumpPage?: number } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [conflict, setConflict] = useState(false);
  const [vaultBooks, setVaultBooks] = useState<VaultBook[]>([]);
  const [state, dispatch] = useReducer(reducer, EMPTY_STATE);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let mounted = true;
    (async () => {
      const configured = await hasVaultConfig();
      if (!mounted) return;
      if (!configured) {
        setNeedsSetup(true);
        return;
      }
      setNeedsSetup(false);
      const initial = await loadInitialState();
      if (!mounted) return;
      dispatch({ type: 'LOAD_STATE', payload: initial });
      setHydrated(true);
      setVaultBooks(await listBooks());
    })();
    return () => { mounted = false; };
  }, []);

  // Persist on every state change (debounced via microtask coalescing)
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(async () => {
      try {
        await saveState(stateRef.current);
      } catch (error) {
        if (error instanceof ConflictError) setConflict(true);
        else console.error('[persistence] save failed', error);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [hydrated, state]);

  // Periodic external-edit detection while reading
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setInterval(async () => {
      const result = await pollExternalEdit();
      if (result.changed) setConflict(true);
    }, 8000);
    return () => window.clearInterval(id);
  }, [hydrated]);

  // Markdown sidecar emission for the active book — keeps Obsidian in sync
  useEffect(() => {
    if (!hydrated || !selectedBook) return;
    const handle = window.setTimeout(async () => {
      const book = stateRef.current;
      const id = selectedBook.id;
      const title = selectedBook.title;
      const bookHighlights = book.highlights.filter(h => h.bookId === id);
      const bookBookmarks = book.bookmarks.filter(b => b.bookId === id);
      await Promise.all([
        saveHighlightsToVault(id, title, bookHighlights),
        saveBookmarksToVault(title, bookBookmarks),
      ]);
    }, 1200);
    return () => window.clearTimeout(handle);
  }, [hydrated, selectedBook, state.highlights, state.bookmarks]);

  const handleBookClick = useCallback((bookId: string, title: string, jumpPage?: number) => {
    setSelectedBook({ id: bookId, title, jumpPage });
    setScreen('reader');
  }, []);

  const handleBack = useCallback(() => {
    setScreen('library');
    setSelectedBook(null);
    listBooks().then(setVaultBooks);
  }, []);

  const handleSaveNote = useCallback(async (note: Note) => {
    dispatch({ type: 'SAVE_NOTE', payload: note });
    const book = vaultBooks.find(b => b.relativePath === note.bookId);
    if (book) await saveNoteToVault(note, book.title);
    else if (selectedBook && selectedBook.id === note.bookId) await saveNoteToVault(note, selectedBook.title);
  }, [vaultBooks, selectedBook]);

  const handleReload = useCallback(async () => {
    const fresh = await reloadFromVault();
    if (fresh) {
      dispatch({ type: 'LOAD_STATE', payload: fresh });
      setConflict(false);
    }
  }, []);

  const handleOverwrite = useCallback(async () => {
    try {
      await saveState(stateRef.current, { force: true });
      setConflict(false);
    } catch (error) {
      console.error('[persistence] overwrite failed', error);
    }
  }, []);

  const handlePageChange = useCallback((
    bookId: string,
    page: number,
    totalPages?: number,
    scrollTop?: number,
    zoom?: number,
    viewMode?: ReaderViewMode,
  ) => {
    dispatch({ type: 'UPDATE_SESSION', payload: { bookId, page, totalPages, scrollTop, zoom, viewMode } });
  }, []);

  const handleReadingTick = useCallback((bookId: string, deltaMs: number) => {
    dispatch({ type: 'TICK_READING_TIME', payload: { bookId, deltaMs } });
  }, []);

  const handleSetupComplete = useCallback(async () => {
    setNeedsSetup(false);
    const initial = await loadInitialState();
    dispatch({ type: 'LOAD_STATE', payload: initial });
    setHydrated(true);
    setVaultBooks(await listBooks());
  }, []);

  if (needsSetup === null) {
    return <BootScreen />;
  }

  if (needsSetup) {
    return (
      <ThemeProvider>
        <FirstRunScreen onComplete={handleSetupComplete} />
      </ThemeProvider>
    );
  }

  if (!hydrated) {
    return <BootScreen />;
  }

  return (
    <>
      {screen === 'library' ? (
        <LibraryScreen
          onBookClick={handleBookClick}
          highlights={state.highlights}
          bookmarks={state.bookmarks}
          notes={state.notes}
          ocrPages={state.ocrPages}
          sessions={state.sessions}
        />
      ) : (
        <ReaderScreen
          bookId={selectedBook!.id}
          bookTitle={selectedBook!.title}
          initialPage={selectedBook?.jumpPage ?? state.sessions[selectedBook!.id]?.lastPage ?? 1}
          initialScrollTop={state.sessions[selectedBook!.id]?.scrollTop ?? 0}
          initialZoom={state.sessions[selectedBook!.id]?.zoom ?? 100}
          initialViewMode={state.sessions[selectedBook!.id]?.viewMode ?? 'continuous'}
          totalPages={state.sessions[selectedBook!.id]?.totalPages ?? 1}
          onBack={handleBack}
          highlights={state.highlights.filter(h => h.bookId === selectedBook!.id)}
          bookmarks={state.bookmarks.filter(b => b.bookId === selectedBook!.id)}
          notes={state.notes.filter(n => n.bookId === selectedBook!.id)}
          ocrPages={state.ocrPages.filter(o => o.bookId === selectedBook!.id)}
          books={vaultBooks}
          session={state.sessions[selectedBook!.id]}
          onAddHighlight={h => dispatch({ type: 'ADD_HIGHLIGHT', payload: h })}
          onUpdateHighlight={(id, patch) => dispatch({ type: 'UPDATE_HIGHLIGHT', payload: { id, patch } })}
          onDeleteHighlight={id => dispatch({ type: 'DELETE_HIGHLIGHT', payload: id })}
          onAddBookmark={b => dispatch({ type: 'ADD_BOOKMARK', payload: b })}
          onDeleteBookmark={id => dispatch({ type: 'DELETE_BOOKMARK', payload: id })}
          onSaveNote={handleSaveNote}
          onDeleteNote={id => dispatch({ type: 'DELETE_NOTE', payload: id })}
          onSaveOcrPage={ocr => dispatch({ type: 'SAVE_OCR_PAGE', payload: ocr })}
          onPatchSessionMeta={(id, patch) => dispatch({ type: 'PATCH_SESSION_META', payload: { bookId: id, patch } })}
          onPageChange={handlePageChange}
          onReadingTick={handleReadingTick}
        />
      )}

      <ConflictBanner
        open={conflict}
        onReload={handleReload}
        onOverwrite={handleOverwrite}
        onDismiss={() => setConflict(false)}
      />
    </>
  );
}

function BootScreen() {
  return (
    <div className="h-full grid place-items-center text-muted-foreground">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl glass" style={{ display: 'grid', placeItems: 'center' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>L</span>
        </div>
        <div className="mono-label">Loading vault…</div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <div className="size-full">
        <AppShell />
      </div>
    </ThemeProvider>
  );
}
