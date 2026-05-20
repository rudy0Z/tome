import { X, Highlighter, Trash2, ArrowRight, ScanLine, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { Highlight } from '../types';

interface HighlightsDrawerProps {
  onClose: () => void;
  highlights: Highlight[];
  onDelete: (id: string) => void;
  onNavigate: (page: number) => void;
}

type FilterType = 'all' | 'important' | 'doubts' | 'formulas' | 'examples' | 'mistakes' | 'ceed';

const filters: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'important', label: 'Important' },
  { id: 'doubts', label: 'Doubts' },
  { id: 'formulas', label: 'Formulas' },
  { id: 'examples', label: 'Examples' },
  { id: 'mistakes', label: 'Mistakes' },
  { id: 'ceed', label: 'CEED Ref' },
];

export function HighlightsDrawer({ onClose, highlights, onDelete, onNavigate }: HighlightsDrawerProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  const filtered = activeFilter === 'all' ? highlights : highlights.filter(h => h.category === activeFilter);

  return (
    <div className="w-[400px] flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border-soft px-5 py-3.5 flex items-center justify-between shrink-0">
        <div>
          <div className="font-bold text-foreground" style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', letterSpacing: 0 }}>Highlights</div>
          <div className="mono-label text-muted-foreground -mt-0.5">{highlights.length} total</div>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Filters */}
      <div className="border-b border-border-soft px-3 py-2 flex gap-1 overflow-x-auto hide-scrollbar shrink-0">
        {filters.map(f => {
          const count = f.id === 'all' ? highlights.length : highlights.filter(h => h.category === f.id).length;
          return (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg mono-label whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeFilter === f.id
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {f.label}
              {count > 0 && (
                <span className={`text-[0.6rem] px-1 rounded ${activeFilter === f.id ? 'bg-background/20 text-background' : 'bg-secondary text-muted-foreground'}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
            <Highlighter className="w-10 h-10 text-muted-foreground/30" strokeWidth={1.5} />
            <p className="mono-label text-muted-foreground">
              {highlights.length === 0
                ? 'No highlights yet. Select text in the reader to highlight.'
                : 'No highlights in this category.'}
            </p>
          </div>
        ) : (
          filtered.map(h => (
            <div
              key={h.id}
              className="group relative bg-background/60 border border-border-soft rounded-xl p-4 hover:border-foreground/30 transition-colors"
            >
              {/* Color + meta */}
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: h.color }} />
                  <span className="mono-label text-muted-foreground">{h.colorName}</span>
                  {h.source === 'region' && (
                    <span
                      className="mono-label inline-flex items-center gap-1 px-1.5 py-0.5 rounded"
                      style={{
                        background: 'color-mix(in oklch, var(--accent) 16%, transparent)',
                        color: 'var(--foreground)',
                        fontSize: '0.6rem',
                      }}
                      title={h.pendingOcr
                        ? 'Recognising text in the background…'
                        : `OCR confidence ${Math.round(h.ocrConfidence ?? 0)}%`}
                    >
                      {h.pendingOcr ? (
                        <Loader2 className="w-3 h-3 animate-spin" strokeWidth={2.4} />
                      ) : (
                        <ScanLine className="w-3 h-3" strokeWidth={2.4} />
                      )}
                      {h.pendingOcr
                        ? 'OCR…'
                        : Number.isFinite(h.ocrConfidence)
                          ? `${Math.round(h.ocrConfidence ?? 0)}%`
                          : 'OCR'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="mono-label text-muted-foreground">P{h.page}</span>
                  <button
                    onClick={() => onNavigate(h.page)}
                    title="Go to page"
                    className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <ArrowRight className="w-3 h-3" strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={() => onDelete(h.id)}
                    title="Delete"
                    className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              {/* Highlighted text */}
              <blockquote
                className="border-l-[3px] pl-3 py-0.5 mb-3 italic leading-relaxed text-foreground/90"
                style={{ borderColor: h.color, fontFamily: 'var(--font-reading)', fontSize: '0.9rem' }}
              >
                {h.text.length > 200 ? h.text.slice(0, 200) + '…' : h.text}
              </blockquote>

              {/* Tags + date */}
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap gap-1">
                  {h.tags.map((tag, i) => (
                    <span key={i} className="mono-label bg-secondary text-muted-foreground px-2 py-0.5 rounded">{tag}</span>
                  ))}
                </div>
                <span className="mono-label text-muted-foreground shrink-0">{h.date}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border-soft px-5 py-3 shrink-0 bg-secondary/20">
        <div className="mono-label text-muted-foreground text-center">
          {filtered.length} highlight{filtered.length !== 1 ? 's' : ''}
          {activeFilter !== 'all' ? ` in ${filters.find(f => f.id === activeFilter)?.label}` : ''}
        </div>
      </div>
    </div>
  );
}
