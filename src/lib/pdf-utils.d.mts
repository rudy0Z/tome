export function normalizePdfBytes(value: unknown): Uint8Array | null;
export function createPdfFileSource(value: unknown): { data: Uint8Array } | null;
export function clampPage(page: number, totalPages: number): number;
export function getLoadedPdfState(input: {
  currentPage: number;
  requestedScrollEndPage: number;
  actualPages: number;
}): { currentPage: number; scrollEndPage: number; totalPages: number };
