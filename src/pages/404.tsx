import Head from 'next/head';
import Link from 'next/link';
import { Icon } from '../components/icon';
import { siteName } from '../lib/content';

export default function NotFoundPage() {
  return (
    <div
      dir="rtl"
      lang="ar"
      className="grid min-h-svh place-items-center bg-ink bg-[radial-gradient(ellipse_64%_52%_at_50%_34%,rgb(210_194_107_/_0.06),transparent_72%)] px-5 py-8 text-center text-ivory"
    >
      <Head>
        <title>{`الصفحة غير موجودة | ${siteName}`}</title>
        <meta name="robots" content="noindex" />
      </Head>

      <main className="grid max-w-[520px] justify-items-center gap-4">
        <Link href="/" aria-label={`${siteName}، الصفحة الرئيسية`} className="rounded-lg">
          <img src="/images/logo.webp" alt="" width={500} height={322} className="h-auto w-[72px]" />
        </Link>

        <p className="text-[15px] font-semibold text-gold">٤٠٤ · الصفحة غير متوفرة</p>
        <h1 className="font-display text-[clamp(38px,5vw,58px)] font-semibold leading-[1.2] text-luminous">
          تعذّر العثور على هذه الصفحة
        </h1>
        <p className="text-base leading-[1.8] text-ivory/72">
          ربما تغيّر رابط الصفحة أو لم تعد متاحة. ابحث عمّا تريد في الأرشيف، أو ارجع إلى الصفحة الرئيسية.
        </p>

        <div className="mt-2 flex flex-wrap justify-center gap-3">
          {/* Someone who is lost is looking for something: search leads, home follows. */}
          <button type="button" className="video-youtube-btn !border-gold !bg-gold !text-ink" onClick={() => window.dispatchEvent(new CustomEvent('archive-search:open', { detail: { query: '' } }))}>
            <Icon name="search" />
            <span>ابحث في الأرشيف</span>
          </button>
          <Link href="/" className="video-browse-all">
            <Icon name="right" />
            <span>العودة إلى الرئيسية</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
