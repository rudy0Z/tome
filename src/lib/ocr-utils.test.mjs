import assert from 'node:assert/strict';
import { runOcrWithRecognizer, getCachedOcrPage, planBookOcrPages } from './ocr-utils.mjs';

{
  const store = {
    ocrPages: [
      { type: 'ocrPage', bookId: 'Books/a.pdf', page: 3, text: 'cached', confidence: 91 },
    ],
  };
  assert.equal(getCachedOcrPage(store, 'Books/a.pdf', 3).text, 'cached');
  assert.equal(getCachedOcrPage(store, 'Books/a.pdf', 4), null);
}

{
  const result = await runOcrWithRecognizer({
    image: 'data:image/png;base64,AAA',
    bookId: 'Books/scanned.pdf',
    page: 8,
    recognize: async () => ({
      data: { text: 'Detected text', confidence: 76 },
    }),
  });

  assert.equal(result.text, 'Detected text');
  assert.equal(result.confidence, 76);
  assert.equal(result.bookId, 'Books/scanned.pdf');
  assert.equal(result.page, 8);
}

{
  const todo = planBookOcrPages({
    totalPages: 5,
    pageTextLengths: [200, 5, 0, 90, 12],
    existingOcrPages: [
      { type: 'ocrPage', bookId: 'b', page: 3, text: 't', rect: null },
    ],
  });
  assert.deepEqual(todo, [2, 5]);
}

{
  const todo = planBookOcrPages({
    totalPages: 3,
    pageTextLengths: [],
    existingOcrPages: [],
  });
  assert.deepEqual(todo, [1, 2, 3]);
}

{
  const todo = planBookOcrPages({
    totalPages: 4,
    pageTextLengths: [10, 200, 30, 5],
    existingOcrPages: [
      { type: 'ocrPage', bookId: 'b', page: 1, text: 't', rect: { x: 0, y: 0, width: 0.1, height: 0.1 } },
    ],
  });
  assert.deepEqual(todo, [1, 3, 4], 'partial-region OCR does not count as covered');
}

console.log('ocr-utils tests passed');
