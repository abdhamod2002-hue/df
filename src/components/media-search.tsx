import { useId, useRef, useState } from 'react';
import { Icon } from './icon';

export function MediaSearch({ label, query, onChange, resultsId }: {
  label: string;
  query: string;
  onChange(query: string): void;
  resultsId: string;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);

  function close() {
    onChange('');
    setExpanded(false);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  }

  return (
    <div className="media-search" data-expanded={expanded}>
      <button type="button" className="media-search-trigger" hidden={expanded} ref={button} aria-expanded={expanded} aria-controls={id} onClick={() => {
        setExpanded(true);
        requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
      }}><Icon name="search" />{label}</button>
      <form id={id} role="search" aria-label={label} hidden={!expanded} onSubmit={(event) => {
        event.preventDefault();
        if (query.trim()) document.getElementById(resultsId)?.focus();
      }} onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); close(); }
      }}>
        <Icon name="search" />
        <input ref={input} type="search" enterKeyHint="search" dir="rtl" autoComplete="off" aria-label={label} aria-controls={resultsId} placeholder="العنوان أو الموضوع" value={query} onChange={(event) => onChange(event.target.value)} />
        {query && <button type="button" aria-label="مسح البحث" onClick={() => {
          onChange('');
          input.current?.focus({ preventScroll: true });
        }}><Icon name="close" /></button>}
        <button type="button" aria-label="طيّ البحث" onClick={close}><Icon name="chevron" className="media-search-collapse" /></button>
      </form>
    </div>
  );
}

export function MediaResultsStatus({ query, count, id }: { query: string; count: number; id: string }) {
  return <p id={id} className="media-results-status" tabIndex={-1} role="status">{query.trim() &&
    (count ? `${new Intl.NumberFormat('ar').format(count)} من النتائج` : 'لا توجد نتائج مطابقة. جرّب كلمة أخرى.')}</p>;
}
