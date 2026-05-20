import { useEffect } from 'react';

export interface Shortcut {
  /** lowercase key, e.g. 'k', 'arrowright', '+' */
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  /** Whether this shortcut should fire even when an input is focused */
  allowInInput?: boolean;
  handler: (event: KeyboardEvent) => void;
}

const INPUT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (INPUT_TAGS.has(target.tagName)) return true;
  return target.isContentEditable;
}

/**
 * Attach a list of keyboard shortcuts at window level. Skips events that
 * originate inside an input/textarea unless the shortcut opts in.
 */
export function useKeyboardShortcuts(shortcuts: Shortcut[]) {
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const inEditable = isEditable(event.target);
      for (const s of shortcuts) {
        if (inEditable && !s.allowInInput) continue;
        if (event.key.toLowerCase() !== s.key.toLowerCase()) continue;
        if (!!s.ctrl !== event.ctrlKey) continue;
        if (!!s.meta !== event.metaKey) continue;
        if (!!s.shift !== event.shiftKey) continue;
        if (!!s.alt !== event.altKey) continue;
        s.handler(event);
        break;
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [shortcuts]);
}
