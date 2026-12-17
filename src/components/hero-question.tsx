import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from 'react';
import Router from 'next/router';
import { limitArchiveQuery, MAX_ARCHIVE_QUERY_LENGTH } from '../lib/arabic-search';
import { searchHeroArchiveDetailed, type HeroSearchResult } from '../lib/content';
import { Icon } from './icon';
import { scrollBehavior } from '../lib/motion/scroll-behavior';

export const heroSuggestions = [
  'أحكام التيمم',
  'الفطر للمريض في رمضان',
  'صفوة التفاسير',
  'لمن تُصرف الزكاة',
  'من كنوز السنة',
] as const;

type SpeechSession = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type HeroQuestionProps = {
  suggestionsReady?: boolean;
  onSelectFatwa?: (id: string, query: string) => void;
  onSelectBook?: (categoryIndex: number, bookId: number, query: string) => void;
};

export function HeroQuestion({
  suggestionsReady = true,
  onSelectFatwa,
  onSelectBook,
}: HeroQuestionProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const [activeResult, setActiveResult] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const recognition = useRef<SpeechSession | null>(null);
  const skipNextFocusOpen = useRef(false);
  const { items: results, direct } = searchHeroArchiveDetailed(query, 5);

  useEffect(() => () => {
    const session = recognition.current;
    if (!session) return;
    session.onresult = null;
    session.onend = null;
    session.onerror = null;
    session.abort();
  }, []);

  function openResult(item: HeroSearchResult) {
    setOpen(false);
    setActiveResult(-1);
    if (item.kind === 'fatwa') {
      if (onSelectFatwa) onSelectFatwa(item.id, query);
      else document.getElementById('fatwas')?.scrollIntoView({ behavior: scrollBehavior() });
      return;
    }
    if (item.kind === 'book') {
      if (onSelectBook) onSelectBook(item.categoryIndex, item.id, query);
      else document.getElementById('library')?.scrollIntoView({ behavior: scrollBehavior() });
      return;
    }
    document.getElementById(item.id)?.scrollIntoView({ behavior: scrollBehavior() });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      input.current?.focus();
      return;
    }
    if (results.length === 1) {
      openResult(results[0]);
      return;
    }
    setOpen(true);
  }

  function selectSuggestion(suggestion: string) {
    skipNextFocusOpen.current = true;
    setQuery(limitArchiveQuery(suggestion));
    setOpen(true);
    setActiveResult(-1);
    input.current?.focus();
  }

  function voiceSearch() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    const browser = window as Window & {
      SpeechRecognition?: new () => SpeechSession;
      webkitSpeechRecognition?: new () => SpeechSession;
    };
    const SpeechRecognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('البحث الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    const session = new SpeechRecognition();
    session.lang = 'ar';
    session.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (!transcript) return;
      setQuery(limitArchiveQuery(transcript));
      setOpen(true);
    };
    session.onerror = () => setStatus('تعذّر بدء البحث الصوتي. يمكنك كتابة سؤالك.');
    session.onend = () => { recognition.current = null; setListening(false); };

    try {
      session.start();
      recognition.current = session;
      setStatus('');
      setListening(true);
    } catch {
      setStatus('تعذّر بدء البحث الصوتي. يمكنك كتابة سؤالك.');
    }
  }

  const liveStatus = listening ? 'جارٍ الاستماع…' : status;
  const isOpen = open && Boolean(query.trim());
  const panelRef = useRef<HTMLDivElement>(null);
  const snapRef = useRef<(() => void) | null>(null);
  // New results change the row heights: refit the panel to whole rows.
  useEffect(() => { snapRef.current?.(); }, [query]);
  useEffect(() => {
    const panel = panelRef.current;
    const field = panel?.parentElement;
    const hero = field?.closest('#hero');
    if (!isOpen || !panel || !field || !hero) return;

    const viewport = window.visualViewport;
    const copy = field.closest<HTMLElement>('.hero-copy');
    const phone = window.matchMedia('(max-width: 767px)');
    const title = copy?.querySelector('h1');
    const resetPhone = () => {
      copy?.style.removeProperty('translate');
      copy?.removeAttribute('data-search-only');
      copy?.removeAttribute('data-search-raised');
    };
    let shift = 0;
    // Show whole rows only: a half-visible result reads as broken, so the list ends on a row edge and scrolls.
    const snapRows = () => {
      const list = panel.querySelector('ul');
      if (!list) return;
      list.style.removeProperty('max-height');
      const room = list.clientHeight;
      if (list.scrollHeight <= room + 1) return;
      const rows = Array.from(list.children) as HTMLElement[];
      const start = rows[0]?.offsetTop ?? 0;
      let fitted = 0;
      for (const row of rows) {
        const end = row.offsetTop + row.offsetHeight - start;
        if (end > room) break;
        fitted = end;
      }
      if (fitted > 0) list.style.maxHeight = fitted + 'px';
    };
    const fit = () => {
      if (!phone.matches && copy?.hasAttribute('data-search-raised')) {
        resetPhone();
        shift = 0;
      }
      const bar = field.getBoundingClientRect();
      const bounds = hero.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const edge = Math.min(bounds.bottom, bottom) - 16;
      if (copy && phone.matches) {
        // Reserve room below the input as the on-screen keyboard changes height.
        // Measure from the unshifted position so repeated resize events stay stable.
        const header = document.querySelector('.site-header')?.getBoundingClientRect();
        const safeTop = Math.max(top, header?.bottom ?? 0, bounds.top) + 8;
        const target = Math.max(safeTop, edge - bar.height - 180);
        const originalTop = bar.top - shift;
        shift = Math.min(0, target - originalTop);
        copy.style.translate = '0 ' + shift + 'px';
        copy.toggleAttribute('data-search-raised', shift < 0);
        copy.toggleAttribute('data-search-only', (title?.getBoundingClientRect().top ?? 0) < safeTop);
        panel.removeAttribute('data-above');
        const available = edge - originalTop - shift - bar.height;
        panel.toggleAttribute('data-compact', available < 200);
        panel.style.maxHeight = Math.max(0, Math.min(280, available)) + 'px';
        snapRows();
        return;
      }
      const above = bar.top - Math.max(bounds.top, top) - 16;
      const below = Math.min(bounds.bottom, bottom) - bar.bottom - 16;
      // Prefer a compact list below the field before covering the Hero title.
      const flip = below < 104 && above > below;
      panel.toggleAttribute('data-compact', !flip && below < 180);
      panel.toggleAttribute('data-above', flip);
      panel.style.maxHeight = Math.max(0, Math.min(280, flip ? above : below)) + 'px';
      snapRows();
    };
    fit();
    snapRef.current = fit;
    const observer = new ResizeObserver(fit);
    observer.observe(field);
    observer.observe(hero);
    window.addEventListener('scroll', fit);
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      resetPhone();
      snapRef.current = null;
      observer.disconnect();
      window.removeEventListener('scroll', fit);
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, [isOpen]);

  useEffect(() => {
    const list = panelRef.current?.querySelector('ul');
    if (!list) return;
    const row = list.children[activeResult];
    if (!row) {
      list.scrollTop = 0;
      return;
    }
    const bounds = list.getBoundingClientRect();
    const item = row.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [activeResult, query]);

  const kindLabel = { fatwa: 'فتوى', book: 'كتاب', section: 'قسم' } as const;

  return (
    <form
      className="question entrance-rise"
      role="search"
      onSubmit={submit}
      onBlur={(event) => {
        const related = event.relatedTarget as Element | null;
        if (!event.currentTarget.contains(related) && !related?.closest('#question-results')) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          input.current?.focus();
          setOpen(false);
          setActiveResult(-1);
        }
        if (event.key === 'ArrowDown' && open && results.length) {
          event.preventDefault();
          setActiveResult((current) => (current + 1) % results.length);
        }
        if (event.key === 'ArrowUp' && open && results.length) {
          event.preventDefault();
          setActiveResult((current) => (current <= 0 ? results.length - 1 : current - 1));
        }
        if (event.key === 'Enter' && open && activeResult >= 0 && results[activeResult]) {
          event.preventDefault();
          openResult(results[activeResult]);
        }
      }}
    >
      <div className="question-heading sr-only">
        <label className="question-label" htmlFor="hero-question">عن ماذا تبحث؟</label>
      </div>
      <div className="question-field">
        <div className="question-bar">
          <span className="question-leading-icon" aria-hidden="true">
            <Icon name="search" />
          </span>
          <input
            type="search"
            enterKeyHint="search"
            id="hero-question"
            role="combobox"
            aria-autocomplete="list"
            ref={input}
            autoComplete="off"
            maxLength={MAX_ARCHIVE_QUERY_LENGTH}
            value={query}
            aria-controls={isOpen ? 'question-results' : undefined}
            aria-expanded={isOpen}
            aria-activedescendant={isOpen && activeResult >= 0 ? `hero-result-${activeResult}` : undefined}
            onChange={(event) => {
              const value = limitArchiveQuery(event.target.value);
              setQuery(value);
              setOpen(Boolean(value.trim()));
              setActiveResult(-1);
            }}
            onFocus={() => {
              if (skipNextFocusOpen.current) {
                skipNextFocusOpen.current = false;
                return;
              }
              setOpen(Boolean(query.trim()));
            }}
            placeholder="اسأل عن فتوى أو كتاب"
          />
          <button
            type="button"
            className="icon-button microphone"
            aria-label={listening ? 'إيقاف الاستماع' : 'البحث الصوتي'}
            aria-pressed={listening}
            onClick={voiceSearch}
          >
            <Icon name="mic" />
          </button>
          <button
            type="submit"
            ref={button}
            className="question-submit"
          >
            ابحث
          </button>
        </div>
        {isOpen && (
          <div ref={panelRef} className="question-results" id="question-results" role="listbox" aria-label="نتائج البحث" aria-live="polite">
            {results.length > 0 && !direct && (
              <p className="question-results-note">
                لا جواب مباشراً عن سؤالك في الأرشيف حتى الآن. هذه أقرب النتائج:
              </p>
            )}
            {results.length ? (
              <ul>
                {results.map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <button
                      id={`hero-result-${results.indexOf(item)}`}
                      role="option"
                      aria-selected={results.indexOf(item) === activeResult}
                      type="button"
                      className="question-results-item"
                      onClick={() => openResult(item)}
                    >
                      <span className="question-results-kind" data-kind={item.kind}>{kindLabel[item.kind]}</span>
                      <span className="question-results-copy">
                        <strong>{item.title}</strong>
                        <small>{item.subtitle}</small>
                      </span>
                      <span className="question-results-go" aria-hidden="true">←</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="question-results-empty">
                لم نجد نتيجة مطابقة لعبارة «<bdi>{query.trim()}</bdi>». يمكنك تصفّح قسم الفتاوى أو المكتبة العلمية مباشرة.
              </p>
            )}
            <div className="question-results-footer">
              <button
                type="button"
                className="question-results-link"
                onClick={() => {
                  setOpen(false);
                  void Router.push({ pathname: '/fatwas', query: { q: query.trim() } });
                }}
              >
                البحث في قسم الفتاوى
              </button>
              <a
                href="#library"
                className="question-results-link"
                onClick={() => setOpen(false)}
              >
                المكتبة العلمية
              </a>
            </div>
          </div>
        )}
      </div>

      <div
        className={`question-suggestions${suggestionsReady ? ' is-visible' : ''}`}
        inert={isOpen}
        aria-label="أمثلة للبحث في الأرشيف"
      >
        <span className="question-suggestions-label">جرّب أن تبحث عن:</span>
        <div className="question-chips">
          {heroSuggestions.slice(0, 3).map((suggestion, index) => (
            <button
              key={suggestion}
              type="button"
              className="question-chip"
              style={{ '--chip-index': index } as CSSProperties}
              tabIndex={suggestionsReady ? 0 : -1}
              onClick={() => selectSuggestion(suggestion)}
            >
              <span className="question-chip-pill">{suggestion}</span>
            </button>
          ))}
        </div>
      </div>

      <p className={`voice-status${liveStatus ? ' has-message' : ''}`} role="status">
        {liveStatus}
      </p>
    </form>
  );
}
