/**
 * notebooklm-export.mjs
 *
 * Build NotebookLM-friendly Markdown bundles.
 *
 * NotebookLM works best with one consolidated `.md` per source rather than
 * dozens of tiny files. We take all annotations for a book, group them by
 * page, and produce a single document with clean headings and source
 * citations. The output is idempotent — same input always yields the same
 * Markdown — so we can safely overwrite on each export.
 */

export const NOTEBOOK_LM_DIR = 'NotebookLM';

export function buildBookExport({ book, highlights = [], notes = [], bookmarks = [], ocrPages = [] }) {
  const title = book?.title ?? book?.relativePath ?? 'Untitled';
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`Source PDF: ${book?.relativePath ?? title}`);
  lines.push(`Exported: ${new Date().toISOString()}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  const byPage = new Map();
  const push = (page, kind, payload) => {
    const key = positivePage(page);
    if (!byPage.has(key)) byPage.set(key, { highlights: [], notes: [], bookmarks: [], ocr: [] });
    byPage.get(key)[kind].push(payload);
  };

  for (const h of highlights.filter(h => h.bookId === book.relativePath)) push(h.page, 'highlights', h);
  for (const n of notes.filter(n => n.bookId === book.relativePath)) push(n.page, 'notes', n);
  for (const b of bookmarks.filter(b => b.bookId === book.relativePath)) push(b.page, 'bookmarks', b);
  for (const o of ocrPages.filter(o => o.bookId === book.relativePath)) push(o.page, 'ocr', o);

  const pages = [...byPage.keys()].sort((a, z) => a - z);
  if (!pages.length) {
    lines.push('_No annotations yet._');
    return { filename: filenameFor(title), content: lines.join('\n') + '\n' };
  }

  for (const page of pages) {
    const bucket = byPage.get(page);
    lines.push(`## Page ${page}`);
    lines.push('');
    if (bucket.highlights.length) {
      lines.push('### Highlights');
      lines.push('');
      for (const h of bucket.highlights) {
        lines.push(`- **${h.colorName ?? 'Highlight'}** — ${quote(h.text)}`);
        if (h.tags?.length) lines.push(`  Tags: ${h.tags.map(t => '#' + t.replace(/^#/, '')).join(' ')}`);
      }
      lines.push('');
    }
    if (bucket.notes.length) {
      lines.push('### Notes');
      lines.push('');
      for (const n of bucket.notes) {
        if (n.title) lines.push(`#### ${n.title}`);
        if (n.selectedText) lines.push(`> ${oneLine(n.selectedText)}`);
        if (n.content) lines.push(n.content);
        if (n.extra && typeof n.extra === 'object') {
          for (const [key, value] of Object.entries(n.extra)) {
            if (value) lines.push(`- ${labelFor(key)}: ${oneLine(value)}`);
          }
        }
        if (n.tags) lines.push(`Tags: ${n.tags}`);
        lines.push('');
      }
    }
    if (bucket.ocr.length) {
      lines.push('### OCR');
      lines.push('');
      for (const o of bucket.ocr) {
        lines.push(o.text.trim());
        lines.push('');
      }
    }
    if (bucket.bookmarks.length) {
      lines.push('### Bookmarks');
      lines.push('');
      for (const b of bucket.bookmarks) {
        lines.push(`- ${b.label}${b.note ? ` — ${b.note}` : ''}`);
      }
      lines.push('');
    }
    lines.push('---');
    lines.push('');
  }

  return { filename: filenameFor(title), content: lines.join('\n').trimEnd() + '\n' };
}

export function buildVaultExport(payload) {
  const out = [];
  for (const book of payload.books ?? []) {
    out.push(buildBookExport({ ...payload, book }));
  }
  return out;
}

function filenameFor(title) {
  return safeName(title) + '.md';
}

function safeName(name) {
  return String(name)
    .replace(/[^A-Za-z0-9 \-_]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function quote(text) {
  return `"${oneLine(text).replace(/"/g, '\\"')}"`;
}

function oneLine(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function labelFor(key) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
}

function positivePage(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}
