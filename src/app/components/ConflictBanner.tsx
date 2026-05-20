import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, RefreshCw, Save } from 'lucide-react';
import { GlassPanel } from './GlassPanel';

interface Props {
  open: boolean;
  onReload: () => void;
  onOverwrite: () => void;
  onDismiss: () => void;
}

export function ConflictBanner({ open, onReload, onOverwrite, onDismiss }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="conflict"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          role="alertdialog"
          aria-live="assertive"
        >
          <GlassPanel variant="strong" className="conflict-banner">
            <AlertTriangle className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span>
              Your vault was edited outside Tome. Reload from disk or overwrite with this session?
            </span>
            <button className="icon-button" onClick={onReload} aria-label="Reload from vault" title="Reload from vault">
              <RefreshCw className="w-4 h-4" />
            </button>
            <button className="icon-button" onClick={onOverwrite} aria-label="Overwrite vault with current session" title="Overwrite with current session">
              <Save className="w-4 h-4" />
            </button>
            <button className="icon-button" onClick={onDismiss} aria-label="Dismiss" style={{ width: 'auto', padding: '0 10px' }}>
              Dismiss
            </button>
          </GlassPanel>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
