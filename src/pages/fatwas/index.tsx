import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/icon';
import { useFatwaVoice } from '../../components/fatwa-voice';
import { SiteFooter } from '../../components/site-footer';
import { siteName } from '../../lib/content';
import { readFatwaIds } from '../../lib/read-fatwas';
import { fatwaEntries, fatwaGroups, searchFatwas, suggestedQuestions, type FatwaEntry } from '../../lib/fatwas';
import { revealResults } from '../../lib/motion/scroll-behavior';

const ar = (n: number) => n.toLocaleString('ar-EG');
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default function FatwasPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const field = useRef<HTMLInputElement>(null);
  const voice = useFatwaVoice((transcript) => {
    setQuery(transcript);
    field.current?.focus({ preventScroll: true });
  });
  useEffect(() => { setRead(readFatwaIds()); }, []);

  useEffect(() => {
    if (!router.isReady) return;
    setQuery(one(router.query.q));
    const g = one(router.query.topic);
    setGroup(fatwaGroups.some((x) => x.label === g) ? g : '');
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  // The address keeps the question and the topic, so Back from a fatwa returns to the same results.
  useEffect(() => {
    if (!router.isReady) return;
    const next: Record<string, string> = {};
    if (query.trim()) next.q = query.trim();
    if (group) next.topic = group;
    void router.replace({ pathname: '/fatwas', query: next }, undefined, { shallow: true, scroll: false });
  }, [query, group]); // eslint-disable-line react-hooks/exhaustive-deps

  const searched = useMemo(() => (query.trim() ? searchFatwas(query) : fatwaEntries), [query]);
  const inGroup = (entry: FatwaEntry, label: string) => fatwaGroups.find((g) => g.label === label)?.topics.includes(entry.topic) ?? true;
  const results = searched.filter((entry) => !group || inGroup(entry, group));
  const filtered = Boolean(query.trim() || group);
  // Browsing reads like a book's contents: one heading per topic. A question keeps the best match first.
  const sections = query.trim()
    ? [{ topic: '', entries: results }]
    : fatwaGroups.flatMap((g) => g.topics)
      .map((topic) => ({ topic, entries: results.filter((entry) => entry.topic === topic) }))
      .filter((section) => section.entries.length);
  const sources = new Set(fatwaEntries.map((e) => e.source.book)).size;

  const title = `الفتاوى والأجوبة | ${siteName}`;
  const description = `${ar(fatwaEntries.length)} مسألة شرعية من مؤلفات الشيخ محمد علي الصابوني، لكل جواب مصدره بالكتاب والجزء والصفحة.`;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
      </Head>
      <div className="store ft" dir="rtl" lang="ar">
        <section className="ft-hero" aria-labelledby="ft-title">
          <div className="store-shell ft-hero-inner">
            <nav className="store-crumbs" aria-label="مسار التصفح">
              <Link href="/">الرئيسية</Link>
              <Icon name="left" />
              <span aria-current="page">الفتاوى</span>
            </nav>
            <h1 id="ft-title">الفتاوى والأجوبة</h1>
            <p className="ft-lede">
              مسائل شرعية من مؤلفات الشيخ، يُعرض فيها قوله وما رجّحه بعبارته، مع المصدر بالكتاب والجزء والصفحة.
            </p>
            <form className="ft-ask" role="search" onSubmit={(e) => {
              e.preventDefault();
              // Searching shows the matches; opening one stays the reader's own choice.
              revealResults(document.getElementById('ft-results'));
            }}>
              <label className="sr-only" htmlFor="fatwa-search">اكتب سؤالك</label>
              <input ref={field} id="fatwa-search" type="search" enterKeyHint="search" autoComplete="off" placeholder="اكتب سؤالك، مثل: هل تفطر الحامل في رمضان؟" value={query} aria-describedby={voice.status ? 'ft-voice-status' : undefined} onChange={(e) => { if (voice.status) voice.cancel(); setQuery(e.target.value); }} />
              {query && <button type="button" className="ft-ask-clear" aria-label="مسح السؤال" onClick={() => setQuery('')}><Icon name="close" /></button>}
              <button type="button" className="ft-ask-mic" data-listening={voice.phase === 'listening' || undefined}
                aria-label={voice.phase === 'listening' ? 'إنهاء التسجيل وتحويله إلى نص' : 'اسأل بصوتك'}
                aria-pressed={voice.phase === 'listening'} disabled={voice.phase === 'starting' || voice.phase === 'processing'}
                onClick={voice.toggle}>
                <Icon name={voice.phase === 'listening' ? 'pause' : 'mic'} />
              </button>
              <button type="submit" className="ft-ask-go" aria-label="ابحث"><Icon name="search" /></button>
            </form>
            {voice.status && <p id="ft-voice-status" className="ft-voice-status" role="status">{voice.status}</p>}
            {!query && (
              <div className="ft-suggest">
                <span>أسئلة شائعة:</span>
                {suggestedQuestions.slice(0, 6).map((q) => <button key={q} type="button" onClick={() => setQuery(q)}>{q}</button>)}
              </div>
            )}
            <p className="ft-count">{query.trim()
              ? (results.length ? `${ar(results.length)} من المسائل تطابق سؤالك` : `لا نتائج لـ«${query.trim()}»`)
              : <>{ar(fatwaEntries.length)} مسألة من {sources === 2 ? "مؤلَّفَين" : `${ar(sources)} مؤلفات`} للشيخ</>}</p>
          </div>
        </section>

        <main className="store-room ft-room" id="main">
          <div className="store-shell ft-column">
            <div className="ft-groups" role="group" aria-label="الأبواب">
              <button type="button" className="ft-tab" aria-pressed={!group} onClick={() => setGroup('')}>
                الكل <span className="ft-tab-count">{ar(searched.length)}</span>
              </button>
              {fatwaGroups.map((g) => {
                const n = searched.filter((e) => g.topics.includes(e.topic)).length;
                return (
                  <button key={g.label} type="button" className="ft-tab" aria-pressed={group === g.label} disabled={!n && group !== g.label} onClick={() => setGroup(group === g.label ? '' : g.label)}>
                    {g.label} <span className="ft-tab-count">{ar(n)}</span>
                  </button>
                );
              })}
            </div>
            <p className="store-status" role="status" id="ft-results">
              {query.trim() ? (results.length ? 'الأقرب إلى سؤالك أولاً' : '') : `${ar(results.length)} مسألة`}
              {/* With nothing found, the empty card below carries the way out; no second reset here. */}
              {filtered && results.length > 0 && <button type="button" onClick={() => { setQuery(''); setGroup(''); }}>{group ? 'إلغاء التصفية' : 'مسح البحث'}</button>}
            </p>

            {results.length ? (
              sections.map(({ topic, entries }) => (
                <section className="ft-topic" key={topic || 'results'} aria-label={topic || 'نتائج البحث'}>
                  {topic && <h2>{topic}<span>{ar(entries.length)}</span></h2>}
                  <ol className="ft-list">
                    {entries.map((entry) => (
                      <li key={entry.id}>
                        <Link className="ft-item" href={`/fatwas/${entry.id}`} data-read={read.has(entry.id) || undefined}>
                          <span className="ft-item-main">
                            {(!topic || read.has(entry.id)) && (
                              <span className="ft-item-topic">{!topic && entry.topic}{read.has(entry.id) && <span className="ft-item-read">{!topic && ' · '}قرأتها</span>}</span>
                            )}
                            <strong>{entry.title}</strong>
                            <span className="ft-item-preview">{entry.preview}</span>
                          </span>
                          <span className="ft-item-source">{entry.source.book}{entry.source.pages ? <small>ص {entry.source.pages}</small> : null}</span>
                          <Icon name="left" />
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              ))
            ) : (
              <div className="ft-empty">
                <h2>لم نجد هذه المسألة بعد</h2>
                <p>جرّب كلمة أخرى أو أقصر، مثل «الصيام» أو «الطلاق»، أو تصفّح الأبواب. وإن لم تجد سؤالك فأرسله إلى إدارة الأرشيف.</p>
                <div>
                  <button type="button" className="ft-pill" onClick={() => { setQuery(''); setGroup(''); }}>كل المسائل</button>
                  <Link className="ft-pill ft-pill-gold" href="/contact">أرسل سؤالك</Link>
                </div>
              </div>
            )}
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
