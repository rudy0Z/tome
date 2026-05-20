/**
 * browser-pdf.ts
 *
 * In-browser PDF support so `npm run dev` is genuinely useful for UI work
 * and so the same UI binary works as a hosted demo.
 *
 * We mimic the Tauri vault contract: each "book" carries a `relativePath`
 * that the reader can pass into `getPdfFileSource`. For browser-loaded
 * PDFs, the relative path is a synthetic key like
 * `local:<filename>:<size>` and the bytes are stored in IndexedDB so
 * they survive a refresh.
 */

import { get as idbGet, set as idbSet, del as idbDel, keys as idbKeys } from 'idb-keyval';

const BOOK_PREFIX = 'local-pdf:';

export interface LocalBook {
  relativePath: string;
  title: string;
  category: string;
  size: number;
  modified: number;
}

interface StoredBook extends LocalBook {
  bytes: Uint8Array;
}

function keyFor(relativePath: string) {
  if (relativePath.startsWith(BOOK_PREFIX)) return relativePath;
  return `${BOOK_PREFIX}${relativePath}`;
}

export async function listLocalBooks(): Promise<LocalBook[]> {
  const allKeys = (await idbKeys()) as string[];
  const out: LocalBook[] = [];
  for (const key of allKeys) {
    if (typeof key !== 'string' || !key.startsWith(BOOK_PREFIX)) continue;
    const stored = await idbGet<StoredBook>(key);
    if (!stored) continue;
    out.push({
      relativePath: stored.relativePath,
      title: stored.title,
      category: stored.category,
      size: stored.size,
      modified: stored.modified,
    });
  }
  return out;
}

export async function importLocalPdf(file: File, category = 'Local'): Promise<LocalBook | null> {
  if (!file || !/\.pdf$/i.test(file.name)) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const relativePath = `${BOOK_PREFIX}${category}/${file.name}:${file.size}`;
  const title = file.name.replace(/\.pdf$/i, '');
  const stored: StoredBook = {
    relativePath,
    title,
    category,
    size: file.size,
    modified: Math.floor(file.lastModified / 1000),
    bytes,
  };
  await idbSet(keyFor(relativePath), stored);
  return {
    relativePath,
    title,
    category,
    size: file.size,
    modified: stored.modified,
  };
}

export async function getLocalPdfBytes(relativePath: string): Promise<Uint8Array | null> {
  if (!relativePath.startsWith(BOOK_PREFIX)) return null;
  const stored = await idbGet<StoredBook>(keyFor(relativePath));
  return stored?.bytes ? new Uint8Array(stored.bytes) : null;
}

export async function removeLocalPdf(relativePath: string): Promise<void> {
  if (!relativePath.startsWith(BOOK_PREFIX)) return;
  await idbDel(keyFor(relativePath));
}

export function isLocalBookPath(path: string): boolean {
  return typeof path === 'string' && path.startsWith(BOOK_PREFIX);
}
