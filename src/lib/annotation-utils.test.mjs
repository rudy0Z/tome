import assert from 'node:assert/strict';
import {
  clampPageRect,
  createHighlightAnnotation,
  createOcrPage,
  normalizeAnnotationStore,
  toNotebookLmMarkdown,
} from './annotation-utils.mjs';

{
  const rect = clampPageRect({ x: -0.2, y: 0.1, width: 1.4, height: 0.08 });
  assert.deepEqual(rect, { x: 0, y: 0.1, width: 1, height: 0.08 });
}

{
  const store = normalizeAnnotationStore({
    highlights: [{ id: 'h1', bookId: 'Books/a.pdf', page: 4, text: 'A passage' }],
    bookmarks: 'invalid',
  });
  assert.equal(store.version, 1);
  assert.equal(store.highlights.length, 1);
  assert.deepEqual(store.bookmarks, []);
  assert.deepEqual(store.notes, []);
  assert.deepEqual(store.ocrPages, []);
}

{
  const highlight = createHighlightAnnotation({
    bookId: 'Books/a.pdf',
    page: 2,
    text: 'Important text',
    color: 'var(--highlight-yellow)',
    colorName: 'Important',
    category: 'important',
    rects: [{ x: 0.1, y: 0.2, width: 0.3, height: 0.04 }],
    source: 'text',
  });
  assert.equal(highlight.type, 'highlight');
  assert.equal(highlight.page, 2);
  assert.equal(highlight.rects[0].x, 0.1);
  assert.equal(highlight.source, 'text');
}

{
  const page = createOcrPage({
    bookId: 'Books/scanned.pdf',
    page: 7,
    text: 'Scanned page text',
    confidence: 82.4,
  });
  assert.equal(page.type, 'ocrPage');
  assert.equal(page.confidence, 82.4);
  assert.ok(page.generatedAt);
}

{
  const md = toNotebookLmMarkdown({
    bookTitle: 'Reasoning Book',
    page: 12,
    selectedText: 'Question text',
    ocrText: 'OCR text from scanned page',
    note: 'My note',
  });
  assert.match(md, /# Reasoning Book - Page 12/);
  assert.match(md, /Question text/);
  assert.match(md, /OCR text from scanned page/);
  assert.match(md, /My note/);
}
