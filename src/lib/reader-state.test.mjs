import assert from 'node:assert/strict';
import {
  clampZoom,
  getZoomStep,
  getAnchoredScroll,
  mergeReaderSession,
  getPageWindow,
} from './reader-state.mjs';

assert.equal(clampZoom(20), 50);
assert.equal(clampZoom(125), 125);
assert.equal(clampZoom(400), 300);

assert.equal(getZoomStep(100, 1), 110);
assert.equal(getZoomStep(100, -1), 90);
assert.equal(getZoomStep(297, 1), 300);

assert.deepEqual(
  getAnchoredScroll({
    previousZoom: 100,
    nextZoom: 200,
    scrollLeft: 10,
    scrollTop: 100,
    anchorX: 250,
    anchorY: 300,
  }),
  { left: 270, top: 500 },
);

assert.deepEqual(
  mergeReaderSession(
    { lastPage: 2, totalPages: 10, pagesVisited: [1, 2] },
    { page: 5, totalPages: 12, scrollTop: 840, zoom: 140, viewMode: 'continuous' },
  ),
  {
    lastPage: 5,
    totalPages: 12,
    pagesVisited: [1, 2, 5],
    scrollTop: 840,
    zoom: 140,
    viewMode: 'continuous',
  },
);

assert.deepEqual(getPageWindow({ page: 1, totalPages: 20, preload: 18 }), { start: 1, end: 19 });
assert.deepEqual(getPageWindow({ page: 18, totalPages: 20, preload: 18 }), { start: 1, end: 20 });
