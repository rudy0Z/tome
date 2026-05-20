import { motion, AnimatePresence } from 'motion/react';
import { GlassPanel } from './GlassPanel';
import { ACCENT_PRESETS, THEME_PRESETS, useTheme } from '../theme/ThemeProvider';

interface Props {
  open: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
}

export function ThemePicker({ open, onClose, anchorRect }: Props) {
  const { theme, accent, setTheme, setAccent } = useTheme();

  const top = anchorRect ? Math.min(window.innerHeight - 360, anchorRect.bottom + 8) : 80;
  const right = anchorRect ? Math.max(16, window.innerWidth - anchorRect.right) : 16;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="theme-picker"
          className="fixed inset-0 z-[80]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={onClose}
        >
          <motion.div
            initial={{ y: -6, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -6, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute"
            style={{ top, right }}
            onMouseDown={event => event.stopPropagation()}
          >
            <GlassPanel variant="strong" className="theme-picker-panel">
              <div className="mono-label text-muted-foreground" style={{ marginBottom: 8 }}>Theme</div>
              <div className="grid grid-cols-5 gap-2 mb-4">
                {THEME_PRESETS.map(preset => (
                  <button
                    key={preset.name}
                    className="theme-swatch"
                    aria-pressed={theme === preset.name}
                    onClick={() => setTheme(preset.name)}
                  >
                    <span className="theme-preview" style={{ background: preset.preview }} />
                    <span className="mono-label" style={{ fontSize: '0.6rem' }}>{preset.label}</span>
                  </button>
                ))}
              </div>
              <div className="mono-label text-muted-foreground" style={{ marginBottom: 8 }}>Accent</div>
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESETS.map(color => (
                  <button
                    key={color}
                    className="accent-swatch"
                    aria-label={`Accent ${color}`}
                    aria-pressed={accent === color}
                    style={{ background: color }}
                    onClick={() => setAccent(color)}
                  />
                ))}
                <label className="flex items-center gap-2 ml-2 mono-label text-muted-foreground" style={{ fontSize: '0.7rem' }}>
                  Custom
                  <input
                    type="color"
                    value={accent}
                    onChange={event => setAccent(event.target.value)}
                    style={{ width: 28, height: 28, border: 0, background: 'transparent' }}
                    aria-label="Pick custom accent color"
                  />
                </label>
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
