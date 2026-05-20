export function getBookProgress(book, session) {
  const totalPages = positiveInteger(session?.totalPages) ?? 1;
  const lastPage = clamp(positiveInteger(session?.lastPage) ?? 1, 1, totalPages);
  const visited = Array.isArray(session?.pagesVisited)
    ? uniquePages(session.pagesVisited, totalPages)
    : [];

  return {
    lastPage,
    totalPages,
    progress: totalPages > 1 ? Math.round((lastPage / totalPages) * 100) : 0,
    pagesRead: visited.length,
    lastStudied: session ? 'In progress' : 'New',
  };
}

export function getLibraryMetrics(books) {
  const activeBooks = books.filter(book => book.progress > 0);
  const pagesRead = books.reduce((sum, book) => sum + book.pagesRead, 0);
  const annotations = books.reduce(
    (sum, book) => sum + book.highlights + book.notes + book.bookmarks,
    0,
  );
  const nextBook = [...books]
    .filter(book => book.progress > 0 && book.progress < 100)
    .sort((a, b) => b.progress - a.progress)[0] ?? books[0] ?? null;

  return {
    totalBooks: books.length,
    activeBooks: activeBooks.length,
    pagesRead,
    annotations,
    nextBookId: nextBook?.id ?? null,
  };
}

function positiveInteger(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function uniquePages(pages, totalPages) {
  return [...new Set(
    pages
      .filter(page => Number.isFinite(page))
      .map(page => clamp(Math.floor(page), 1, totalPages)),
  )];
}
