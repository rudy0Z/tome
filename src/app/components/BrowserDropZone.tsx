import { useCallback, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { importLocalPdf } from '../../lib/browser-pdf';

interface Props {
  onAdded: () => void;
}

/**
 * In-browser PDF importer. Visible only when the app runs without the
 * Tauri shell — supports drag-drop and click-to-pick.
 */
export function BrowserDropZone({ onAdded }: Props) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    let added = false;
    for (const file of Array.from(files)) {
      if (await importLocalPdf(file, 'Local')) added = true;
    }
    if (added) onAdded();
  }, [onAdded]);

  return (
    <GlassPanel
      variant="soft"
      className="rounded-2xl p-6"
      style={{
        borderStyle: 'dashed',
        outline: over ? '2px solid var(--accent)' : 'none',
        outlineOffset: 4,
      }}
      onDragOver={event => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={event => {
        event.preventDefault();
        setOver(false);
        handleFiles(event.dataTransfer?.files ?? null);
      }}
    >
      <div className="flex flex-col items-center text-center gap-3">
        <Upload className="w-8 h-8 text-muted-foreground" strokeWidth={1.6} />
        <div>
          <strong style={{ fontSize: '1rem' }}>Drop a PDF or click to import</strong>
          <div className="mono-label text-muted-foreground mt-1">
            In the desktop build PDFs live in your vault. Here they live in browser cache.
          </div>
        </div>
        <button className="btn-accent" onClick={() => inputRef.current?.click()}>
          <Upload className="w-3.5 h-3.5" />
          Choose PDF
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          className="sr-only"
          onChange={event => handleFiles(event.target.files)}
        />
      </div>
    </GlassPanel>
  );
}
