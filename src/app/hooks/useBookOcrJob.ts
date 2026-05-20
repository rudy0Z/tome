import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { createOcrRecognizer, planBookOcrPages } from '../../lib/ocr-utils.mjs';
import { createOcrPage } from '../../lib/annotation-utils.mjs';
import type { OcrPage } from '../types';

export type OcrJobStatus = 'idle' | 'preparing' | 'running' | 'cancelled' | 'done' | 'error';

interface OcrJobState {
  status: OcrJobStatus;
  total: number;
  completed: number;
  currentPage: number | null;
  averageConfidence: number;
  message: string | null;
  error: string | null;
}

interface JobOptions {
  pdf: PDFDocumentProxy;
  bookId: string;
  totalPages: number;
  pageTextLengths: number[];
  existingOcrPages: OcrPage[];
  lang: string;
  /** Render scale used when rasterising pages for OCR. Higher = better text, more memory. */
  renderScale?: number;
}

interface JobApi {
  state: OcrJobState;
  start: (options: JobOptions) => Promise<void>;
  cancel: () => void;
  reset: () => void;
}

const INITIAL: OcrJobState = {
  status: 'idle',
  total: 0,
  completed: 0,
  currentPage: null,
  averageConfidence: 0,
  message: null,
  error: null,
};

interface HookOptions {
  onPage: (ocr: OcrPage) => void;
  onComplete?: (info: { pages: number; lang: string }) => void;
}

/**
 * Drives a "OCR every scanned page in this book" job. Runs Tesseract in
 * its own worker so the reader thread stays responsive. Each completed
 * page is dispatched immediately via `onPage` so the user can keep
 * reading while the index fills in behind them.
 */
export function useBookOcrJob({ onPage, onComplete }: HookOptions): JobApi {
  const [state, setState] = useState<OcrJobState>(INITIAL);
  const cancelRef = useRef(false);
  const recognizerRef = useRef<{ terminate: () => Promise<void> } | null>(null);

  useEffect(() => () => {
    cancelRef.current = true;
    recognizerRef.current?.terminate?.();
  }, []);

  const reset = useCallback(() => {
    cancelRef.current = false;
    setState(INITIAL);
  }, []);

  const cancel = useCallback(() => {
    cancelRef.current = true;
    setState(prev => prev.status === 'running' || prev.status === 'preparing'
      ? { ...prev, status: 'cancelled', message: 'Cancelling…' }
      : prev,
    );
  }, []);

  const start = useCallback(async (options: JobOptions) => {
    cancelRef.current = false;
    const todo = planBookOcrPages({
      totalPages: options.totalPages,
      pageTextLengths: options.pageTextLengths,
      existingOcrPages: options.existingOcrPages,
    });
    if (!todo.length) {
      setState({ ...INITIAL, status: 'done', message: 'Already OCR\'d', total: 0, completed: 0 });
      onComplete?.({ pages: 0, lang: options.lang });
      return;
    }

    setState({
      status: 'preparing',
      total: todo.length,
      completed: 0,
      currentPage: null,
      averageConfidence: 0,
      message: 'Loading OCR engine…',
      error: null,
    });

    let recognizer: Awaited<ReturnType<typeof createOcrRecognizer>>;
    try {
      recognizer = await createOcrRecognizer({ lang: options.lang });
      recognizerRef.current = recognizer;
    } catch (error) {
      console.error('Failed to start Tesseract worker', error);
      setState(prev => ({ ...prev, status: 'error', message: null, error: 'Could not start OCR engine.' }));
      return;
    }

    setState(prev => ({ ...prev, status: 'running', message: 'Running OCR…' }));

    const scale = options.renderScale ?? 2;
    let confidenceSum = 0;
    let confidenceCount = 0;

    try {
      for (const pageNum of todo) {
        if (cancelRef.current) break;
        setState(prev => ({ ...prev, currentPage: pageNum }));

        const image = await renderPageDataUrl(options.pdf, pageNum, scale);
        if (!image) {
          continue;
        }

        const result = await recognizer.recognize(image);
        if (cancelRef.current) break;

        const ocr = createOcrPage({
          bookId: options.bookId,
          page: pageNum,
          text: result.text,
          confidence: result.confidence,
          rect: null,
        }) as OcrPage;
        onPage(ocr);

        if (Number.isFinite(result.confidence)) {
          confidenceSum += result.confidence;
          confidenceCount += 1;
        }

        setState(prev => ({
          ...prev,
          completed: prev.completed + 1,
          averageConfidence: confidenceCount > 0 ? Math.round(confidenceSum / confidenceCount) : 0,
        }));
      }

      if (cancelRef.current) {
        setState(prev => ({ ...prev, status: 'cancelled', message: 'Cancelled' }));
      } else {
        setState(prev => ({ ...prev, status: 'done', message: 'Finished', currentPage: null }));
        onComplete?.({ pages: todo.length, lang: options.lang });
      }
    } catch (error) {
      console.error('OCR job error', error);
      setState(prev => ({ ...prev, status: 'error', error: error instanceof Error ? error.message : 'OCR failed.' }));
    } finally {
      try { await recognizer.terminate(); } catch { /* ignore */ }
      recognizerRef.current = null;
    }
  }, [onComplete, onPage]);

  return { state, start, cancel, reset };
}

async function renderPageDataUrl(pdf: PDFDocumentProxy, pageNum: number, scale: number): Promise<string | null> {
  let page;
  try {
    page = await pdf.getPage(pageNum);
  } catch {
    return null;
  }
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  try {
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  } catch {
    return null;
  } finally {
    page.cleanup();
  }
  return canvas.toDataURL('image/png');
}
