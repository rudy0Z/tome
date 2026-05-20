import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ScanLine, X } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { usePdfFullTextSearch } from '../hooks/usePdfFullTextSearch';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { OcrPage } from '../types';

interface Props {
  open: boolean;
  pdf: PDFDocumentProxy | null;
  onClose: () => void;
  onJump: (page: number) => void;
  initialQuery?: string;
  ocrPages?: OcrPage[];
  onPageTextLengths?: (lengths: number[]) => void;
}

export function ReaderSearchOverlay({
  open, pdf, onClose, onJump, initialQuery, ocrPages, onPageTextLengths,
}: Props) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  const { hits, extracting, ready } = usePdfFullTextSearch({ pdf, query, ocrPages, onPageTextLengths });

  useEffect(() => { if (open) setQuery(initialQuery ?? ''); }, [initialQuery, open]);
  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
        >
          <GlassPanel variant="strong" className="search-overlay">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <input
                ref={inputRef}
                className="search-input flex-1"
                placeholder="Search in this PDF…"
                value={query}
                onChange={event => setQuery(event.target.value)}
                aria-label="Search inside PDF"
              />
              <button className="reader-icon-button" onClick={onClose} aria-label="Close search">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto flex flex-col gap-1.5" style={{ maxHeight: '52vh' }}>
              {!query.trim() ? (
                <div className="text-muted-foreground text-sm px-1 py-2">Start typing to search the entire PDF.</div>
              ) : query.trim().length < 2 ? (
                <div className="text-muted-foreground text-sm px-1 py-2">Type at least two characters.</div>
              ) : extracting && !ready ? (
                <div className="text-muted-foreground text-sm px-1 py-2">Indexing PDF text…</div>
              ) : hits.length === 0 ? (
                <div className="text-muted-foreground text-sm px-1 py-2">No matches.</div>
              ) : (
                hits.map(hit => (
                  <button
                    key={`${hit.page}-${hit.preview.slice(0, 16)}`}
                    className="search-result"
                    onClick={() => onJump(hit.page)}
                  >
                    <em>
                      Page {hit.page}
                      {hit.source === 'ocr' && (
                        <span style={{ marginLeft: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <ScanLine className="w-3 h-3" /> OCR
                        </span>
                      )}
                    </em>
                    <strong dangerouslySetInnerHTML={{ __html: highlight(hit.preview, query) }} />
                  </button>
                ))
              )}
            </div>
          </GlassPanel>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function highlight(text: string, query: string) {
  const escaped = text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] ?? c));
  const term = query.trim();
  if (!term) return escaped;
  const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped.replace(new RegExp(safe, 'gi'), match => `<mark>${match}</mark>`);
}
