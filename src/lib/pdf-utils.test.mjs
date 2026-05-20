import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  normalizePdfBytes,
  createPdfFileSource,
  getLoadedPdfState,
  clampPage,
} from './pdf-utils.mjs';
import {
  getBookProgress,
  getLibraryMetrics,
} from './library-utils.mjs';

{
  const bytes = normalizePdfBytes([37, 80, 68, 70]);
  assert.ok(bytes instanceof Uint8Array);
  assert.deepEqual([...bytes], [37, 80, 68, 70]);
}

{
  const source = new Uint8Array([37, 80, 68, 70]);
  const bytes = normalizePdfBytes(source);
  assert.ok(bytes instanceof Uint8Array);
  assert.deepEqual([...bytes], [37, 80, 68, 70]);
}

assert.equal(normalizePdfBytes(null), null);
assert.equal(normalizePdfBytes({}), null);

{
  const bytes = new Uint8Array([37, 80, 68, 70]);
  assert.deepEqual(createPdfFileSource(bytes), { data: bytes });
}

assert.equal(createPdfFileSource(null), null);

{
  const lock = JSON.parse(fs.readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));
  const appPdfJsVersion = lock.packages['node_modules/pdfjs-dist']?.version;
  const reactPdfJsVersion = lock.packages['node_modules/react-pdf/node_modules/pdfjs-dist']?.version
    ?? lock.packages['node_modules/react-pdf']?.dependencies?.['pdfjs-dist'];
  assert.equal(
    appPdfJsVersion,
    reactPdfJsVersion,
    'pdfjs-dist worker version must match react-pdf PDF.js API version',
  );
}

assert.equal(clampPage(0, 12), 1);
assert.equal(clampPage(99, 12), 12);
assert.equal(clampPage(Number.NaN, 12), 1);

assert.deepEqual(
  getLoadedPdfState({ currentPage: 318, requestedScrollEndPage: 336, actualPages: 120 }),
  { currentPage: 120, scrollEndPage: 120, totalPages: 120 },
);

assert.deepEqual(
  getLoadedPdfState({ currentPage: 4, requestedScrollEndPage: 22, actualPages: 120 }),
  { currentPage: 4, scrollEndPage: 22, totalPages: 120 },
);

assert.deepEqual(
  getBookProgress(
    { id: 'Books/CAT/example.pdf' },
    { lastPage: 140, totalPages: 100, pagesVisited: [1, 2, 2, 120] },
  ),
  { lastPage: 100, totalPages: 100, progress: 100, pagesRead: 3, lastStudied: 'In progress' },
);

assert.deepEqual(
  getLibraryMetrics([
    { id: 'a', progress: 20, pagesRead: 3, highlights: 2, notes: 1, bookmarks: 0 },
    { id: 'b', progress: 0, pagesRead: 0, highlights: 0, notes: 0, bookmarks: 1 },
  ]),
  { totalBooks: 2, activeBooks: 1, pagesRead: 3, annotations: 4, nextBookId: 'a' },
);
