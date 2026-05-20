import { useEffect, useState } from 'react';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import { pdfjs } from 'react-pdf';
import { getPdfFileSource } from '../../lib/vault';

const CACHE_KEY = 'tome_thumb_v1';
const TARGET_WIDTH = 220;

const inflight = new Map<string, Promise<string | null>>();

async function readCache(): Promise<Record<string, string>> {
  return (await idbGet<Record<string, string>>(CACHE_KEY)) ?? {};
}
async function writeCache(cache: Record<string, string>) {
  await idbSet(CACHE_KEY, cache);
}

async function generateThumbnail(relativePath: string): Promise<string | null> {
  const cache = await readCache();
  if (cache[relativePath]) return cache[relativePath];

  if (inflight.has(relativePath)) return inflight.get(relativePath)!;

  const work = (async () => {
    try {
      const source = await getPdfFileSource(relativePath);
      if (!source) return null;
      const docTask = pdfjs.getDocument(typeof source === 'string' ? source : { data: source.data });
      const doc = await docTask.promise;
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      const scale = TARGET_WIDTH / viewport.width;
      const scaled = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(scaled.width);
      canvas.height = Math.round(scaled.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      await page.render({ canvasContext: ctx, viewport: scaled, canvas }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      const next = await readCache();
      next[relativePath] = dataUrl;
      await writeCache(next);
      page.cleanup();
      await doc.cleanup();
      await doc.destroy();
      return dataUrl;
    } catch (error) {
      console.warn('[thumbnail] failed', relativePath, error);
      return null;
    } finally {
      inflight.delete(relativePath);
    }
  })();

  inflight.set(relativePath, work);
  return work;
}

export function usePdfThumbnail(relativePath: string | null) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!relativePath) {
      setSrc(null);
      return;
    }
    setSrc(null);
    generateThumbnail(relativePath).then(value => {
      if (!cancelled) setSrc(value);
    });
    return () => { cancelled = true; };
  }, [relativePath]);

  return src;
}
