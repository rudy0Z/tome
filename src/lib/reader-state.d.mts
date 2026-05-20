export const MIN_ZOOM: number;
export const MAX_ZOOM: number;
export const ZOOM_STEP: number;

export function clampZoom(value: number): number;
export function getZoomStep(currentZoom: number, direction: number): number;
export function getAnchoredScroll(input: {
  previousZoom: number;
  nextZoom: number;
  scrollLeft: number;
  scrollTop: number;
  anchorX: number;
  anchorY: number;
}): { left: number; top: number };
export function mergeReaderSession(previous?: any, next?: any): any;
export function getPageWindow(input: { page: number; totalPages: number; preload?: number }): { start: number; end: number };
