import Head from 'next/head';
import Link from 'next/link';
import { useListFilters } from '../lib/list-filters';
import { useEffect, useMemo, useRef } from 'react';
import { Icon } from '../components/icon';
import { SiteFooter } from '../components/site-footer';
import { siteName } from '../lib/content';
import { audioCollection, audioLibrary, mediaTime, searchMedia, type AudioRecording } from '../lib/media-library';
import { useAudioPlayer } from '../lib/audio-player';
import { AudioTransport, RateButton, ReadButton, SeekBar, SeekTimes, VolumeControl } from '../components/audio-controls';

const shelves = [
  { id: '', label: 'الكل' },
  { id: 'كتاب صوتي', label: 'كتب صوتية' },
  { id: 'مجلس مسجّل', label: 'مجالس' },
] as const;

const ar = (n: number) => n.toLocaleString('ar-EG');
const hours = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  const mins = m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتان' : `${ar(m)} دقيقة`;
  return h ? `${ar(h)} ساعات${m ? ` و${mins}` : ''}` : mins;
};
const partOf = (r: AudioRecording) => r.title.split(': ')[1] ?? r.title;
const count = (n: number) => (n === 1 ? 'تسجيل واحد' : n === 2 ? 'تسجيلان' : n <= 10 ? `${ar(n)} تسجيلات` : `${ar(n)} تسجيلاً`);
function groupsOf(list: AudioRecording[]) {
  const map = new Map<string, AudioRecording[]>();
  for (const r of list) {
    const name = r.category === 'كتاب صوتي' ? r.series ?? r.title : 'مجالس مسجّلة';
    map.set(name, [...(map.get(name) ?? []), r]);
  }
  return [...map].map(([name, items], i) => ({
    name, items, key: i,
    credit: items[0].credit.replace('، ', ' · '),
  }));
}

export default function AudioPage() {
  const { filters, field } = useListFilters({ q: [], shelf: shelves.map(s => s.id) });
  const stage = useRef<HTMLDivElement>(null);
  const player = useAudioPlayer();
  const { current, playing, failed, position, saved, lengthOf, choose, setStageVisible } = player;
  const query = filters.q;
  const setQuery = field('q');
  const shelf = filters.shelf;
  const setShelf = field('shelf');

  const parts = audioLibrary.filter((r) => r.category === 'كتاب صوتي').length;

  const matched = useMemo(() => (query.trim() ? searchMedia(audioLibrary, query) : audioLibrary), [query]);
  const results = matched.filter((r) => !shelf || r.category === shelf);


  // The shell's small dock takes over when the main player leaves the screen.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setStageVisible(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(el);
    return () => { observer.disconnect(); setStageVisible(false); };
  }, [setStageVisible]);

  const index = audioLibrary.findIndex((r) => r.id === current.id);
  const nextUp = audioLibrary[index + 1];
  const title = `المكتبة الصوتية | ${siteName}`;
  const description = `استمع إلى «من كنوز السنة» من تأليف الشيخ محمد علي الصابوني في ${ar(parts)} جزءاً، وإلى مجالس مسجّلة بحضوره.`;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content="/images/graded/audio-dawn.webp" />
      </Head>
      <div className="store aud" dir="rtl" lang="ar">

        <section className="aud-hero" aria-labelledby="aud-title">
          <img className="aud-hero-photo" src="/images/graded/audio-dawn.webp?v=2" srcSet="/images/graded/audio-dawn-800.webp 800w, /images/graded/audio-dawn-1200.webp 1200w, /images/graded/audio-dawn.webp?v=2 1920w" sizes="100vw" alt="" width={1920} height={1080} fetchPriority="high" decoding="async" />
          <div className="store-shell aud-hero-grid">
            <div className="aud-hero-copy">
              <nav className="store-crumbs" aria-label="مسار التصفح">
                <Link href="/">الرئيسية</Link>
                <Icon name="left" />
                <span aria-current="page">المكتبة الصوتية</span>
              </nav>
              <h1 id="aud-title">المكتبة الصوتية</h1>
              <p>كتاب «من كنوز السنة» للشيخ محمد علي الصابوني مقروءاً كاملاً في شرح الأحاديث النبوية، ومجالس مسجّلة بحضوره. يحفظ الموقع موضع توقفك في كل تسجيل.</p>
            </div>

            <div className="aud-stage" ref={stage} aria-label="المشغّل" role="region">
              <p className="aud-stage-kicker">{playing ? 'يُستمع الآن' : position > 1 ? 'تابع من حيث توقفت' : 'ابدأ الاستماع'}</p>
              <h2 className="aud-stage-title" aria-live="polite">{current.title}</h2>
              <p className="aud-stage-credit">{current.credit}</p>

              <SeekBar player={player} peaks={current.peaks ?? ''} bars={56} className="aud-seekbar" />
              <SeekTimes player={player} />
              <AudioTransport player={player} />
              <div className="aud-stage-tools">
                <ReadButton player={player} />
                <div className="aud-stage-tools-end">
                  <VolumeControl player={player} />
                  <RateButton player={player} />
                </div>
              </div>
              {failed && <p className="aud-error" role="alert">تعذّر تشغيل التسجيل الآن. <a href={current.source} target="_blank" rel="noopener noreferrer">استمع إليه في مصدره</a></p>}
              {nextUp && <p className="aud-next">التالي: <button type="button" onClick={() => choose(nextUp)}>{nextUp.title}</button></p>}
            </div>
          </div>
        </section>

        <main className="store-room aud-room" id="main">
          <div className="store-shell">
            <div className="store-toolbar">
              <form className="store-search" role="search" onSubmit={(e) => e.preventDefault()}>
                <Icon name="search" />
                <label className="sr-only" htmlFor="audio-search">ابحث في الصوتيات</label>
                <input id="audio-search" type="search" enterKeyHint="search" autoComplete="off" placeholder="ابحث بالعنوان أو الجزء أو القارئ" value={query} onChange={(e) => setQuery(e.target.value)} />
                {query && <button type="button" className="store-search-clear" aria-label="مسح البحث" onClick={() => setQuery('')}><Icon name="close" /></button>}
              </form>
            </div>
            <div className="vlib-cats" role="group" aria-label="النوع">
              {shelves.map((s) => {
                const n = matched.filter((r) => !s.id || r.category === s.id).length;
                return (
                  <button key={s.id} type="button" className="store-chip" aria-pressed={shelf === s.id} disabled={!n && shelf !== s.id} onClick={() => setShelf(s.id)}>
                    {s.label} <span className="vlib-chip-count">{ar(n)}</span>
                  </button>
                );
              })}
            </div>
            <p className="store-status" role="status">
              {ar(results.length)} {results.length === 1 ? 'تسجيل' : 'تسجيلاً'}
              {(query || shelf) && <button type="button" onClick={() => { setQuery(''); setShelf(''); }}>إلغاء التصفية</button>}
            </p>

            {results.length ? (
              <div className="aud-groups">
                {groupsOf(results).map((g) => (
                  <section key={g.name} className="aud-group" aria-labelledby={`grp-${g.key}`}>
                    <header className="aud-group-head">
                      <h2 id={`grp-${g.key}`}>{g.name}</h2>
                      <p>{g.credit} · {count(g.items.length)} · {hours(g.items.reduce((sum, r) => sum + lengthOf(r), 0))}</p>
                    </header>
                    <ol className="aud-list">
                      {g.items.map((r) => {
                        const active = r.id === current.id && player.started;
                        const length = lengthOf(r);
                        const at = r.id === current.id ? position : saved[r.id] ?? 0;
                        const done = length ? Math.min(1, at / length) : 0;
                        const num = g.items.length > 1 && r.series === 'من كنوز السنة' ? audioLibrary.indexOf(r) + 1 : g.items.indexOf(r) + 1;
                        return (
                          <li key={r.id} className="aud-row" data-active={active || undefined} data-playing={(active && playing) || undefined}>
                            <button type="button" className="aud-row-main" onClick={() => choose(r)} aria-label={`${active && playing ? 'إيقاف' : 'تشغيل'} ${r.title}`}>
                              <span className="aud-row-play" aria-hidden="true">
                                <span className="aud-row-num">{ar(num)}</span>
                                <span className="aud-row-eq"><i /><i /><i /></span>
                                <Icon name={active && playing ? 'pause' : 'play'} />
                              </span>
                              <span className="aud-row-text">
                                <strong>{r.series === g.name ? partOf(r) : r.title}</strong>
                                {r.series !== g.name || g.items.length === 1 ? <span>{r.description}</span> : null}
                              </span>
                              <span className="aud-row-resume">{active && playing ? 'يُستمع الآن' : at > 1 && done < 0.98 ? `توقفت عند ${mediaTime(at)}` : done >= 0.98 ? 'اكتمل' : ''}</span>
                              <bdi className="aud-row-time">{mediaTime(length)}</bdi>
                            </button>
                            {done > 0.005 && done < 0.98 && <span className="aud-row-progress" aria-hidden="true" style={{ transform: `scaleX(${done})` }} />}
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                ))}
              </div>
            ) : (
              <div className="store-empty">
                <p>لا يوجد تسجيل يطابق «{query}».</p>
                <button type="button" className="store-chip" onClick={() => { setQuery(''); setShelf(''); }}>عرض كل التسجيلات</button>
              </div>
            )}

            <p className="aud-source">
              القراءات بصوت عبد الله السلمي، منشورة في <a href={audioCollection} target="_blank" rel="noopener noreferrer">مكتبة الألوكة الصوتية<Icon name="external" /></a>. والمجلس من <a href={audioLibrary[audioLibrary.length - 1].source} target="_blank" rel="noopener noreferrer">موسوعة النابلسي<Icon name="external" /></a>.
            </p>
          </div>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
