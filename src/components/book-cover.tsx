import type { CSSProperties } from 'react';
import { coverSrc, type CatalogueBook } from '../lib/books';

/**
 * The book as an object on a light stage. Real edition covers come from mixed
 * sources, so the stage is neutral and the cover is fitted, never cropped.
 * Books without a usable photograph get a typeset cloth cover in their own colour.
 */
export function BookCover({ book, size = 'card', priority = false }: { book: CatalogueBook; size?: 'card' | 'hero' | 'mini'; priority?: boolean }) {
  const src = coverSrc(book);
  return (
    <div className="book-stage" data-size={size}>
      {src ? (
        <img
          className="book-photo"
          src={src}
          alt={`غلاف كتاب ${book.title}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
        />
      ) : (
        <div className="book-cloth" style={{ '--cloth': book.cloth } as CSSProperties} role="img" aria-label={`غلاف كتاب ${book.title}`}>
          <span className="book-cloth-frame" aria-hidden="true" />
          <span className="book-cloth-title">{book.title}</span>
          <span className="book-cloth-author">محمد علي الصابوني</span>
        </div>
      )}
    </div>
  );
}
