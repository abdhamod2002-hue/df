import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { useCopyFeedback } from '../../components/copy-feedback';
import { Icon } from '../../components/icon';
import { SiteFooter } from '../../components/site-footer';
import { bookBySlug } from '../../lib/books';
import { siteName } from '../../lib/content';
import { citationText, citedBookSlug, fatwaById, fatwaEntries, fatwaGroups, getRelatedFatwas } from '../../lib/fatwas';
import { backLabel, useShell } from '../../lib/shell';
import { markFatwaRead } from '../../lib/read-fatwas';

type Props = { id: string };

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: fatwaEntries.map((entry) => ({ params: { id: entry.id } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({ props: { id: String(params?.id) } });

export default function FatwaPage({ id }: Props) {
  const entry = fatwaById(id)!;
  useEffect(() => { markFatwaRead(id); }, [id]);
  const router = useRouter();
  const { previous } = useShell();
  const back = backLabel(previous);
  const { copied, copyText, feedback } = useCopyFeedback(id);
  const related = getRelatedFatwas(entry, 4);
  const bookSlug = citedBookSlug(entry);
  const book = bookSlug ? bookBySlug(bookSlug) : undefined;
  const group = fatwaGroups.find((g) => g.topics.includes(entry.topic));
  const { source } = entry;

  const copy = (kind: 'citation' | 'link') =>
    copyText(kind, kind === 'citation' ? citationText(entry) : window.location.origin + window.location.pathname);

  return (
    <>
      <Head>
        <title>{`${entry.title} | ${siteName}`}</title>
        <meta name="description" content={`${entry.preview} من «${source.book}» للشيخ محمد علي الصابوني.`} />
        <meta property="og:title" content={entry.title} />
        <meta property="og:description" content={entry.preview} />
        <meta property="og:type" content="article" />
      </Head>
      <div className="store ft ftd" dir="rtl" lang="ar">
        <section className="ft-hero ftd-hero" aria-labelledby="ftd-title">
          <div className="store-shell ft-hero-inner">
            {back && (
              <button type="button" className="store-back" onClick={() => router.back()}>
                <Icon name="right" />{back}
              </button>
            )}
            <nav className="store-crumbs" aria-label="مسار التصفح">
              <Link href="/">الرئيسية</Link>
              <Icon name="left" />
              <Link href="/fatwas">الفتاوى</Link>
              {group && <><Icon name="left" /><Link href={{ pathname: '/fatwas', query: { topic: group.label } }}>{group.label}</Link></>}
            </nav>
            <p className="ftd-topic">{entry.topic}</p>
            <h1 id="ftd-title">{entry.title}</h1>
            <p className="ft-lede">{entry.preview}</p>
          </div>
        </section>

        <main className="store-room ft-room" id="main">
          <article className="store-shell ft-column ftd-body">
            <h2 className="ftd-label">جواب الشيخ</h2>
            <p className="ftd-answer">{entry.answer}</p>

            <aside className="ftd-source" aria-labelledby="ftd-source-title">
              <h2 id="ftd-source-title" className="ftd-label">المصدر</h2>
              <dl>
                <div><dt>الكتاب</dt><dd>{book ? <Link href={`/books/${book.slug}`}>{source.book}</Link> : source.book}</dd></div>
                <div><dt>الموضع</dt><dd>{source.section}</dd></div>
                {source.volume && <div><dt>الجزء</dt><dd>{source.volume}</dd></div>}
                {source.pages && <div><dt>الصفحات</dt><dd>{source.pages}</dd></div>}
                {source.edition && <div><dt>الطبعة</dt><dd>{source.edition}</dd></div>}
              </dl>
              <div className="ftd-actions">
                <a className="ftd-btn ftd-btn-primary" href={source.url} target="_blank" rel="noopener noreferrer">اقرأ النص في الكتاب<Icon name="external" /></a>
                <button type="button" className="ftd-btn" onClick={() => copy('citation')}>{copied === 'citation' ? 'نُسخ التوثيق' : 'انسخ التوثيق'}</button>
                <button type="button" className="ftd-btn" onClick={() => copy('link')}>{copied === 'link' ? 'نُسخ الرابط' : 'انسخ رابط المسألة'}</button>
              </div>
              {feedback}
              <p className="ftd-note" role="status">{copied ? '' : 'الجواب عرضٌ لكلام الشيخ في الموضع المذكور؛ ارجع إلى الكتاب لتمام الأدلة والتفصيل.'}</p>
            </aside>

            {related.length > 0 && (
              <section className="ftd-related" aria-labelledby="ftd-related-title">
                <h2 id="ftd-related-title" className="ftd-label">مسائل قريبة</h2>
                <ol className="ft-list">
                  {related.map((r) => (
                    <li key={r.id}>
                      <Link className="ft-item" href={`/fatwas/${r.id}`}>
                        <span className="ft-item-main">
                          <span className="ft-item-topic">{r.topic}</span>
                          <strong>{r.title}</strong>
                          <span className="ft-item-preview">{r.preview}</span>
                        </span>
                        <Icon name="left" />
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <nav className="ftd-more" aria-label="بعد هذه المسألة">
              <p className="ftd-more-text">لم تجد جوابك؟</p>
              <div className="ftd-more-actions">
                <Link className="ftd-more-btn" href="/fatwas">كل المسائل</Link>
                <Link className="ftd-more-btn ftd-more-btn-primary" href="/contact">أرسل سؤالك<Icon name="left" /></Link>
              </div>
            </nav>
          </article>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
