import { confirmed, submissionKey } from '../lib/submission';
import Link from 'next/link';
import Router from 'next/router';
import { useId, useRef, useState, type FormEvent } from 'react';
import { contactInfo, validateNewsletterEmail } from '../lib/contact';
import { siteName } from '../lib/content';
import { useLenis } from '../lib/motion/lenis-provider';
import { socialAccounts } from '../lib/social';
import { IS_YOUTUBE_CHANNEL_CONFIGURED, YOUTUBE_CHANNEL_URL } from '../lib/video-config';
import { Icon } from './icon';
import { SocialMark } from './social-mark';

// Same names, same order as the header, so a visitor recognises every place at a glance.
const archiveSectionLinks = [
  { label: 'الرئيسية', href: '/' },
  { label: 'عن الشيخ', href: '/about' },
  { label: 'المكتبة العلمية', href: '/books' },
  { label: 'المكتبة الصوتية', href: '/audio' },
  { label: 'الفتاوى', href: '/fatwas' },
  { label: 'المرئيات', href: '/videos' },
  { label: 'الأنشطة', href: '/activities' },
  { label: 'تواصل', href: '/contact' },
] as const;

const milestoneCities = ['حلب', 'القاهرة', 'مكة المكرمة'] as const;

export function SiteFooter({ onOpenContact }: { onOpenContact?: () => void }) {
  const last = useRef<{ body: string; key: string } | null>(null);
  const year = new Date().getFullYear();
  const emailInputId = useId();
  const honeypotId = useId();
  const privacyDialogRef = useRef<HTMLDialogElement>(null);
  const privacyTriggerRef = useRef<HTMLButtonElement>(null);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState('');
  const { scrollTo } = useLenis();

  function handleOpenContact() {
    if (onOpenContact) {
      onOpenContact();
      return;
    }
    void Router.push('/contact');
  }

  function openPrivacy() {
    const dialog = privacyDialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }

  function closePrivacy() {
    privacyDialogRef.current?.close();
    privacyTriggerRef.current?.focus();
  }

  async function handleNewsletterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validationError = validateNewsletterEmail(newsletterEmail);
    setNewsletterError('');
    setNewsletterSuccess('');
    if (validationError) {
      setNewsletterError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const body = JSON.stringify({ email: newsletterEmail.trim(), website });
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submissionKey(last, body) },
        body,
        signal: AbortSignal.timeout(12000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !confirmed(data)) {
        setNewsletterError(typeof data?.error === 'string' ? data.error : 'تعذّر تأكيد طلب الاشتراك. حاول لاحقاً.');
        return;
      }
      last.current = null;
      setNewsletterEmail('');
      setNewsletterSuccess('تم استلام طلب الاشتراك في النشرة العلمية.');
    } catch {
      setNewsletterError('تعذّر الاتصال بالخادم حالياً. يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="site-footer" id="site-footer" dir="rtl" lang="ar" aria-label="تذييل الصفحة">
      <div className="footer-shell">
        <div className="footer-lead">
          <div className="footer-mark-col">
            <a href="/#hero" className="footer-wordmark-link" aria-label={`${siteName}، العودة إلى الأعلى`}>
              <span className="footer-wordmark-mask" aria-hidden="true" />
            </a>
          </div>

          <div className="footer-statement-col">
            <p className="footer-statement">
              الأرشيف الرقمي
              <br />
              لتراث الشيخ محمد علي الصابوني؛
              <br />
              منارة علمية تحفظ التفسير
              <br />
              والحديث والفقه للأجيال:
            </p>

            {contactInfo.emailValue ? (
              <a
                href={`mailto:${contactInfo.emailValue}`}
                dir="ltr"
                className="footer-underline-cta"
              >
                {contactInfo.emailValue}
              </a>
            ) : (
              <button
                type="button"
                className="footer-underline-cta"
                onClick={handleOpenContact}
              >
                تواصل مع إدارة الأرشيف
              </button>
            )}

            {/* Only accounts with an official link; the others appear once their link is set in .env.local. */}
            <ul className="footer-social" aria-label="حسابات الأرشيف">
              {socialAccounts.filter((account) => account.url).map((account) => (
                <li key={account.id}>
                  <a href={account.url} target="_blank" rel="noopener noreferrer" aria-label={account.label} title={account.label}>
                    <SocialMark id={account.id} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-directory">
          <div className="footer-newsletter">
            <h2 className="footer-dir-heading">النشرة العلمية</h2>
            <form className="footer-newsletter-form" noValidate onSubmit={handleNewsletterSubmit}>
              <div className="footer-honeypot" aria-hidden="true">
                <label htmlFor={honeypotId}>الموقع الإلكتروني</label>
                <input
                  id={honeypotId}
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </div>

              <label htmlFor={emailInputId} className="footer-sr-only">
                البريد الإلكتروني للاشتراك في النشرة العلمية
              </label>
              <div className="footer-newsletter-bar">
                <input
                  id={emailInputId}
                  type="email"
                  name="email"
                  dir="rtl"
                  autoComplete="email"
                  placeholder="بريدك الإلكتروني"
                  value={newsletterEmail}
                  disabled={submitting}
                  aria-invalid={Boolean(newsletterError)}
                  onChange={(event) => {
                    setNewsletterEmail(event.target.value);
                    if (newsletterError) setNewsletterError('');
                    if (newsletterSuccess) setNewsletterSuccess('');
                  }}
                />
                <button
                  type="submit"
                  className="footer-newsletter-submit"
                  aria-label="الاشتراك في النشرة العلمية"
                  disabled={submitting}
                >
                  <Icon name="arrow" />
                </button>
              </div>
            </form>

            {newsletterError && (
              <p className="footer-newsletter-msg is-error" role="alert">
                {newsletterError}
              </p>
            )}
            {newsletterSuccess && (
              <p className="footer-newsletter-msg is-success" role="status">
                {newsletterSuccess}
              </p>
            )}

            <p className="footer-consent">
              باشتراكك في النشرة توافق على{' '}
              <button
                ref={privacyTriggerRef}
                type="button"
                className="footer-privacy-trigger"
                onClick={openPrivacy}
              >
                سياسة الخصوصية
              </button>
            </p>
          </div>

          <div className="footer-columns">
            <nav className="footer-dir-col" aria-label="أقسام الأرشيف">
              <h2 className="footer-dir-heading">الأقسام</h2>
              <ul className="footer-dir-list">
                {archiveSectionLinks.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="footer-dir-col" aria-label="روابط ومصادر">
              <h2 className="footer-dir-heading">روابط</h2>
              <ul className="footer-dir-list">
                {IS_YOUTUBE_CHANNEL_CONFIGURED && YOUTUBE_CHANNEL_URL && (
                  <li>
                    <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer">قناة يوتيوب</a>
                  </li>
                )}
                <li>
                  <a href="https://www.alukah.net/audio_books/0/25602/" target="_blank" rel="noopener noreferrer">«من كنوز السنة» في الألوكة</a>
                </li>
                <li>
                  <Link href="/#digital-index">الفهرس الرقمي</Link>
                </li>
                <li>
                  <button type="button" onClick={() => {
                    scrollTo(0);
                    // Keyboard users continue from the page's own title, not from the footer.
                    const title = document.querySelector<HTMLElement>('h1');
                    if (title) { if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
                  }}>العودة إلى الأعلى</button>
                </li>
              </ul>
            </nav>

            <div className="footer-dir-col">
              <h2 className="footer-dir-heading">محطات المسيرة</h2>
              <ul className="footer-dir-list footer-dir-places">
                {milestoneCities.map((city) => (
                  <li key={city}><Link href="/activities#travels">{city}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-colophon">
          <p className="footer-copy">
            © <bdi>{year}</bdi> الأرشيف الرقمي لفضيلة الشيخ محمد علي الصابوني
          </p>
        </div>
      </div>

      <dialog
        ref={privacyDialogRef}
        className="footer-privacy-dialog"
        aria-labelledby="footer-privacy-title"
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]');
          if (controls.length === 1) {
            event.preventDefault();
            controls[0].focus();
          }
        }}
        onClick={(event) => {
          if (event.currentTarget === event.target) closePrivacy();
        }}
        onClose={() => privacyTriggerRef.current?.focus()}
      >
        <div className="footer-privacy-panel">
          <header className="footer-privacy-head">
            <h2 id="footer-privacy-title">سياسة الخصوصية</h2>
            <button
              type="button"
              className="footer-privacy-close"
              aria-label="إغلاق"
              onClick={closePrivacy}
            >
              <Icon name="close" />
            </button>
          </header>
          <p>
            يُستخدم بريدك الإلكتروني حصراً لإرسال إشعارات الإصدارات الجديدة والمجالس العلمية المضافة
            إلى الأرشيف الرقمي لفضيلة الشيخ محمد علي الصابوني رحمه الله.
          </p>
          <p>
            لا تُباع بيانات التواصل أو تُشارك مع أي جهة إعلانية أو طرف خارجي، ويمكنك طلب إيقاف
            الاشتراك في أي وقت عبر مراسلة إدارة الأرشيف.
          </p>
        </div>
      </dialog>
    </footer>
  );
}
