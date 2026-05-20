/**
 * vault.ts — Tauri ↔ vault bridge.
 *
 * This module owns the direct RPC surface used by components. Persistence
 * of the central annotation/session store lives in `persistence.ts`. PDF
 * file resolution falls back to `browser-pdf.ts` when running outside
 * Tauri so the same UI works in both shells.
 */

import { createPdfFileSource, normalizePdfBytes } from './pdf-utils.mjs';
import { getLocalPdfBytes, isLocalBookPath, listLocalBooks } from './browser-pdf';
import { isTauri } from './persistence';
import type { Highlight, Note, Bookmark, VaultBook } from '../app/types';

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isTauri) return null;
  const { invoke: tauriInvoke } = await import('@tauri-apps/api/core');
  return tauriInvoke<T>(cmd, args);
}

let cachedVaultPath = '';
export async function getVaultPath(): Promise<string> {
  if (!isTauri) return 'In-browser cache (IndexedDB)';
  if (cachedVaultPath) return cachedVaultPath;
  cachedVaultPath = (await invoke<string>('get_vault_path')) ?? 'TomeVault';
  return cachedVaultPath;
}

export async function setVaultPath(path: string): Promise<void> {
  if (!isTauri) return;
  await invoke<void>('set_vault_path', { path });
  cachedVaultPath = path;
}

/** Returns true if the user has already chosen a vault path (not a first run). */
export async function hasVaultConfig(): Promise<boolean> {
  if (!isTauri) return true; // Browser: skip first-run screen, IndexedDB handles storage
  return (await invoke<boolean>('has_vault_config')) ?? false;
}

export async function pickVaultFolder(): Promise<string | null> {
  if (!isTauri) return null;
  try {
    return (await invoke<string>('pick_vault_folder')) ?? null;
  } catch {
    return null;
  }
}

export async function importPdf(targetCategory: string): Promise<string | null> {
  if (!isTauri) return null;
  try {
    return await invoke<string>('import_pdf', { targetCategory });
  } catch (err) {
    console.error('Failed to import PDF', err);
    return null;
  }
}

export async function renamePdf(oldRelativePath: string, newTitle: string): Promise<string | null> {
  if (!isTauri) return null;
  try {
    return await invoke<string>('rename_pdf', { oldRelativePath, newTitle });
  } catch (err) {
    console.error('Failed to rename PDF', err);
    return null;
  }
}

export async function listBooks(): Promise<VaultBook[]> {
  if (isTauri) {
    const result = (await invoke<VaultBook[]>('list_books')) ?? [];
    return result.map(b => ({ ...b, source: 'vault' as const }));
  }
  const local = await listLocalBooks();
  return local.map(b => ({ ...b, source: 'local' as const }));
}

export async function readPdfBytes(relativePath: string): Promise<Uint8Array | null> {
  if (isLocalBookPath(relativePath)) {
    return getLocalPdfBytes(relativePath);
  }
  if (!isTauri) return null;
  try {
    const bytes = await invoke<unknown>('read_pdf', { relativePath });
    return normalizePdfBytes(bytes);
  } catch (err) {
    console.error('Failed to read PDF bytes:', err);
    return null;
  }
}

export type PdfFileSource = string | { data: Uint8Array };

export async function getPdfFileSource(relativePath: string): Promise<PdfFileSource | null> {
  const bytes = await readPdfBytes(relativePath);
  const byteSource = createPdfFileSource(bytes);
  if (byteSource) return byteSource;

  if (!isTauri) return null;
  try {
    const absolutePath = await invoke<string>('get_pdf_file_path', { relativePath });
    if (!absolutePath) return null;
    const { convertFileSrc } = await import('@tauri-apps/api/core');
    return convertFileSrc(absolutePath);
  } catch (urlErr) {
    console.warn('Failed to create PDF asset URL:', urlErr);
    return null;
  }
}

export async function saveOcrExtractToVault(bookTitle: string, page: number, content: string): Promise<void> {
  if (!isTauri) return;
  await invoke<void>('write_ocr_extract', { bookTitle, page, content });
}

export async function saveHighlightsToVault(
  bookId: string,
  bookTitle: string,
  highlights: Highlight[],
): Promise<void> {
  if (!isTauri || !highlights.length) return;
  const lines: string[] = [
    `# ${bookTitle} — Highlights`,
    ``,
    `Source: ${bookTitle}`,
    `Last updated: ${new Date().toISOString().split('T')[0]}`,
    ``,
    `---`,
    ``,
  ];

  const byPage = new Map<number, Highlight[]>();
  for (const h of highlights) {
    if (!byPage.has(h.page)) byPage.set(h.page, []);
    byPage.get(h.page)!.push(h);
  }

  for (const [page, pageHighlights] of [...byPage.entries()].sort((a, b) => a[0] - b[0])) {
    lines.push(`## Page ${page}`);
    lines.push(``);
    for (const h of pageHighlights) {
      lines.push(`### ${h.colorName} — ${h.category}`);
      lines.push(``);
      lines.push(`> ${h.text}`);
      lines.push(``);
      lines.push(`- Source: ${bookTitle}, Page ${page}`);
      lines.push(`- Created: ${h.date}`);
      if (h.tags?.length) lines.push(`- Tags: ${h.tags.join(', ')}`);
      lines.push(``);
      lines.push(`---`);
      lines.push(``);
    }
  }

  await invoke<void>('write_annotation', { bookId, bookTitle, content: lines.join('\n') });
}

export async function saveNoteToVault(note: Note, bookTitle: string): Promise<void> {
  if (!isTauri) return;
  const lines: string[] = [];
  const dateStr = new Date().toISOString().split('T')[0];

  if (note.type === 'page') {
    lines.push(`# Page Note — ${bookTitle} P${note.page}`);
    lines.push(``);
    lines.push(`Source: ${bookTitle}`);
    lines.push(`Page: ${note.page}`);
    lines.push(`Date: ${dateStr}`);
    lines.push(``, `---`, ``);
    if (note.selectedText) lines.push(`## Selected Text`, ``, `> ${note.selectedText}`, ``);
    if (note.ocrText) lines.push(`## OCR Text`, ``, note.ocrText, ``);
    lines.push(note.content);
    if (note.tags) lines.push('', note.tags);
  } else if (note.type === 'concept') {
    lines.push(`# ${note.title || 'Concept'} — ${bookTitle}`);
    lines.push(``, `Source: ${bookTitle}`, `Page: ${note.page}`, `Date: ${dateStr}`, ``, `---`, ``);
    lines.push(note.content);
    if (note.tags) lines.push('', note.tags);
  } else if (note.type === 'cat-mistake') {
    lines.push(`## CAT Mistake`);
    lines.push(``, `Source: ${bookTitle}`, `Page: ${note.page}`, ``);
    lines.push(`Mistake type: ${note.extra?.mistakeType ?? ''}`, ``);
    lines.push(`What I did wrong:`, note.extra?.wrong ?? '', ``);
    lines.push(`Correct approach:`, note.content, ``);
    lines.push(`Tags: #cat #mistake`);
  } else if (note.type === 'ceed-design') {
    lines.push(`## CEED Design Note`);
    lines.push(``, `Topic: ${note.title ?? ''}`, `Source: ${bookTitle}`, `Page: ${note.page}`, ``);
    lines.push(`Core idea:`, note.extra?.coreIdea ?? '', ``);
    lines.push(`Visual observation:`, note.content, ``);
    lines.push(`Tags: ${note.tags || '#ceed #design'}`);
  }

  await invoke<void>('write_note', {
    noteType: note.type,
    bookTitle,
    page: note.page,
    content: lines.join('\n'),
  });
}

export async function saveBookmarksToVault(bookTitle: string, bookmarks: Bookmark[]): Promise<void> {
  if (!isTauri || !bookmarks.length) return;
  const lines: string[] = [
    `# ${bookTitle} — Bookmarks`,
    ``,
    `Source: ${bookTitle}`,
    `Last updated: ${new Date().toISOString().split('T')[0]}`,
    ``,
    `---`,
    ``,
  ];
  for (const b of [...bookmarks].sort((a, z) => a.page - z.page)) {
    lines.push(`- **Page ${b.page}** — ${b.label} _(${b.category})_`);
    if (b.note) lines.push(`  > ${b.note}`);
  }
  await invoke<void>('write_bookmarks', { bookTitle, content: lines.join('\n') });
}

/**
 * Write one NotebookLM-ready Markdown file. Returns the absolute path
 * the file was written to, or `null` in the browser shell.
 */
export async function writeNotebookLmFile(
  folder: string,
  filename: string,
  content: string,
): Promise<string | null> {
  if (!isTauri) {
    triggerBrowserDownload(filename, content);
    return null;
  }
  return (await invoke<string>('write_notebooklm_export', { folder, filename, content })) ?? null;
}

export async function revealInOs(relative = ''): Promise<void> {
  if (!isTauri) return;
  await invoke<void>('reveal_in_os', { relative });
}

function triggerBrowserDownload(filename: string, content: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
