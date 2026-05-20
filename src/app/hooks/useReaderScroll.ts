import { useCallback, useEffect, useRef, useState } from 'react';
import { clampPage } from '../../lib/pdf-utils.mjs';

interface Options {
  containerRef: React.RefObject<HTMLElement | null>;
  pageRefs: React.MutableRefObject<Map<number, HTMLElement>>;
  initialPage: number;
  initialScrollTop: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
  onScrollChange?: (scrollTop: number) => void;
  topPadding?: number;
  enabled: boolean;
}

const DEFAULT_TOP_PADDING = 88;

/**
 * Owns scroll tracking, programmatic scroll-to-page, and saved-position
 * restoration. Keeping this in a hook lets us swap to virtualized rendering
 * without changing the reader component's API surface.
 */
export function useReaderScroll(options: Options) {
  const {
    containerRef, pageRefs, initialPage, initialScrollTop, totalPages,
    onPageChange, onScrollChange, topPadding = DEFAULT_TOP_PADDING, enabled,
  } = options;

  const [currentPage, setCurrentPage] = useState(initialPage);
  const programmatic = useRef(false);
  const restored = useRef(false);
  const pendingPage = useRef<number | null>(null);

  const scrollToPage = useCallback((page: number, smooth = true) => {
    const clamped = clampPage(page, totalPages);
    const container = containerRef.current;
    const target = pageRefs.current.get(clamped);
    if (!container || !target) {
      pendingPage.current = clamped;
      setCurrentPage(clamped);
      return;
    }
    programmatic.current = true;
    container.scrollTo({
      top: target.offsetTop - topPadding + 8,
      behavior: smooth ? 'smooth' : 'auto',
    });
    setCurrentPage(clamped);
    onPageChange?.(clamped);
    setTimeout(() => { programmatic.current = false; }, smooth ? 600 : 0);
  }, [containerRef, onPageChange, pageRefs, topPadding, totalPages]);

  useEffect(() => {
    if (!enabled || restored.current) return;
    const container = containerRef.current;
    if (!container) return;
    requestAnimationFrame(() => {
      if (initialScrollTop > 0) {
        container.scrollTo({ top: initialScrollTop });
      } else {
        scrollToPage(initialPage, false);
      }
      restored.current = true;
    });
  }, [containerRef, enabled, initialPage, initialScrollTop, scrollToPage]);

  useEffect(() => {
    const page = pendingPage.current;
    if (page == null) return;
    const target = pageRefs.current.get(page);
    if (!target || !containerRef.current) return;
    pendingPage.current = null;
    scrollToPage(page);
  });

  const handleScroll = useCallback(() => {
    if (programmatic.current || !containerRef.current || !enabled) return;
    const containerTop = containerRef.current.getBoundingClientRect().top;
    const targetY = containerTop + topPadding + 40;

    let closest = currentPage;
    let dist = Infinity;
    pageRefs.current.forEach((el, page) => {
      const rect = el.getBoundingClientRect();
      const d = Math.abs(rect.top - targetY);
      if (d < dist) { dist = d; closest = page; }
    });

    if (closest !== currentPage) {
      setCurrentPage(closest);
      onPageChange?.(closest);
    }
    onScrollChange?.(containerRef.current.scrollTop);
  }, [containerRef, currentPage, enabled, onPageChange, onScrollChange, pageRefs, topPadding]);

  return { currentPage, setCurrentPage, scrollToPage, handleScroll, programmaticRef: programmatic };
}
