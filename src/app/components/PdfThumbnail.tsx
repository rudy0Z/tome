import { BookOpen } from 'lucide-react';
import { usePdfThumbnail } from '../hooks/usePdfThumbnail';

interface Props {
  bookId: string;
  title: string;
  category?: string;
  className?: string;
}

export function PdfThumbnail({ bookId, title, category, className }: Props) {
  const src = usePdfThumbnail(bookId);
  return (
    <div className={`book-cover ${className ?? ''}`} role="img" aria-label={`Cover of ${title}`}>
      {src ? (
        <img src={src} alt="" />
      ) : (
        <BookOpen className="w-7 h-7 opacity-60" strokeWidth={1.6} />
      )}
      {category && <span className="book-cover-label">{category}</span>}
    </div>
  );
}
