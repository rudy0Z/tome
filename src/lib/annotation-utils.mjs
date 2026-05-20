export const ANNOTATION_STORE_VERSION = 1;

export function normalizeAnnotationStore(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    version: ANNOTATION_STORE_VERSION,
    highlights: normalizeArray(source.highlights),
    notes: normalizeArray(source.notes),
    bookmarks: normalizeArray(source.bookmarks),
    ocrPages: normalizeArray(source.ocrPages),
    updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : '',
  };
}

export function clampPageRect(rect) {
  const x = clamp01(numberOr(rect?.x, 0));
  const y = clamp01(numberOr(rect?.y, 0));
  const width = clamp01(numberOr(rect?.width, 0));
  const height = clamp01(numberOr(rect?.height, 0));
  return {
    x,
    y,
    width: Math.min(width, 1 - x),
    height: Math.min(height, 1 - y),
  };
}

export function createHighlightAnnotation({
  bookId,
  page,
  text,
  color,
  colorName,
  category,
  rects = [],
  source = 'text',
}) {
  return {
    id: `hl_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    type: 'highlight',
    bookId,
    page: positivePage(page),
    text: String(text ?? ''),
    color,
    colorName,
    category,
    rects: rects.map(clampPageRect).filter(rect => rect.width > 0 && rect.height > 0),
    source,
    tags: [],
    date: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    createdAt: new Date().toISOString(),
  };
}

export function createOcrPage({ bookId, page, text, confidence = 0, rect = null }) {
  return {
    id: `ocr_${bookId}_${positivePage(page)}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
    type: 'ocrPage',
    bookId,
    page: positivePage(page),
    text: String(text ?? ''),
    confidence: numberOr(confidence, 0),
    rect: rect ? clampPageRect(rect) : null,
    generatedAt: new Date().toISOString(),
  };
}

export function upsertByBookAndPage(items, next) {
  const key = itemKey(next);
  const without = normalizeArray(items).filter(item => itemKey(item) !== key);
  return [next, ...without];
}

export function toNotebookLmMarkdown({ bookTitle, page, selectedText = '', ocrText = '', note = '' }) {
  const lines = [
    `# ${bookTitle} - Page ${positivePage(page)}`,
    '',
    `Source: ${bookTitle}`,
    `Page: ${positivePage(page)}`,
    `Created: ${new Date().toISOString().split('T')[0]}`,
    '',
  ];

  if (selectedText.trim()) {
    lines.push('## Selected Text', '', selectedText.trim(), '');
  }

  if (ocrText.trim()) {
    lines.push('## OCR Text', '', ocrText.trim(), '');
  }

  if (note.trim()) {
    lines.push('## Note', '', note.trim(), '');
  }

  return lines.join('\n').trimEnd() + '\n';
}

function normalizeArray(value) {
  return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : [];
}

function itemKey(item) {
  return `${item?.bookId ?? ''}:${positivePage(item?.page)}:${item?.type ?? ''}`;
}

function positivePage(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}

function numberOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}
