import Link from 'next/link';
import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { getArabicHighlightSegments, limitArchiveQuery, MAX_ARCHIVE_QUERY_LENGTH, normalizeArabic } from '../lib/arabic-search';
import {
  fatwaEntries,
  fatwaTopics,
  searchFatwas,
  suggestedQuestions,
  suggestFatwas,
  type FatwaEntry,
  type FatwaTopic,
} from '../lib/fatwas';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { useLenis } from '../lib/motion/lenis-provider';
import { FatwaQuran } from './fatwa-quran';
import dynamic from 'next/dynamic';
import type { OpenFatwa } from './fatwa-reader';
import { useFatwaVoice } from './fatwa-voice';
import { Icon } from './icon';

const FatwaReader = dynamic(() => import('./fatwa-reader').then((module) => module.FatwaReader), { ssr: false });

export type FatwasFrame = {
  navigate(topic: string): void;
};

type Results = { mode: 'featured' | 'all' } | { mode: 'search'; term: string } | { mode: 'topic'; topic: FatwaTopic };

const arabicNumber = new Intl.NumberFormat('ar-EG');
const topicTotals = Object.fromEntries(
  fatwaTopics.map((topic) => [topic, fatwaEntries.filter((entry) => entry.topic === topic).length]),
) as Record<FatwaTopic, number>;

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = useMemo(() => getArabicHighlightSegments(text, query), [text, query]);
  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark key={index} className="fatwa-highlight">
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

const FatwaResultCard = memo(function FatwaResultCard({
  entry,
  query,
  isOpen,
  order,
  onOpen,
}: {
  entry: FatwaEntry;
  query: string;
  isOpen: boolean;
  order: number;
  onOpen(entry: FatwaEntry, trigger: HTMLButtonElement): void;
}) {
  return (
    <li id={`fatwa-${entry.id}`} className="fatwa-card-item" style={{ '--row-index': order } as CSSProperties}>
      <button
        type="button"
        className="fatwa-card"
        id={`fatwa-trigger-${entry.id}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={(event) => onOpen(entry, event.currentTarget)}
      >
        <div className="fatwa-card-head">
          <span className="fatwa-card-topic">{entry.topic}</span>
          <FatwaQuran open={isOpen} size="sm" />
        </div>
        <h4 className="fatwa-card-title">
          <HighlightedText text={entry.title} query={query} />
        </h4>
        <p className="fatwa-card-preview">{entry.preview}</p>
        <div className="fatwa-card-footer">
          <span className="fatwa-card-source">
            {entry.source.pages ? `${entry.source.book} · ص ${entry.source.pages}` : entry.source.book}
          </span>
          <span className="fatwa-card-cta">
            اقرأ الجواب
            <Icon name="left" />
          </span>
        </div>
      </button>
    </li>
  );
});

export function FatwasSection({ ref }: { ref: Ref<FatwasFrame> }) {
  const sectionRef = useRef<HTMLElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const [entered, setEntered] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [result, setResult] = useState<Results>({ mode: 'all' });
  const [activeFatwa, setActiveFatwa] = useState<OpenFatwa | null>(null);
  const [readerBusy, setReaderBusy] = useState(false);
  const { scrollTo } = useLenis();

  const voice = useFatwaVoice((transcript) => {
    const value = limitArchiveQuery(transcript).trim();
    setQuery(value);
    setDebouncedQuery(value);
    setResult(value ? { mode: 'search', term: value } : { mode: 'featured' });
    setActiveSuggestion(-1);
    setSuggestionsOpen(true);
    fieldRef.current?.focus({ preventScroll: true });
  });

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        if (isReduced) {
          setEntered(true);
          return;
        }

        ScrollTrigger.create({
          trigger: el,
          start: 'top 96%',
          end: 'bottom top',
          onEnter: () => setEntered(true),
          onEnterBack: () => setEntered(true),
          onRefresh: (self) => {
            if (self.isActive || self.progress > 0) setEntered(true);
          },
        });
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('fatwa');
    const entry = fatwaEntries.find((item) => item.id === id);
    if (entry) {
      setResult({ mode: 'all' });
      requestAnimationFrame(() => {
        const trigger = document.getElementById(`fatwa-trigger-${entry.id}`);
        document.getElementById(`fatwa-${entry.id}`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
        setActiveFatwa({ entry, trigger });
      });
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (normalizeArabic(trimmed).length < 2) {
      setDebouncedQuery(trimmed);
      setIsSearching(false);
      setActiveSuggestion(-1);
      return;
    }
    setIsSearching(true);
    const id = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setIsSearching(false);
    }, 150);
    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    if (!suggestionsOpen) return;
    function handleOutside(event: PointerEvent) {
      if (!searchWrapRef.current?.contains(event.target as Node)) {
        setSuggestionsOpen(false);
        setActiveSuggestion(-1);
      }
    }
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [suggestionsOpen]);

  const suggestions = useMemo(() => suggestFatwas(debouncedQuery, 6), [debouncedQuery]);
  const hasSuggestions = query.trim() === debouncedQuery && normalizeArabic(debouncedQuery).length >= 2 && suggestions.length > 0;
  // Results update live directly under the field, so no dropdown is drawn over them.
  const showDropdown = false as boolean;

  useEffect(() => {
    const list = suggestionsRef.current;
    const option = list?.children.item(activeSuggestion);
    if (!list || !option || !showDropdown) return;
    const listBounds = list.getBoundingClientRect();
    const optionBounds = option.getBoundingClientRect();
    if (optionBounds.top < listBounds.top) list.scrollTop += optionBounds.top - listBounds.top;
    else if (optionBounds.bottom > listBounds.bottom) list.scrollTop += optionBounds.bottom - listBounds.bottom;
  }, [activeSuggestion, showDropdown]);

  const applySearch = useCallback((value: string) => {
    const boundedValue = limitArchiveQuery(value);
    const term = boundedValue.trim();
    setQuery(boundedValue);
    setDebouncedQuery(term);
    setIsSearching(false);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    if (!term) {
      setResult({ mode: 'all' });
      return;
    }
    const exactTopic = fatwaTopics.find((t) => normalizeArabic(t) === normalizeArabic(term));
    if (exactTopic) {
      setResult({ mode: 'topic', topic: exactTopic });
    } else {
      setResult({ mode: 'search', term });
    }
  }, []);

  const submitSearch = useCallback(
    (value: string) => {
      voice.cancel();
      applySearch(value);
      if (!value.trim()) return;
      requestAnimationFrame(() => {
        const heading = resultsHeadingRef.current;
        if (!heading) return;
        heading.focus({ preventScroll: true });
        if (heading.getBoundingClientRect().top > window.innerHeight - 160) {
          heading.scrollIntoView({ block: 'start' });
        }
      });
    },
    [applySearch, voice],
  );

  useImperativeHandle(
    ref,
    () => ({
      navigate(topic) {
        applySearch(topic);
        if (window.location.hash !== '#fatwas') {
          window.history.pushState(null, '', '#fatwas');
        }
        if (sectionRef.current) scrollTo(sectionRef.current);
      },
    }),
    [applySearch, scrollTo],
  );

  const handleOpenFatwa = useCallback(
    (entry: FatwaEntry, triggerEl: HTMLElement | null) => {
      if (readerBusy || activeFatwa) return;
      setSuggestionsOpen(false);
      setActiveSuggestion(-1);
      setActiveFatwa({ entry, trigger: triggerEl });
    },
    [activeFatwa, readerBusy],
  );

  const handleCloseReader = useCallback(() => {
    setActiveFatwa(null);
  }, []);

  const handleSelectRelated = useCallback((entry: FatwaEntry) => {
    setActiveFatwa((prev) => ({ entry, trigger: prev?.trigger ?? null }));
  }, []);

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      if (showDropdown) {
        event.preventDefault();
        setSuggestionsOpen(false);
        setActiveSuggestion(-1);
      } else if (voice.phase !== 'idle') {
        event.preventDefault();
        voice.cancel('أُلغي البحث الصوتي.');
      }
      return;
    }

    if (hasSuggestions && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const forward = event.key === 'ArrowDown';
      setSuggestionsOpen(true);
      setActiveSuggestion((prev) => forward
        ? (prev + 1) % suggestions.length
        : (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (showDropdown && event.key === 'Enter' && suggestions[activeSuggestion]) {
      event.preventDefault();
      const chosen = suggestions[activeSuggestion];
      applySearch(chosen.title);
      handleOpenFatwa(chosen, fieldRef.current);
    }
  }

  const entries = useMemo(() => {
    if (result.mode === 'search') return searchFatwas(result.term);
    if (result.mode === 'topic') return fatwaEntries.filter((entry) => entry.topic === result.topic);
    if (result.mode === 'all') return fatwaEntries;
    return fatwaEntries.slice(0, 3);
  }, [result]);

  // The homepage shows a short shelf; the full list lives on /fatwas, opened with the same filter.
  const HOME_LIMIT = 6;
  const shownEntries = entries.slice(0, HOME_LIMIT);
  const moreHref = result.mode === 'search'
    ? { pathname: '/fatwas', query: { q: result.term } }
    : result.mode === 'topic' ? { pathname: '/fatwas', query: { topic: result.topic } } : { pathname: '/fatwas' };
  const moreLabel = result.mode === 'topic'
    ? `كل مسائل ${result.topic} (${arabicNumber.format(entries.length)})`
    : result.mode === 'search' ? `كل النتائج (${arabicNumber.format(entries.length)}) في صفحة الفتاوى` : `كل المسائل (${arabicNumber.format(entries.length)})`;

  const highlightQuery = result.mode === 'search' ? result.term : '';
  const listTitle = result.mode === 'search' ? 'نتائج البحث' : 'الفتاوى الموثّقة';
  const activeTopic = result.mode === 'topic' ? result.topic : null;
  const isEmptyInput = !query.trim();
  const visibleExampleQuestions = suggestedQuestions.slice(0, 3);
  const listKey = result.mode === 'search' ? `s:${result.term}` : result.mode === 'topic' ? `t:${result.topic}` : 'all';

  function showTopic(topic: FatwaTopic | null) {
    voice.cancel();
    setQuery('');
    setDebouncedQuery('');
    setResult(topic ? { mode: 'topic', topic } : { mode: 'all' });
  }

  return (
    <section
      id="fatwas"
      className="fatwas"
      aria-labelledby="fatwas-title"
      data-entered={entered ? 'true' : 'false'}
      ref={sectionRef}
    >
      <div className="fatwas-sheet" aria-hidden="true" />
      <div className="fatwas-inner">
        <header className="fatwas-hero">
          <h2 id="fatwas-title" className="fatwa-reveal" style={{ '--reveal-index': 1 } as CSSProperties}>
            ابحث في <em>فتاوى الشيخ</em>
          </h2>
          <p className="fatwa-lead fatwa-reveal" style={{ '--reveal-index': 2 } as CSSProperties}>
            أجوبة من كلام الشيخ محمد علي الصابوني نفسه، موثّقة بالكتاب والموضع والصفحة. <Link className="fatwas-all" href="/fatwas">كل المسائل ({fatwaEntries.length.toLocaleString('ar-EG')})</Link>
          </p>

          <div
            className="fatwa-search-tools fatwa-reveal"
            style={{ '--reveal-index': 3 } as CSSProperties}
            ref={searchWrapRef}
            onBlur={(event) => {
              if (event.currentTarget.contains(event.relatedTarget)) return;
              setSuggestionsOpen(false);
              setActiveSuggestion(-1);
            }}
          >
            <form
              className="fatwa-search"
              role="search"
              aria-label="البحث في الفتاوى وكتب الشيخ"
              onSubmit={(event) => {
                event.preventDefault();
                submitSearch(query);
                if (!query.trim()) fieldRef.current?.focus();
              }}
            >
              <label className="fatwa-query-label" htmlFor="fatwa-query">
                ما المسألة التي تبحث عنها؟
              </label>
              <div className="fatwa-search-bar">
                <span className="fatwa-search-leading" aria-hidden="true">
                  <Icon name="search" />
                </span>
                <input
                  id="fatwa-query"
                  type="search"
                  ref={fieldRef}
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={showDropdown}
                  aria-controls={showDropdown ? 'fatwa-suggestions-listbox' : undefined}
                  aria-activedescendant={showDropdown && suggestions[activeSuggestion] ? `fatwa-suggestion-${activeSuggestion}` : undefined}
                  aria-describedby={voice.status ? 'fatwa-voice-status' : undefined}
                  autoComplete="off"
                  maxLength={MAX_ARCHIVE_QUERY_LENGTH}
                  enterKeyHint="search"
                  dir="rtl"
                  placeholder="اكتب سؤالك أو كلمة مثل: تأخير الصلاة"
                  value={query}
                  onFocus={() => {
                    if (normalizeArabic(query).length >= 2) setSuggestionsOpen(true);
                    // On phones the keyboard takes half the screen: lift the field to the top
                    // so the live results show right under it while typing.
                    const form = fieldRef.current?.closest('form');
                    if (form && window.matchMedia('(max-width: 767px)').matches && form.getBoundingClientRect().top > 140) {
                      scrollTo(form, { offset: -84 });
                    }
                  }}
                  onKeyDown={handleInputKeyDown}
                  onChange={(event) => {
                    const nextValue = limitArchiveQuery(event.target.value);
                    if (voice.phase !== 'idle' || voice.status) voice.cancel();
                    setQuery(nextValue);
                    setActiveSuggestion(-1);
                    if (!nextValue.trim()) {
                      setSuggestionsOpen(false);
                      setResult({ mode: 'all' });
                    } else {
                      setSuggestionsOpen(true);
                      if (normalizeArabic(nextValue).length >= 2) {
                        setResult({ mode: 'search', term: nextValue.trim() });
                      }
                    }
                  }}
                />
                {query && (
                  <button
                    type="button"
                    className="fatwa-field-btn fatwa-clear"
                    aria-label="مسح البحث"
                    onClick={() => {
                      applySearch('');
                      voice.cancel();
                      fieldRef.current?.focus();
                    }}
                  >
                    <Icon name="close" />
                  </button>
                )}
                <button
                  type="button"
                  className="fatwa-field-btn fatwa-mic"
                  onClick={voice.toggle}
                  disabled={voice.phase === 'starting' || voice.phase === 'processing'}
                  aria-label={voice.phase === 'listening' ? 'إنهاء التسجيل وتحويله إلى نص' : 'البحث الصوتي في الفتاوى'}
                  aria-pressed={voice.phase === 'listening'}
                >
                  <Icon name={voice.phase === 'listening' ? 'pause' : 'mic'} />
                </button>
                <button type="submit" className="fatwa-submit" aria-label="ابحث في الفتاوى">
                  <span>ابحث</span>
                  <Icon name="search" />
                </button>
              </div>

              {showDropdown && (
                <ul
                  id="fatwa-suggestions-listbox"
                  className="fatwa-suggestions"
                  ref={suggestionsRef}
                  role="listbox"
                  aria-label="اقتراحات الفتاوى"
                >
                  {suggestions.map((item, index) => (
                    <li
                      key={item.id}
                      id={`fatwa-suggestion-${index}`}
                      role="option"
                      aria-selected={activeSuggestion === index}
                      className="fatwa-suggestion-option"
                    >
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          applySearch(item.title);
                          handleOpenFatwa(item, fieldRef.current);
                        }}
                      >
                        <span className="fatwa-suggestion-copy">
                          <strong>
                            <HighlightedText text={item.title} query={debouncedQuery} />
                          </strong>
                          <small>{item.topic} · {item.source.book}</small>
                        </span>
                        <span className="fatwa-source-badge">كتاب</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="fatwa-voice-feedback">
                <p id="fatwa-voice-status" className="fatwa-voice-status" role="status">
                  {voice.status}
                </p>
                {voice.phase !== 'idle' && (
                  <button
                    type="button"
                    onClick={() => {
                      voice.cancel('أُلغي البحث الصوتي.');
                      fieldRef.current?.focus();
                    }}
                  >
                    إلغاء التسجيل
                  </button>
                )}
              </div>
            </form>

            {isEmptyInput && (
              <p className="fatwa-examples">
                <span className="fatwa-group-label">جرّب:</span>
                {visibleExampleQuestions.map((question, index) => (
                  <span key={question} className="fatwa-example-item">
                    {index > 0 && <span className="fatwa-example-sep" aria-hidden="true">·</span>}
                    <button type="button" className="fatwa-example-link" onClick={() => submitSearch(question)}>
                      {question}
                    </button>
                  </span>
                ))}
              </p>
            )}
          </div>
        </header>

        <section className="fatwa-list fatwa-reveal" style={{ '--reveal-index': 4 } as CSSProperties} aria-labelledby="fatwa-list-title">
          <h3 id="fatwa-list-title" className="sr-only" ref={resultsHeadingRef} tabIndex={-1}>
            {listTitle}
          </h3>

          <div className="fatwa-topics" role="group" aria-label="تصفية الفتاوى حسب الباب">
            <button
              type="button"
              className="fatwa-topic-tab"
              aria-pressed={result.mode === 'all'}
              onClick={() => showTopic(null)}
            >
              الكل<small>{arabicNumber.format(fatwaEntries.length)}</small>
            </button>
            {fatwaTopics.map((topic) => (
              <button
                type="button"
                key={topic}
                className="fatwa-topic-tab"
                aria-pressed={activeTopic === topic}
                onClick={() => showTopic(activeTopic === topic ? null : topic)}
              >
                {topic}<small>{arabicNumber.format(topicTotals[topic])}</small>
              </button>
            ))}
            <p className="fatwa-result-count" role="status">
              {result.mode === 'search' && (
                <>
                  <bdi>{arabicNumber.format(entries.length)}</bdi> {entries.length === 1 ? 'نتيجة' : 'نتائج'} لعبارة «<bdi>{result.term}</bdi>»
                </>
              )}
            </p>
          </div>

          <div className="fatwa-results" aria-busy={isSearching}>
            {/* Search is local and settles in 150ms: the previous results stay until the new ones arrive (no skeleton flash). */}
            {entries.length === 0 ? (
              <div className="fatwa-empty">
                <FatwaQuran open={false} size="md" />
                <h4>لم نجد فتوى مطابقة لهذا البحث</h4>
                <p>جرّب كتابة كلمة أبسط مثل «التيمم» أو «الصيام»، أو اختر أحد الأسئلة الشائعة أدناه.</p>
                <div className="fatwa-empty-suggestions">
                  {visibleExampleQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      className="fatwa-example-chip"
                      onClick={() => submitSearch(question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="fatwa-all"
                  onClick={() => {
                    applySearch('');
                    fieldRef.current?.focus();
                  }}
                >
                  تعديل البحث
                  <Icon name="left" />
                </button>
              </div>
            ) : (
              <ul className="fatwa-cards" key={listKey}>
                {shownEntries.map((entry, order) => (
                  <FatwaResultCard
                    key={entry.id}
                    entry={entry}
                    order={order}
                    query={highlightQuery}
                    isOpen={activeFatwa?.entry.id === entry.id}
                    onOpen={handleOpenFatwa}
                  />
                ))}
              </ul>
            )}
            {entries.length > HOME_LIMIT && (
              <Link className="fatwa-more" href={moreHref}>
                <span>{moreLabel}</span>
                <Icon name="left" />
              </Link>
            )}
          </div>
        </section>
      </div>

      {activeFatwa && (
        <FatwaReader
          active={activeFatwa}
          onSelectRelated={handleSelectRelated}
          onClose={handleCloseReader}
          onBusyChange={setReaderBusy}
        />
      )}
    </section>
  );
}
