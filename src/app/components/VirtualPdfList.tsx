import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface Props {
  totalPages: number;
  /** Width of an unscaled page in CSS pixels (before zoom). */
  pageWidth: number;
  /** Height of an unscaled page in CSS pixels. */
  pageHeight: number;
  /** Zoom factor (100 = 1.0). */
  zoom: number;
  /** Vertical gap between pages in CSS pixels at 100%. */
  gap?: number;
  /** Number of extra pages to render above and below the viewport. */
  overscan?: number;
  containerRef: React.RefObject<HTMLElement | null>;
  registerPageRef: (page: number, el: HTMLDivElement | null) => void;
  renderPage: (page: number) => ReactNode;
}

/**
 * Renders a tall virtual stack of PDF pages where only pages that are
 * inside (or near) the viewport are mounted. Each unrendered page still
 * occupies its full height so scroll position and the page-tracking
 * logic in `useReaderScroll` stay accurate.
 *
 * The component intentionally does not change the visual layout once a
 * page is mounted — the stack is the same width and gap whether the
 * page is rendered or not.
 */
export function VirtualPdfList({
  totalPages,
  pageWidth,
  pageHeight,
  zoom,
  gap = 28,
  overscan = 2,
  containerRef,
  registerPageRef,
  renderPage,
}: Props) {
  const scaledHeight = pageHeight * (zoom / 100);
  const scaledGap = Math.max(gap, scaledHeight * 0.04);
  const slotHeight = scaledHeight + scaledGap;

  const [{ start, end }, setRange] = useState({ start: 1, end: Math.min(totalPages, overscan * 2 + 6) });
  const lastRange = useRef({ start, end });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const recompute = () => {
      const { scrollTop, clientHeight } = container as HTMLElement;
      const headerOffset = 88;
      const top = Math.max(0, scrollTop - headerOffset);
      const bottom = scrollTop + clientHeight - headerOffset;
      const firstVisible = Math.max(1, Math.floor(top / slotHeight) + 1);
      const lastVisible = Math.min(totalPages, Math.ceil(bottom / slotHeight) + 1);
      const next = {
        start: Math.max(1, firstVisible - overscan),
        end: Math.min(totalPages, lastVisible + overscan),
      };
      if (next.start !== lastRange.current.start || next.end !== lastRange.current.end) {
        lastRange.current = next;
        setRange(next);
      }
    };

    recompute();
    container.addEventListener('scroll', recompute, { passive: true });
    const ro = new ResizeObserver(recompute);
    ro.observe(container);
    return () => {
      container.removeEventListener('scroll', recompute);
      ro.disconnect();
    };
  }, [containerRef, overscan, slotHeight, totalPages]);

  const pages = useMemo(() => {
    const out: number[] = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }, [start, end]);

  return (
    <div
      style={{
        position: 'relative',
        width: pageWidth * (zoom / 100),
        height: slotHeight * totalPages,
        margin: '0 auto',
      }}
    >
      {pages.map(page => {
        const top = (page - 1) * slotHeight;
        return (
          <div
            key={page}
            ref={el => registerPageRef(page, el)}
            data-page={page}
            style={{
              position: 'absolute',
              top,
              left: 0,
              width: pageWidth * (zoom / 100),
              height: scaledHeight,
            }}
          >
            {renderPage(page)}
          </div>
        );
      })}
    </div>
  );
}
