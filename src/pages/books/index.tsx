import Head from 'next/head';
import Link from 'next/link';
import { useListFilters } from '../../lib/list-filters';
import { useMemo, useRef } from 'react';
import { BookCover } from '../../components/book-cover';
import { Icon } from '../../components/icon';
import { SiteFooter } from '../../components/site-footer';
import { normalizeArabic } from '../../lib/arabic-search';
import { bookBySlug, catalogue, categories, contributions, type CatalogueBook } from '../../lib/books';
import { siteName } from '../../lib/content';
import { revealResults } from '../../lib/motion/scroll-behavior';

const sorts = [
  { id: 'featured', label: 'الأبرز' },
  { id: 'title', label: 'العنوان (أ–ي)' },
  { id: 'category', label: 'حسب التصنيف' },
] as const;
type SortId = (typeof sorts)[number]['id'];

const ar = (n: number) => n.toLocaleString('ar-EG');

const featured = ['safwat-al-tafasir', 'qabas-min-nur-al-quran', 'al-tafsir-al-wadih-al-muyassar'].map((slug) => bookBySlug(slug)!).filter(Boolean);

function matches(book: CatalogueBook, words: string[]) {
  if (!words.length) return true;
  const hay = normalizeArabic(`${book.title} ${book.category} ${book.contribution} ${book.note ?? ''} ${book.description}`);
  return words.every((w) => hay.includes(w));
}

export default function BooksPage() {
  const { filters, field } = useListFilters({ q: [], category: categories, kind: contributions, sort: sorts.map(s => s.id) }, { sort: 'featured' });
  const shelf = useRef<HTMLElement>(null);
  const query = filters.q;
  const setQuery = field('q');
  const category = filters.category;
  const setCategory = field('category');
  const kind = filters.kind;
  const setKind = field('kind');
  const sort = filters.sort as SortId;
  const setSort = field('sort');


  const words = useMemo(() => normalizeArabic(query).split(/\s+/).filter((w) => w.length > 1), [query]);
  const base = useMemo(() => catalogue.filter((b) => matches(b, words) && (!kind || b.contribution === kind)), [words, kind]);
  const results = useMemo(() => {
    const list = base.filter((b) => !category || b.category === category);
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title, 'ar'));
    if (sort === 'category') return [...list].sort((a, b) => categories.indexOf(a.category) - categories.indexOf(b.category) || a.rank - b.rank);
    return [...list].sort((a, b) => a.rank - b.rank);
  }, [base, category, sort]);

  const filtered = Boolean(query.trim() || category || kind);
  const reset = () => { setQuery(''); setCategory(''); setKind(''); };
  const showResults = () => revealResults(shelf.current);
  const browseAll = () => {
    reset();
    requestAnimationFrame(showResults);
  };

  return (
    <>
      <Head>
        <title>{`المكتبة العلمية | ${siteName}`}</title>
        <meta name="description" content="مؤلفات الشيخ محمد علي الصابوني في التفسير وعلوم القرآن والحديث والفقه: صفوة التفاسير، وروائع البيان، ومختصر تفسير ابن كثير، وغيرها." />
      </Head>
      <div className="store" dir="rtl" lang="ar">

        <section className="col-hero" aria-labelledby="books-title">
          <img className="col-hero-photo" src="/images/library-stage.webp" srcSet="/images/library-stage-800.webp 800w, /images/library-stage-1200.webp 1200w, /images/library-stage.webp 1920w" sizes="100vw" alt="" width={1673} height={940} fetchPriority="high" decoding="async" />
          <div className="store-shell col-hero-grid">
            <div className="col-hero-copy">
              <nav className="store-crumbs" aria-label="مسار التصفح">
                <Link href="/">الرئيسية</Link>
                <Icon name="left" />
                <span aria-current="page">المكتبة العلمية</span>
              </nav>
              <h1 id="books-title">المكتبة العلمية</h1>
              <p>مؤلفات الشيخ محمد علي الصابوني وتحقيقاته في التفسير وعلوم القرآن والحديث والفقه؛ اختر كتاباً لتقرأ عنه وتقتنيه.</p>
              <form className="col-ask" role="search" onSubmit={(e) => { e.preventDefault(); showResults(); }}>
                <Icon name="search" />
                <label className="sr-only" htmlFor="book-search">ابحث في الكتب</label>
                <input id="book-search" type="search" enterKeyHint="search" autoComplete="off" placeholder="ابحث بعنوان الكتاب أو موضوعه" value={query} onChange={(e) => setQuery(e.target.value)} />
                {query && <button type="button" className="col-ask-clear" aria-label="مسح البحث" onClick={() => setQuery('')}><Icon name="close" /></button>}
                <button type="submit" className="col-ask-go" aria-label="اعرض النتائج"><span aria-hidden="true">اعرض</span><Icon name="left" /></button>
              </form>
              <p className="col-ask-hint" aria-live="polite">
                {query.trim() ? <>{results.length ? `${ar(results.length)} ${results.length === 1 ? 'كتاب يطابق' : 'كتب تطابق'} بحثك. ` : 'لا كتاب يطابق بحثك. '}<button type="button" onClick={results.length ? showResults : browseAll}>{results.length ? 'اعرضها' : 'تصفّح الكل'}</button></> : 'مثل: تفسير، آيات الأحكام، الحديث، المواريث'}
              </p>
            </div>

            <div className="bk-fan" aria-label="أشهر مؤلفات الشيخ">
              {featured.map((book, i) => (
                <Link key={book.slug} href={`/books/${book.slug}`} aria-label={book.title}>
                  <span style={{ display: 'block' }}><BookCover book={book} size="mini" priority /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <main className="store-room col-room" id="main" ref={shelf} style={{ scrollMarginTop: 72 }}>
          <div className="store-shell store-layout">
            <aside className="store-filters" aria-label="تصفية الكتب">
              <fieldset>
                <legend>التصنيف</legend>
                <ul>
                  <li>
                    <button type="button" aria-pressed={!category} onClick={() => setCategory('')}>
                      <span>كل الكتب</span><span className="store-count">{ar(base.length)}</span>
                    </button>
                  </li>
                  {categories.map((c) => {
                    const n = base.filter((b) => b.category === c).length;
                    return (
                      <li key={c}>
                        <button type="button" aria-pressed={category === c} disabled={!n && category !== c} onClick={() => setCategory(category === c ? '' : c)}>
                          <span>{c}</span><span className="store-count">{ar(n)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
              <fieldset className="store-kinds">
                <legend>نوع العمل</legend>
                <div className="store-kind-chips">
                  {contributions.map((k) => (
                    <button key={k} type="button" className="store-chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? '' : k)}>{k}</button>
                  ))}
                </div>
              </fieldset>
            </aside>

            <div className="store-main">
              <div className="store-mobile-cats" role="group" aria-label="التصنيف">
                <button type="button" className="store-chip" aria-pressed={!category && !kind} onClick={() => { setCategory(''); setKind(''); }}>الكل</button>
                <select className="store-chip" aria-label="نوع العمل" value={kind} onChange={(e) => setKind(e.target.value)}>
                  <option value="">نوع العمل</option>
                  {contributions.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
                {categories.map((c) => <button key={c} type="button" className="store-chip" aria-pressed={category === c} onClick={() => setCategory(category === c ? '' : c)}>{c}</button>)}
              </div>

              <div className="col-bar">
                <p className="store-status" role="status">
                  {filtered ? `${ar(results.length)} من ${ar(catalogue.length)} كتاباً` : `${ar(catalogue.length)} كتاباً`}
                  {filtered && <button type="button" onClick={reset}>إلغاء التصفية</button>}
                </p>
                {query.trim() && <span className="col-query">«{query.trim()}»<button type="button" aria-label="مسح البحث" onClick={() => setQuery('')}><Icon name="close" /></button></span>}
                <label className="store-sort">
                  <span>ترتيب</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
                    {sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                  <Icon name="down" />
                </label>
              </div>

              {results.length ? (
                <ul className="store-grid" key={`${category}|${kind}|${sort}|${words.join(" ")}`}>
                  {results.map((book, i) => (
                    <li key={book.slug}>
                      <Link className="store-card" href={`/books/${book.slug}`}>
                        <BookCover book={book} priority={i < 4} />
                        <span className="store-card-copy">
                          <span className="store-card-title">{book.title}</span>
                          <span className="store-card-meta">{book.category} · {book.contribution}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="store-empty">
                  <p>لا توجد كتب تطابق «{query.trim() || category || kind}».</p>
                  <p>جرّب كلمة أقصر، أو تصفّح كل الكتب.</p>
                  <button type="button" className="store-btn" data-variant="secondary" onClick={browseAll}>عرض كل الكتب</button>
                </div>
              )}
              <p className="store-note">صور الأغلفة من طبعات متداولة، وقد تختلف طبعتك عنها.</p>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
