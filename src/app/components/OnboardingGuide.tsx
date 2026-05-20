import { FolderOpen, Plus } from 'lucide-react';
import { isTauri } from '../../lib/persistence';
import { revealInOs } from '../../lib/vault';

interface OnboardingGuideProps {
  vaultPath: string;
  onImport: () => void;
}

interface GuideStepProps {
  num: string;
  title: string;
  children: React.ReactNode;
}

function GuideStep({ num, title, children }: GuideStepProps) {
  return (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: 'var(--accent)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: '0.8rem',
          flexShrink: 0,
          marginTop: 1,
        }}
      >
        {num}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
          {title}
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function OnboardingGuide({ vaultPath, onImport }: OnboardingGuideProps) {
  const booksPath = vaultPath ? `${vaultPath}/Books/` : 'TomeVault/Books/';
  const shortBooksPath = booksPath.length > 55 ? '…' + booksPath.slice(-53) : booksPath;

  async function handleOpenBooksFolder() {
    try {
      await revealInOs('Books');
    } catch {
      // Books folder might not exist yet; fall back to vault root
      try { await revealInOs(''); } catch { /* ignore */ }
    }
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 1rem' }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem',
          }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 0.5rem' }}>
          Your vault is empty
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
          Follow the steps below to get started.
        </p>
      </div>

      {/* Steps */}
      <div
        className="glass rounded-2xl"
        style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
      >
        {/* Step 1 */}
        <GuideStep num="1" title="Add PDFs to your vault">
          <p style={{ margin: '0 0 0.6rem' }}>
            Drop your PDF files into the <strong>Books/</strong> folder inside your vault:
          </p>
          <div
            style={{
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              background: 'var(--surface-raised, rgba(0,0,0,0.15))',
              borderRadius: 8,
              padding: '0.5rem 0.75rem',
              wordBreak: 'break-all',
              color: 'var(--text-secondary)',
              marginBottom: '0.75rem',
            }}
          >
            {shortBooksPath}
          </div>
          <p style={{ margin: '0 0 0.6rem' }}>
            Sub-folders become categories automatically (e.g. <code style={{ fontSize: '0.8em' }}>Books/Physics/</code>, <code style={{ fontSize: '0.8em' }}>Books/Design/</code>).
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {isTauri && (
              <button
                onClick={handleOpenBooksFolder}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '0.45rem 0.9rem', borderRadius: 8, border: '1px solid var(--border)',
                  background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.83rem',
                  cursor: 'pointer', fontWeight: 500,
                }}
              >
                <FolderOpen className="w-3.5 h-3.5" /> Open Books folder
              </button>
            )}
            {isTauri && (
              <button
                onClick={onImport}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '0.45rem 0.9rem', borderRadius: 8,
                  background: 'var(--accent)', color: '#fff', border: 'none',
                  fontSize: '0.83rem', cursor: 'pointer', fontWeight: 600,
                }}
              >
                <Plus className="w-3.5 h-3.5" /> Import a PDF
              </button>
            )}
          </div>
        </GuideStep>

        <div style={{ borderTop: '1px solid var(--border)' }} />

        {/* Step 2 */}
        <GuideStep num="2" title="Read and annotate">
          Open a PDF and start reading. Select any text to highlight it, add a note, or bookmark the page. Everything automatically saves to Obsidian-compatible Markdown files inside your vault — no setup needed.
        </GuideStep>

        <div style={{ borderTop: '1px solid var(--border)' }} />

        {/* Step 3 */}
        <GuideStep num="3" title="Export to NotebookLM">
          When you're ready, click the <strong>Export for NotebookLM</strong> button (
          <svg style={{ display: 'inline', verticalAlign: 'middle' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          ) in the library toolbar. Tome writes a clean Markdown bundle you can import directly into NotebookLM as a source and query with AI.
        </GuideStep>
      </div>

      {/* Obsidian tip */}
      <div
        style={{
          marginTop: '1rem',
          padding: '0.75rem 1rem',
          borderRadius: 12,
          background: 'var(--surface-raised, rgba(255,255,255,0.05))',
          border: '1px solid var(--border)',
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          lineHeight: 1.55,
        }}
      >
        <strong style={{ color: 'var(--text-secondary)' }}>Tip:</strong> Open your vault folder in Obsidian to browse your highlights and notes as a knowledge graph. Every file Tome writes is plain Markdown.
      </div>
    </div>
  );
}
