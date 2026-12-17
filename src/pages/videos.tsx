import Head from 'next/head';
import Link from 'next/link';
import { useListFilters } from '../lib/list-filters';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/icon';
import { SiteFooter } from '../components/site-footer';
import { VideoViewer } from '../components/video-viewer';
import { normalizeArabic } from '../lib/arabic-search';
import { siteName } from '../lib/content';
import { createMediaPlayback } from '../lib/media-playback';
import { YOUTUBE_CHANNEL_URL } from '../lib/video-config';
import { formatVideoDate, formatVideoDuration, getVideos, videoCategories, type VideoCategory, type VideoItem } from '../lib/videos';
import { revealResults } from '../lib/motion/scroll-behavior';

const PAGE = 24;
const MAX_PAGES = 40;
const sorts = [
  { id: 'new', label: 'الأحدث' },
  { id: 'old', label: 'الأقدم' },
  { id: 'long', label: 'الأطول' },
] as const;
type SortId = (typeof sorts)[number]['id'];
type Payload = { mode?: string; items?: VideoItem[]; nextPageToken?: string | null };

const ar = (n: number) => n.toLocaleString('ar-EG');
const time = (v: VideoItem) => (v.publishedAt ? new Date(v.publishedAt).getTime() || 0 : 0);

function mergeById(a: VideoItem[], b: VideoItem[]) {
  const seen = new Map(a.map((v) => [v.id, v]));
  for (const v of b) seen.set(v.id, { ...seen.get(v.id), ...v });
  return [...seen.values()];
}

export default function VideosArchivePage() {
  const { filters, field } = useListFilters({ q: [], category: videoCategories, sort: sorts.map(s => s.id) }, { sort: 'new' });
  const shelf = useRef<HTMLElement>(null);
  const [playback] = useState(createMediaPlayback);
  const [items, setItems] = useState<VideoItem[]>(() => getVideos());
  const [loading, setLoading] = useState(true);
  const [coverage, setCoverage] = useState<'complete' | 'partial' | 'empty' | 'failed'>('partial');
  const [attempt, retry] = useState(0);
  const query = filters.q;
  const setQuery = field('q');
  const category = filters.category as VideoCategory | '';
  const setCategory = field('category');
  const sort = filters.sort as SortId;
  const setSort = field('sort');
  const [shown, setShown] = useState(PAGE);
  const [viewer, setViewer] = useState<{ video: VideoItem; originRect: DOMRect | null; originElement: HTMLElement | null } | null>(null);

  // Walk the channel's pages so search covers the whole archive, not only the first page.
  useEffect(() => {
    const controller = new AbortController();
    const seen = new Set<string>();
    setLoading(true);
    setCoverage('partial');
    (async () => {
      let token = '';
      for (let page = 0; page < MAX_PAGES && !controller.signal.aborted; page += 1) {
        const url = `/api/videos?limit=${PAGE}${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`;
        const payload: Payload | null = await fetch(url, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        }).then(r => r.ok ? r.json() : null).catch(() => null);
        if (controller.signal.aborted) return;
        if (!Array.isArray(payload?.items) || !['youtube', 'rss'].includes(payload.mode ?? '') ||
            payload.items.some(item => !item?.id || typeof item.title !== 'string')) {
          setCoverage('failed');
          break;
        }
        const batch = payload.items;
        if (batch.length) setItems(prev => mergeById(prev, batch));
        token = payload.nextPageToken ?? '';
        if (!token) {
          setCoverage(!page && !batch.length ? 'empty' : payload.mode === 'youtube' ? 'complete' : 'partial');
          break;
        }
        if (seen.has(token)) { setCoverage('failed'); break; }
        seen.add(token);
        // The first page is enough to show the library; the rest (for full-archive search) follows
        // once the page has settled, so it never competes with the first paint.
        if (page === 0) await new Promise((done) => window.setTimeout(done, 1500));
      }
      if (!controller.signal.aborted) setLoading(false);
    })();
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => { setShown(PAGE); }, [query, category, sort]);

  const words = useMemo(() => normalizeArabic(query).split(/\s+/).filter((w) => w.length > 1), [query]);
  const matched = useMemo(() => items.filter((v) => {
    if (!words.length) return true;
    const hay = normalizeArabic(`${v.title} ${v.description ?? ''} ${v.series ?? ''} ${v.category ?? ''}`);
    return words.every((w) => hay.includes(w));
  }), [items, words]);
  const results = useMemo(() => {
    const list = matched.filter((v) => !category || v.category === category);
    if (sort === 'old') return [...list].sort((a, b) => time(a) - time(b));
    if (sort === 'long') return [...list].sort((a, b) => (b.durationSec ?? 0) - (a.durationSec ?? 0));
    return [...list].sort((a, b) => time(b) - time(a));
  }, [matched, category, sort]);

  const openVideo = useCallback((video: VideoItem, trigger: HTMLElement) => {
    const thumb = trigger.querySelector<HTMLElement>('[data-video-thumb]') ?? trigger;
    setViewer({ video, originRect: thumb.getBoundingClientRect(), originElement: trigger });
  }, []);

  const filtered = Boolean(query.trim() || category);
  const reset = () => { setQuery(''); setCategory(''); };
  const showResults = () => revealResults(shelf.current);
  const browseAll = () => {
    reset();
    requestAnimationFrame(showResults);
  };
  const newest = useMemo(() => [...items].sort((a, b) => time(b) - time(a))[0], [items]);
  const seriesCount = useMemo(() => new Set(items.map((v) => v.series).filter(Boolean)).size, [items]);
  const hasDurations = items.some((v) => v.durationSec);
  const title = `المكتبة المرئية | ${siteName}`;
  const description = 'دروس التفسير ومجالس العلم والخطب المصوّرة لفضيلة الشيخ محمد علي الصابوني رحمه الله، مع بحث في عناوينها وتصنيفها.';

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content="/images/mosque.webp" />
      </Head>
      <div className="store" dir="rtl" lang="ar">

        <section className="col-hero" aria-labelledby="videos-title">
          <img className="col-hero-photo" src="/images/graded/video-haram.webp" srcSet="/images/graded/video-haram-800.webp 800w, /images/graded/video-haram-1200.webp 1200w, /images/graded/video-haram.webp 1920w" sizes="100vw" alt="" width={1600} height={876} fetchPriority="high" decoding="async" />
          <div className="store-shell col-hero-grid">
            <div className="col-hero-copy">
              <nav className="store-crumbs" aria-label="مسار التصفح">
                <Link href="/">الرئيسية</Link>
                <Icon name="left" />
                <span aria-current="page">المكتبة المرئية</span>
              </nav>
              <h1 id="videos-title">المكتبة المرئية</h1>
              <p>دروس التفسير ومجالس العلم والخطب المصوّرة من قناة الشيخ على يوتيوب؛ ابحث بالعنوان أو السورة أو السلسلة، وشاهد هنا مباشرة.</p>
              <form className="col-ask" role="search" onSubmit={(e) => { e.preventDefault(); showResults(); }}>
                <Icon name="search" />
                <label className="sr-only" htmlFor="video-search">ابحث في المرئيات</label>
                <input id="video-search" type="search" enterKeyHint="search" autoComplete="off" placeholder="ابحث بالعنوان أو السورة أو السلسلة" value={query} onChange={(e) => setQuery(e.target.value)} />
                {query && <button type="button" className="col-ask-clear" aria-label="مسح البحث" onClick={() => setQuery('')}><Icon name="close" /></button>}
                <button type="submit" className="col-ask-go" aria-label="اعرض النتائج"><span aria-hidden="true">اعرض</span><Icon name="left" /></button>
              </form>
              <p className="col-ask-hint" aria-live="polite">
                {query.trim() ? <>{results.length ? `${ar(results.length)} ${results.length === 1 ? 'مقطع يطابق' : 'مقاطع تطابق'} بحثك. ` : loading ? 'نبحث في بقية المقاطع… ' : 'لا مطابقة في المقاطع المتاحة. '}<button type="button" onClick={results.length ? showResults : browseAll}>{results.length ? 'اعرضها' : 'تصفّح الكل'}</button></> : 'مثل: سورة النساء، الإيمان، رمضان، الزواج'}
              </p>
            </div>

            {newest && (
              <button type="button" className="vl-feature" onClick={(e) => openVideo(newest, e.currentTarget)}>
                <span className="vl-feature-thumb" data-video-thumb={newest.id}>
                  <img src={newest.thumbnail} alt="" width={640} height={360} decoding="async" />
                  <span className="vl-feature-play" aria-hidden="true"><Icon name="play" /></span>
                </span>
                <span className="vl-feature-copy">
                  <span className="vl-feature-kicker">أحدث مقطع</span>
                  <span className="vl-feature-title">{newest.title}</span>
                  <span className="vl-feature-meta">{[newest.category, formatVideoDate(newest.publishedAt), formatVideoDuration(newest.durationSec)].filter(Boolean).join(' · ')}</span>
                </span>
              </button>
            )}
          </div>
        </section>

        <main className="store-room col-room vl-room" id="main" ref={shelf} style={{ scrollMarginTop: 72 }}>
          <div className="store-shell">
            <div className="vlib-cats" role="group" aria-label="التصنيف">
              <button type="button" className="store-chip" aria-pressed={!category} onClick={() => setCategory('')}>
                الكل <span className="vlib-chip-count">{ar(matched.length)}</span>
              </button>
              {videoCategories.map((c) => {
                const n = matched.filter((v) => v.category === c).length;
                return (
                  <button key={c} type="button" className="store-chip" aria-pressed={category === c} disabled={!n && category !== c} onClick={() => setCategory(category === c ? '' : c)}>
                    {c} <span className="vlib-chip-count">{ar(n)}</span>
                  </button>
                );
              })}
            </div>

            <div className="col-bar">
              <p className="store-status" role="status">
                {filtered ? `${ar(results.length)} من ${ar(items.length)} مقطعاً` : `${ar(items.length)} مقطعاً`}
                {loading && <span className="vlib-loading">يجري تحميل بقية المقاطع…</span>}
                {filtered && <button type="button" onClick={reset}>إلغاء التصفية</button>}
              </p>
              {query.trim() && <span className="col-query">«{query.trim()}»<button type="button" aria-label="مسح البحث" onClick={() => setQuery('')}><Icon name="close" /></button></span>}
              <label className="store-sort">
                <span>ترتيب</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
                  {sorts.filter((s) => s.id !== 'long' || hasDurations).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <Icon name="down" />
              </label>
            </div>

            {results.length ? (
              <ul className="vlib-grid" key={`${category}|${sort}|${words.join(" ")}`}>
                {results.slice(0, shown).map((video, i) => {
                  const duration = formatVideoDuration(video.durationSec);
                  const published = formatVideoDate(video.publishedAt);
                  return (
                    <li key={video.id}>
                      <button type="button" className="vlib-card" onClick={(e) => openVideo(video, e.currentTarget)}>
                        <span className="vlib-thumb" data-video-thumb={video.id}>
                          <img src={video.thumbnail} alt="" width={640} height={360} loading="lazy" decoding="async" />
                          {duration && <span className="vlib-duration"><bdi>{duration}</bdi></span>}
                          <span className="vlib-play" aria-hidden="true"><Icon name="play" /></span>
                        </span>
                        <span className="vlib-copy">
                          <span className="vlib-title">{video.title}</span>
                          <span className="vlib-meta">{[video.category, video.series, published].filter(Boolean).join(' · ')}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="store-empty">
                <p>{loading ? 'نبحث في بقية المقاطع…' : `لا توجد مقاطع تطابق «${query.trim() || category}».`}</p>
                {!loading && <p>جرّب اسم السورة أو كلمة أقصر، أو اعرض كل المقاطع.</p>}
                {!loading && <button type="button" className="store-btn" data-variant="secondary" onClick={browseAll}>عرض كل المقاطع</button>}
              </div>
            )}

            {results.length > shown && (
              <div className="vlib-more">
                <button type="button" className="store-btn" data-variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
                  عرض المزيد ({ar(results.length - shown)})
                </button>
              </div>
            )}

            <div className="vlib-channel">
              <p role="status">{loading ? 'يجري تحديث المقاطع…'
                : coverage === 'failed' ? 'تعذّر تحديث القناة. البحث يقتصر على المقاطع المتاحة هنا.'
                : coverage === 'empty' ? 'لم يُرجع المصدر مقاطع جديدة. نعرض الأرشيف المحفوظ.'
                : coverage === 'complete' ? 'اكتمل تحميل مقاطع القناة.'
                : 'البحث يقتصر على المقاطع المتاحة هنا. تجد بقية المقاطع على يوتيوب.'}</p>
              {coverage === 'failed' && !loading && (
                <button type="button" className="store-btn" data-variant="secondary" onClick={() => retry(x => x + 1)}>إعادة المحاولة</button>
              )}
              {YOUTUBE_CHANNEL_URL && (
                <a className="store-btn" data-variant="secondary" href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer">
                  القناة على يوتيوب <Icon name="external" />
                </a>
              )}
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>

      <VideoViewer
        video={viewer?.video ?? null}
        originRect={viewer?.originRect ?? null}
        originElement={viewer?.originElement ?? null}
        playback={playback}
        onSelectRelated={(next) => setViewer((prev) => (prev ? { ...prev, video: next } : null))}
        onCloseComplete={() => setViewer(null)}
      />
    </>
  );
}
