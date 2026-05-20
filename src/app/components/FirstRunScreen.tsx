import { useState } from 'react';
import { getVaultPath, pickVaultFolder, setVaultPath } from '../../lib/vault';

interface FirstRunScreenProps {
  onComplete: () => void;
}

export function FirstRunScreen({ onComplete }: FirstRunScreenProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleUseDefault() {
    setBusy(true);
    setError('');
    try {
      const defaultPath = await getVaultPath();
      await setVaultPath(defaultPath);
      onComplete();
    } catch {
      setError('Could not save vault path. Please try again.');
      setBusy(false);
    }
  }

  async function handlePickFolder() {
    setBusy(true);
    setError('');
    try {
      const chosen = await pickVaultFolder();
      if (!chosen) {
        setBusy(false);
        return;
      }
      await setVaultPath(chosen);
      onComplete();
    } catch {
      setError('Could not save vault path. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="h-screen w-screen grid place-items-center" style={{ background: 'var(--surface)' }}>
      <div
        className="glass-strong rounded-3xl flex flex-col items-center gap-6 text-center"
        style={{ maxWidth: 480, width: '90vw', padding: '2.5rem 2rem' }}
      >
        {/* Icon */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            background: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>

        {/* Heading */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Welcome to Tome
          </h1>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
            Choose where Tome keeps your vault — the folder that holds your PDFs, highlights, notes, and Obsidian Markdown exports.
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%' }}>
          <button
            onClick={handlePickFolder}
            disabled={busy}
            style={{
              padding: '0.75rem 1.25rem',
              borderRadius: 12,
              background: 'var(--accent)',
              color: '#fff',
              fontWeight: 600,
              fontSize: '0.95rem',
              border: 'none',
              cursor: busy ? 'not-allowed' : 'pointer',
              opacity: busy ? 0.6 : 1,
            }}
          >
            Choose a folder…
          </button>
          <button
            onClick={handleUseDefault}
            disabled={busy}
            style={{
              padding: '0.75rem 1.25rem',
              borderRadius: 12,
              background: 'transparent',
              color: 'var(--text-secondary)',
              fontWeight: 500,
              fontSize: '0.9rem',
              border: '1px solid var(--border)',
              cursor: busy ? 'not-allowed' : 'pointer',
              opacity: busy ? 0.6 : 1,
            }}
          >
            Use default (~/Documents/TomeVault)
          </button>
        </div>

        {error && (
          <p style={{ fontSize: '0.85rem', color: 'var(--color-error, #ef4444)', margin: 0 }}>
            {error}
          </p>
        )}

        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, opacity: 0.6 }}>
          You can change this later from the library settings.
        </p>
      </div>
    </div>
  );
}
