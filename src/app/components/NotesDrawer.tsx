import { useState, useEffect } from 'react';
import { X, Save, ChevronRight, ChevronDown, FileText, Trash2 } from 'lucide-react';
import type { Note } from '../types';

interface NotesDrawerProps {
  onClose: () => void;
  bookId: string;
  bookTitle: string;
  currentPage: number;
  selectedText?: string;
  ocrText?: string;
  notes: Note[];
  onSave: (note: Note) => void;
  onDelete: (id: string) => void;
}

type NoteTab = 'page' | 'concept' | 'cat-mistake' | 'ceed-design';

const tabLabels: Record<NoteTab, string> = {
  'page': 'Page Note',
  'concept': 'Concept',
  'cat-mistake': 'CAT Mistake',
  'ceed-design': 'CEED Design',
};

export function NotesDrawer({
  onClose,
  bookId,
  bookTitle,
  currentPage,
  selectedText = '',
  ocrText = '',
  notes,
  onSave,
  onDelete,
}: NotesDrawerProps) {
  const [activeTab, setActiveTab] = useState<NoteTab>('page');
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState('');
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(true);
  const [showAllNotes, setShowAllNotes] = useState(false);

  const existingNote = notes.find(n => n.page === currentPage && n.type === activeTab);

  // Load existing note when page or tab changes
  useEffect(() => {
    if (existingNote) {
      setContent(existingNote.content);
      setTitle(existingNote.title ?? '');
      setTags(existingNote.tags);
      setExtra(existingNote.extra ?? {});
    } else {
      const seeded = [selectedText, ocrText].filter(Boolean).join('\n\n');
      setContent(seeded);
      setTitle('');
      setTags('');
      setExtra({});
    }
    setIsSaved(true);
  }, [currentPage, activeTab, selectedText, ocrText]);

  const markDirty = () => setIsSaved(false);

  const handleSave = () => {
    if (!content.trim() && !title.trim() && Object.values(extra).every(v => !v.trim())) return;
    onSave({
      id: existingNote?.id ?? `note_${Date.now()}`,
      bookId,
      page: currentPage,
      content,
      tags,
      type: activeTab,
      title: title || undefined,
      extra: Object.keys(extra).length ? extra : undefined,
      selectedText: selectedText || undefined,
      ocrText: ocrText || undefined,
      savedAt: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    });
    setIsSaved(true);
  };

  const setExtraField = (key: string, value: string) => {
    setExtra(prev => ({ ...prev, [key]: value }));
    markDirty();
  };

  const otherNotes = notes.filter(n => !(n.page === currentPage && n.type === activeTab));

  return (
    <div className="w-[400px] flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border-soft px-5 py-3.5 flex items-center justify-between shrink-0">
        <div>
          <div className="font-bold text-foreground" style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', letterSpacing: 0 }}>Notes</div>
          <div className="mono-label text-muted-foreground -mt-0.5">{bookTitle} · P{currentPage}</div>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-border-soft px-3 py-2 flex gap-1 shrink-0 overflow-x-auto hide-scrollbar">
        {(Object.keys(tabLabels) as NoteTab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg mono-label whitespace-nowrap transition-all ${
              activeTab === tab
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            {tabLabels[tab]}
            {notes.some(n => n.page === currentPage && n.type === tab) && (
              <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-accent align-middle" />
            )}
          </button>
        ))}
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">

        {/* Page Note */}
        {activeTab === 'page' && (
          <>
            <textarea
              value={content}
              onChange={e => { setContent(e.target.value); markDirty(); }}
              placeholder={`Notes for page ${currentPage}…\n\nUse **bold**, *italic*, or #tags for better organisation.`}
              className="w-full h-56 px-4 py-3 bg-secondary/40 border border-border-soft rounded-xl resize-none focus:outline-none focus:border-foreground transition-colors leading-relaxed"
              style={{ fontFamily: 'var(--font-reading)', fontSize: '0.9375rem' }}
            />
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Tags</label>
              <input
                value={tags}
                onChange={e => { setTags(e.target.value); markDirty(); }}
                placeholder="#cat #quant #counting"
                className="w-full px-3 py-2 bg-secondary/40 border border-border-soft rounded-lg focus:outline-none focus:border-foreground transition-colors mono-label"
              />
            </div>
          </>
        )}

        {/* Concept Note */}
        {activeTab === 'concept' && (
          <>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Concept Title</label>
              <input
                value={title}
                onChange={e => { setTitle(e.target.value); markDirty(); }}
                placeholder="e.g. Fundamental Counting Principle"
                className="w-full px-3 py-2 bg-secondary/40 border border-border-soft rounded-lg focus:outline-none focus:border-foreground transition-colors font-semibold text-foreground"
                style={{ fontSize: '0.9375rem' }}
              />
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Explanation</label>
              <textarea
                value={content}
                onChange={e => { setContent(e.target.value); markDirty(); }}
                placeholder={"What is it?\nWhy is it important?\nHow do you apply it?\n\n[[Link to related concepts]]"}
                className="w-full h-44 px-4 py-3 bg-secondary/40 border border-border-soft rounded-xl resize-none focus:outline-none focus:border-foreground transition-colors leading-relaxed"
                style={{ fontFamily: 'var(--font-reading)', fontSize: '0.9375rem' }}
              />
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Tags</label>
              <input value={tags} onChange={e => { setTags(e.target.value); markDirty(); }} placeholder="#concept #formula" className="w-full px-3 py-2 bg-secondary/40 border border-border-soft rounded-lg focus:outline-none focus:border-foreground transition-colors mono-label" />
            </div>
          </>
        )}

        {/* CAT Mistake */}
        {activeTab === 'cat-mistake' && (
          <>
            <div className="px-3 py-2.5 bg-destructive/10 border border-destructive/20 rounded-lg">
              <span className="mono-label text-destructive">CAT Mistake Log — P{currentPage}</span>
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Mistake Type</label>
              <select
                value={extra.mistakeType ?? ''}
                onChange={e => setExtraField('mistakeType', e.target.value)}
                className="w-full px-3 py-2 bg-secondary/40 border border-border-soft rounded-lg focus:outline-none focus:border-foreground transition-colors text-foreground appearance-none"
                style={{ fontSize: '0.875rem' }}
              >
                <option value="">Select type…</option>
                <option>Conceptual</option>
                <option>Calculation</option>
                <option>Misread question</option>
                <option>Time pressure</option>
                <option>Wrong formula</option>
              </select>
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">What I did wrong</label>
              <textarea
                value={extra.wrong ?? ''}
                onChange={e => setExtraField('wrong', e.target.value)}
                placeholder="Describe your mistake…"
                className="w-full h-24 px-4 py-3 bg-secondary/40 border border-border-soft rounded-xl resize-none focus:outline-none focus:border-foreground transition-colors leading-relaxed"
                style={{ fontSize: '0.9375rem' }}
              />
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Correct approach</label>
              <textarea
                value={content}
                onChange={e => { setContent(e.target.value); markDirty(); }}
                placeholder="How should you solve it?"
                className="w-full h-24 px-4 py-3 bg-secondary/40 border border-border-soft rounded-xl resize-none focus:outline-none focus:border-foreground transition-colors leading-relaxed"
                style={{ fontSize: '0.9375rem' }}
              />
            </div>
          </>
        )}

        {/* CEED Design */}
        {activeTab === 'ceed-design' && (
          <>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Topic</label>
              <input
                value={title}
                onChange={e => { setTitle(e.target.value); markDirty(); }}
                placeholder="e.g. Gestalt Principles, Typography"
                className="w-full px-3 py-2 bg-secondary/40 border border-border-soft rounded-lg focus:outline-none focus:border-foreground transition-colors"
                style={{ fontSize: '0.9375rem' }}
              />
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Core Idea</label>
              <textarea
                value={extra.coreIdea ?? ''}
                onChange={e => setExtraField('coreIdea', e.target.value)}
                placeholder="What is the main design principle?"
                className="w-full h-20 px-4 py-3 bg-secondary/40 border border-border-soft rounded-xl resize-none focus:outline-none focus:border-foreground transition-colors leading-relaxed"
                style={{ fontSize: '0.9375rem' }}
              />
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Visual Observation</label>
              <textarea
                value={content}
                onChange={e => { setContent(e.target.value); markDirty(); }}
                placeholder="Colors, shapes, composition, hierarchy…"
                className="w-full h-20 px-4 py-3 bg-secondary/40 border border-border-soft rounded-xl resize-none focus:outline-none focus:border-foreground transition-colors leading-relaxed"
                style={{ fontSize: '0.9375rem' }}
              />
            </div>
            <div>
              <label className="mono-label text-muted-foreground block mb-1.5">Tags</label>
              <input value={tags} onChange={e => { setTags(e.target.value); markDirty(); }} placeholder="#ceed #design #gestalt" className="w-full px-3 py-2 bg-secondary/40 border border-border-soft rounded-lg focus:outline-none focus:border-foreground transition-colors mono-label" />
            </div>
          </>
        )}

        {/* Other notes for this book */}
        {otherNotes.length > 0 && (
          <div className="border-t border-border-soft pt-4">
            <button
              onClick={() => setShowAllNotes(v => !v)}
              className="flex items-center gap-2 w-full mono-label text-muted-foreground hover:text-foreground transition-colors"
            >
              {showAllNotes ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              {otherNotes.length} other note{otherNotes.length !== 1 ? 's' : ''} in this book
            </button>
            {showAllNotes && (
              <div className="mt-3 space-y-2">
                {otherNotes.map(n => (
                  <div key={n.id} className="flex items-start gap-2 p-3 bg-secondary/40 rounded-lg border border-border-soft">
                    <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" strokeWidth={2} />
                    <div className="flex-1 min-w-0">
                      <div className="mono-label text-muted-foreground">P{n.page} · {tabLabels[n.type]}</div>
                      <p className="text-foreground/80 text-sm mt-0.5 line-clamp-2 leading-snug">{n.title || n.content}</p>
                    </div>
                    <button onClick={() => onDelete(n.id)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border-soft px-5 py-3.5 flex items-center justify-between shrink-0 bg-secondary/20">
        <div className="flex items-center gap-2 mono-label text-muted-foreground">
          <div className={`w-1.5 h-1.5 rounded-full ${isSaved && existingNote ? 'bg-green-500' : isSaved ? 'bg-muted-foreground' : 'bg-amber-500 animate-pulse'}`} />
          {isSaved && existingNote ? 'Saved' : isSaved ? 'Nothing saved yet' : 'Unsaved changes'}
        </div>
        <div className="flex items-center gap-2">
          {existingNote && (
            <button onClick={() => onDelete(existingNote.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
              <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={isSaved}
            className="btn-primary flex items-center gap-1.5 pl-3 pr-4 py-2 rounded-[var(--radius)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Save className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span className="mono-label">Save</span>
          </button>
        </div>
      </div>
    </div>
  );
}
