export type DocumentClassification = 'unknown' | 'text' | 'mixed' | 'scanned';

export interface TextSampleSummary {
  total: number;
  withText: number;
  ratio: number;
}

export function summarizeTextSamples(samples: string[]): TextSampleSummary;
export function classifyDocument(samples: string[]): DocumentClassification;
export function planScanSampleSize(totalPages: number): number;
export function shouldOfferAutoOcr(input: {
  classification: DocumentClassification;
  ocrPageCount?: number;
  totalPages?: number;
  jobAlreadyRun?: boolean;
}): boolean;
