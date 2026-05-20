export function normalizePdfBytes(value) {
  if (value instanceof Uint8Array) return value;
  if (Array.isArray(value)) return Uint8Array.from(value);
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return null;
}

export function createPdfFileSource(value) {
  const bytes = normalizePdfBytes(value);
  return bytes ? { data: bytes } : null;
}

export function clampPage(page, totalPages) {
  const total = Number.isFinite(totalPages) && totalPages > 0 ? Math.floor(totalPages) : 1;
  const nextPage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  return Math.min(total, Math.max(1, nextPage));
}

export function getLoadedPdfState({ currentPage, requestedScrollEndPage, actualPages }) {
  const totalPages = Number.isFinite(actualPages) && actualPages > 0 ? Math.floor(actualPages) : 1;
  return {
    currentPage: clampPage(currentPage, totalPages),
    scrollEndPage: clampPage(requestedScrollEndPage, totalPages),
    totalPages,
  };
}
