import { Highlighter, FileText, Copy, X, Check } from 'lucide-react';
import { useState } from 'react';

interface SelectionToolbarProps {
  position: { x: number; y: number };
  selectedText: string;
  onHighlight: (color: string, colorName: string) => void;
  onNote: () => void;
  onClose: () => void;
}

const highlightColors = [
  { name: 'Important', color: 'var(--highlight-yellow)', dot: '#D7B93B' },
  { name: 'Formula',   color: 'var(--highlight-blue)',   dot: '#5FA8BF' },
  { name: 'Doubt',     color: 'var(--highlight-pink)',   dot: '#D7789A' },
  { name: 'Example',   color: 'var(--highlight-green)',  dot: '#8FBF5D' },
  { name: 'Design Ref',color: 'var(--highlight-purple)', dot: '#9A88C7' },
  { name: 'Mistake',   color: 'var(--highlight-red)',    dot: '#C85C53' },
];

export function SelectionToolbar({ position, selectedText, onHighlight, onNote, onClose }: SelectionToolbarProps) {
  const [showColors, setShowColors] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedText);
      setCopied(true);
      setTimeout(() => { setCopied(false); onClose(); }, 800);
    } catch {
      onClose();
    }
  };

  // Keep toolbar on screen horizontally
  const left = Math.max(160, position.x);

  return (
    <div
      className="absolute z-50 pointer-events-none"
      style={{ left, top: position.y - 60, transform: 'translateX(-50%)' }}
    >
      <div className="pointer-events-auto bg-foreground text-primary-foreground rounded-[var(--radius-lg)] p-1 flex items-center gap-0.5" style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.18), 0 1px 4px rgba(0,0,0,0.12)' }}>
        {!showColors ? (
          <>
            <button
              onClick={() => setShowColors(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-background/20 transition-colors"
            >
              <Highlighter className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="mono-label text-background">Highlight</span>
            </button>
            <div className="w-px h-4 bg-background/20" />
            <button
              onClick={onNote}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-background/20 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="mono-label text-background">Note</span>
            </button>
            <div className="w-px h-4 bg-background/20" />
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-background/20 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Copy className="w-3.5 h-3.5" strokeWidth={2.5} />}
              <span className="mono-label text-background">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <div className="w-px h-4 bg-background/20" />
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-background/20 transition-colors text-background/60 hover:text-background"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setShowColors(false)}
              className="p-2 rounded-lg hover:bg-background/20 transition-colors text-background/60 hover:text-background"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
            <div className="w-px h-4 bg-background/20" />
            {highlightColors.map(item => (
              <button
                key={item.name}
                onClick={() => onHighlight(item.color, item.name)}
                title={item.name}
                className="flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-background/20 transition-colors group"
              >
                <div
                  className="w-5 h-5 rounded-md group-hover:scale-110 transition-transform"
                  style={{ backgroundColor: item.dot, border: '1.5px solid rgba(0,0,0,0.15)' }}
                />
                <span className="text-background/70 group-hover:text-background transition-colors" style={{ fontSize: '0.55rem', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
                  {item.name.split(' ')[0]}
                </span>
              </button>
            ))}
          </>
        )}
      </div>
      {/* Arrow pointer */}
      <div className="flex justify-center">
        <div className="w-2.5 h-2.5 bg-foreground rotate-45 -mt-1.5" />
      </div>
    </div>
  );
}
