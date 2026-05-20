import { useEffect, useRef } from 'react';

interface Options {
  enabled: boolean;
  /** Idle time in ms after which we stop counting */
  idleTimeoutMs?: number;
  /** Called every `tickMs` with delta milliseconds since the last tick. */
  onTick: (deltaMs: number) => void;
  /** How often to flush accumulated time to the parent. */
  tickMs?: number;
}

/**
 * Tracks active reading time. Pauses on tab blur, idle, or when `enabled`
 * is false. Useful for the per-book "time on book" stat.
 */
export function useReadingTime({ enabled, idleTimeoutMs = 60_000, onTick, tickMs = 5_000 }: Options) {
  const lastActiveRef = useRef<number>(Date.now());
  const accumulatedRef = useRef(0);
  const flushRef = useRef(onTick);
  flushRef.current = onTick;

  useEffect(() => {
    if (!enabled) return;
    let lastTick = performance.now();
    let raf = 0;

    const flush = () => {
      if (accumulatedRef.current > 0) {
        flushRef.current(accumulatedRef.current);
        accumulatedRef.current = 0;
      }
    };

    const interval = window.setInterval(() => {
      const now = performance.now();
      const idleFor = Date.now() - lastActiveRef.current;
      if (idleFor < idleTimeoutMs && document.visibilityState === 'visible') {
        accumulatedRef.current += Math.max(0, now - lastTick);
      }
      lastTick = now;
      flush();
    }, tickMs);

    const onActivity = () => {
      lastActiveRef.current = Date.now();
    };

    window.addEventListener('mousemove', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    window.addEventListener('scroll', onActivity, true);
    document.addEventListener('visibilitychange', onActivity);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('scroll', onActivity, true);
      document.removeEventListener('visibilitychange', onActivity);
      cancelAnimationFrame(raf);
      flush();
    };
  }, [enabled, idleTimeoutMs, tickMs]);
}
