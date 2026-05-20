import { useMemo } from 'react';
import { Brain, Flame, Target, Trophy } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { vaultAnalytics } from '../../lib/analytics.mjs';
import type { Bookmark, Highlight, Note, VaultBook, BookSession } from '../types';

interface Props {
  books: VaultBook[];
  highlights: Highlight[];
  notes: Note[];
  bookmarks: Bookmark[];
  sessions: Record<string, BookSession>;
}

export function StudyAnalytics({ books, highlights, notes, bookmarks, sessions }: Props) {
  const data = useMemo(() => {
    const sessionsArr = books.map(b => ({ ...sessions[b.relativePath], bookId: b.relativePath }));
    return vaultAnalytics(books.map(b => ({ ...b, totalPages: sessions[b.relativePath]?.totalPages ?? 1 })), {
      highlights,
      notes,
      bookmarks,
      sessionsArr,
    });
  }, [books, highlights, notes, bookmarks, sessions]);

  return (
    <GlassPanel variant="soft" className="rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="w-4 h-4" style={{ color: 'var(--accent)' }} strokeWidth={2.2} />
        <h2 style={{ margin: 0, fontSize: '1rem' }}>Study analytics</h2>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <Stat icon={<Flame className="w-3.5 h-3.5" />} label="Streak" value={`${data.streakDays} day${data.streakDays === 1 ? '' : 's'}`} />
        <Stat icon={<Target className="w-3.5 h-3.5" />} label="Mistakes logged" value={String(data.totals.mistakes)} />
        <Stat icon={<Trophy className="w-3.5 h-3.5" />} label="Books in progress" value={String(data.totals.inProgress)} />
        <Stat icon={<Brain className="w-3.5 h-3.5" />} label="Annotations" value={String(data.totals.highlights + data.totals.notes + data.totals.bookmarks)} />
      </div>

      {data.weakestTopics.length > 0 && (
        <div className="mb-3">
          <div className="mono-label text-muted-foreground mb-2">Topics to revisit</div>
          <div className="flex flex-wrap gap-2">
            {data.weakestTopics.map(topic => (
              <span key={topic.tag} className="rounded-full px-3 py-1 mono-label"
                style={{
                  background: 'color-mix(in oklch, var(--destructive) 14%, transparent)',
                  color: 'var(--destructive)',
                }}
              >
                #{topic.tag} · {topic.count}
              </span>
            ))}
          </div>
        </div>
      )}

      {data.weakestBooks.length > 0 && (
        <div>
          <div className="mono-label text-muted-foreground mb-2">Books with most doubts</div>
          <div className="flex flex-col gap-1.5">
            {data.weakestBooks.map(book => (
              <div key={book.bookId} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate" title={book.title}>{book.title}</span>
                <span className="mono-label text-muted-foreground">
                  {book.mistakes}M · {book.doubts}D · {book.coveragePct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </GlassPanel>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl p-3" style={{ background: 'rgba(var(--glass-tint), 0.5)', border: '1px solid var(--border-soft)' }}>
      <div className="flex items-center gap-2 text-muted-foreground mono-label" style={{ fontSize: '0.62rem' }}>
        {icon}
        {label}
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, marginTop: 4 }}>
        {value}
      </div>
    </div>
  );
}
