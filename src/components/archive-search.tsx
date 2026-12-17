import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { getArabicHighlightSegments, normalizeArabic } from '../lib/arabic-search';
import { kindLabels, searchArchive, type ArchiveHit, type ArchiveKind } from '../lib/archive-index';
import { useFatwaVoice } from './fatwa-voice';
import { Icon, type IconName } from './icon';

export type ArchiveDestination =
  | { kind: 'biography' }
  | { kind: 'section'; id: string }
  | { kind: 'book'; category: number; id: number }
  | { kind: 'fatwa'; id: string; title: string }
  | { kind: 'page'; href: string }
  | { kind: 'source'; url: string };

const kindIcon: Record<ArchiveKind, IconName> = { section: 'compass', book: 'book', fatwa: 'scroll', audio: 'headphones', video: 'film' };

// Before typing: where to start. Sections are the archive's front doors; suggestions are real titles.
const doors: { title: string; meta: string; href: string; kind: ArchiveKind }[] = [
  { kind: 'book', title: 'المكتبة العلمية', meta: 'مؤلفات الشيخ وتحقيقاته', href: '/books' },
  { kind: 'fatwa', title: 'الفتاوى والأجوبة', meta: 'مسائل موثّقة من مؤلفات الشيخ', href: '/fatwas' },
  { kind: 'audio', title: 'المكتبة الصوتية', meta: 'كتب صوتية ومجالس مسجّلة', href: '/audio' },
  { kind: 'video', title: 'المكتبة المرئية', meta: 'دروس وخطب مصوّرة', href: '/videos' },
  { kind: 'section', title: 'عن الشيخ', meta: 'السيرة والمسيرة العلمية', href: '/about' },
  { kind: 'section', title: 'الأنشطة', meta: 'الرحلات والوقف', href: '/activities' },
];
const suggestions = ['صفوة التفاسير', 'التيمم', 'رمضان', 'من كنوز السنة', 'الزكاة', 'سورة النساء'];

const count = (n: number) => n.toLocaleString('ar-EG');

/** The query's words lit inside a title (two letters or more; a single letter would light everything). */
function Highlight({ text, query }: { text: string; query: string }) {
  if (normalizeArabic(query).length < 2) return <>{text}</>;
  return <>{getArabicHighlightSegments(text, query).map((seg, i) => (seg.match ? <mark key={i}>{seg.text}</mark> : <span key={i}>{seg.text}</span>))}</>;
}

function Row({ hit, query, onOpen }: { hit: ArchiveHit; query: string; onOpen(href: string): void }) {
  return (
    <button type="button" className="as-row" data-kind={hit.kind} onClick={() => onOpen(hit.href)}>
      <span className="as-tile" aria-hidden="true"><Icon name={kindIcon[hit.kind]} /></span>
      <span className="as-row-copy">
        <strong><Highlight text={hit.title} query={query} /></strong>
        <small>{hit.meta}</small>
      </span>
      <span className="sr-only">، {kindLabels[hit.kind].one}</span>
    </button>
  );
}

export function ArchiveSearch({ onChoose, onClose, initialQuery = '' }: {
  onChoose(destination: ArchiveDestination, query: string): void;
  onClose(): void;
  initialQuery?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  // Opened from the hero with words already typed: keep the caret at the end so typing just continues.
  useEffect(() => {
    const field = input.current;
    if (!field || !initialQuery) return;
    requestAnimationFrame(() => field.setSelectionRange(field.value.length, field.value.length));
  }, [initialQuery]);
  const voice = useFatwaVoice((transcript) => {
    setQuery(transcript);
    input.current?.focus({ preventScroll: true });
  });
  const searching = Boolean(query.trim());
  const { top, groups, total } = useMemo(() => searchArchive(query), [query]);
  const found = total > 0;
  const open = (href: string) => onChoose({ kind: 'page', href }, query.trim());

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = Array.from(items.current?.querySelectorAll('button') ?? []);
    const index = buttons.findIndex((button) => button === event.target);
    if (!buttons.length || (index < 0 && event.target !== input.current)) return;
    event.preventDefault();
    const next = index < 0 ? (event.key === 'ArrowDown' ? 0 : buttons.length - 1)
      : index + (event.key === 'ArrowDown' ? 1 : -1);
    if (next < 0 || next >= buttons.length) input.current?.focus();
    else buttons[next]?.focus();
  }

  return (
    <div className="archive-search" onKeyDown={moveFocus}>
      <h2 id="dialog-title" className="archive-search-accessible">البحث في الأرشيف</h2>
      <form className="archive-search-bar" role="search" onSubmit={(event) => {
        event.preventDefault();
        const first = top ?? groups[0]?.hits[0];
        if (searching && first) open(first.href);
      }}>
        <Icon name="search" />
        <input ref={input} type="search" enterKeyHint="search" aria-label="كلمات البحث" value={query} autoComplete="off"
          placeholder="ابحث في المؤلفات والفتاوى والدروس والسيرة…"
          onChange={(event) => { if (voice.status) voice.cancel(); setQuery(event.target.value); }} />
        <button type="button" className="icon-button archive-search-mic"
          aria-label={voice.phase === 'listening' ? 'إنهاء التسجيل' : 'البحث الصوتي'}
          aria-pressed={voice.phase === 'listening'} disabled={voice.phase === 'starting' || voice.phase === 'processing'} onClick={voice.toggle}>
          <Icon name={voice.phase === 'listening' ? 'pause' : 'mic'} />
        </button>
        <button type="button" className="archive-search-close" onClick={onClose}>إغلاق</button>
      </form>
      <div className="archive-search-body" ref={items}>
        {voice.status && <p className="archive-voice-status" role="status">{voice.status}</p>}
        {!searching ? (
          <>
            <div className="archive-search-suggestions">
              <h3>جرّب أن تبحث عن</h3>
              <div>{suggestions.map((term) => <button key={term} type="button" onClick={() => {
                voice.cancel();
                setQuery(term);
                input.current?.focus({ preventScroll: true });
              }}>{term}</button>)}</div>
            </div>
            <h3>أقسام الأرشيف</h3>
            <div className="as-doors">
              {doors.map((d) => (
                <button key={d.href} type="button" className="as-row" data-kind={d.kind} onClick={() => open(d.href)}>
                  <span className="as-tile" aria-hidden="true"><Icon name={kindIcon[d.kind]} /></span>
                  <span className="as-row-copy"><strong>{d.title}</strong><small>{d.meta}</small></span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="as-status" role="status">{found ? `${count(total)} ${total === 1 ? 'نتيجة' : 'نتائج'} لـ«${query.trim()}»` : `لا نتائج لـ«${query.trim()}»`}</p>
            {top && (
              <section className="as-top" aria-label="أفضل نتيجة">
                <p className="as-top-label">أفضل نتيجة</p>
                <button type="button" className="as-row as-row-top" data-kind={top.kind} onClick={() => open(top.href)}>
                  <span className="as-tile" aria-hidden="true"><Icon name={kindIcon[top.kind]} /></span>
                  <span className="as-row-copy">
                    <span className="as-chip">{kindLabels[top.kind].one}</span>
                    <strong><Highlight text={top.title} query={query} /></strong>
                    <small>{top.meta}</small>
                  </span>
                  <Icon name="left" />
                </button>
              </section>
            )}
            <div className="as-groups">
              {groups.map((g) => (
                <section key={g.kind} className="as-group" data-kind={g.kind} aria-label={g.label}>
                  <header className="as-group-head">
                    <h3><span className="as-dot" aria-hidden="true" />{g.label}<span className="as-count">{count(g.total)}</span></h3>
                    {g.kind !== 'section' && g.total > g.hits.length && (
                      <button type="button" className="as-all" onClick={() => open(g.allHref)}>عرض الكل<Icon name="left" /></button>
                    )}
                  </header>
                  {g.hits.map((hit) => <Row key={hit.kind + hit.id} hit={hit} query={query} onOpen={open} />)}
                </section>
              ))}
            </div>
            {!found && (
              <div className="as-empty">
                <p>جرّب كلمة أقصر أو عنواناً آخر، أو ابحث مباشرة في:</p>
                <div>
                  <button type="button" onClick={() => open(`/fatwas?q=${encodeURIComponent(query.trim())}`)}>الفتاوى</button>
                  <button type="button" onClick={() => open(`/books?q=${encodeURIComponent(query.trim())}`)}>الكتب</button>
                  <button type="button" onClick={() => open(`/videos?q=${encodeURIComponent(query.trim())}`)}>المرئيات</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <div className="archive-search-keys" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> للتنقّل</span><span><kbd>Enter</kbd> للفتح</span><span><kbd>Esc</kbd> للإغلاق</span>
      </div>
    </div>
  );
}
