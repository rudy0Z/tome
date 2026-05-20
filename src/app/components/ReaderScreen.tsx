import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Document, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Check, ChevronLeft, Copy, FileText, Highlighter, Maximize2, Search, X } from 'lucide-react';

import { NotesDrawer } from './NotesDrawer';
import { HighlightsDrawer } from './HighlightsDrawer';
import { BookmarksDrawer } from './BookmarksDrawer';
import { SelectionToolbar } from './SelectionToolbar';
import { PDFPage } from './PDFPage';
import { ReaderToolbar } from './ReaderToolbar';
import { ReaderSearchOverlay } from './ReaderSearchOverlay';
import { VirtualPdfList } from './VirtualPdfList';
import { NotebookLmExportDialog } from './NotebookLmExportDialog';
import { BookOcrDialog } from './BookOcrDialog';
import { ScanBanner } from './ScanBanner';
import type { RegionHighlightOption, RegionMode } from './ReaderToolbar';

import { useReaderZoom } from '../hooks/useReaderZoom';
import { useReaderScroll } from '../hooks/useReaderScroll';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useReadingTime } from '../hooks/useReadingTime';
import { useBookOcrJob } from '../hooks/useBookOcrJob';

import { getPdfFileSource, saveOcrExtractToVault, type PdfFileSource } from '../../lib/vault';
import { clampPage, getLoadedPdfState } from '../../lib/pdf-utils.mjs';
import {
  createHighlightAnnotation, createOcrPage, toNotebookLmMarkdown,
} from '../../lib/annotation-utils.mjs';
import { getCachedOcrPage, planBookOcrPages, runTesseractOcr } from '../../lib/ocr-utils.mjs';
import { classifyDocument, planScanSampleSize, shouldOfferAutoOcr } from '../../lib/scan-detect.mjs';
import type { DocumentClassification } from '../../lib/scan-detect.mjs';

import type {
  Bookmark, BookSession, Highlight, Note, OcrPage, PageRect, ReaderViewMode, VaultBook,
} from '../types';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const PAGE_W = 595;
const PAGE_H = 842;
const TOP_CLEARANCE = 88;

const HIGHLIGHT_COLORS: RegionHighlightOption[] = [
  { name: 'Important', color: 'var(--highlight-yellow)', dot: '#D7B93B', category: 'important' },
  { name: 'Formula',   color: 'var(--highlight-blue)',   dot: '#5FA8BF', category: 'formulas' },
  { name: 'Doubt',     color: 'var(--highlight-pink)',   dot: '#D7789A', category: 'doubts' },
  { name: 'Example',   color: 'var(--highlight-green)',  dot: '#8FBF5D', category: 'examples' },
  { name: 'Design Ref',color: 'var(--highlight-purple)', dot: '#9A88C7', category: 'ceed' },
  { name: 'Mistake',   color: 'var(--highlight-red)',    dot: '#C85C53', category: 'mistakes' },
];

interface Props {
  bookId: string;
  bookTitle: string;
  initialPage: number;
  initialScrollTop: number;
  initialZoom: number;
  initialViewMode: ReaderViewMode;
  totalPages: number;
  onBack: () => void;
  highlights: Highlight[];
  bookmarks: Bookmark[];
  notes: Note[];
  ocrPages: OcrPage[];
  books: VaultBook[];
  /** Cached session metadata for this book (used for ocrJobAt and lang). */
  session?: BookSession;
  onAddHighlight: (h: Highlight) => void;
  onUpdateHighlight: (id: string, patch: Partial<Highlight>) => void;
  onDeleteHighlight: (id: string) => void;
  onAddBookmark: (b: Bookmark) => void;
  onDeleteBookmark: (id: string) => void;
  onSaveNote: (n: Note) => void;
  onDeleteNote: (id: string) => void;
  onSaveOcrPage: (ocr: OcrPage) => void;
  onPatchSessionMeta: (bookId: string, patch: Partial<BookSession>) => void;
  onPageChange: (
    bookId: string,
    page: number,
    totalPages?: number,
    scrollTop?: number,
    zoom?: number,
    viewMode?: ReaderViewMode,
  ) => void;
  onReadingTick: (bookId: string, deltaMs: number) => void;
}

const DRAWER_TRANSITION = { type: 'spring' as const, stiffness: 320, damping: 32 };

export function ReaderScreen(props: Props) {
  const {
    bookId, bookTitle, initialPage, initialScrollTop, initialZoom, initialViewMode, totalPages,
    onBack, highlights, bookmarks, notes, ocrPages, books, session,
    onAddHighlight, onUpdateHighlight, onDeleteHighlight, onAddBookmark, onDeleteBookmark,
    onSaveNote, onDeleteNote, onSaveOcrPage, onPatchSessionMeta, onPageChange, onReadingTick,
  } = props;

  const [viewMode, setViewMode] = useState<ReaderViewMode>(initialViewMode);
  const [openDrawer, setOpenDrawer] = useState<'notes' | 'highlights' | 'bookmarks' | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSelection, setShowSelection] = useState(false);
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState('');
  const [selectionRects, setSelectionRects] = useState<PageRect[]>([]);
  const [selectionPage, setSelectionPage] = useState(initialPage);
  const [pendingSelectedText, setPendingSelectedText] = useState('');
  const [pendingOcrText, setPendingOcrText] = useState('');
  const [regionMode, setRegionMode] = useState<RegionMode>('off');
  const [regionHighlightColor, setRegionHighlightColor] = useState<RegionHighlightOption>(HIGHLIGHT_COLORS[0]);
  const [isOcrRunning, setIsOcrRunning] = useState(false);
  const [pdfFile, setPdfFile] = useState<PdfFileSource | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(totalPages);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [showContextColors, setShowContextColors] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showNotebookLm, setShowNotebookLm] = useState(false);
  const [direction, setDirection] = useState(0);
  const [pageTextLengths, setPageTextLengths] = useState<number[]>([]);
  const [classification, setClassification] = useState<DocumentClassification>('unknown');
  const [scanBannerDismissed, setScanBannerDismissed] = useState(false);
  const [showOcrJob, setShowOcrJob] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const readingAreaRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef(new Map<number, HTMLDivElement>());

  const registerPageRef = useCallback((page: number, el: HTMLDivElement | null) => {
    if (el) pageRefs.current.set(page, el);
    else pageRefs.current.delete(page);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const { zoom, setZoom, step: zoomStep, fitWidth, reset: resetZoom } = useReaderZoom({
    initialZoom,
    containerRef: readingAreaRef,
    onZoomChange: nextZoom => onPageChange(bookId, currentPage, numPages, readingAreaRef.current?.scrollTop, nextZoom, viewMode),
  });

  const { currentPage, setCurrentPage, scrollToPage, handleScroll } = useReaderScroll({
    containerRef: readingAreaRef,
    pageRefs,
    initialPage,
    initialScrollTop,
    totalPages: numPages,
    onPageChange: page => onPageChange(bookId, page, numPages, readingAreaRef.current?.scrollTop, zoom, viewMode),
    onScrollChange: scrollTop => onPageChange(bookId, currentPage, numPages, scrollTop, zoom, viewMode),
    topPadding: TOP_CLEARANCE,
    enabled: viewMode === 'continuous' && !!pdfFile,
  });

  useReadingTime({
    enabled: !!pdfFile,
    onTick: delta => onReadingTick(bookId, delta),
  });

  const ocrJob = useBookOcrJob({
    onPage: ocr => onSaveOcrPage(ocr),
    onComplete: ({ pages, lang }) => {
      onPatchSessionMeta(bookId, {
        ocrJobAt: new Date().toISOString(),
        ocrLang: lang,
      });
      setScanBannerDismissed(true);
      if (pages > 0) showToast(`OCR finished — ${pages} pages indexed.`);
    },
  });

  useEffect(() => {
    let cancelled = false;
    setPdfFile(null);
    setPdfDoc(null);
    setPdfError(null);
    setPageTextLengths([]);
    setClassification('unknown');
    setScanBannerDismissed(false);
    getPdfFileSource(bookId).then(source => {
      if (cancelled) return;
      if (source) setPdfFile(source);
      else setPdfError('This PDF could not be opened.');
    });
    return () => { cancelled = true; };
  }, [bookId]);

  // Sample first few pages once loaded to classify the document
  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    const sampleSize = planScanSampleSize(pdfDoc.numPages);
    if (sampleSize === 0) return;
    (async () => {
      const samples: string[] = [];
      const lengths = new Array(pdfDoc.numPages).fill(0);
      for (let i = 1; i <= sampleSize; i++) {
        if (cancelled) return;
        try {
          const page = await pdfDoc.getPage(i);
          const content = await page.getTextContent();
          const text = (content.items as Array<{ str?: string }>).map(item => item.str ?? '').join(' ');
          samples.push(text);
          lengths[i - 1] = text.length;
          page.cleanup();
        } catch {
          samples.push('');
        }
      }
      if (cancelled) return;
      const verdict = classifyDocument(samples) as DocumentClassification;
      setClassification(verdict);
      setPageTextLengths(prev => {
        if (prev.length === pdfDoc.numPages) return prev;
        const merged = prev.length === pdfDoc.numPages ? [...prev] : new Array(pdfDoc.numPages).fill(0);
        for (let i = 0; i < lengths.length; i++) if (lengths[i] > merged[i]) merged[i] = lengths[i];
        return merged;
      });
      onPatchSessionMeta(bookId, { documentClass: verdict });
    })();
    return () => { cancelled = true; };
  }, [bookId, onPatchSessionMeta, pdfDoc]);

  const switchViewMode = useCallback((mode: ReaderViewMode) => {
    if (mode === viewMode) return;
    const page = currentPage;
    setViewMode(mode);
    requestAnimationFrame(() => {
      setCurrentPage(page);
      if (mode === 'continuous') scrollToPage(page, false);
    });
  }, [currentPage, scrollToPage, setCurrentPage, viewMode]);

  const changePage = useCallback((next: number) => {
    const clamped = clampPage(next, numPages);
    setShowSelection(false);
    setContextMenu(null);
    window.getSelection()?.removeAllRanges();
    setDirection(clamped > currentPage ? 1 : -1);
    setCurrentPage(clamped);
    if (viewMode === 'continuous') scrollToPage(clamped);
  }, [currentPage, numPages, scrollToPage, setCurrentPage, viewMode]);

  useKeyboardShortcuts(useMemo(() => [
    { key: 'arrowleft',  handler: () => changePage(currentPage - 1) },
    { key: 'arrowright', handler: () => changePage(currentPage + (viewMode === 'book' ? 2 : 1)) },
    { key: 'home', handler: () => changePage(1) },
    { key: 'end',  handler: () => changePage(numPages) },
    { key: 'pageup',   handler: () => changePage(currentPage - (viewMode === 'book' ? 2 : 1)) },
    { key: 'pagedown', handler: () => changePage(currentPage + (viewMode === 'book' ? 2 : 1)) },
    { key: 'b', handler: () => addBookmark(), allowInInput: false },
    { key: 'f', ctrl: true, handler: () => { setShowSearch(true); }, allowInInput: true },
    { key: 'f', meta: true, handler: () => { setShowSearch(true); }, allowInInput: true },
    { key: '=', ctrl: true, handler: () => zoomStep(1) },
    { key: '+', ctrl: true, handler: () => zoomStep(1) },
    { key: '-', ctrl: true, handler: () => zoomStep(-1) },
    { key: '0', ctrl: true, handler: () => resetZoom() },
    { key: '=', meta: true, handler: () => zoomStep(1) },
    { key: '+', meta: true, handler: () => zoomStep(1) },
    { key: '-', meta: true, handler: () => zoomStep(-1) },
    { key: '0', meta: true, handler: () => resetZoom() },
    { key: 'escape', allowInInput: true, handler: () => {
      if (regionMode !== 'off') setRegionMode('off');
      else if (contextMenu) setContextMenu(null);
      else if (showSelection) setShowSelection(false);
      else if (showSearch) setShowSearch(false);
      else if (openDrawer) setOpenDrawer(null);
    } },
  ], [changePage, contextMenu, currentPage, numPages, openDrawer, regionMode, resetZoom, showSearch, showSelection, viewMode, zoomStep]));

  const captureSelection = useCallback((useMousePosition?: { x: number; y: number }) => {
    if (regionMode !== 'off') return false;
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? '';
    if (!text || !sel?.rangeCount) return false;
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const containerRect = readingAreaRef.current?.getBoundingClientRect();
    if (!containerRect) return false;
    const pageRects = collectSelectionPageRects(range);
    if (!pageRects.length) return false;
    const page = pageRects[0].page;
    setSelectedText(text);
    setPendingSelectedText(text);
    setSelectionPage(page);
    setSelectionRects(pageRects.filter(r => r.page === page).map(r => r.rect));
    setSelectionPosition({
      x: useMousePosition ? useMousePosition.x - containerRect.left : rect.left - containerRect.left + rect.width / 2,
      y: useMousePosition ? useMousePosition.y - containerRect.top : rect.top - containerRect.top,
    });
    return true;
  }, [regionMode]);

  const onMouseUp = useCallback(() => {
    if (captureSelection()) setShowSelection(true);
  }, [captureSelection]);

  const onContextMenu = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!captureSelection({ x: event.clientX, y: event.clientY })) return;
    event.preventDefault();
    setShowSelection(false);
    setShowContextColors(false);
    setContextMenu({ x: event.clientX, y: event.clientY });
  }, [captureSelection]);

  const closeSelection = () => {
    setShowSelection(false);
    setContextMenu(null);
    setShowContextColors(false);
    setSelectedText('');
    setSelectionRects([]);
    window.getSelection()?.removeAllRanges();
  };

  const handleHighlight = (color: string, colorName: string) => {
    if (!selectedText) return;
    const meta = HIGHLIGHT_COLORS.find(h => h.name === colorName);
    onAddHighlight(createHighlightAnnotation({
      bookId,
      page: selectionPage,
      text: selectedText,
      color,
      colorName,
      category: meta?.category ?? 'important',
      rects: selectionRects,
      source: 'text',
    }) as Highlight);
    closeSelection();
  };

  const handleNote = () => {
    setShowSelection(false);
    setContextMenu(null);
    window.getSelection()?.removeAllRanges();
    setOpenDrawer('notes');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 800);
    } finally {
      setContextMenu(null);
    }
  };

  const handleSearchSelection = () => {
    setSearchQuery(selectedText);
    setShowSearch(true);
    setContextMenu(null);
  };

  const handleOcrSelection = () => {
    setContextMenu(null);
    const rect: PageRect | null = selectionRects[0] ?? null;
    runOcr(selectionPage, rect);
  };

  const runOcr = async (page: number = currentPage, rect: PageRect | null = null) => {
    const cached = getCachedOcrPage({ ocrPages }, bookId, page, rect);
    if (cached) {
      setPendingOcrText(cached.text);
      setOpenDrawer('notes');
      return;
    }
    const image = capturePageImage(page, rect);
    if (!image) {
      setPdfError('This page is not ready for OCR yet. Wait for it to render and try again.');
      return;
    }
    setIsOcrRunning(true);
    try {
      const lang = session?.ocrLang ?? 'eng';
      const ocr = await runTesseractOcr({ image, bookId, page, rect, lang }) as OcrPage;
      onSaveOcrPage(ocr);
      setPendingOcrText(ocr.text);
      setOpenDrawer('notes');
      await saveOcrExtractToVault(
        bookTitle,
        page,
        toNotebookLmMarkdown({ bookTitle, page, ocrText: ocr.text }),
      );
    } catch (error) {
      console.error('OCR failed:', error);
      setPdfError('OCR failed for this page.');
    } finally {
      setIsOcrRunning(false);
      setRegionMode('off');
    }
  };

  const handleRegionHighlight = useCallback(async (page: number, rect: PageRect) => {
    const color = regionHighlightColor;
    const stub = createHighlightAnnotation({
      bookId,
      page,
      text: '[Recognising text…]',
      color: color.color,
      colorName: color.name,
      category: color.category,
      rects: [rect],
      source: 'region',
    }) as Highlight;
    const pendingHighlight: Highlight = { ...stub, pendingOcr: true };
    onAddHighlight(pendingHighlight);
    setRegionMode('off');
    showToast('Region highlighted — recognising text…');

    const image = capturePageImage(page, rect);
    if (!image) {
      onUpdateHighlight(stub.id, { pendingOcr: false, text: '[Region — text recognition unavailable]' });
      return;
    }
    try {
      const lang = session?.ocrLang ?? 'eng';
      const ocr = await runTesseractOcr({ image, bookId, page, rect, lang }) as OcrPage;
      onSaveOcrPage(ocr);
      const text = ocr.text.replace(/\s+/g, ' ').trim();
      onUpdateHighlight(stub.id, {
        pendingOcr: false,
        text: text || '[Region — no text detected]',
        ocrConfidence: ocr.confidence,
      });
    } catch (error) {
      console.error('Region OCR failed:', error);
      onUpdateHighlight(stub.id, { pendingOcr: false, text: '[Region OCR failed]' });
    }
  }, [bookId, onAddHighlight, onSaveOcrPage, onUpdateHighlight, regionHighlightColor, session?.ocrLang, showToast]);

  const handleRegionSelected = useCallback((page: number, rect: PageRect) => {
    if (regionMode === 'highlight') {
      handleRegionHighlight(page, rect);
    } else if (regionMode === 'ocr') {
      runOcr(page, rect);
    }
  }, [handleRegionHighlight, regionMode]);

  const capturePageImage = (page: number, rect: PageRect | null) => {
    const pageEl = pageRefs.current.get(page);
    const canvas = pageEl?.querySelector('canvas');
    if (!canvas) return null;
    if (!rect) return canvas.toDataURL('image/png');
    const crop = document.createElement('canvas');
    crop.width = Math.max(1, Math.round(canvas.width * rect.width));
    crop.height = Math.max(1, Math.round(canvas.height * rect.height));
    const ctx = crop.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(
      canvas,
      canvas.width * rect.x, canvas.height * rect.y,
      canvas.width * rect.width, canvas.height * rect.height,
      0, 0, crop.width, crop.height,
    );
    return crop.toDataURL('image/png');
  };

  const addBookmark = useCallback(() => {
    onAddBookmark({
      id: `bm_${Date.now()}`,
      bookId, page: currentPage,
      label: `Page ${currentPage}`,
      category: 'Important',
      date: new Date().toLocaleDateString(),
    } as Bookmark);
  }, [bookId, currentPage, onAddBookmark]);

  const renderPage = useCallback((pageNum: number) => (
    <div className="reader-page-frame" style={{ width: PAGE_W * (zoom / 100), height: PAGE_H * (zoom / 100) }}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: 'top left', transform: `scale(${zoom / 100})` }}>
        <PDFPage
          pageNumber={pageNum}
          highlights={highlights.filter(h => h.page === pageNum)}
          isStatic={true}
          isRegionMode={regionMode !== 'off'}
          onRegionSelected={handleRegionSelected}
        />
      </div>
    </div>
  ), [highlights, regionMode, handleRegionSelected, zoom]);

  // Plan how many pages still need OCR — used by the dialog and the auto-banner
  const ocrPlan = useMemo(
    () => planBookOcrPages({
      totalPages: numPages,
      pageTextLengths,
      existingOcrPages: ocrPages,
    }),
    [numPages, ocrPages, pageTextLengths],
  );

  const fullPageOcrCount = useMemo(
    () => ocrPages.filter(item => !item.rect).length,
    [ocrPages],
  );

  const showScanBanner = useMemo(() => {
    if (scanBannerDismissed) return false;
    if (ocrJob.state.status === 'running' || ocrJob.state.status === 'preparing') return false;
    return shouldOfferAutoOcr({
      classification,
      ocrPageCount: fullPageOcrCount,
      totalPages: numPages,
      jobAlreadyRun: !!session?.ocrJobAt,
    });
  }, [classification, fullPageOcrCount, numPages, ocrJob.state.status, scanBannerDismissed, session?.ocrJobAt]);

  const isPageBookmarked = bookmarks.some(b => b.page === currentPage);
  const pageHighlightCount = highlights.filter(h => h.page === currentPage).length;
  const progress = Math.round((currentPage / Math.max(1, numPages)) * 100);

  return (
    <div className="reader-shell">
      <div className="reader-progress">
        <div style={{ width: `${progress}%` }} />
      </div>

      <div className="reader-toolbar-wrap">
        <ReaderToolbar
          bookTitle={bookTitle}
          currentPage={currentPage}
          totalPages={numPages}
          zoom={zoom}
          viewMode={viewMode}
          isPageBookmarked={isPageBookmarked}
          pageHighlightCount={pageHighlightCount}
          highlights={highlights}
          bookmarks={bookmarks}
          notes={notes}
          openDrawer={openDrawer}
          showSearch={showSearch}
          searchQuery={searchQuery}
          isOcrRunning={isOcrRunning}
          regionMode={regionMode}
          regionHighlightColor={regionHighlightColor}
          regionHighlightOptions={HIGHLIGHT_COLORS}
          onBack={onBack}
          onPageInput={page => changePage(page)}
          onPrev={() => changePage(currentPage - 1)}
          onNext={() => changePage(currentPage + (viewMode === 'book' ? 2 : 1))}
          onZoomIn={() => zoomStep(1)}
          onZoomOut={() => zoomStep(-1)}
          onZoomSelect={value => setZoom(value)}
          onFitWidth={() => fitWidth(PAGE_W)}
          onActualSize={() => resetZoom()}
          onToggleSearch={() => setShowSearch(v => !v)}
          onSearchChange={setSearchQuery}
          onSwitchView={switchViewMode}
          onToggleDrawer={key => setOpenDrawer(prev => (prev === key ? null : key))}
          onOcrPage={() => runOcr()}
          onSetRegionMode={setRegionMode}
          onSetRegionColor={setRegionHighlightColor}
          onAddBookmark={addBookmark}
          onExportNotebookLm={() => setShowNotebookLm(true)}
          onOcrWholeBook={() => setShowOcrJob(true)}
        />
      </div>

      <ScanBanner
        open={showScanBanner}
        classification={classification}
        onRunOcr={() => setShowOcrJob(true)}
        onDismiss={() => setScanBannerDismissed(true)}
      />

      <ReaderSearchOverlay
        open={showSearch}
        pdf={pdfDoc}
        onClose={() => setShowSearch(false)}
        onJump={page => { changePage(page); }}
        initialQuery={searchQuery}
        ocrPages={ocrPages}
        onPageTextLengths={lengths => setPageTextLengths(lengths)}
      />

      <div
        ref={readingAreaRef}
        className="reader-canvas reading-canvas"
        onMouseUp={onMouseUp}
        onContextMenu={onContextMenu}
        onScroll={handleScroll}
        onClick={() => {
          setContextMenu(null);
          if (!window.getSelection()?.toString().trim()) setShowSelection(false);
        }}
        role="document"
        aria-label={`PDF reader for ${bookTitle}`}
      >
        {!pdfFile ? (
          <div className="h-full grid place-items-center mono-label text-muted-foreground">
            {pdfError ?? 'Opening PDF…'}
          </div>
        ) : (
          <Document
            file={pdfFile}
            onLoadSuccess={pdf => {
              const loaded = getLoadedPdfState({ currentPage, requestedScrollEndPage: currentPage, actualPages: pdf.numPages });
              setNumPages(loaded.totalPages);
              setCurrentPage(loaded.currentPage);
              setPdfDoc(pdf);
              setPdfError(null);
            }}
            onLoadError={err => {
              console.error(err);
              setPdfError('This PDF could not be loaded.');
            }}
            loading={<div className="h-full grid place-items-center mono-label text-muted-foreground">Loading PDF…</div>}
            error={<div className="h-full grid place-items-center mono-label text-destructive">{pdfError ?? 'This PDF could not be loaded.'}</div>}
          >
            {viewMode === 'continuous' ? (
              <VirtualPdfList
                totalPages={numPages}
                pageWidth={PAGE_W}
                pageHeight={PAGE_H}
                zoom={zoom}
                gap={28}
                overscan={2}
                containerRef={readingAreaRef}
                registerPageRef={registerPageRef}
                renderPage={renderPage}
              />
            ) : (
              <BookSpread
                currentPage={currentPage}
                numPages={numPages}
                direction={direction}
                zoom={zoom}
                renderPage={renderPage}
              />
            )}
          </Document>
        )}

        {showSelection && (
          <SelectionToolbar
            position={selectionPosition}
            selectedText={selectedText}
            onHighlight={handleHighlight}
            onNote={handleNote}
            onClose={closeSelection}
          />
        )}
      </div>

      {contextMenu && (
        <SelectionContextMenu
          position={contextMenu}
          showColors={showContextColors}
          copied={copied}
          onShowColors={() => setShowContextColors(true)}
          onBack={() => setShowContextColors(false)}
          onHighlight={handleHighlight}
          onNote={handleNote}
          onCopy={handleCopy}
          onSearch={handleSearchSelection}
          onOcr={handleOcrSelection}
          onClose={() => setContextMenu(null)}
        />
      )}

      <AnimatePresence>
        {openDrawer === 'notes' && (
          <motion.div key="notes" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={DRAWER_TRANSITION} className="flex shrink-0 glass-drawer">
            <NotesDrawer
              onClose={() => setOpenDrawer(null)}
              bookId={bookId} bookTitle={bookTitle} currentPage={currentPage}
              selectedText={pendingSelectedText} ocrText={pendingOcrText}
              notes={notes} onSave={onSaveNote} onDelete={onDeleteNote}
            />
          </motion.div>
        )}
        {openDrawer === 'highlights' && (
          <motion.div key="highlights" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={DRAWER_TRANSITION} className="flex shrink-0 glass-drawer">
            <HighlightsDrawer
              onClose={() => setOpenDrawer(null)}
              highlights={highlights} onDelete={onDeleteHighlight} onNavigate={p => changePage(p)}
            />
          </motion.div>
        )}
        {openDrawer === 'bookmarks' && (
          <motion.div key="bookmarks" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={DRAWER_TRANSITION} className="flex shrink-0 glass-drawer">
            <BookmarksDrawer
              onClose={() => setOpenDrawer(null)}
              bookmarks={bookmarks} currentPage={currentPage}
              onDelete={onDeleteBookmark} onNavigate={p => changePage(p)} onAddBookmark={addBookmark}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <NotebookLmExportDialog
        open={showNotebookLm}
        onClose={() => setShowNotebookLm(false)}
        books={books}
        highlights={highlights}
        notes={notes}
        bookmarks={bookmarks}
        ocrPages={ocrPages}
        initialBookId={bookId}
      />

      <BookOcrDialog
        open={showOcrJob}
        bookTitle={bookTitle}
        totalPages={numPages}
        pagesAlreadyDone={fullPageOcrCount}
        pagesPlanned={ocrPlan.length}
        status={ocrJob.state.status}
        completed={ocrJob.state.completed}
        total={ocrJob.state.total}
        currentPage={ocrJob.state.currentPage}
        averageConfidence={ocrJob.state.averageConfidence}
        errorMessage={ocrJob.state.error}
        onClose={() => {
          if (ocrJob.state.status === 'running' || ocrJob.state.status === 'preparing') return;
          setShowOcrJob(false);
          ocrJob.reset();
        }}
        onCancel={ocrJob.cancel}
        onStart={async lang => {
          if (!pdfDoc) return;
          await ocrJob.start({
            pdf: pdfDoc,
            bookId,
            totalPages: numPages,
            pageTextLengths,
            existingOcrPages: ocrPages,
            lang,
          });
        }}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] glass-strong rounded-xl px-4 py-2.5 mono-label" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function BookSpread({
  currentPage, numPages, direction, zoom, renderPage,
}: {
  currentPage: number;
  numPages: number;
  direction: number;
  zoom: number;
  renderPage: (page: number) => React.ReactNode;
}) {
  return (
    <div className="grid place-items-center min-h-full" style={{ paddingTop: 16 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`book-${currentPage}-${zoom}`}
          initial={{ opacity: 0, x: direction >= 0 ? 36 : -36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction >= 0 ? -36 : 36 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          className="reader-book-spread"
          style={{ gap: 18 }}
        >
          {renderPage(currentPage)}
          {currentPage < numPages && renderPage(currentPage + 1)}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SelectionContextMenu(props: {
  position: { x: number; y: number };
  showColors: boolean;
  copied: boolean;
  onShowColors: () => void;
  onBack: () => void;
  onHighlight: (color: string, colorName: string) => void;
  onNote: () => void;
  onCopy: () => void;
  onSearch: () => void;
  onOcr: () => void;
  onClose: () => void;
}) {
  const { position, showColors, copied } = props;
  const left = Math.min(window.innerWidth - 240, position.x);
  const top = Math.min(window.innerHeight - 340, position.y);
  return (
    <div className="glass-menu" style={{ left, top }} onMouseDown={event => event.preventDefault()} role="menu">
      {!showColors ? (
        <>
          <button onClick={props.onShowColors}><Highlighter className="w-4 h-4" /> Highlight</button>
          <button onClick={props.onNote}><FileText className="w-4 h-4" /> Add note</button>
          <button onClick={props.onCopy}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy'}</button>
          <hr />
          <button onClick={props.onSearch}><Search className="w-4 h-4" /> Search in document</button>
          <button onClick={props.onOcr}><Maximize2 className="w-4 h-4" /> OCR selected area</button>
          <hr />
          <button onClick={props.onClose}><X className="w-4 h-4" /> Close</button>
        </>
      ) : (
        <>
          <button onClick={props.onBack}><ChevronLeft className="w-4 h-4" /> Back</button>
          {HIGHLIGHT_COLORS.map(item => (
            <button key={item.name} onClick={() => props.onHighlight(item.color, item.name)}>
              <span className="inline-block w-3.5 h-3.5 rounded" style={{ background: item.dot }} />
              {item.name}
            </button>
          ))}
        </>
      )}
    </div>
  );
}

function collectSelectionPageRects(range: Range): Array<{ page: number; rect: PageRect }> {
  const rects: Array<{ page: number; rect: PageRect }> = [];
  for (const clientRect of Array.from(range.getClientRects())) {
    if (clientRect.width < 2 || clientRect.height < 2) continue;
    const cx = clientRect.left + clientRect.width / 2;
    const cy = clientRect.top + clientRect.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    const pageEl = hit?.closest('.pdf-page-surface') as HTMLElement | null;
    if (!pageEl) continue;
    const pageBounds = pageEl.getBoundingClientRect();
    const page = Number(pageEl.dataset.pdfPageSurface);
    if (!Number.isFinite(page) || pageBounds.width <= 0 || pageBounds.height <= 0) continue;
    rects.push({
      page,
      rect: {
        x: (clientRect.left - pageBounds.left) / pageBounds.width,
        y: (clientRect.top - pageBounds.top) / pageBounds.height,
        width: clientRect.width / pageBounds.width,
        height: clientRect.height / pageBounds.height,
      },
    });
  }
  return rects;
}
