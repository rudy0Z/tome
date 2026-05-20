import type { OcrPage, PageRect } from '../app/types';

export function getCachedOcrPage(
  store: { ocrPages?: OcrPage[] },
  bookId: string,
  page: number,
  rect?: PageRect | null,
): OcrPage | null;

export function runOcrWithRecognizer(input: {
  image: string;
  bookId: string;
  page: number;
  rect?: PageRect | null;
  recognize: (image: string, lang: string) => Promise<{ data: { text: string; confidence: number } }>;
  lang?: string;
}): Promise<OcrPage>;

export function runTesseractOcr(input: {
  image: string;
  bookId: string;
  page: number;
  rect?: PageRect | null;
  lang?: string;
}): Promise<OcrPage>;

export interface OcrRecognizer {
  recognize(image: string): Promise<{ text: string; confidence: number }>;
  terminate(): Promise<void>;
}

export function createOcrRecognizer(options?: {
  lang?: string;
  onProgress?: (progress: number) => void;
}): Promise<OcrRecognizer>;

export function planBookOcrPages(input: {
  totalPages: number;
  pageTextLengths?: number[];
  existingOcrPages?: OcrPage[];
  minTextChars?: number;
}): number[];
