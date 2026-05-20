/**
 * conflict.mjs
 *
 * Detect external edits to vault sidecar files. We don't try to do a true
 * three-way merge — we only report conflicts so the UI can prompt the user
 * to reload or overwrite.
 *
 * A "checkpoint" is the (mtime, size) pair we recorded the last time we
 * wrote or read the sidecar. When we go to write again we ask the backend
 * for the current (mtime, size) and compare. If they don't match we have a
 * potential external edit.
 */

export function makeCheckpoint({ mtime, size, hash } = {}) {
  return {
    mtime: Number.isFinite(mtime) ? Math.floor(mtime) : null,
    size: Number.isFinite(size) ? Math.floor(size) : null,
    hash: typeof hash === 'string' ? hash : null,
  };
}

export function isExternalEdit(prev, current) {
  const a = makeCheckpoint(prev || {});
  const b = makeCheckpoint(current || {});
  if (a.mtime == null || b.mtime == null) return false;
  if (a.mtime !== b.mtime) return true;
  if (a.size != null && b.size != null && a.size !== b.size) return true;
  if (a.hash && b.hash && a.hash !== b.hash) return true;
  return false;
}

/**
 * Decide what to do when we want to commit local edits.
 *
 * Returns one of:
 *   'safe-write'        : nothing on disk changed, write straight through
 *   'no-local-changes'  : disk changed but we have no edits to write — reload
 *   'conflict'          : both sides changed — prompt the user
 */
export function planSync({ lastCheckpoint, currentCheckpoint, hasLocalChanges }) {
  const externalEdit = isExternalEdit(lastCheckpoint, currentCheckpoint);
  if (!externalEdit) return 'safe-write';
  if (!hasLocalChanges) return 'no-local-changes';
  return 'conflict';
}

/**
 * Lightweight FNV-1a 32-bit hash, hex-encoded. Cheap to run on every save
 * and good enough to detect content drift; we are not using it for security.
 */
export function fnv1aHex(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
