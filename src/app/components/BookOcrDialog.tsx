import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Languages, Sparkles, X } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import type { OcrJobStatus } from '../hooks/useBookOcrJob';

interface Props {
  open: boolean;
  onClose: () => void;
  onStart: (lang: string) => void;
  onCancel: () => void;
  bookTitle: string;
  pagesPlanned: number;
  pagesAlreadyDone: number;
  totalPages: number;
  status: OcrJobStatus;
  completed: number;
  total: number;
  currentPage: number | null;
  averageConfidence: number;
  errorMessage: string | null;
}

const LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'eng', label: 'English' },
  { code: 'eng+hin', label: 'English + Hindi' },
  { code: 'hin', label: 'Hindi' },
  { code: 'eng+ben', label: 'English + Bengali' },
  { code: 'eng+tam', label: 'English + Tamil' },
  { code: 'eng+tel', label: 'English + Telugu' },
  { code: 'eng+spa', label: 'English + Spanish' },
  { code: 'eng+fra', label: 'English + French' },
  { code: 'eng+deu', label: 'English + German' },
  { code: 'eng+jpn', label: 'English + Japanese' },
];

export function BookOcrDialog(props: Props) {
  const [lang, setLang] = useState('eng');
  const isRunning = props.status === 'running' || props.status === 'preparing';
  const isFinished = props.status === 'done' || props.status === 'cancelled';

  useEffect(() => {
    if (props.open && props.status === 'idle') setLang('eng');
  }, [props.open, props.status]);

  const percent = props.total > 0 ? Math.round((props.completed / props.total) * 100) : 0;

  return (
    <AnimatePresence>
      {props.open && (
        <motion.div
          key="ocr-job"
          className="fixed inset-0 z-[88] grid place-items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={() => { if (!isRunning) props.onClose(); }}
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
            <GlassPanel variant="strong" className="w-[520px] max-w-[92vw] rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-9 h-9 grid place-items-center rounded-lg" style={{ background: 'color-mix(in oklch, var(--accent) 22%, transparent)' }}>
                  <Sparkles className="w-4 h-4" strokeWidth={2.25} />
                </span>
                <div className="flex-1">
                  <h2 style={{ margin: 0 }}>OCR whole book</h2>
                  <div className="mono-label text-muted-foreground line-clamp-1" title={props.bookTitle}>
                    {props.bookTitle}
                  </div>
                </div>
                <button
                  onClick={props.onClose}
                  className="icon-button"
                  aria-label="Close"
                  disabled={isRunning}
                  title={isRunning ? 'Cancel first to close' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {props.status === 'idle' && (
                <>
                  <p className="text-sm text-muted-foreground" style={{ marginTop: 0 }}>
                    Recognises text on every page that pdf.js can&rsquo;t already read. Pages stay rendered exactly as
                    the original — OCR only powers highlights, notes and search behind the scenes.
                  </p>
                  <div className="flex items-center justify-between mono-label text-muted-foreground my-3">
                    <span>{props.totalPages} pages total</span>
                    <span>{props.pagesAlreadyDone} already OCR&rsquo;d</span>
                    <span style={{ color: 'var(--accent)' }}>{props.pagesPlanned} to do</span>
                  </div>

                  <label className="flex items-center gap-3 my-3">
                    <span className="grid place-items-center w-9 h-9 rounded-lg" style={{ background: 'rgba(var(--glass-tint), 0.5)' }}>
                      <Languages className="w-4 h-4" />
                    </span>
                    <span className="flex-1">
                      <span className="mono-label text-muted-foreground">Language</span>
                      <select
                        value={lang}
                        onChange={event => setLang(event.target.value)}
                        className="glass-input mt-1 w-full"
                        aria-label="OCR language"
                      >
                        {LANGUAGES.map(option => (
                          <option key={option.code} value={option.code}>{option.label}</option>
                        ))}
                      </select>
                    </span>
                  </label>

                  <div className="flex justify-end gap-2 mt-4">
                    <button className="icon-button" onClick={props.onClose} style={{ width: 'auto', padding: '0 14px' }}>
                      Cancel
                    </button>
                    <button
                      className="btn-accent"
                      onClick={() => props.onStart(lang)}
                      disabled={props.pagesPlanned === 0}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {props.pagesPlanned === 0 ? 'Already OCR\'d' : `Run OCR on ${props.pagesPlanned} pages`}
                    </button>
                  </div>
                </>
              )}

              {isRunning && (
                <>
                  <div className="my-2">
                    <div className="flex items-center justify-between mono-label text-muted-foreground mb-2">
                      <span>{props.status === 'preparing' ? 'Preparing OCR engine…' : 'Recognising text…'}</span>
                      <span>{props.completed} / {props.total}</span>
                    </div>
                    <div className="rounded-full overflow-hidden" style={{ height: 8, background: 'var(--secondary)' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${percent}%`,
                          background: 'var(--accent)',
                          transition: 'width 200ms ease',
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      {props.currentPage ? `Page ${props.currentPage}` : 'Spinning up worker'}
                    </span>
                    <span className="mono-label text-muted-foreground">
                      Avg confidence {props.averageConfidence}%
                    </span>
                  </div>
                  <div className="flex justify-end mt-4">
                    <button className="icon-button" onClick={props.onCancel} style={{ width: 'auto', padding: '0 14px' }}>
                      Stop
                    </button>
                  </div>
                </>
              )}

              {isFinished && (
                <div className="py-2 flex flex-col items-center gap-3 text-center">
                  <CheckCircle2 className="w-9 h-9" style={{ color: 'var(--accent)' }} strokeWidth={2} />
                  <div>
                    <strong>
                      {props.status === 'done'
                        ? `OCR'd ${props.completed} ${props.completed === 1 ? 'page' : 'pages'}.`
                        : `Stopped after ${props.completed} ${props.completed === 1 ? 'page' : 'pages'}.`}
                    </strong>
                    <div className="mono-label text-muted-foreground mt-1">
                      Avg confidence {props.averageConfidence}% — region highlights and search now work on these pages.
                    </div>
                  </div>
                  <button className="btn-primary" onClick={props.onClose}>Done</button>
                </div>
              )}

              {props.status === 'error' && (
                <div className="py-3 text-center">
                  <strong style={{ color: 'var(--destructive)' }}>OCR error</strong>
                  <div className="mono-label text-muted-foreground mt-1">{props.errorMessage ?? 'Could not run OCR.'}</div>
                  <button className="btn-primary mt-4" onClick={props.onClose}>Close</button>
                </div>
              )}
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
