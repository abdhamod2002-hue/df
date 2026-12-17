import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Icon } from '../../../components/icon';
import { bookBySlug } from '../../../lib/books';
import { siteName } from '../../../lib/content';
import { editionBase, editions, fold, pageName, printedPage, searchPages, type Hit, type Manifest } from '../../../lib/reader';

type Props = { slug: string };

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [...new Set(editions.map((e) => e.slug))].map((slug) => ({ params: { slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({ props: { slug: String(params?.slug) } });

/** Arabic counts the noun differently by number: موضع واحد، موضعين، ٣–١٠ مواضع، ١١+ موضعاً. */
function places(n: number) {
  if (n >= 400) return 'أكثر من 400 موضع';
  if (n === 1) return 'موضع واحد';
  if (n === 2) return 'موضعين';
  return n <= 10 ? `${n} مواضع` : `${n} موضعاً`;
}

const ZOOMS = [0.7, 0.85, 1, 1.2, 1.45, 1.75];
const BAR = 64;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '');

/**
 * The book as one continuous column of printed pages, as in a PDF reader: scroll to read,
 * the bar always says which page you are on, and search sits beside the page, never over it.
 */
export default function ReadBook({ slug }: Props) {
  const book = bookBySlug(slug)!;
  const edition = editions.find((e) => e.slug === slug)!;
  const base = editionBase(edition);
  const router = useRouter();

  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [current, setCurrent] = useState(1);
  const [draft, setDraft] = useState('');
  const [zoom, setZoom] = useState(2);
  const [placed, setPlaced] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('');
  const [text, setText] = useState<{ raw: string[][]; folded: string[][] } | null>(null);
  const [boxes, setBoxes] = useState<Record<number, number[][]>>({});
  const searchField = useRef<HTMLInputElement>(null);
  const pendingHit = useRef<Hit | null>(null);
  const currentRef = useRef(1);
  const urlTimer = useRef<number | null>(null);

  const offset = edition.offset;
  const label = useCallback((scan: number) => { const n = printedPage(edition, scan); return n === null ? '' : String(n); }, [edition]);
  const pages = useMemo(() => {
    if (!manifest) return [];
    const blank = new Set(manifest.blank);
    return Array.from({ length: manifest.pages }, (_, i) => i + 1).filter((p) => !blank.has(p));
  }, [manifest]);
  const last = pages[pages.length - 1] ?? 1;
  const printedTotal = (manifest?.pages ?? 1) - offset;

  useEffect(() => {
    fetch(`${base}/manifest.json`).then((r) => r.json()).then(setManifest).catch(() => setManifest(null));
  }, [base]);

  const pageEl = (p: number) => document.querySelector<HTMLElement>(`[data-page="${p}"]`);
  const nearestShown = useCallback((p: number) => pages.reduce((best, n) => (Math.abs(n - p) < Math.abs(best - p) ? n : best), pages[0] ?? 1), [pages]);

  const scrollToPage = useCallback((p: number, smooth: boolean, within = 0) => {
    const el = pageEl(p);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - BAR - 16 + within * el.offsetHeight;
    window.scrollTo({ top: Math.max(0, top), behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }, []);

  // The page and the search live in the address, so a page or a found word can be shared or bookmarked.
  const writeUrl = useCallback((p: number, q: string) => {
    if (urlTimer.current) window.clearTimeout(urlTimer.current);
    urlTimer.current = window.setTimeout(() => {
      const next: Record<string, string> = { slug };
      const printed = printedPage(edition, p);
      if (printed !== null) next.p = String(printed);
      if (q) next.q = q;
      void router.replace({ pathname: router.pathname, query: next }, undefined, { shallow: true, scroll: false });
    }, 350);
  }, [edition, router, slug]);
  useEffect(() => () => { if (urlTimer.current) window.clearTimeout(urlTimer.current); }, []);

  // First placement: open where the address says, without animating through the book.
  useIsoLayoutEffect(() => {
    if (!router.isReady || !manifest || placed || !pages.length) return;
    const p = router.query.p ? nearestShown(Number(toLatin(String(router.query.p))) + offset) : 1;
    const q = typeof router.query.q === 'string' ? router.query.q : '';
    if (q) { setQuery(q); setActive(q); }
    scrollToPage(p, false);
    currentRef.current = p;
    setCurrent(p);
    setDraft(label(p));
    setPlaced(true);
  }, [router.isReady, manifest, pages]);

  // The current page is the one crossing the upper third of the screen.
  useEffect(() => {
    if (!placed) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const p = Number((entry.target as HTMLElement).dataset.page);
        if (p === currentRef.current) continue;
        currentRef.current = p;
        setCurrent(p);
        if (document.activeElement?.id !== 'rd-page') setDraft(label(p));
      }
    }, { rootMargin: '-35% 0px -64% 0px' });
    document.querySelectorAll('[data-page]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [placed, pages, label]);

  useEffect(() => { if (placed) writeUrl(current, active); }, [placed, current, active, writeUrl]);

  const go = useCallback((p: number) => {
    const target = nearestShown(Math.min(Math.max(1, p), last));
    scrollToPage(target, Math.abs(target - currentRef.current) <= 2);
  }, [last, nearestShown, scrollToPage]);

  const step = useCallback((dir: 1 | -1) => {
    const i = pages.indexOf(currentRef.current);
    const next = pages[Math.min(Math.max(0, i + dir), pages.length - 1)];
    if (next) scrollToPage(next, true);
  }, [pages, scrollToPage]);

  // Zooming keeps the reader on the same spot of the same page.
  const zoomAnchor = useRef<{ page: number; within: number } | null>(null);
  function changeZoom(next: number) {
    const el = pageEl(currentRef.current);
    if (el) zoomAnchor.current = { page: currentRef.current, within: (BAR + 16 - el.getBoundingClientRect().top) / el.offsetHeight };
    setZoom(Math.min(Math.max(0, next), ZOOMS.length - 1));
  }
  useIsoLayoutEffect(() => {
    const a = zoomAnchor.current;
    zoomAnchor.current = null;
    if (a) scrollToPage(a.page, false, Math.max(0, a.within));
  }, [zoom]);

  const loadText = useCallback(async () => {
    if (text) return text;
    const all: string[] = await fetch(`${base}/text.json`).then((r) => r.json());
    const raw = all.map((p) => (p ? p.split(' ') : []));
    const value = { raw, folded: raw.map((words) => words.map(fold)) };
    setText(value);
    return value;
  }, [base, text]);
  useEffect(() => { if (active) void loadText(); }, [active, loadText]);

  const hits: Hit[] = useMemo(() => (text && active ? searchPages(text.raw, text.folded, active) : []), [text, active]);
  const hitPages = useMemo(() => new Set(hits.map((h) => h.page)), [hits]);

  // Word boxes are fetched only for pages with a hit near the reader.
  useEffect(() => {
    const want = [current - 1, current, current + 1, current + 2].filter((p) => hitPages.has(p) && !boxes[p]);
    want.forEach((p) => {
      fetch(`${base}/w/${pageName(p)}.json`).then((r) => r.json()).then((b) => setBoxes((all) => ({ ...all, [p]: b }))).catch(() => {});
    });
  }, [base, boxes, current, hitPages]);

  // Opening a hit lands on the line itself, not just the top of its page.
  useEffect(() => {
    const hit = pendingHit.current;
    if (!hit || !boxes[hit.page]) return;
    pendingHit.current = null;
    const box = boxes[hit.page][hit.word];
    if (box) scrollToPage(hit.page, false, Math.max(0, box[1] / 1000 - 0.25));
  }, [boxes, scrollToPage]);

  function openHit(hit: Hit) {
    pendingHit.current = hit;
    if (boxes[hit.page]) { setBoxes((b) => ({ ...b })); } else { scrollToPage(hit.page, false); }
    if (window.matchMedia('(max-width: 1099px)').matches) setSearchOpen(false);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setActive(query.trim());
  }
  function clearSearch() {
    setQuery('');
    setActive('');
    searchField.current?.focus();
  }
  function toggleSearch(open = !searchOpen) {
    setSearchOpen(open);
    if (open) requestAnimationFrame(() => searchField.current?.focus());
  }

  function jump(event: FormEvent) {
    event.preventDefault();
    const n = Number(toLatin(draft));
    if (n) go(n + offset);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') { event.preventDefault(); toggleSearch(true); return; }
      if ((event.ctrlKey || event.metaKey) && (event.key === '=' || event.key === '+')) { event.preventDefault(); changeZoom(zoom + 1); return; }
      if ((event.ctrlKey || event.metaKey) && event.key === '-') { event.preventDefault(); changeZoom(zoom - 1); return; }
      if (event.key === 'Escape' && searchOpen) { setSearchOpen(false); return; }
      if (event.target instanceof Element && event.target.closest('input, textarea')) return;
      // The book reads right to left: the left arrow moves forward, as turning a page in an Arabic book does.
      if (event.key === 'ArrowLeft' || event.key === 'PageDown') { event.preventDefault(); step(1); }
      if (event.key === 'ArrowRight' || event.key === 'PageUp') { event.preventDefault(); step(-1); }
      if (event.key === 'Home') { event.preventDefault(); go(1); }
      if (event.key === 'End') { event.preventDefault(); go(last); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isCover = printedPage(edition, current) === null;
  const words = text?.raw;

  return (
    <>
      <Head>
        <title>{`${book.title}${isCover ? '' : ` · ص ${label(current)}`} | ${siteName}`}</title>
        <meta name="description" content={`اقرأ «${book.title}» كاملاً كما طُبع، وابحث في نصه.`} />
      </Head>
      <div className="rd" dir="rtl" lang="ar" data-search={searchOpen || undefined}
        style={{ ['--aspect' as string]: manifest?.aspect ?? 1.41, ['--zoom' as string]: ZOOMS[zoom] }}>
        <header className="rd-bar">
          <div className="rd-bar-side">
            <Link className="rd-btn" href={`/books/${slug}`} aria-label="عن الكتاب">
              <Icon name="right" />
              <span className="rd-btn-text">عن الكتاب</span>
            </Link>
            <div className="rd-title">
              <strong>{book.title}</strong>
              <span>{edition.volumeLabel}</span>
            </div>
          </div>

          <div className="rd-nav" role="group" aria-label="التنقل بين الصفحات">
            <button type="button" className="rd-icon" onClick={() => step(-1)} disabled={current <= (pages[0] ?? 1)} aria-label="الصفحة السابقة"><Icon name="right" /></button>
            <form className="rd-jump" onSubmit={jump}>
              <input id="rd-page" inputMode="numeric" value={draft} placeholder={isCover ? 'الغلاف' : ''} aria-label="رقم الصفحة"
                onChange={(e) => setDraft(toLatin(e.target.value))} onFocus={(e) => e.target.select()} onBlur={() => setDraft(label(currentRef.current))} />
              <span>من {printedTotal}</span>
            </form>
            <button type="button" className="rd-icon" onClick={() => step(1)} disabled={current >= last} aria-label="الصفحة التالية"><Icon name="left" /></button>
          </div>

          <div className="rd-bar-side" data-end>
            <div className="rd-zoom" role="group" aria-label="حجم الصفحة">
              <button type="button" className="rd-icon" onClick={() => changeZoom(zoom - 1)} disabled={zoom === 0} aria-label="صغّر الصفحة"><span aria-hidden="true">−</span></button>
              <button type="button" className="rd-zoom-value" onClick={() => changeZoom(2)} aria-label="الحجم الافتراضي">{Math.round(ZOOMS[zoom] * 100)}%</button>
              <button type="button" className="rd-icon" onClick={() => changeZoom(zoom + 1)} disabled={zoom === ZOOMS.length - 1} aria-label="كبّر الصفحة"><span aria-hidden="true">+</span></button>
            </div>
            <button type="button" className="rd-btn" data-on={searchOpen || undefined} aria-expanded={searchOpen} aria-controls="rd-search" onClick={() => toggleSearch()}>
              <Icon name="search" />
              <span className="rd-btn-text">ابحث في الكتاب</span>
            </button>
          </div>
        </header>

        <main className="rd-pages" id="main" aria-busy={!placed}>
          {pages.map((p) => {
            const printed = printedPage(edition, p);
            const marks = hitPages.has(p) && boxes[p] ? hits.filter((h) => h.page === p).flatMap((h) => Array.from({ length: h.length }, (_, k) => boxes[p][h.word + k]).filter(Boolean)) : [];
            return (
              <figure key={p} className="rd-page" data-page={p} aria-label={printed ? `صفحة ${printed}` : 'الغلاف'}>
                {placed && Math.abs(p - current) < 40 && (
                  <img src={`${base}/p/${pageName(p)}.webp`} alt="" draggable={false} decoding="async" loading={Math.abs(p - current) <= 2 ? 'eager' : 'lazy'} />
                )}
                {marks.map((m, i) => (
                  <span key={i} className="rd-mark" style={{ left: `${m[0] / 10}%`, top: `${m[1] / 10}%`, width: `${m[2] / 10}%`, height: `${m[3] / 10}%` }} aria-hidden="true" />
                ))}
                {printed && <figcaption className="rd-page-no" aria-hidden="true">{printed}</figcaption>}
                {words?.[p - 1] && Math.abs(p - current) <= 1 && <p className="sr-only">{words[p - 1].join(' ')}</p>}
              </figure>
            );
          })}
        </main>

        <aside className="rd-search" id="rd-search" aria-label="البحث في الكتاب" inert={!searchOpen}>
          <div className="rd-search-head">
            <h2>ابحث في الكتاب</h2>
            <button type="button" className="rd-icon" onClick={() => setSearchOpen(false)} aria-label="أغلق البحث"><Icon name="close" /></button>
          </div>
          <form className="rd-search-form" role="search" onSubmit={submitSearch}>
            <Icon name="search" />
            <input ref={searchField} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="كلمة أو عبارة، مثل: الصراط المستقيم" aria-label="ما تبحث عنه في الكتاب" enterKeyHint="search" />
            {query && <button type="button" className="rd-clear" onClick={clearSearch} aria-label="امسح البحث"><Icon name="close" /></button>}
            <button type="submit" className="rd-go">ابحث</button>
          </form>
          {active && !text && <p className="rd-search-note" role="status">يجهّز نص الكتاب…</p>}
          {active && text && (
            <>
              <div className="rd-search-meta" role="status">
                <span>{hits.length ? <>«{active}» في {places(hits.length)}</> : <>لم نجد «{active}» في هذا المجلد. جرّب كلمة أقصر أو بلا «ال».</>}</span>
                {hits.length > 1 && (
                  <span className="rd-search-step">
                    <button type="button" onClick={() => { const prev = [...hits].reverse().find((h) => h.page < current); if (prev) openHit(prev); }} disabled={!hits.some((h) => h.page < current)}>السابق</button>
                    <button type="button" onClick={() => { const next = hits.find((h) => h.page > current); if (next) openHit(next); }} disabled={!hits.some((h) => h.page > current)}>التالي</button>
                  </span>
                )}
              </div>
              <ol className="rd-results">
                {hits.map((h) => (
                  <li key={`${h.page}-${h.word}`}>
                    <button type="button" onClick={() => openHit(h)} aria-current={h.page === current ? 'page' : undefined}>
                      <span className="rd-result-page">{label(h.page) ? `ص ${label(h.page)}` : 'الغلاف'}</span>
                      <span className="rd-result-text">{h.snippet[0]} <mark>{h.snippet[1]}</mark> {h.snippet[2]}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
          {!active && <p className="rd-search-note">اكتب كلمة أو عبارة، فتظهر كل مواضعها في الكتاب مع أرقام صفحاتها. اختر موضعاً فتنتقل إليه وتُظلَّل الكلمة على الصفحة.</p>}
          <p className="rd-search-fine">النص مستخرج آلياً من صفحات الكتاب المطبوع، فقد يفوته موضع نادر.</p>
        </aside>
      </div>
    </>
  );
}
