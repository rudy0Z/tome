/**
 * analytics.mjs
 *
 * Pure helpers for study analytics:
 *   - per-book completion %
 *   - mistake density (CAT mistake notes per 100 visited pages)
 *   - reading streak across days
 *   - weakest topics (highlight tags with the most "doubt" / "mistake" colors)
 */

const DAY_MS = 86_400_000;

export function bookAnalytics(book, { highlights = [], notes = [], bookmarks = [], session } = {}) {
  const totalPages = positiveInt(session?.totalPages) ?? positiveInt(book?.totalPages) ?? 1;
  const lastPage = clamp(positiveInt(session?.lastPage) ?? 1, 1, totalPages);
  const visited = Array.isArray(session?.pagesVisited)
    ? unique(session.pagesVisited.filter(Number.isFinite).map(Math.floor))
    : [];

  const bookHighlights = highlights.filter(h => h.bookId === book.relativePath);
  const bookNotes = notes.filter(n => n.bookId === book.relativePath);
  const bookBookmarks = bookmarks.filter(b => b.bookId === book.relativePath);
  const mistakeNotes = bookNotes.filter(n => n.type === 'cat-mistake');
  const doubtHighlights = bookHighlights.filter(h => /doubt/i.test(h.colorName ?? '') || /mistake/i.test(h.colorName ?? ''));

  const mistakeDensity = visited.length
    ? Math.round((mistakeNotes.length / visited.length) * 100)
    : 0;

  return {
    bookId: book.relativePath,
    title: book.title,
    totalPages,
    lastPage,
    pagesVisited: visited.length,
    progressPct: totalPages > 1 ? Math.round((lastPage / totalPages) * 100) : 0,
    coveragePct: totalPages > 1 ? Math.round((visited.length / totalPages) * 100) : 0,
    highlights: bookHighlights.length,
    notes: bookNotes.length,
    bookmarks: bookBookmarks.length,
    mistakes: mistakeNotes.length,
    doubts: doubtHighlights.length,
    mistakeDensity,
  };
}

export function vaultAnalytics(books, payload) {
  const perBook = books.map(book => bookAnalytics(book, payload));
  const total = perBook.reduce((acc, item) => {
    acc.pages += item.pagesVisited;
    acc.highlights += item.highlights;
    acc.notes += item.notes;
    acc.bookmarks += item.bookmarks;
    acc.mistakes += item.mistakes;
    acc.doubts += item.doubts;
    if (item.progressPct >= 100) acc.completed += 1;
    else if (item.progressPct > 0) acc.inProgress += 1;
    return acc;
  }, { pages: 0, highlights: 0, notes: 0, bookmarks: 0, mistakes: 0, doubts: 0, completed: 0, inProgress: 0 });

  const weakestBooks = [...perBook]
    .filter(item => item.mistakes > 0 || item.doubts > 0)
    .sort((a, b) => (b.mistakeDensity + b.doubts) - (a.mistakeDensity + a.doubts))
    .slice(0, 5);

  const weakestTopics = topTags(payload?.highlights ?? [], payload?.notes ?? [], { onlyDoubtful: true });

  return {
    perBook,
    totals: total,
    weakestBooks,
    weakestTopics,
    streakDays: computeStreak(payload?.notes ?? [], payload?.highlights ?? []),
  };
}

export function topTags(highlights, notes, { limit = 5, onlyDoubtful = false } = {}) {
  const counts = new Map();
  const bumpTag = (tag) => {
    const key = String(tag).trim().replace(/^#/, '').toLowerCase();
    if (!key) return;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  };
  for (const h of highlights) {
    if (onlyDoubtful && !/doubt|mistake/i.test(h.colorName ?? '')) continue;
    if (Array.isArray(h.tags)) for (const tag of h.tags) bumpTag(tag);
    if (h.category) bumpTag(h.category);
  }
  for (const n of notes) {
    if (onlyDoubtful && n.type !== 'cat-mistake') continue;
    if (typeof n.tags === 'string') for (const tag of n.tags.split(/\s+/)) bumpTag(tag);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function computeStreak(notes, highlights) {
  const days = new Set();
  for (const item of [...notes, ...highlights]) {
    const ts = item.savedAt || item.createdAt || item.date;
    const d = parseDay(ts);
    if (d != null) days.add(d);
  }
  if (!days.size) return 0;
  const today = startOfDay(Date.now());
  let streak = 0;
  let cursor = today;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= DAY_MS;
  }
  if (streak === 0 && days.has(today - DAY_MS)) {
    cursor = today - DAY_MS;
    while (days.has(cursor)) {
      streak += 1;
      cursor -= DAY_MS;
    }
  }
  return streak;
}

function parseDay(value) {
  if (!value) return null;
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return null;
  return startOfDay(ms);
}

function startOfDay(ms) {
  const d = new Date(ms);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
}

function positiveInt(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function unique(values) {
  return [...new Set(values)];
}
