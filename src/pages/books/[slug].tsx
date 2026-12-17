import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCopyFeedback } from '../../components/copy-feedback';
import { BookCover } from '../../components/book-cover';
import { Icon } from '../../components/icon';
import { SiteFooter } from '../../components/site-footer';
import { bookBySlug, buyUrl, catalogue, contributionLine, coverSrc, type CatalogueBook } from '../../lib/books';
import { siteName } from '../../lib/content';
import { backLabel, useShell } from '../../lib/shell';
import { citedBookSlug, fatwaEntries } from '../../lib/fatwas';
import { editionsOf } from '../../lib/reader';

type Props = { slug: string };

const originalAuthor: Record<string, string> = { 'لابن كثير': 'الحافظ ابن كثير', 'للإمام الطبري': 'الإمام الطبري', 'لأبي جعفر النحاس': 'أبو جعفر النحاس', 'لزكريا الأنصاري': 'زكريا الأنصاري', 'للإمام النووي': 'الإمام النووي' };

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: catalogue.map((b) => ({ params: { slug: b.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({ props: { slug: String(params?.slug) } });

function citation(book: CatalogueBook) {
  const role = book.contribution === 'تأليف' ? '' : ` (${book.contribution})`;
  return `الصابوني، محمد علي${role}. ${book.title}${book.original ? ` ${book.original}` : ''}.`;
}

export default function BookPage({ slug }: Props) {
  const book = bookBySlug(slug)!;
  const { copied, copyText, feedback } = useCopyFeedback(slug);
  const router = useRouter();
  const { previous } = useShell();
  const back = backLabel(previous);
  const related = catalogue.filter((b) => b.category === book.category && b.slug !== book.slug).sort((a, b) => a.rank - b.rank).slice(0, 4);
  const fatwas = fatwaEntries.filter((f) => citedBookSlug(f) === book.slug);
  const cover = coverSrc(book);
  const readable = editionsOf(book.slug).length > 0;

  const copyCitation = () => copyText('citation', citation(book));

  return (
    <>
      <Head>
        <title>{`${book.title} | ${siteName}`}</title>
        <meta name="description" content={book.description} />
        <meta property="og:title" content={book.title} />
        <meta property="og:description" content={book.description} />
        {cover && <meta property="og:image" content={cover} />}
      </Head>
      <div className="store" dir="rtl" lang="ar">

        <section className="col-hero bkd-hero" aria-labelledby="book-title">
          {cover && <img className="bkd-glow" src={cover} alt="" aria-hidden="true" decoding="async" />}
          <div className="store-shell">
            {back && (
              <button type="button" className="store-back" onClick={() => router.back()}>
                <Icon name="right" />{back}
              </button>
            )}
            <nav className="store-crumbs" aria-label="مسار التصفح">
              <Link href="/">الرئيسية</Link>
              <Icon name="left" />
              <Link href="/books">المكتبة العلمية</Link>
              <Icon name="left" />
              <Link href={`/books?category=${encodeURIComponent(book.category)}`}>{book.category}</Link>
              <Icon name="left" />
              <span aria-current="page">{book.title}</span>
            </nav>

            <article className="bkd-grid">
              <div className="bkd-cover">
                <BookCover book={book} size="hero" priority />
              </div>

              <div className="bkd-copy">
                <p className="bkd-byline">{contributionLine(book)}</p>
                <h1 id="book-title">{book.title}</h1>
                <p className="bkd-desc">{book.description}</p>

                <div className="bkd-actions">
                  {readable && (
                    <Link className="store-btn" data-variant="primary" href={`/books/${book.slug}/read`}>
                      <Icon name="book" />
                      اقرأ الكتاب
                    </Link>
                  )}
                  <a className="store-btn" data-variant={readable ? 'secondary' : 'primary'} href={buyUrl(book)} target="_blank" rel="noopener noreferrer">
                    ابحث عن طبعة على أمازون
                    <Icon name="external" />
                  </a>
                  <button type="button" className="store-btn" data-variant="secondary" onClick={copyCitation} aria-live="polite">
                    {copied ? 'نُسخ التوثيق' : 'انسخ التوثيق'}
                  </button>
                </div>
                {feedback}
                <p className="bkd-hint">{readable && '«اقرأ الكتاب» يفتحه كاملاً كما طُبع، مع البحث في نصه. '}يبحث «ابحث عن طبعة على أمازون» عن طبعات الكتاب المتوفرة لدى أمازون. «انسخ التوثيق» ينسخ اسم الكتاب ومؤلفه بصيغة الإحالة العلمية.</p>

                <dl className="bkd-facts">
                  <div><dt>المؤلف</dt><dd>محمد علي الصابوني</dd></div>
                  <div><dt>نوع العمل</dt><dd>{book.contribution}</dd></div>
                  {book.original && <div><dt>صاحب الأصل</dt><dd>{originalAuthor[book.original] ?? book.original}</dd></div>}
                  <div><dt>التصنيف</dt><dd><Link href={`/books?category=${encodeURIComponent(book.category)}`}>{book.category}</Link></dd></div>
                </dl>
              </div>
            </article>
          </div>
        </section>

        <main className="store-room bkd-room" id="main">
          <div className="store-shell">
            {fatwas.length > 0 && (
              <section className="book-fatwas" aria-labelledby="book-fatwas-title">
                <h2 id="book-fatwas-title">أجوبة الشيخ من هذا الكتاب</h2>
                <ul>
                  {fatwas.map((f) => (
                    <li key={f.id}>
                      <Link href={`/fatwas/${f.id}`}>
                        <span className="book-fatwa-title">{f.title}</span>
                        <span className="book-fatwa-meta">{f.topic}{f.source.pages ? ` · ص ${f.source.pages}` : ''}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {related.length > 0 && (
              <section className="book-related" aria-labelledby="book-related-title">
                <div className="book-related-head">
                  <h2 id="book-related-title">من {book.category} أيضاً</h2>
                  <Link href={`/books?category=${encodeURIComponent(book.category)}`}>كل كتب {book.category}</Link>
                </div>
                <ul className="store-grid" data-compact="true">
                  {related.map((b) => (
                    <li key={b.slug}>
                      <Link className="store-card" href={`/books/${b.slug}`}>
                        <BookCover book={b} />
                        <span className="store-card-copy">
                          <span className="store-card-title">{b.title}</span>
                          <span className="store-card-meta">{b.category} · {b.contribution}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
