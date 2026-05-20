import assert from 'node:assert/strict';
import { bookAnalytics, vaultAnalytics, topTags, computeStreak } from './analytics.mjs';

const today = new Date();
const yest = new Date(today.getTime() - 86_400_000);

const books = [
  { relativePath: 'Books/CAT/Quant.pdf', title: 'CAT Quant', totalPages: 200 },
  { relativePath: 'Books/CEED/Theory.pdf', title: 'Design Theory', totalPages: 100 },
];

const highlights = [
  { id: 'h1', bookId: 'Books/CAT/Quant.pdf', page: 5, text: 'x', colorName: 'Doubt', tags: ['cat', 'counting'], createdAt: today.toISOString() },
  { id: 'h2', bookId: 'Books/CAT/Quant.pdf', page: 7, text: 'y', colorName: 'Important', tags: ['counting'], createdAt: yest.toISOString() },
  { id: 'h3', bookId: 'Books/CEED/Theory.pdf', page: 2, text: 'z', colorName: 'Design Ref', tags: [], createdAt: today.toISOString() },
];

const notes = [
  { id: 'n1', bookId: 'Books/CAT/Quant.pdf', page: 5, type: 'cat-mistake', content: 'wrong', tags: '#counting', savedAt: today.toISOString() },
  { id: 'n2', bookId: 'Books/CAT/Quant.pdf', page: 6, type: 'concept', content: 'good', tags: '', savedAt: today.toISOString() },
];

const bookmarks = [
  { id: 'b1', bookId: 'Books/CAT/Quant.pdf', page: 8, label: 'a' },
];

const sessions = {
  'Books/CAT/Quant.pdf': { totalPages: 200, lastPage: 50, pagesVisited: [1, 2, 3, 4, 5] },
  'Books/CEED/Theory.pdf': { totalPages: 100, lastPage: 0, pagesVisited: [] },
};

const oneBook = bookAnalytics(books[0], {
  highlights, notes, bookmarks,
  session: sessions['Books/CAT/Quant.pdf'],
});
assert.equal(oneBook.progressPct, 25);
assert.equal(oneBook.pagesVisited, 5);
assert.equal(oneBook.highlights, 2);
assert.equal(oneBook.mistakes, 1);
assert.equal(oneBook.doubts, 1);
assert.equal(oneBook.mistakeDensity, 20, 'mistake density per 100 pages');

const ceed = bookAnalytics(books[1], { highlights, notes, bookmarks, session: sessions['Books/CEED/Theory.pdf'] });
assert.equal(ceed.coveragePct, 0);
assert.equal(ceed.mistakeDensity, 0);

const vault = vaultAnalytics(books, { highlights, notes, bookmarks });
assert.equal(vault.perBook.length, 2);
assert.equal(vault.totals.highlights, 3);
assert.equal(vault.totals.notes, 2);
assert.equal(vault.totals.mistakes, 1);
assert.ok(vault.weakestBooks.length >= 1);

const tags = topTags(highlights, notes);
assert.ok(tags.find(t => t.tag === 'counting'));

const streak = computeStreak(notes, highlights);
assert.ok(streak >= 1, 'streak counts at least today');

console.log('analytics tests passed');
