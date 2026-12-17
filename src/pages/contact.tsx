import { confirmed, submissionKey } from '../lib/submission';
import Head from 'next/head';
import Link from 'next/link';
import { useId, useRef, useState, type FormEvent } from 'react';
import { Icon } from '../components/icon';
import { SiteFooter } from '../components/site-footer';
import {
  contactCategories,
  contactInfo,
  MAX_CONTACT_MESSAGE_LENGTH,
  validateContactPayload,
  type ContactCategory,
  type ContactValidationErrors,
} from '../lib/contact';
import { siteName } from '../lib/content';
import { socialAccounts } from '../lib/social';
import { fatwaEntries } from '../lib/fatwas';
import { SocialMark } from '../components/social-mark';
import { scrollBehavior } from '../lib/motion/scroll-behavior';

type Field = 'name' | 'email' | 'message';

export default function ContactPage() {
  const ids = { name: useId(), email: useId(), message: useId(), trap: useId(), kind: useId() };
  const last = useRef<{ body: string; key: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', message: '' });
  const [category, setCategory] = useState<ContactCategory>(contactCategories[0]);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<ContactValidationErrors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  const [sentRef, setSentRef] = useState<string | null>(null);

  const set = (field: Field) => (event: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const payload = { ...values, category, dialCode: '', phone: '' };
    const found = validateContactPayload(payload);
    setErrors(found);
    setFailure('');
    const first = (['name', 'email', 'message'] as const).find((f) => found[f]);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSending(true);
    try {
      const body = JSON.stringify({ ...payload, website });
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submissionKey(last, body) },
        body,
        signal: AbortSignal.timeout(12000),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok || !confirmed(data)) {
        const problem = data as { error?: unknown; fields?: Record<string, unknown> } | null;
        const fields: ContactValidationErrors = {};
        for (const key of ['name', 'email', 'message', 'category'] as const) {
          const message = problem?.fields?.[key];
          if (typeof message === 'string') fields[key] = message;
        }
        setErrors(fields);
        const invalid = Object.keys(fields)[0];
        if (invalid) requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[name="' + invalid + '"]')?.focus());
        setFailure(typeof problem?.error === 'string' ? problem.error : 'تعذّر تأكيد استلام الرسالة. ما زال نصّها في هذه الصفحة.');
        return;
      }
      last.current = null;
      setSentRef(data.referenceId);
    } catch {
      setFailure('انقطع الاتصال قبل تأكيد الاستلام. ما زال النص في هذه الصفحة.');
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setValues({ name: '', email: '', message: '' });
    setCategory(contactCategories[0]);
    setSentRef(null);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[name="name"]')?.focus());
  }

  const recipient = contactInfo.emailValue || 'إدارة أرشيف الشيخ';
  const recipientIsEmail = Boolean(contactInfo.emailValue);

  return (
    <>
      <Head>
        <title>{`تواصل معنا | ${siteName}`}</title>
        <meta name="description" content="راسل إدارة الأرشيف الرقمي للشيخ محمد علي الصابوني: استفسار علمي، أو طلب مرجع، أو تصويب، أو تعاون بحثي." />
      </Head>
      <div className="store cx" dir="rtl" lang="ar">
        <section className="col-hero cx-hero" aria-labelledby="cx-title">
          <img className="col-hero-photo" src="/images/graded/contact-kaaba.webp" srcSet="/images/graded/contact-kaaba-800.webp 800w, /images/graded/contact-kaaba-1200.webp 1200w, /images/graded/contact-kaaba.webp 1920w" sizes="100vw" alt="" width={1600} height={1000} fetchPriority="high" decoding="async" />
          <div className="store-shell col-hero-grid cx-hero-grid">
            <div className="col-hero-copy">
              <nav className="store-crumbs" aria-label="مسار التصفح">
                <Link href="/">الرئيسية</Link>
                <Icon name="left" />
                <span aria-current="page">تواصل معنا</span>
              </nav>
              <h1 id="cx-title">تواصل معنا</h1>
              <p>لسؤال علمي، أو طلب مرجع، أو تصويب في الأرشيف، أو مساهمة بمادة من تراث الشيخ؛ اكتب لنا وتصل رسالتك إلى إدارة الأرشيف مباشرة.</p>
              {/* Phones: the form sits below this introduction; one tap takes the visitor straight to it. */}
              <a className="cx-jump" href="#contact-form" onClick={(e) => {
                const formEl = document.getElementById('contact-form');
                if (!formEl) return;
                e.preventDefault();
                formEl.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
                formEl.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
              }}>انتقل إلى نموذج التواصل<Icon name="down" /></a>
              <Link className="cx-before" href="/fatwas">
                <span><strong>قبل أن تسأل:</strong> ابحث في {fatwaEntries.length.toLocaleString('ar-EG')} مسألة موثّقة من كتب الشيخ، فلعلّ جوابك فيها.</span>
                <Icon name="left" />
              </Link>
              <dl className="cx-channels">
                {contactInfo.phoneValue && (
                  <div><dt>{contactInfo.phoneLabel}</dt><dd><a href={`tel:${contactInfo.phoneValue.replace(/[^\d+]/g, '')}`} dir="ltr">{contactInfo.phoneValue}</a></dd></div>
                )}
                {contactInfo.emailValue && (
                  <div><dt>{contactInfo.emailLabel}</dt><dd><a href={`mailto:${contactInfo.emailValue}`} dir="ltr">{contactInfo.emailValue}</a></dd></div>
                )}
                <div><dt>{contactInfo.locationLabel}</dt><dd>{contactInfo.locationValue}</dd></div>
              </dl>
            </div>

              <div className="cx-form-col">
                {sentRef ? (
                  <div className="cx-card cx-done" role="status">
                    <h2>وصلت رسالتك</h2>
                    <p>شكراً لك. تقرأ إدارة الأرشيف كل رسالة، وتردّ على بريدك {values.email && <bdi>{values.email}</bdi>}.</p>
                    {sentRef !== 'accepted' && <p className="cx-ref">رقم المرجع: <bdi>{sentRef}</bdi></p>}
                    <button type="button" className="cx-send" onClick={reset}>
                      <span>رسالة أخرى</span><Icon name="arrow" />
                    </button>
                  </div>
                ) : (
                  <form ref={form} className="cx-form" id="contact-form" noValidate onSubmit={submit} aria-describedby={failure ? 'cx-failure' : undefined}>
                    <div className="cx-card">
                      <p className="cx-to"><span>إلى:</span><bdi className="cx-to-chip" dir={recipientIsEmail ? 'ltr' : undefined}>{recipient}</bdi></p>

                      <div className="cx-field" data-filled={Boolean(values.name)} data-invalid={Boolean(errors.name)}>
                        <input id={ids.name} name="name" disabled={sending} type="text" autoComplete="name" value={values.name} onChange={set('name')} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? `${ids.name}-e` : undefined} required />
                        <label htmlFor={ids.name}>الاسم<span aria-hidden="true">*</span></label>
                        {errors.name && <p className="cx-error" id={`${ids.name}-e`}>{errors.name}</p>}
                      </div>

                      <div className="cx-field" data-filled={Boolean(values.email)} data-invalid={Boolean(errors.email)}>
                        <input id={ids.email} name="email" disabled={sending} type="email" dir="ltr" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={values.email} onChange={set('email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? `${ids.email}-e` : undefined} required />
                        <label htmlFor={ids.email}>البريد الإلكتروني<span aria-hidden="true">*</span></label>
                        {errors.email && <p className="cx-error" id={`${ids.email}-e`}>{errors.email}</p>}
                      </div>

                      <fieldset className="cx-kinds">
                        <legend id={ids.kind}>موضوع الرسالة</legend>
                        <div className="cx-kind-list">
                          {contactCategories.map((c) => (
                            <label key={c} className="cx-kind">
                              <input type="radio" name="category" disabled={sending} value={c} checked={category === c} onChange={() => setCategory(c)} />
                              <span>{c}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <div className="cx-field cx-field-area" data-filled={Boolean(values.message)} data-invalid={Boolean(errors.message)}>
                        <textarea id={ids.message} name="message" disabled={sending} rows={5} maxLength={MAX_CONTACT_MESSAGE_LENGTH} value={values.message} onChange={set('message')} aria-invalid={Boolean(errors.message)} aria-describedby={`${ids.message}-c${errors.message ? ` ${ids.message}-e` : ''}`} required />
                        <label htmlFor={ids.message}>نص الرسالة<span aria-hidden="true">*</span></label>
                        <span className="cx-count" id={`${ids.message}-c`} aria-live="off" data-state={values.message.length >= MAX_CONTACT_MESSAGE_LENGTH ? 'full' : values.message.length >= MAX_CONTACT_MESSAGE_LENGTH * 0.9 ? 'near' : undefined}>{`${values.message.length.toLocaleString('ar-EG', { useGrouping: false })} من ${MAX_CONTACT_MESSAGE_LENGTH.toLocaleString('ar-EG', { useGrouping: false })}`}</span>
                        {errors.message && <p className="cx-error" id={`${ids.message}-e`}>{errors.message}</p>}
                      </div>

                      <div className="cx-trap" aria-hidden="true">
                        <label htmlFor={ids.trap}>اترك هذا الحقل فارغاً</label>
                        <input id={ids.trap} name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                      </div>
                    </div>

                    {failure && <p className="cx-failure" id="cx-failure" role="alert">{failure}</p>}
                    <button type="submit" className="cx-send" disabled={sending} aria-busy={sending}>
                      <span>{sending ? 'جارٍ الإرسال…' : 'إرسال'}</span><Icon name="arrow" />
                    </button>
                  </form>
                )}
              </div>
          </div>
        </section>

        <main className="store-room cx-room" id="main">
          <div className="store-shell">
            <section className="cx-follow" aria-labelledby="cx-follow-title">
              <h2 id="cx-follow-title">تابع الشيخ</h2>
              <ul>
                {socialAccounts.map((item) => {
                  const inner = (
                    <>
                      <span className="cx-tile-icon"><SocialMark id={item.id} /></span>
                      <span className="cx-tile-copy"><strong>{item.label}</strong><small>{item.note}</small></span>
                    </>
                  );
                  return (
                    <li key={item.id}>
                      {item.url ? (
                        <a className="cx-tile" href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.label}، ${item.note} (يفتح في نافذة جديدة)`}>{inner}</a>
                      ) : (
                        <span className="cx-tile" data-pending="true">{inner}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </main>
        <SiteFooter onOpenContact={() => form.current?.querySelector<HTMLElement>('[name="name"]')?.focus()} />
      </div>
    </>
  );
}
