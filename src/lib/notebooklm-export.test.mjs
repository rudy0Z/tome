import assert from 'node:assert/strict';
import { buildBookExport, buildVaultExport, NOTEBOOK_LM_DIR } from './notebooklm-export.mjs';

assert.equal(NOTEBOOK_LM_DIR, 'NotebookLM');

const book = { relativePath: 'Books/CAT/Quant.pdf', title: 'CAT Quant Aptitude' };

const result = buildBookExport({
  book,
  highlights: [
    { bookId: book.relativePath, page: 1, text: 'first highlight', colorName: 'Important', tags: ['cat'] },
    { bookId: 'other', page: 1, text: 'should not appear' },
  ],
  notes: [
    { bookId: book.relativePath, page: 1, type: 'concept', title: 'Counting', content: 'multiply', tags: '#cat' },
    { bookId: book.relativePath, page: 2, type: 'cat-mistake', content: 'do x', extra: { mistakeType: 'Calculation', wrong: 'forgot factorial' } },
  ],
  bookmarks: [{ bookId: book.relativePath, page: 2, label: 'Tough section' }],
  ocrPages: [{ bookId: book.relativePath, page: 3, text: 'scanned text here' }],
});

assert.equal(result.filename, 'CAT Quant Aptitude.md');
assert.ok(result.content.startsWith('# CAT Quant Aptitude'));
assert.ok(result.content.includes('## Page 1'));
assert.ok(result.content.includes('## Page 2'));
assert.ok(result.content.includes('## Page 3'));
assert.ok(result.content.includes('first highlight'));
assert.ok(!result.content.includes('should not appear'), 'cross-book leakage filtered');
assert.ok(result.content.includes('forgot factorial'));
assert.ok(result.content.includes('scanned text here'));

const vault = buildVaultExport({
  books: [book],
  highlights: [],
  notes: [],
  bookmarks: [],
  ocrPages: [],
});
assert.equal(vault.length, 1);
assert.ok(vault[0].content.includes('No annotations yet'));

console.log('notebooklm-export tests passed');
