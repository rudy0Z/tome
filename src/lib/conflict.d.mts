export interface Checkpoint {
  mtime: number | null;
  size: number | null;
  hash: string | null;
}

export function makeCheckpoint(input?: Partial<Checkpoint> | null): Checkpoint;
export function isExternalEdit(prev: Partial<Checkpoint> | null | undefined, current: Partial<Checkpoint> | null | undefined): boolean;
export function planSync(args: {
  lastCheckpoint: Partial<Checkpoint> | null;
  currentCheckpoint: Partial<Checkpoint> | null;
  hasLocalChanges: boolean;
}): 'safe-write' | 'no-local-changes' | 'conflict';
export function fnv1aHex(input: unknown): string;
