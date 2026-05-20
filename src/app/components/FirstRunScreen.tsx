import { useState } from 'react';
import { getVaultPath, pickVaultFolder, setVaultPath } from '../../lib/vault';

interface FirstRunScreenProps {
  onComplete: () => void;
}

const STEP_VAULT = 'vault';
const STEP_OVERVIEW = 'overview';

type Step = typeof STEP_VAULT | typeof STEP_OVERVIEW;

const WORKFLOW_STEPS = [
  {
    num: '1',
    title: 'Add PDFs',
    desc: 'Drop PDFs into the Books/ folder inside your vault, or use the Import button in the library. Sub-folders become categories automatically.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    ),
  },
  {
    num: '2',
    title: 'Read and annotate',
    desc: 'Highlight text, write notes, and bookmark pages as you read. Everything syncs automatically to Obsidian-compatible Markdown files in your vault.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
  },
  {
    num: '3',
    title: 'Export to NotebookLM',
    desc: 'Hit "Export for NotebookLM" on any book. Tome writes a clean Markdown bundle you can import directly into NotebookLM as a source.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
];

export function FirstRunScreen({ onComplete }: FirstRunScreenProps) {
  const [step, setStep] = useState<Step>(STEP_VAULT);
  const [chosenPath, setChosenPath] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleUseDefault() {
    setBusy(true);
    setError('');
    try {
      const defaultPath = await getVaultPath();
      await setVaultPath(defaultPath);
      setChosenPath(defaultPath);
      setStep(STEP_OVERVIEW);
    } catch {
      setError('Could not save vault path. Please try again.');
    } finally {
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
      setChosenPath(chosen);
      setStep(STEP_OVERVIEW);
    } catch {
      setError('Could not save vault path. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="h-screen w-screen grid place-items-center"
      style={{ background: 'var(--surface)', padding: '1rem' }}
    >
      {step === STEP_VAULT ? (
        <div
          className="glass-strong rounded-3xl flex flex-col items-center gap-6 text-center"
          style={{ maxWidth: 480, width: '100%', padding: '2.5rem 2rem' }}
        >
          {/* Icon */}
          <div style={{ width: 72, height: 72, borderRadius: 20, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Welcome to Tome
            </h1>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
              Choose a folder for your vault — it will hold your PDFs, highlights, notes, and Obsidian Markdown exports.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%' }}>
            <button
              onClick={handlePickFolder}
              disabled={busy}
              style={{ padding: '0.75rem 1.25rem', borderRadius: 12, background: 'var(--accent)', color: '#fff', fontWeight: 600, fontSize: '0.95rem', border: 'none', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}
            >
              Choose a folder…
            </button>
            <button
              onClick={handleUseDefault}
              disabled={busy}
              style={{ padding: '0.75rem 1.25rem', borderRadius: 12, background: 'transparent', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.9rem', border: '1px solid var(--border)', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}
            >
              Use default (~/Documents/TomeVault)
            </button>
          </div>

          {error && (
            <p style={{ fontSize: '0.85rem', color: '#ef4444', margin: 0 }}>{error}</p>
          )}

          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, opacity: 0.6 }}>
            You can change this later from the library sidebar.
          </p>
        </div>
      ) : (
        <div
          className="glass-strong rounded-3xl flex flex-col gap-6"
          style={{ maxWidth: 520, width: '100%', padding: '2.5rem 2rem' }}
        >
          {/* Success header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>Vault is ready</div>
              <div
                style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: 2, wordBreak: 'break-all' }}
                title={chosenPath}
              >
                {chosenPath.length > 52 ? '…' + chosenPath.slice(-50) : chosenPath}
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '1rem' }}>
              Here's how Tome works
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {WORKFLOW_STEPS.map((s) => (
                <div key={s.num} style={{ display: 'flex', gap: '0.875rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--surface-raised, rgba(255,255,255,0.08))', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', flexShrink: 0 }}>
                    {s.icon}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: 2 }}>
                      {s.num}. {s.title}
                    </div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                      {s.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={onComplete}
            style={{ padding: '0.75rem 1.25rem', borderRadius: 12, background: 'var(--accent)', color: '#fff', fontWeight: 600, fontSize: '0.95rem', border: 'none', cursor: 'pointer', marginTop: '0.25rem' }}
          >
            Open library →
          </button>
        </div>
      )}
    </div>
  );
}
