import { createOcrPage } from './annotation-utils.mjs';

const FULL_PAGE = null;

export function getCachedOcrPage(store, bookId, page, rect = FULL_PAGE) {
  const ocrPages = Array.isArray(store?.ocrPages) ? store.ocrPages : [];
  return ocrPages.find(item => {
    const samePage = item.bookId === bookId && item.page === page;
    if (!samePage) return false;
    if (!rect) return !item.rect;
    return Boolean(item.rect)
      && item.rect.x === rect.x
      && item.rect.y === rect.y
      && item.rect.width === rect.width
      && item.rect.height === rect.height;
  }) ?? null;
}

export async function runOcrWithRecognizer({ image, bookId, page, rect = FULL_PAGE, recognize, lang = 'eng' }) {
  const result = await recognize(image, lang);
  return createOcrPage({
    bookId,
    page,
    text: result?.data?.text ?? '',
    confidence: result?.data?.confidence ?? 0,
    rect,
  });
}

export async function runTesseractOcr({ image, bookId, page, rect = FULL_PAGE, lang = 'eng' }) {
  const { recognize } = await import('tesseract.js');
  return runOcrWithRecognizer({ image, bookId, page, rect, recognize, lang });
}

/**
 * Build a long-lived Tesseract worker for batched OCR jobs.
 * The wrapper exposes `recognize(image)` and `terminate()`. We hide
 * the Tesseract worker API so callers don't depend on a specific
 * version of tesseract.js.
 */
export async function createOcrRecognizer({ lang = 'eng', onProgress } = {}) {
  const tesseract = await import('tesseract.js');
  const worker = await tesseract.createWorker(lang, 1, {
    logger: onProgress
      ? (event) => {
          if (event && event.status === 'recognizing text') {
            onProgress(event.progress ?? 0);
          }
        }
      : undefined,
  });
  return {
    async recognize(image) {
      const result = await worker.recognize(image);
      return {
        text: result?.data?.text ?? '',
        confidence: result?.data?.confidence ?? 0,
      };
    },
    async terminate() {
      try {
        await worker.terminate();
      } catch {
        /* worker already gone */
      }
    },
  };
}

/**
 * Decide which pages of a book a "OCR whole book" pass should run for.
 * Skips:
 *   - pages where pdfjs textContent already gives us substantial text
 *   - pages we've already OCR'd (full-page entries only)
 *
 * `pageTextLengths[i]` is the length of pdfjs text for page (i+1).
 * `existingOcrPages` is an array of `OcrPage` records for the book.
 * Returns a sorted array of 1-based page numbers to OCR.
 */
export function planBookOcrPages({ totalPages, pageTextLengths = [], existingOcrPages = [], minTextChars = 80 }) {
  const have = new Set(
    existingOcrPages
      .filter(item => !item.rect)
      .map(item => Number(item.page))
      .filter(Number.isFinite),
  );
  const out = [];
  for (let page = 1; page <= totalPages; page++) {
    if (have.has(page)) continue;
    const textLen = Number.isFinite(pageTextLengths[page - 1]) ? pageTextLengths[page - 1] : 0;
    if (textLen >= minTextChars) continue;
    out.push(page);
  }
  return out;
}
