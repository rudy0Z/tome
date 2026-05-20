/**
 * persistence.ts
 *
 * One unified read/write surface for app state.
 *
 * Truth model:
 *   - Desktop (Tauri): vault JSON sidecar `tome_annotations.json` is the truth.
 *     IndexedDB is a hot cache so first paint is instant.
 *   - Browser (no Tauri): IndexedDB is the truth, Markdown export still possible
 *     via "Save bundle" download.
 *
 * Conflict detection:
 *   - We store a (mtime, size, hash) checkpoint after every successful write.
 *   - Before each write we re-stat the file. If the disk has changed
 *     unexpectedly we surface a `ConflictError` rather than silently
 *     stomping the user's Obsidian edits.
 */

import { get as idbGet, set as idbSet } from 'idb-keyval';
import { fnv1aHex, isExternalEdit, makeCheckpoint, planSync } from './conflict.mjs';
import { normalizeAnnotationStore } from './annotation-utils.mjs';
import type { Bookmark, Highlight, Note, OcrPage, BookSession } from '../app/types';

export const isTauri =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export interface AnnotationStoreShape {
  highlights: Highlight[];
  bookmarks: Bookmark[];
  notes: Note[];
  ocrPages: OcrPage[];
  sessions: Record<string, BookSession>;
}

const HOT_CACHE_KEY = 'tome_annotations_hot_v2';
const META_CACHE_KEY = 'tome_meta_hot_v2';
const CHECKPOINT_CACHE_KEY = 'tome_checkpoint_v2';

let lastCheckpoint: ReturnType<typeof makeCheckpoint> | null = null;

export class ConflictError extends Error {
  current: { mtime: number; size: number; exists: boolean };
  constructor(current: { mtime: number; size: number; exists: boolean }) {
    super('Vault sidecar was modified outside Tome');
    this.name = 'ConflictError';
    this.current = current;
  }
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isTauri) return null;
  const { invoke: tauriInvoke } = await import('@tauri-apps/api/core');
  return tauriInvoke<T>(cmd, args);
}

async function readSidecar(): Promise<AnnotationStoreShape | null> {
  if (!isTauri) return null;
  try {
    const raw = await invoke<string>('read_annotations');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return mergeMetaIntoStore(parsed);
  } catch (error) {
    console.warn('[persistence] vault read failed', error);
    return null;
  }
}

async function readMetadata(): Promise<Pick<AnnotationStoreShape, 'sessions'>> {
  if (!isTauri) return { sessions: {} };
  try {
    const raw = await invoke<string>('read_metadata');
    if (!raw) return { sessions: {} };
    const parsed = JSON.parse(raw);
    return { sessions: parsed?.sessions ?? {} };
  } catch {
    return { sessions: {} };
  }
}

function mergeMetaIntoStore(parsed: unknown): AnnotationStoreShape {
  const store = normalizeAnnotationStore(parsed);
  return {
    highlights: store.highlights as Highlight[],
    bookmarks: store.bookmarks as Bookmark[],
    notes: store.notes as Note[],
    ocrPages: store.ocrPages as OcrPage[],
    sessions: {},
  };
}

async function readHotCache(): Promise<AnnotationStoreShape | null> {
  try {
    const cached = await idbGet<AnnotationStoreShape | undefined>(HOT_CACHE_KEY);
    if (!cached) return null;
    return {
      highlights: Array.isArray(cached.highlights) ? cached.highlights : [],
      bookmarks: Array.isArray(cached.bookmarks) ? cached.bookmarks : [],
      notes: Array.isArray(cached.notes) ? cached.notes : [],
      ocrPages: Array.isArray(cached.ocrPages) ? cached.ocrPages : [],
      sessions: cached.sessions ?? {},
    };
  } catch {
    return null;
  }
}

async function readCheckpoint() {
  try {
    const cached = await idbGet<typeof lastCheckpoint>(CHECKPOINT_CACHE_KEY);
    return cached ?? null;
  } catch {
    return null;
  }
}

/**
 * Loads state at boot.
 *
 * Order:
 *   1. IndexedDB hot cache (instant)
 *   2. Vault JSON sidecar (truth on desktop)
 *   3. Metadata cache for sessions
 */
export async function loadInitialState(): Promise<AnnotationStoreShape> {
  const empty: AnnotationStoreShape = {
    highlights: [], bookmarks: [], notes: [], ocrPages: [], sessions: {},
  };

  const hot = (await readHotCache()) ?? empty;
  lastCheckpoint = await readCheckpoint();

  if (!isTauri) {
    return hot;
  }

  const [sidecar, meta] = await Promise.all([readSidecar(), readMetadata()]);
  const truth = sidecar ?? hot;

  return {
    highlights: truth.highlights,
    bookmarks: truth.bookmarks,
    notes: truth.notes,
    ocrPages: truth.ocrPages,
    sessions: meta.sessions ?? hot.sessions ?? {},
  };
}

async function statSidecar(): Promise<{ mtime: number; size: number; exists: boolean }> {
  if (!isTauri) return { mtime: 0, size: 0, exists: false };
  const result = await invoke<{ mtime: number; size: number; exists: boolean }>('stat_annotations');
  return result ?? { mtime: 0, size: 0, exists: false };
}

interface SaveOptions {
  force?: boolean;
  reason?: 'state-change' | 'manual';
}

/**
 * Persist annotations & sessions. Always writes to the IndexedDB cache.
 * On desktop, also writes the vault sidecar with conflict detection.
 *
 * Throws `ConflictError` if the on-disk file was modified externally and
 * the caller didn't pass `force: true`. The UI can catch and prompt.
 */
export async function saveState(
  state: AnnotationStoreShape,
  options: SaveOptions = {},
): Promise<{ wroteSidecar: boolean }> {
  await idbSet(HOT_CACHE_KEY, state);
  await idbSet(META_CACHE_KEY, { sessions: state.sessions });

  if (!isTauri) return { wroteSidecar: false };

  const annotationsPayload = {
    highlights: state.highlights,
    bookmarks: state.bookmarks,
    notes: state.notes,
    ocrPages: state.ocrPages,
    updatedAt: new Date().toISOString(),
  };
  const annotationsJson = JSON.stringify(annotationsPayload, null, 2);
  const newHash = fnv1aHex(annotationsJson);

  const current = await statSidecar();
  if (!options.force && lastCheckpoint && current.exists && isExternalEdit(lastCheckpoint, current)) {
    const decision = planSync({
      lastCheckpoint,
      currentCheckpoint: current,
      hasLocalChanges: true,
    });
    if (decision === 'conflict') {
      throw new ConflictError(current);
    }
  }

  await invoke<void>('write_annotations', { content: annotationsJson });

  const after = await statSidecar();
  lastCheckpoint = makeCheckpoint({ mtime: after.mtime, size: after.size, hash: newHash });
  await idbSet(CHECKPOINT_CACHE_KEY, lastCheckpoint);

  await invoke<void>('write_metadata', {
    content: JSON.stringify({ sessions: state.sessions, updatedAt: new Date().toISOString() }, null, 2),
  });

  return { wroteSidecar: true };
}

export async function pollExternalEdit(): Promise<{ changed: boolean; current: { mtime: number; size: number; exists: boolean } }> {
  const current = await statSidecar();
  const changed = isExternalEdit(lastCheckpoint, current);
  return { changed, current };
}

export async function reloadFromVault(): Promise<AnnotationStoreShape | null> {
  if (!isTauri) return null;
  const sidecar = await readSidecar();
  const meta = await readMetadata();
  if (!sidecar) return null;
  const after = await statSidecar();
  lastCheckpoint = makeCheckpoint({ mtime: after.mtime, size: after.size });
  await idbSet(CHECKPOINT_CACHE_KEY, lastCheckpoint);
  return { ...sidecar, sessions: meta.sessions ?? {} };
}

export async function resetCheckpoint(): Promise<void> {
  lastCheckpoint = null;
  await idbSet(CHECKPOINT_CACHE_KEY, null);
}
