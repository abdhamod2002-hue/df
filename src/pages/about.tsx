import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useRef, useState, Fragment } from 'react';
import { Icon } from '../components/icon';
import { SiteFooter } from '../components/site-footer';
import { archiveUrl } from '../lib/about';
import { biographyFacts, biographyOrigin, chapters, famousWorks } from '../lib/biography';
import { bookBySlug, coverSrc } from '../lib/books';
import { siteName } from '../lib/content';
import { useChapterLink } from '../lib/shell';

const legacyHeadings = ['دروسه في المسجد الحرام', 'تكريم جائزة دبي للقرآن الكريم', 'إمامة الحرم المكي', 'من تلاميذه', 'سنواته في مكة'];

export default function AboutPage() {
  const [current, setCurrent] = useState(chapters[0].id);
  const chapter = useChapterLink();
  const root = useRef<HTMLDivElement>(null);

  // Chapters, paragraphs and figures rise into place once as they come into view (0.5s; text never waits long).
  useEffect(() => {
    const page = root.current;
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = page.querySelectorAll<HTMLElement>('.ab-reveal');
    page.classList.add('ab-motion');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        observer.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // The chapter list follows the reading position.
  useEffect(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
      const first = chapters.find((c) => seen.get(c.id));
      if (first) setCurrent(first.id);
    }, { rootMargin: '-30% 0px -55% 0px' });
    chapters.forEach((c) => { const el = document.getElementById(c.id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const link = root.current?.querySelector<HTMLElement>('.ab-toc a[aria-current="true"]');
    const list = link?.closest('ol');
    if (!link || !list || list.scrollWidth <= list.clientWidth) return;
    const bounds = link.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    if (bounds.left < viewport.left || bounds.right > viewport.right) {
      list.scrollBy({
        left: bounds.left - viewport.left + (bounds.width - viewport.width) / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }
  }, [current]);

  const description = 'سيرة الشيخ محمد علي الصابوني، خادم الكتاب والسنة: نشأته في حلب، ودراسته في الأزهر، وتدريسه في مكة المكرمة، ومؤلفاته وإسهاماته العلمية.';

  return (
    <>
      <Head>
        <title>{`عن الشيخ | ${siteName}`}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={`عن الشيخ | ${siteName}`} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content="/images/about-page/portrait-cane.webp" />
      </Head>
      <div className="store ab" dir="rtl" lang="ar" ref={root}>
        <section className="ab-hero" aria-labelledby="ab-title">
          <div className="store-shell ab-hero-grid">
            <div className="ab-hero-copy">
              <nav className="store-crumbs" aria-label="مسار التصفح">
                <Link href="/">الرئيسية</Link>
                <Icon name="left" />
                <span aria-current="page">عن الشيخ</span>
              </nav>
              <h1 id="ab-title">الشيخ محمد علي الصابوني</h1>
              <p className="ab-origin">خادم الكتاب والسنة<span aria-hidden="true"> · </span>{biographyOrigin}</p>
              <dl className="ab-facts">
                {biographyFacts.map((f, i) => (
                  <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
                ))}
              </dl>
            </div>
            <figure className="ab-portrait">
              <img src="/images/about-page/portrait-cane.webp" alt="الشيخ محمد علي الصابوني" width={818} height={862} loading="eager" fetchPriority="high" decoding="async" />
            </figure>
          </div>
        </section>

        <main className="store-room ab-room" id="main">
          <div className="store-shell ab-layout">
            <nav className="ab-toc" aria-label="فصول السيرة">
              <p>فصول السيرة</p>
              <ol>
                {chapters.map((c, i) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} aria-current={current === c.id ? 'true' : undefined} onClick={(e) => {
                      e.preventDefault();
                      chapter(c.id);
                    }}>
                      <span className="ab-toc-num">{(i + 1).toLocaleString('ar-EG')}</span>{c.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <article className="ab-article">
              {chapters.map((c) => (
                <section key={c.id} id={c.id} className="ab-chapter" aria-labelledby={`${c.id}-title`}>
                  <header className="ab-chapter-head ab-reveal">
                    {c.year && <span className="ab-year">{c.year}</span>}
                    <h2 id={`${c.id}-title`}>{c.title}</h2>
                  </header>

                  {/* Each picture sits beside the paragraph it shows: the lesson after the paragraph on his
                      lessons, the gathering of scholars after the paragraph on the award. */}
                  {c.paragraphs.map((p, i) => (
                    <Fragment key={i}>
                      {c.id === 'legacy' && <h3 className="ab-topic ab-reveal">{legacyHeadings[i]}</h3>}
                      <p className={i === 0 && c.id === 'birth' ? 'ab-lead' : 'ab-reveal'}>{p}</p>
                      {c.id === 'legacy' && i === 0 && (
                        <figure className="ab-figure ab-figure-frame ab-reveal">
                          <img src="/images/about-page/teaching.webp" alt="الشيخ الصابوني يلقي درساً" width={722} height={522} loading="lazy" decoding="async" />
                          <figcaption>يلقي أحد دروسه</figcaption>
                        </figure>
                      )}
                      {c.id === 'legacy' && i === 1 && (
                        <figure className="ab-figure ab-figure-wide ab-reveal">
                          <img src="/images/about-page/scholars.webp" alt="الشيخ الصابوني بين العلماء في أحد المحافل" width={1180} height={372} loading="lazy" decoding="async" />
                          <figcaption>بين العلماء في أحد المحافل</figcaption>
                        </figure>
                      )}
                    </Fragment>
                  ))}

                  {c.id === 'works' && (
                    <>
                      <h3 className="ab-works-title">من أشهر مؤلفاته</h3>
                      <ul className="ab-works ab-reveal">
                        {famousWorks.map((w) => {
                          const book = w.slug && bookBySlug(w.slug);
                          const cover = book && coverSrc(book);
                          return (
                            <li key={w.title}>
                              {w.slug ? (
                                <Link href={`/books/${w.slug}`}>
                                  {cover && <img alt="" src={cover} width={46} height={66} loading="lazy" />}
                                  <span>{w.title}</span><Icon name="left" />
                                </Link>
                              ) : (
                                <span className="ab-work-plain">{w.title}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      <Link className="ab-text-link" href="/books">كل مؤلفات الشيخ في المكتبة العلمية</Link>
                    </>
                  )}

                </section>
              ))}

              {/* The life story closes on the title it earned, then hands the reader to the archive. */}
              <blockquote className="ab-lakab ab-lakab-finale ab-reveal" aria-hidden="true">
                <p>فاستحق لقب</p>
                <strong>خادم الكتاب والسنة</strong>
              </blockquote>

              {/* The life story ends by handing the reader to the archive: three clear doors, each with its picture. */}
              <aside className="ab-next ab-reveal" aria-labelledby="ab-next-title">
                <h2 id="ab-next-title" className="ab-next-title">تابع في الأرشيف</h2>
                <div className="ab-next-grid">
                  <Link className="ab-next-card" href="/books">
                    <span className="ab-next-media"><img src="/images/library-stage-800.webp" alt="" loading="lazy" decoding="async" /></span>
                    <span className="ab-next-copy"><strong>مؤلفاته</strong><span>صفوة التفاسير وروائع البيان وغيرها</span></span>
                    <span className="ab-next-go" aria-hidden="true"><Icon name="left" /></span>
                  </Link>
                  <Link className="ab-next-card" href="/audio">
                    <span className="ab-next-media"><img src="/images/graded/audio-dawn-800.webp" alt="" loading="lazy" decoding="async" /></span>
                    <span className="ab-next-copy"><strong>دروسه الصوتية</strong><span>استمع إلى الكتب والدروس</span></span>
                    <span className="ab-next-go" aria-hidden="true"><Icon name="left" /></span>
                  </Link>
                  <a className="ab-next-card" href={archiveUrl} target="_blank" rel="noopener noreferrer">
                    <span className="ab-next-media"><img src="/images/graded/video-haram-800.webp" alt="" loading="lazy" decoding="async" /></span>
                    <span className="ab-next-copy"><strong>التسجيل الأرشيفي</strong><span>عُمرٌ في خدمة القرآن، على يوتيوب</span></span>
                    <span className="ab-next-go" aria-hidden="true"><Icon name="external" /></span>
                  </a>
                </div>
              </aside>
            </article>
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
