export const MIN_ZOOM = 50;
export const MAX_ZOOM = 300;
export const ZOOM_STEP = 10;

export function clampZoom(value) {
  const zoom = Number.isFinite(value) ? Math.round(value) : 100;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function getZoomStep(currentZoom, direction) {
  const delta = direction > 0 ? ZOOM_STEP : -ZOOM_STEP;
  return clampZoom(currentZoom + delta);
}

export function getAnchoredScroll({
  previousZoom,
  nextZoom,
  scrollLeft,
  scrollTop,
  anchorX,
  anchorY,
}) {
  const ratio = nextZoom / previousZoom;
  return {
    left: Math.max(0, Math.round((scrollLeft + anchorX) * ratio - anchorX)),
    top: Math.max(0, Math.round((scrollTop + anchorY) * ratio - anchorY)),
  };
}

export function mergeReaderSession(previous = {}, next = {}) {
  const page = Number.isFinite(next.page) && next.page > 0 ? Math.floor(next.page) : previous.lastPage ?? 1;
  const totalPages = Number.isFinite(next.totalPages) && next.totalPages > 0
    ? Math.floor(next.totalPages)
    : previous.totalPages ?? 1;
  const pagesVisited = Array.isArray(previous.pagesVisited) ? previous.pagesVisited : [];
  return {
    lastPage: Math.min(totalPages, Math.max(1, page)),
    totalPages,
    pagesVisited: pagesVisited.includes(page) ? pagesVisited : [...pagesVisited, page],
    scrollTop: Number.isFinite(next.scrollTop) ? Math.max(0, Math.round(next.scrollTop)) : previous.scrollTop,
    zoom: Number.isFinite(next.zoom) ? clampZoom(next.zoom) : previous.zoom,
    viewMode: next.viewMode === 'book' ? 'book' : next.viewMode === 'continuous' ? 'continuous' : previous.viewMode,
  };
}

export function getPageWindow({ page, totalPages, preload = 18 }) {
  const total = Number.isFinite(totalPages) && totalPages > 0 ? Math.floor(totalPages) : 1;
  const current = Math.min(total, Math.max(1, Math.floor(page || 1)));
  const end = Math.min(total, current + preload);
  return { start: 1, end };
}
