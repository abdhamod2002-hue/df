import { useRef, useState } from 'react';
import { Input } from '@ui-sdk/react/input';
import { MAX_ARCHIVE_QUERY_LENGTH } from '../lib/arabic-search';
import { books, type Book } from '../lib/books';
import { matchesArchiveQuery } from '../lib/content';
import { Icon } from './icon';

/**
 * Always-visible search field (no expand/collapse, so nothing around it moves).
 * Results drop over the shelf; choosing one moves the shelf to that book.
 */
export function LibrarySearch({ onSelect }: { onSelect(book: Book): void }) {
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const searching = Boolean(query.trim());
  const results = searching ? books.filter((book) => matchesArchiveQuery(
    query,
    [book.title, book.category, book.contribution, book.note, book.summary].filter(Boolean).join(' '),
  )) : [];
  const count = new Intl.NumberFormat('ar-EG').format(results.length);

  return (
    <div className="library-search-panel" id="library-search-panel" onKeyDown={(event) => {
      if (event.key === 'Escape' && query) { event.preventDefault(); setQuery(''); }
    }}>
      <form className="library-search-form" role="search" aria-label="البحث في الكتب" onSubmit={(event) => {
        event.preventDefault();
        if (results.length) { onSelect(results[0]); setQuery(''); }
      }}>
        <label className="library-search-field">
          <Icon name="search" />
          <Input ref={field} type="search" dir="rtl" enterKeyHint="search" aria-label="عنوان الكتاب أو موضوعه"
            placeholder="ابحث عن كتاب" maxLength={MAX_ARCHIVE_QUERY_LENGTH} value={query} onValueChange={setQuery} />
        </label>
        {query && <button type="button" className="library-search-clear" aria-label="مسح البحث" onClick={() => {
          setQuery('');
          field.current?.focus({ preventScroll: true });
        }}><Icon name="close" /></button>}
      </form>
      <div className="library-search-results-panel" hidden={!searching}>
        <p className="library-search-status" role="status">{results.length ? `النتائج: ${count}` : 'لم نجد كتاباً مطابقاً.'}</p>
        {results.length ? <ul className="library-search-results" aria-label="نتائج البحث">
          {results.map((book) => <li key={book.workId}>
            <button type="button" onClick={() => { onSelect(book); setQuery(''); }}>
              <span><strong>{book.title}</strong><small>{book.category}</small></span><Icon name="arrow" />
            </button>
          </li>)}
        </ul> : <p className="library-search-empty">جرّب كلمة أقصر من العنوان أو اسم أحد أبواب المكتبة.</p>}
      </div>
    </div>
  );
}
