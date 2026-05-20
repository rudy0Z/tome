/**
 * scan-detect.mjs
 *
 * Decide whether a PDF is "scanned" — i.e. has no usable text layer —
 * from a small sample of pdfjs textContent strings.
 *
 * We bias toward declaring 'scanned' only when the signal is strong
 * so we don't pester the user with a banner every time they open a
 * PDF whose first page is just a cover image.
 */

const MIN_TEXT_PER_PAGE = 25;
const TEXT_RATIO_THRESHOLD = 0.6;

export function summarizeTextSamples(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return { total: 0, withText: 0, ratio: 0 };
  }
  const cleaned = samples.map(text => String(text ?? '').replace(/\s+/g, ' ').trim());
  const withText = cleaned.filter(text => text.length >= MIN_TEXT_PER_PAGE).length;
  return {
    total: cleaned.length,
    withText,
    ratio: cleaned.length === 0 ? 0 : withText / cleaned.length,
  };
}

/**
 * Returns one of:
 *   'unknown' — no samples
 *   'text'    — most pages carry usable text content
 *   'mixed'   — at least one page does, but coverage is patchy
 *   'scanned' — none of the sampled pages have any usable text
 */
export function classifyDocument(samples) {
  const summary = summarizeTextSamples(samples);
  if (summary.total === 0) return 'unknown';
  if (summary.ratio >= TEXT_RATIO_THRESHOLD) return 'text';
  if (summary.withText === 0) return 'scanned';
  return 'mixed';
}

/**
 * Choose how many pages to sample. We always sample the first few
 * pages but cap so big PDFs don't pay extraction cost up front.
 */
export function planScanSampleSize(totalPages) {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return 0;
  if (totalPages <= 4) return totalPages;
  return Math.min(6, Math.max(3, Math.floor(totalPages / 20)));
}

/**
 * Decide whether the auto-OCR banner should appear, given:
 *   - the classification result
 *   - how many OCR pages already exist in the vault for this book
 *   - whether the user already ran a book-wide OCR job
 */
export function shouldOfferAutoOcr({ classification, ocrPageCount = 0, totalPages = 0, jobAlreadyRun = false }) {
  if (jobAlreadyRun) return false;
  if (classification !== 'scanned' && classification !== 'mixed') return false;
  if (totalPages > 0 && ocrPageCount >= Math.ceil(totalPages * 0.4)) return false;
  return true;
}
