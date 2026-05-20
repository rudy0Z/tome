/**
 * library-search.mjs
 *
 * Pure helpers for vault-wide search: query across every highlight, note,
 * bookmark, and OCR extract in a single in-memory index.
 *
 * Returned hits are ranked by simple but predictable rules:
 *   1. Exact phrase matches outrank token matches.
 *   2. Title / heading matches outrank body matches.
 *   3. More recent items rank higher when scores tie.
 *
 * The search index is cheap to build (linear in the number of items) so
 * we rebuild on every state change rather than maintaining a delta index.
 */

const TYPE_RANK = {
  highlight: 3,
  note: 4,
  bookmark: 2,
  ocr: 1,
};

/**
 * Build the in-memory index from the four collections held in app state.
 * Returns a flat list of `SearchEntry` objects. We keep the full original
 * record on each entry so the UI can navigate to its source.
 */
export function buildVaultIndex({ highlights = [], notes = [], bookmarks = [], ocrPages = [], books = [] } = {}) {
  const titleByBook = new Map();
  for (const book of books) {
    if (book?.relativePath) titleByBook.set(book.relativePath, book.title ?? book.relativePath);
  }
  const titleFor = (id) => titleByBook.get(id) ?? id ?? '';

  const entries = [];

  for (const h of highlights) {
    entries.push({
      id: h.id,
      type: 'highlight',
      bookId: h.bookId,
      bookTitle: titleFor(h.bookId),
      page: h.page,
      title: `${h.colorName ?? 'Highlight'} on page ${h.page}`,
      body: h.text ?? '',
      tags: Array.isArray(h.tags) ? h.tags : [],
      timestamp: h.createdAt ?? h.date ?? '',
      source: h,
    });
  }

  for (const n of notes) {
    entries.push({
      id: n.id,
      type: 'note',
      bookId: n.bookId,
      bookTitle: titleFor(n.bookId),
      page: n.page,
      title: n.title || `${n.type ?? 'Note'} on page ${n.page}`,
      body: [n.content, n.selectedText, n.ocrText, ...(n.extra ? Object.values(n.extra) : [])]
        .filter(Boolean)
        .join('\n'),
      tags: typeof n.tags === 'string' ? n.tags.split(/\s+/).filter(Boolean) : [],
      timestamp: n.savedAt ?? '',
      source: n,
    });
  }

  for (const b of bookmarks) {
    entries.push({
      id: b.id,
      type: 'bookmark',
      bookId: b.bookId,
      bookTitle: titleFor(b.bookId),
      page: b.page,
      title: b.label || `Bookmark on page ${b.page}`,
      body: b.note ?? '',
      tags: b.category ? [b.category] : [],
      timestamp: b.date ?? '',
      source: b,
    });
  }

  for (const o of ocrPages) {
    entries.push({
      id: o.id,
      type: 'ocr',
      bookId: o.bookId,
      bookTitle: titleFor(o.bookId),
      page: o.page,
      title: `OCR text on page ${o.page}`,
      body: o.text ?? '',
      tags: [],
      timestamp: o.generatedAt ?? '',
      source: o,
    });
  }

  return entries;
}

/**
 * Search the index. Empty / whitespace queries return [].
 *
 * Options:
 *   limit          maximum hits to return (default 50)
 *   types          optional Set / array — restricts hit types
 *   bookId         optional — restrict to one book
 */
export function searchVault(index, rawQuery, { limit = 50, types, bookId } = {}) {
  const query = String(rawQuery ?? '').trim();
  if (!query) return [];

  const lowered = query.toLowerCase();
  const tokens = lowered.split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];

  const typeFilter = types ? new Set(types) : null;

  const hits = [];
  for (const entry of index) {
    if (typeFilter && !typeFilter.has(entry.type)) continue;
    if (bookId && entry.bookId !== bookId) continue;

    const titleLower = entry.title.toLowerCase();
    const bodyLower = entry.body.toLowerCase();
    const tagLower = entry.tags.join(' ').toLowerCase();
    const haystack = `${titleLower}\n${bodyLower}\n${tagLower}`;

    let score = 0;
    if (haystack.includes(lowered)) score += 8;
    let matchedAll = true;
    for (const token of tokens) {
      if (titleLower.includes(token)) score += 4;
      else if (bodyLower.includes(token)) score += 2;
      else if (tagLower.includes(token)) score += 3;
      else { matchedAll = false; break; }
    }
    if (!matchedAll) continue;

    score += TYPE_RANK[entry.type] ?? 0;
    hits.push({
      ...entry,
      score,
      preview: makePreview(entry.body, lowered),
    });
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.timestamp && b.timestamp) {
      if (a.timestamp < b.timestamp) return 1;
      if (a.timestamp > b.timestamp) return -1;
    }
    return (a.bookTitle ?? '').localeCompare(b.bookTitle ?? '');
  });

  return hits.slice(0, limit);
}

/**
 * Snip a 140-ish character preview around the first match.
 */
export function makePreview(body, lowered) {
  const text = String(body ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  if (!lowered) return text.slice(0, 160);
  const idx = text.toLowerCase().indexOf(lowered);
  if (idx < 0) return text.slice(0, 160);
  const start = Math.max(0, idx - 50);
  const end = Math.min(text.length, idx + lowered.length + 110);
  const snippet = text.slice(start, end);
  return (start > 0 ? '… ' : '') + snippet + (end < text.length ? ' …' : '');
}
