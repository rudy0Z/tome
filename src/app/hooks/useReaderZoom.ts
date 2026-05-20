import { useCallback, useEffect, useRef, useState } from 'react';
import { clampZoom, getAnchoredScroll, getZoomStep } from '../../lib/reader-state.mjs';

interface Options {
  initialZoom: number;
  containerRef: React.RefObject<HTMLElement | null>;
  onZoomChange?: (zoom: number) => void;
}

interface ZoomApi {
  zoom: number;
  setZoom: (next: number, anchor?: { x?: number; y?: number }) => void;
  step: (direction: 1 | -1, anchor?: { x?: number; y?: number }) => void;
  fitWidth: (pageWidth: number) => void;
  reset: () => void;
}

/**
 * Stable anchored zoom for the reader. Tracks the cursor or pinch
 * centre during wheel/pinch zooms and keeps that point fixed in the
 * viewport while changing scale.
 */
export function useReaderZoom({ initialZoom, containerRef, onZoomChange }: Options): ZoomApi {
  const [zoom, setZoomState] = useState(() => clampZoom(initialZoom));
  const lastGestureScale = useRef(1);

  const setZoom = useCallback<ZoomApi['setZoom']>((next, anchor) => {
    const container = containerRef.current;
    const clamped = clampZoom(next);
    setZoomState(prev => {
      if (clamped === prev || !container) {
        if (clamped !== prev) onZoomChange?.(clamped);
        return clamped;
      }
      const rect = container.getBoundingClientRect();
      const ax = anchor?.x ?? rect.width / 2;
      const ay = anchor?.y ?? rect.height / 2;
      const nextScroll = getAnchoredScroll({
        previousZoom: prev,
        nextZoom: clamped,
        scrollLeft: container.scrollLeft,
        scrollTop: container.scrollTop,
        anchorX: ax,
        anchorY: ay,
      });
      requestAnimationFrame(() => container.scrollTo({ left: nextScroll.left, top: nextScroll.top }));
      onZoomChange?.(clamped);
      return clamped;
    });
  }, [containerRef, onZoomChange]);

  const step = useCallback<ZoomApi['step']>((direction, anchor) => {
    setZoom(getZoomStep(zoom, direction), anchor);
  }, [setZoom, zoom]);

  const fitWidth = useCallback<ZoomApi['fitWidth']>((pageWidth) => {
    const container = containerRef.current;
    if (!container || !pageWidth) return;
    const available = Math.max(320, container.clientWidth - 64);
    setZoom((available / pageWidth) * 100);
  }, [containerRef, setZoom]);

  const reset = useCallback(() => setZoom(100), [setZoom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      step(event.deltaY < 0 ? 1 : -1, {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };
    const onGestureStart = (event: Event) => {
      lastGestureScale.current = (event as Event & { scale?: number }).scale ?? 1;
    };
    const onGestureChange = (event: Event) => {
      event.preventDefault();
      const gesture = event as Event & { scale?: number; clientX?: number; clientY?: number };
      const nextScale = gesture.scale ?? 1;
      const delta = nextScale / lastGestureScale.current;
      if (!Number.isFinite(delta) || Math.abs(delta - 1) < 0.02) return;
      lastGestureScale.current = nextScale;
      const rect = container.getBoundingClientRect();
      setZoom(zoom * delta, {
        x: (gesture.clientX ?? rect.left + rect.width / 2) - rect.left,
        y: (gesture.clientY ?? rect.top + rect.height / 2) - rect.top,
      });
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('gesturestart', onGestureStart);
    container.addEventListener('gesturechange', onGestureChange);
    return () => {
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('gesturestart', onGestureStart);
      container.removeEventListener('gesturechange', onGestureChange);
    };
  }, [containerRef, setZoom, step, zoom]);

  return { zoom, setZoom, step, fitWidth, reset };
}
