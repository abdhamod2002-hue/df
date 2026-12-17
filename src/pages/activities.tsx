import Head from 'next/head';
import Link from 'next/link';
import { useRef } from 'react';
import { Icon } from '../components/icon';
import { SiteFooter } from '../components/site-footer';
import { publishedSections, stations, type ActivitySection, type Source } from '../lib/activities';
import { siteName } from '../lib/content';
import { useChapterLink } from '../lib/shell';
import { gsap, registerGsapPlugins, ScrollTrigger, useIsomorphicLayoutEffect } from '../lib/motion/gsap-registry';

const ar = (n: number) => n.toLocaleString('ar-EG', { minimumIntegerDigits: 2 });

function Cite({ source }: { source: Source }) {
  const external = source.href.startsWith('http');
  return external
    ? <a className="act-cite" href={source.href} target="_blank" rel="noopener noreferrer">{source.label}<Icon name="external" /></a>
    : <Link className="act-cite" href={source.href}>{source.label}</Link>;
}

/* Frames for the photos the family will send: the gallery's shape is final, only the pictures are missing. */
function Gallery({ section }: { section: ActivitySection }) {
  if (section.photos.length) {
    return (
      <div className="act-gallery">
        {section.photos.map((p) => (
          <figure key={p.src} className="act-frame"><img src={p.src} alt={p.alt} loading="lazy" decoding="async" />{p.caption && <figcaption>{p.caption}</figcaption>}</figure>
        ))}
      </div>
    );
  }
  return (
    <div className="act-gallery" aria-label="صور القسم، تُضاف من أرشيف أسرة الشيخ" role="group">
      {section.slots.map((name) => (
        <figure key={name} className="act-frame" data-empty>
          <span className="act-frame-mark"><Icon name="photo" /></span>
          <figcaption><strong>{name}</strong><small>صورة من أرشيف الأسرة</small></figcaption>
        </figure>
      ))}
    </div>
  );
}

function Awaiting({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="act-awaiting">
      <p className="act-awaiting-label">يُستكمل من أرشيف أسرة الشيخ</p>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}

/*
 * The travels as a route down the middle of the page: stops alternate right and left, the year
 * sits on the line, and the gold line draws down with the reader's scroll. Each stop lights its
 * ring and slides in from its own side as the line reaches it.
 */
function Route() {
  const list = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const root = list.current;
    if (!root || !registerGsapPlugins()) return;
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
      const stops = Array.from(root.querySelectorAll<HTMLElement>('.act-stop'));
      const door = root.querySelector<HTMLElement>('.act-route-door');
      if (ctx.conditions?.reduce) {
        root.dataset.motion = 'off';
        stops.forEach((li) => li.setAttribute('data-reached', ''));
        door?.setAttribute('data-full', '');
        return;
      }
      root.dataset.motion = 'on';
      gsap.fromTo(root.querySelector('.act-line-fill'), { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        // Timed on the line itself, so its leading edge sits exactly at 62% and meets the door on time.
        scrollTrigger: { trigger: root.querySelector('.act-line'), start: 'top 62%', end: 'bottom 62%', scrub: 0.4 },
      });
      // The line's leading edge sits at 62% of the screen, so the door fills over the same band:
      // the gold flows on from the line into the circle, top to bottom, with the scroll.
      const fill = door?.querySelector<HTMLElement>('.act-route-door-fill');
      if (door && fill) gsap.fromTo(fill, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: {
          trigger: door, start: 'top 62%', end: 'bottom 62%', scrub: 0.4,
          onUpdate: (self) => door.toggleAttribute('data-full', self.progress > 0.98),
        },
      });
      stops.forEach((li) => {
        ScrollTrigger.create({
          trigger: li, start: 'top 62%',
          onEnter: () => li.setAttribute('data-reached', ''),
          onLeaveBack: () => li.removeAttribute('data-reached'),
        });
      });
    });
    return () => { mm.revert(); delete root.dataset.motion; };
  }, []);

  return (
    <div className="act-route" ref={list}>
      <span className="act-line" aria-hidden="true"><span className="act-line-fill" /></span>
      <ol>
      {stations.map((s, i) => (
        <li key={s.place + s.when} className="act-stop" data-side={i % 2 ? 'end' : 'start'}>
          <span className="act-node" aria-hidden="true"><i /></span>
          <span className="act-when">{s.when}</span>
          <div className="act-card">
            <h3>{s.place} <small>{s.country}</small></h3>
            <p>{s.text}</p>
            {s.source && <Cite source={s.source} />}
          </div>
        </li>
      ))}
      </ol>
      {/* Where the gold line ends, the journey continues on the Sheikh's page. The door starts clear;
          the gold runs into it from the top as the line arrives, until it is fully lit. */}
      <Link className="act-route-door" href="/about">
        <span className="act-route-door-fill" aria-hidden="true" />
        <span className="act-route-door-kicker">تابع الشيخ</span>
        <strong>اقرأ قصته كاملة</strong>
      </Link>
    </div>
  );
}

function Section({ section, index }: { section: ActivitySection; index: number }) {
  return (
    <section id={section.id} className="act-section" aria-labelledby={`${section.id}-title`}>
      <header className="act-section-head">
        <span className="act-num">{ar(index + 1)}</span>
        <h2 id={`${section.id}-title`}>{section.title}</h2>
        <p>{section.lead}</p>
      </header>

      {section.id === 'travels' ? (
        <>
          <Route />
          <div className="act-body act-body-wide">
            <Gallery section={section} />
            <Awaiting items={section.awaiting} />
          </div>
        </>
      ) : (
        <div className="act-body">
          <div className="act-text">
            {section.facts.length > 0 && (
              <ul className="act-facts">
                {section.facts.map((f) => <li key={f.text}><p>{f.text}</p>{f.source && <Cite source={f.source} />}</li>)}
              </ul>
            )}
            {section.figures.length > 0 && (
              <dl className="act-figures">
                {section.figures.map((f) => <div key={f.label}><dd>{f.value}</dd><dt>{f.label}</dt></div>)}
              </dl>
            )}
            <Awaiting items={section.awaiting} />
          </div>
          <Gallery section={section} />
        </div>
      )}
    </section>
  );
}

export default function ActivitiesPage() {
  const chapter = useChapterLink();
  const title = `الأنشطة | ${siteName}`;
  const description = 'رحلات الشيخ محمد علي الصابوني في طلب العلم والدعوة، ووقفه على طلاب العلم.';



  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
      </Head>
      <div className="store act" dir="rtl" lang="ar">
        <section className="act-hero" aria-labelledby="act-title">
          <img className="act-hero-photo" src="/images/activities-jakarta-1200.webp" srcSet="/images/activities-jakarta-800.webp 800w, /images/activities-jakarta-1200.webp 1200w, /images/activities-jakarta-2000.webp 2000w" sizes="(max-width: 767px) 100vw, 64vw" alt="الشيخ محمد علي الصابوني مع وفد من العلماء في القصر الرئاسي بإندونيسيا" width={2000} height={1335} fetchPriority="high" decoding="async" />
          <div className="store-shell">
            <nav className="store-crumbs" aria-label="مسار التصفح">
              <Link href="/">الرئيسية</Link>
              <Icon name="left" />
              <span aria-current="page">الأنشطة</span>
            </nav>
            <h1 id="act-title">الأنشطة</h1>
            <p>ما تركه الشيخ خارج صفحات كتبه: رحلاته في طلب العلم والدعوة، ووقفه على طلاب العلم.</p>
            <nav className="act-jump" aria-label="أقسام الصفحة">
              {publishedSections.map((s) => (
                <a key={s.id} href={`#${s.id}`} onClick={(e) => {
                  e.preventDefault();
                  chapter(s.id);
                }}>{s.title}</a>
              ))}
            </nav>
          </div>
        </section>

        <main className="store-room act-room" id="main">
          <div className="store-shell">
            {publishedSections.map((s, i) => <Section key={s.id} section={s} index={i} />)}
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
