import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import type { OcrPage } from '../types';

export interface FullTextHit {
  page: number;
  text: string;
  preview: string;
  source: 'pdf' | 'ocr';
}

interface Options {
  pdf: PDFDocumentProxy | null;
  query: string;
  /** OCR pages for the current book — used as a fallback when pdf.js text is empty. */
  ocrPages?: OcrPage[];
  /** Fired whenever pdf.js text extraction finishes for a page. Lets the parent
   *  decide which pages still need OCR. Length is `pdf.numPages`. */
  onPageTextLengths?: (lengths: number[]) => void;
}

const PREVIEW_RADIUS = 80;

/**
 * Lazy full-document text search powered by pdf.js with an OCR fallback.
 *
 * On the first non-empty query we extract textContent for every page in
 * parallel batches and cache the strings. Pages that pdf.js can't read
 * (scanned pages) fall back to any cached OCR text the app has for that
 * page in the current book. Subsequent queries are pure JS string
 * matching — instant.
 */
export function usePdfFullTextSearch({ pdf, query, ocrPages = [], onPageTextLengths }: Options) {
  const [pageTexts, setPageTexts] = useState<string[] | null>(null);
  const [extracting, setExtracting] = useState(false);
  const cancelRef = useRef(false);
  const cachedFor = useRef<PDFDocumentProxy | null>(null);
  const lengthsCallback = useRef(onPageTextLengths);
  lengthsCallback.current = onPageTextLengths;

  useEffect(() => {
    cancelRef.current = true;
    cachedFor.current = null;
    setPageTexts(null);
  }, [pdf]);

  const ensureExtracted = useCallback(async () => {
    if (!pdf) return;
    if (cachedFor.current === pdf && pageTexts) return;
    if (extracting) return;
    setExtracting(true);
    cancelRef.current = false;
    const total = pdf.numPages;
    const collected: string[] = new Array(total).fill('');
    const batchSize = 6;
    try {
      for (let start = 0; start < total; start += batchSize) {
        if (cancelRef.current) return;
        const slice = await Promise.all(
          Array.from({ length: Math.min(batchSize, total - start) }, async (_, i) => {
            const pageNum = start + i + 1;
            const page: PDFPageProxy = await pdf.getPage(pageNum);
            const content = await page.getTextContent();
            const text = (content.items as Array<{ str?: string }>)
              .map(item => item.str ?? '')
              .join(' ')
              .replace(/\s+/g, ' ');
            page.cleanup();
            return { pageNum, text };
          }),
        );
        for (const { pageNum, text } of slice) {
          collected[pageNum - 1] = text;
        }
        setPageTexts([...collected]);
      }
      cachedFor.current = pdf;
      lengthsCallback.current?.(collected.map(text => text.length));
    } finally {
      setExtracting(false);
    }
  }, [extracting, pageTexts, pdf]);

  /** Force the consumer to be able to trigger extraction (e.g. for the OCR job planner). */
  const ensureReady = useCallback(() => ensureExtracted(), [ensureExtracted]);

  useEffect(() => {
    if (query.trim().length >= 2) ensureExtracted();
  }, [ensureExtracted, query]);

  const ocrByPage = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of ocrPages) {
      if (item.rect) continue;
      const existing = map.get(item.page) ?? '';
      if (item.text && item.text.length > existing.length) map.set(item.page, item.text);
    }
    return map;
  }, [ocrPages]);

  const trimmed = query.trim().toLowerCase();
  const hits: FullTextHit[] = [];
  if (trimmed.length >= 2) {
    const total = pdf?.numPages ?? 0;
    for (let pageIdx = 0; pageIdx < total; pageIdx++) {
      const pdfText = pageTexts?.[pageIdx] ?? '';
      let source: 'pdf' | 'ocr' = 'pdf';
      let body = pdfText;
      if (body.replace(/\s+/g, '').length < 5) {
        const ocrText = ocrByPage.get(pageIdx + 1) ?? '';
        if (ocrText) {
          body = ocrText;
          source = 'ocr';
        }
      }
      if (!body) continue;
      const lower = body.toLowerCase();
      const idx = lower.indexOf(trimmed);
      if (idx === -1) continue;
      const start = Math.max(0, idx - PREVIEW_RADIUS);
      const end = Math.min(body.length, idx + trimmed.length + PREVIEW_RADIUS);
      const preview = (start > 0 ? '… ' : '') + body.slice(start, end) + (end < body.length ? ' …' : '');
      hits.push({ page: pageIdx + 1, text: body, preview, source });
    }
  }

  return { hits, extracting, ready: !!pageTexts, ensureReady };
}
