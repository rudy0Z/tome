import { motion } from 'motion/react';
import { Page } from 'react-pdf';
import type { Highlight, PageRect } from '../types';
import { useState } from 'react';
import type { PointerEvent } from 'react';

interface PDFPageProps {
  pageNumber: number;
  direction?: number;
  isBookLeft?: boolean;
  isBookRight?: boolean;
  highlights?: Highlight[];
  isStatic?: boolean;
  isRegionMode?: boolean;
  onRegionSelected?: (page: number, rect: PageRect) => void;
}

const PAGE_STYLE = {
  width: 595,
  height: 842,
} as const;

export function PDFPage({
  pageNumber,
  direction = 1,
  isBookLeft,
  isBookRight,
  highlights = [],
  isStatic,
  isRegionMode = false,
  onRegionSelected,
}: PDFPageProps) {
  const [dragStart, setDragStart] = useState<PageRect | null>(null);
  const [dragRect, setDragRect] = useState<PageRect | null>(null);
  const boxShadow = isBookLeft
    ? '0 2px 4px rgba(0,0,0,0.12), 0 12px 32px rgba(0,0,0,0.18), inset -12px 0 24px -12px rgba(0,0,0,0.06)'
    : isBookRight
    ? '0 2px 4px rgba(0,0,0,0.12), 0 12px 32px rgba(0,0,0,0.18), inset 12px 0 24px -12px rgba(0,0,0,0.06)'
    : '0 2px 4px rgba(0,0,0,0.08), 0 12px 32px rgba(0,0,0,0.14), 0 32px 64px -16px rgba(0,0,0,0.10)';

  const sharedClass = "bg-card relative overflow-hidden select-text cursor-text";
  const sharedStyle = { ...PAGE_STYLE, boxShadow };

  const getRelativePoint = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
      width: 0,
      height: 0,
    };
  };

  const startRegion = (event: PointerEvent<HTMLDivElement>) => {
    if (!isRegionMode) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getRelativePoint(event);
    setDragStart(point);
    setDragRect(point);
  };

  const moveRegion = (event: PointerEvent<HTMLDivElement>) => {
    if (!isRegionMode || !dragStart) return;
    const point = getRelativePoint(event);
    setDragRect({
      x: Math.min(dragStart.x, point.x),
      y: Math.min(dragStart.y, point.y),
      width: Math.abs(point.x - dragStart.x),
      height: Math.abs(point.y - dragStart.y),
    });
  };

  const finishRegion = () => {
    if (!isRegionMode || !dragRect) return;
    if (dragRect.width > 0.01 && dragRect.height > 0.01) {
      onRegionSelected?.(pageNumber, dragRect);
    }
    setDragStart(null);
    setDragRect(null);
  };

  const pageContent = (
    <div className="relative w-full h-full pdf-page-surface" data-pdf-page-surface={pageNumber}>
      <Page 
        pageNumber={pageNumber} 
        width={595} 
        renderTextLayer={true} 
        renderAnnotationLayer={false}
        className="absolute inset-0"
        loading={<div className="w-full h-full bg-card animate-pulse" />}
      />
      <div className="absolute inset-0 pointer-events-none z-[8]">
        {highlights.flatMap(h => (h.rects ?? []).map((rect, index) => (
          <div
            key={`${h.id}-${index}`}
            className="pdf-highlight-rect"
            title={h.text}
            style={{
              left: `${rect.x * 100}%`,
              top: `${rect.y * 100}%`,
              width: `${rect.width * 100}%`,
              height: `${rect.height * 100}%`,
              background: h.color,
            }}
          />
        )))}
      </div>
      {highlights.length > 0 && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 pointer-events-none z-10">
          <div className="px-2 py-0.5 rounded-full mono-label"
            style={{ background: 'var(--highlight-yellow)', fontSize: '0.55rem', color: 'rgba(0,0,0,0.7)' }}>
            {highlights.length} highlight{highlights.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
      {isBookLeft && (
        <div className="absolute top-0 right-0 bottom-0 w-8 pointer-events-none z-10"
          style={{ background: 'linear-gradient(to left, rgba(0,0,0,0.04), transparent)' }} />
      )}
      {isBookRight && (
        <div className="absolute top-0 left-0 bottom-0 w-8 pointer-events-none z-10"
          style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.04), transparent)' }} />
      )}
      {isRegionMode && (
        <div
          className="absolute inset-0 z-20 cursor-crosshair"
          onPointerDown={startRegion}
          onPointerMove={moveRegion}
          onPointerUp={finishRegion}
          onPointerCancel={finishRegion}
        >
          {dragRect && (
            <div
              className="pdf-region-draft"
              style={{
                left: `${dragRect.x * 100}%`,
                top: `${dragRect.y * 100}%`,
                width: `${dragRect.width * 100}%`,
                height: `${dragRect.height * 100}%`,
              }}
            />
          )}
        </div>
      )}
    </div>
  );

  if (isStatic) {
    return (
      <div className={sharedClass} style={sharedStyle}>
        {pageContent}
      </div>
    );
  }

  const variants = {
    initial: (dir: number) => ({
      opacity: 0,
      rotateY: dir > 0 ? (isBookLeft ? 40 : 24) : (isBookRight ? -40 : -24),
      x: dir > 0 ? 32 : -32,
      scale: 0.97,
    }),
    animate: {
      opacity: 1, rotateY: 0, x: 0, scale: 1,
      transition: { type: 'spring' as const, stiffness: 220, damping: 28, mass: 1.1 },
    },
    exit: (dir: number) => ({
      opacity: 0,
      rotateY: dir > 0 ? (isBookRight ? -40 : -24) : (isBookLeft ? 40 : 24),
      x: dir > 0 ? -32 : 32,
      scale: 0.97,
      transition: { type: 'spring' as const, stiffness: 220, damping: 28 },
    }),
  };

  return (
    <motion.div
      custom={direction}
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      className={sharedClass}
      style={sharedStyle}
    >
      {pageContent}
    </motion.div>
  );
}
