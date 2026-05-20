import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, Search, BookOpen, FileText, Highlighter, Bookmark,
  ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Layers,
  Maximize2, Minimize2, Sparkles, Palette, ScanLine, Square,
} from 'lucide-react';
import type { ReaderViewMode, Highlight, Bookmark as BookmarkType, Note } from '../types';
import { GlassPanel } from './GlassPanel';
import { ThemePicker } from './ThemePicker';
import { useTheme } from '../theme/ThemeProvider';

type DrawerKey = 'notes' | 'highlights' | 'bookmarks' | null;

export type RegionMode = 'off' | 'ocr' | 'highlight';

export interface RegionHighlightOption {
  name: string;
  color: string;
  dot: string;
  category: string;
}

interface Props {
  bookTitle: string;
  currentPage: number;
  totalPages: number;
  zoom: number;
  viewMode: ReaderViewMode;
  isPageBookmarked: boolean;
  pageHighlightCount: number;
  highlights: Highlight[];
  bookmarks: BookmarkType[];
  notes: Note[];
  openDrawer: DrawerKey;
  showSearch: boolean;
  searchQuery: string;
  isOcrRunning: boolean;
  regionMode: RegionMode;
  regionHighlightColor: RegionHighlightOption;
  regionHighlightOptions: RegionHighlightOption[];

  onBack: () => void;
  onPageInput: (page: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomSelect: (zoom: number) => void;
  onFitWidth: () => void;
  onActualSize: () => void;
  onToggleSearch: () => void;
  onSearchChange: (query: string) => void;
  onSwitchView: (mode: ReaderViewMode) => void;
  onToggleDrawer: (key: NonNullable<DrawerKey>) => void;
  onOcrPage: () => void;
  onSetRegionMode: (mode: RegionMode) => void;
  onSetRegionColor: (option: RegionHighlightOption) => void;
  onAddBookmark: () => void;
  onExportNotebookLm: () => void;
  onOcrWholeBook: () => void;
}

const ZOOM_PRESETS = [50, 75, 90, 100, 110, 125, 150, 175, 200, 250, 300];

export function ReaderToolbar(props: Props) {
  const themeButtonRef = useRef<HTMLButtonElement>(null);
  const regionButtonRef = useRef<HTMLButtonElement>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const [colorPopoverOpen, setColorPopoverOpen] = useState(false);
  const { isDark } = useTheme();

  useEffect(() => {
    if (props.regionMode !== 'highlight') setColorPopoverOpen(false);
  }, [props.regionMode]);

  const drawerCounts = {
    notes: props.notes.length,
    highlights: props.highlights.length,
    bookmarks: props.bookmarks.length,
  };

  return (
    <>
      <GlassPanel className="reader-toolbar">
        <div className="reader-meta">
          <button onClick={props.onBack} className="reader-icon-button" title="Back to library" aria-label="Back to library">
            <ArrowLeft className="w-4 h-4" strokeWidth={2.5} />
          </button>
          <div className="min-w-0">
            <div className="reader-meta-title" title={props.bookTitle}>{props.bookTitle}</div>
            <div className="reader-meta-sub">
              <span>P{props.currentPage} / {props.totalPages}</span>
              <span aria-hidden>·</span>
              <span>{Math.round((props.currentPage / Math.max(1, props.totalPages)) * 100)}%</span>
              {props.pageHighlightCount > 0 && (
                <>
                  <span aria-hidden>·</span>
                  <span style={{ color: 'var(--accent)' }}>{props.pageHighlightCount} hl</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="reader-actions">
          {props.showSearch && (
            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl" style={{ border: '1px solid var(--glass-border)', background: 'rgba(var(--glass-tint), 0.6)' }}>
              <Search className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                value={props.searchQuery}
                onChange={event => props.onSearchChange(event.target.value)}
                placeholder="Search this PDF"
                className="bg-transparent border-0 outline-0 text-sm w-44"
                aria-label="Search inside this PDF"
              />
            </label>
          )}

          <div className="reader-control-group" role="group" aria-label="Page navigation">
            <button onClick={props.onPrev} disabled={props.currentPage === 1} className="reader-icon-button" title="Previous page" aria-label="Previous page">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="number"
              min={1}
              max={props.totalPages}
              value={props.currentPage}
              onChange={event => props.onPageInput(parseInt(event.target.value) || 1)}
              className="reader-page-input"
              aria-label="Current page"
            />
            <button onClick={props.onNext} disabled={props.currentPage >= props.totalPages} className="reader-icon-button" title="Next page" aria-label="Next page">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="reader-control-group" role="group" aria-label="Zoom">
            <button onClick={props.onZoomOut} className="reader-icon-button" title="Zoom out" aria-label="Zoom out">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <select
              value={props.zoom}
              onChange={event => props.onZoomSelect(parseInt(event.target.value))}
              className="reader-zoom-select"
              aria-label="Zoom level"
            >
              {ZOOM_PRESETS.map(value => (
                <option key={value} value={value}>{value}%</option>
              ))}
            </select>
            <button onClick={props.onZoomIn} className="reader-icon-button" title="Zoom in" aria-label="Zoom in">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button onClick={props.onFitWidth} className="reader-icon-button" title="Fit width" aria-label="Fit page width">
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={props.onActualSize} className="reader-icon-button" title="Actual size" aria-label="Reset zoom">
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button onClick={props.onToggleSearch} className={`reader-icon-button${props.showSearch ? ' active' : ''}`} title="Search this document" aria-label="Search this document" aria-pressed={props.showSearch}>
            <Search className="w-3.5 h-3.5" />
          </button>

          <button onClick={props.onOcrPage} disabled={props.isOcrRunning} className="reader-icon-button" title={props.isOcrRunning ? 'Running OCR' : 'OCR current page'} aria-label="OCR current page">
            <FileText className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => props.onSetRegionMode(props.regionMode === 'ocr' ? 'off' : 'ocr')}
            className={`reader-icon-button${props.regionMode === 'ocr' ? ' active' : ''}`}
            title="OCR selected area"
            aria-pressed={props.regionMode === 'ocr'}
            aria-label="OCR selected area"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <div style={{ position: 'relative' }}>
            <button
              ref={regionButtonRef}
              onClick={() => {
                if (props.regionMode === 'highlight') {
                  setColorPopoverOpen(value => !value);
                } else {
                  props.onSetRegionMode('highlight');
                  setColorPopoverOpen(true);
                }
              }}
              className={`reader-icon-button${props.regionMode === 'highlight' ? ' active' : ''}`}
              title="Highlight a scanned region"
              aria-pressed={props.regionMode === 'highlight'}
              aria-label="Highlight a scanned region"
              style={{
                background: props.regionMode === 'highlight' ? props.regionHighlightColor.dot : undefined,
                color: props.regionMode === 'highlight' ? '#1B1712' : undefined,
                borderColor: props.regionMode === 'highlight' ? props.regionHighlightColor.dot : undefined,
              }}
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>
            {colorPopoverOpen && props.regionMode === 'highlight' && (
              <div
                role="menu"
                aria-label="Region highlight color"
                style={{
                  position: 'absolute',
                  top: 38,
                  right: 0,
                  zIndex: 35,
                  padding: 6,
                  borderRadius: 12,
                  display: 'flex',
                  gap: 4,
                }}
                className="glass-strong"
              >
                {props.regionHighlightOptions.map(option => (
                  <button
                    key={option.name}
                    onClick={() => { props.onSetRegionColor(option); setColorPopoverOpen(false); }}
                    className="reader-icon-button"
                    title={option.name}
                    aria-label={option.name}
                    aria-pressed={option.name === props.regionHighlightColor.name}
                    style={{
                      background: option.dot,
                      color: '#1B1712',
                      border: option.name === props.regionHighlightColor.name
                        ? '2px solid var(--foreground)'
                        : '1px solid rgba(0,0,0,0.18)',
                    }}
                  >
                    <span className="sr-only">{option.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="reader-control-group" role="group" aria-label="View mode">
            <button onClick={() => props.onSwitchView('continuous')} className={`reader-icon-button${props.viewMode === 'continuous' ? ' active' : ''}`} title="Continuous" aria-pressed={props.viewMode === 'continuous'} aria-label="Continuous mode">
              <Layers className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => props.onSwitchView('book')} className={`reader-icon-button${props.viewMode === 'book' ? ' active' : ''}`} title="Book mode" aria-pressed={props.viewMode === 'book'} aria-label="Book mode">
              <BookOpen className="w-3.5 h-3.5" />
            </button>
          </div>

          {(['notes', 'highlights', 'bookmarks'] as const).map(key => {
            const Icon = key === 'notes' ? FileText : key === 'highlights' ? Highlighter : Bookmark;
            const count = drawerCounts[key];
            const active = props.openDrawer === key;
            return (
              <button
                key={key}
                onClick={() => props.onToggleDrawer(key)}
                className={`reader-icon-button${active ? ' active' : ''}`}
                title={key.charAt(0).toUpperCase() + key.slice(1)}
                aria-pressed={active}
                aria-label={`Toggle ${key} drawer`}
              >
                <Icon className="w-3.5 h-3.5" />
                {count > 0 && <span className="reader-count-badge">{count > 99 ? '99+' : count}</span>}
              </button>
            );
          })}

          <button
            onClick={props.onAddBookmark}
            className={`reader-icon-button${props.isPageBookmarked ? ' bookmarked' : ''}`}
            title={props.isPageBookmarked ? 'Already bookmarked' : 'Bookmark this page'}
            aria-label="Bookmark this page"
            aria-pressed={props.isPageBookmarked}
          >
            <Bookmark className="w-3.5 h-3.5" fill={props.isPageBookmarked ? 'currentColor' : 'none'} />
          </button>

          <button onClick={props.onOcrWholeBook} className="reader-icon-button" title="OCR whole book" aria-label="OCR whole book">
            <ScanLine className="w-3.5 h-3.5" />
          </button>

          <button onClick={props.onExportNotebookLm} className="reader-icon-button" title="Export book to NotebookLM" aria-label="Export book to NotebookLM">
            <Sparkles className="w-3.5 h-3.5" />
          </button>

          <button
            ref={themeButtonRef}
            onClick={() => setThemeOpen(true)}
            className="reader-icon-button"
            title={`Theme · current: ${isDark ? 'dark' : 'light'}`}
            aria-label="Theme picker"
          >
            <Palette className="w-3.5 h-3.5" />
          </button>
        </div>
      </GlassPanel>

      <ThemePicker
        open={themeOpen}
        onClose={() => setThemeOpen(false)}
        anchorRect={themeButtonRef.current?.getBoundingClientRect() ?? null}
      />
    </>
  );
}
