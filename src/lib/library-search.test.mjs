import assert from 'node:assert/strict';
import { buildVaultIndex, searchVault, makePreview } from './library-search.mjs';

const fixture = {
  books: [
    { relativePath: 'Books/CAT/Quant.pdf', title: 'CAT Quantitative Aptitude' },
    { relativePath: 'Books/CEED/Theory.pdf', title: 'Design Theory' },
  ],
  highlights: [
    { id: 'h1', bookId: 'Books/CAT/Quant.pdf', page: 12, text: 'Permutation and combination basics', colorName: 'Important', tags: ['#cat'], createdAt: '2026-05-10T10:00:00Z' },
    { id: 'h2', bookId: 'Books/CEED/Theory.pdf', page: 4, text: 'Gestalt principles of grouping', colorName: 'Design Ref', tags: [], createdAt: '2026-05-12T10:00:00Z' },
  ],
  notes: [
    { id: 'n1', bookId: 'Books/CAT/Quant.pdf', page: 12, type: 'concept', title: 'Counting Principle', content: 'multiply choices', tags: '#cat #counting', savedAt: '2026-05-11' },
    { id: 'n2', bookId: 'Books/CEED/Theory.pdf', page: 4, type: 'page', title: '', content: 'gestalt notes about proximity', tags: '', savedAt: '2026-05-12' },
  ],
  bookmarks: [
    { id: 'b1', bookId: 'Books/CAT/Quant.pdf', page: 14, label: 'Hard problem set', category: 'Important', date: '2026-05-13' },
  ],
  ocrPages: [
    { id: 'o1', bookId: 'Books/CEED/Theory.pdf', page: 5, text: 'symmetry asymmetry hierarchy', generatedAt: '2026-05-14' },
  ],
};

const index = buildVaultIndex(fixture);
assert.equal(index.length, 2 + 2 + 1 + 1, 'index has every entry');
assert.ok(index.every(e => e.bookTitle), 'every entry has a resolved book title');

const empty = searchVault(index, '   ');
assert.deepEqual(empty, [], 'whitespace query returns nothing');

const gestalt = searchVault(index, 'gestalt');
assert.equal(gestalt.length, 2, 'matches both gestalt note and highlight');
assert.equal(gestalt[0].bookId, 'Books/CEED/Theory.pdf');

const counting = searchVault(index, 'counting');
assert.ok(counting.length > 0);
assert.equal(counting[0].type, 'note', 'title-match note ranks above body match');

const filteredHighlights = searchVault(index, 'principles', { types: ['highlight'] });
assert.equal(filteredHighlights.length, 1);
assert.equal(filteredHighlights[0].type, 'highlight');

const filteredBook = searchVault(index, 'page', { bookId: 'Books/CAT/Quant.pdf' });
assert.ok(filteredBook.every(hit => hit.bookId === 'Books/CAT/Quant.pdf'));

const noMatch = searchVault(index, 'unicorn');
assert.deepEqual(noMatch, []);

const preview = makePreview('a '.repeat(50) + 'KEYWORD here is the magic', 'keyword');
assert.ok(preview.includes('KEYWORD'));
assert.ok(preview.startsWith('… '));

console.log('library-search tests passed');
