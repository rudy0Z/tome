import { motion, AnimatePresence } from 'motion/react';
import { ScanLine, Sparkles, X } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import type { DocumentClassification } from '../../lib/scan-detect.mjs';

interface Props {
  open: boolean;
  classification: DocumentClassification;
  onRunOcr: () => void;
  onDismiss: () => void;
}

export function ScanBanner({ open, classification, onRunOcr, onDismiss }: Props) {
  const label = classification === 'scanned'
    ? 'This looks like a scanned book — no embedded text.'
    : 'Some pages have no embedded text.';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="absolute"
          style={{ top: 80, left: 24, right: 24, zIndex: 25 }}
          role="status"
        >
          <GlassPanel variant="strong" className="rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="grid place-items-center w-8 h-8 rounded-lg" style={{ background: 'color-mix(in oklch, var(--accent) 18%, transparent)' }}>
              <ScanLine className="w-4 h-4" strokeWidth={2.25} />
            </span>
            <div className="flex-1 min-w-0">
              <strong style={{ fontSize: '0.9rem' }}>{label}</strong>
              <div className="mono-label text-muted-foreground mt-0.5">
                Run OCR once to enable highlights, notes, and full-text search across this book.
              </div>
            </div>
            <button onClick={onRunOcr} className="btn-accent" style={{ height: 32 }}>
              <Sparkles className="w-3.5 h-3.5" /> Run OCR
            </button>
            <button onClick={onDismiss} className="icon-button" aria-label="Dismiss banner" title="Dismiss">
              <X className="w-4 h-4" />
            </button>
          </GlassPanel>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
