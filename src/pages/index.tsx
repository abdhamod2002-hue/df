import Head from 'next/head';
import Router, { useRouter } from 'next/router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection, type AboutFrame } from '../components/about-section';
import { AudioArchive, type AudioFrame } from '../components/audio-archive';
import { BiographySheet } from '../components/biography-sheet';
import { ContactSection, type ContactFrame } from '../components/contact-section';
import { DigitalIndexSection } from '../components/digital-index';
import { FatwasSection, type FatwasFrame } from '../components/fatwas-section';
import { HeroQuestion } from '../components/hero-question';
import { HeroSlogan } from '../components/hero-slogan';
import { Icon } from '../components/icon';
import { LibrarySection, type LibraryFrame } from '../components/library-section';
import { NewsTicker } from '../components/news-ticker';
import { SiteFooter } from '../components/site-footer';
import { VideoLibrarySection, type VideoFrame } from '../components/video-section';
import { catalogue } from '../lib/books';
import { siteName } from '../lib/content';
import { INTENT_PARAM, rememberSearch, useShell, type SectionId } from '../lib/shell';
import { createMediaPlayback } from '../lib/media-playback';
import { useSectionTransitions } from '../lib/motion/section-transitions';
import {
  computeHeroExitFrame,
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';

const ScrollAbout = memo(AboutSection);
const ScrollLibrary = memo(LibrarySection);
const ScrollFatwas = memo(FatwasSection);
const ScrollAudio = memo(AudioArchive);
const ScrollVideo = memo(VideoLibrarySection);
const ScrollIndex = memo(DigitalIndexSection);
const ScrollContact = memo(ContactSection);

const mosqueImages = {
  srcSet: '/images/mosque-800.webp 800w, /images/mosque-1200.webp 1200w, /images/mosque-1820.webp 1820w',
  // Phones crop the wide photo around the chandelier, so outside the strip case they need the widest file.
  sizes: '(max-width: 767px) 1820px, 100vw',
};
// Tall phones only ever show a tall strip around the chandelier: a pre-cut strip at the same pixel density
// (80 KB instead of the 261 KB wide file), so the first screen paints sooner.
const mosquePhone = '/images/mosque-mobile-640.webp';
const mosquePhoneMedia = '(max-width: 767px) and (max-aspect-ratio: 8/15)';
const portraitImages = {
  srcSet: '/images/portrait-480.webp 480w, /images/portrait-760.webp 760w, /images/portrait-1165.webp 1165w',
  sizes: '(max-width: 767px) 256px, (max-width: 1279px) 42vw, 610px',
};

const SECTION_IDS: readonly SectionId[] = [
  'about',
  'library',
  'fatwas',
  'audio',
  'video',
  'digital-index',
  'contact',
];

export default function Home() {
  useSectionTransitions();
  const [{ compact, active }, setNavigation] = useState<{ compact: boolean; active: SectionId | null }>({
    compact: false,
    active: null,
  });
  const [mediaPlayback] = useState(createMediaPlayback);
  const fatwas = useRef<FatwasFrame>(null);
  const audio = useRef<AudioFrame>(null);
  const video = useRef<VideoFrame>(null);
  const contact = useRef<ContactFrame>(null);
  const library = useRef<LibraryFrame>(null);
  const about = useRef<AboutFrame>(null);
  const biography = useRef<HTMLDialogElement>(null);
  const heroShade = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const heroEl = hero.current;
    if (!heroEl) return;

    const navState: { compact: boolean; active: SectionId | null } = {
      compact: window.scrollY > 36,
      active: null,
    };
    const activeFlags = SECTION_IDS.map(() => false);

    function syncNavigation() {
      let nextActive: SectionId | null = null;
      for (let i = 0; i < SECTION_IDS.length; i += 1) {
        if (activeFlags[i]) nextActive = SECTION_IDS[i];
      }
      if (nextActive !== navState.active) {
        navState.active = nextActive;
        setNavigation((prev) =>
          prev.active === nextActive ? prev : { compact: navState.compact, active: nextActive },
        );
      }
    }

    function applyHeroFrame(exitRatio: number, reduced: boolean) {
      const frame = computeHeroExitFrame(exitRatio, reduced);
      const scrolledAway = !reduced && exitRatio >= 0.999;
      if (heroEl && scrolledAway !== heroEl.hasAttribute('data-scrolled-away')) {
        heroEl.toggleAttribute('data-scrolled-away', scrolledAway);
      }
      if (heroShade.current) {
        heroShade.current.style.opacity = reduced ? '' : (frame.shadeOpacity * 0.35).toFixed(3);
      }
      if (photo.current) {
        photo.current.style.transform = reduced ? '' : `scale(${frame.photoScale.toFixed(4)})`;
        photo.current.style.opacity = reduced ? '' : (0.5 + frame.photoOpacity * 0.5).toFixed(3);
      }
      if (portrait.current) {
        portrait.current.style.transform = reduced
          ? ''
          : `translate3d(0, ${frame.portraitYvh.toFixed(2)}vh, 0)`;
        portrait.current.style.opacity = reduced ? '' : frame.portraitOpacity.toFixed(3);
      }
      if (copy.current) {
        copy.current.style.transform = reduced
          ? ''
          : `translate3d(0, ${frame.copyYvh.toFixed(2)}vh, 0)`;
        copy.current.style.opacity = reduced ? '' : frame.copyOpacity.toFixed(3);
      }
    }

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        ScrollTrigger.create({
          start: 30,
          end: 'max',
          onToggle: (self) => {
            const nextCompact = self.isActive;
            if (nextCompact !== navState.compact) {
              navState.compact = nextCompact;
              setNavigation((prev) =>
                prev.compact === nextCompact ? prev : { compact: nextCompact, active: navState.active },
              );
            }
          },
        });

        SECTION_IDS.forEach((id, idx) => {
          const el = document.getElementById(id);
          if (!el) return;

          const startValue =
            id === 'about'
              ? 'top 55%'
              : id === 'library'
                ? 'top 42%'
                : () => `top ${Math.min(112, window.innerHeight * 0.18)}px`;
          const endValue =
            id === 'about'
              ? 'bottom 35%'
              : id === 'contact'
                ? 'bottom top'
                : 'bottom 84px';

          ScrollTrigger.create({
            trigger: el,
            start: startValue,
            end: endValue,
            onToggle: (self) => {
              activeFlags[idx] = self.isActive;
              syncNavigation();
            },
          });
        });

        if (isReduced) {
          applyHeroFrame(0, true);
          return;
        }

        ScrollTrigger.create({
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            applyHeroFrame(self.progress, false);
          },
          onLeaveBack: () => applyHeroFrame(0, false),
          onLeave: () => applyHeroFrame(1, false),
        });
      },
    );

    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      mm.revert();
    };
  }, []);

  // The biography has its own page now; every «عن الشيخ» entry point leads there.
  const openBiography = useCallback(() => {
    void Router.push('/about');
  }, []);

  // Lend the shared header this page's section state and handlers while it is on screen.
  const router = useRouter();
  const { setHome } = useShell();
  useEffect(() => {
    setHome({
      compact,
      active,
      onFatwas: (topic) => fatwas.current?.navigate(topic),
      onBiography: openBiography,
      onLibrary: (category, book) => library.current?.navigate(category, book),
      onVideo: (category) => video.current?.navigate(category),
    });
  }, [compact, active, openBiography, setHome]);
  useEffect(() => () => setHome(null), [setHome]);

  // Another page sent the reader into a section here (e.g. a fatwa topic from the menu on /books).
  useEffect(() => {
    if (!router.isReady) return;
    const intent = router.query[INTENT_PARAM];
    if (typeof intent !== 'string') return;
    const topic = typeof router.query.topic === 'string' ? router.query.topic : '';
    const timer = window.setTimeout(() => {
      if (intent === 'bio') openBiography();
      if (intent === 'fatwa' && topic) fatwas.current?.navigate(topic);
      void router.replace({ pathname: '/', hash: router.asPath.split('#')[1] }, undefined, { shallow: true, scroll: false });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const openBookPage = useCallback((bookId: number, query: string) => {
    const slug = catalogue[bookId]?.slug;
    if (!slug) return;
    void rememberSearch(router, query).then(() => router.push(`/books/${slug}`));
  }, [router]);

  const pageTitle = `${siteName} | الأرشيف الرقمي`;
  const pageDescription =
    'الأرشيف الرقمي لتراث فضيلة الشيخ محمد علي الصابوني رحمه الله — خادم كتاب الله وسنة رسوله. يضم مؤلفاته العلمية وفتاواه الموثقة ومكتبته الصوتية والمرئية.';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: pageTitle,
        inLanguage: 'ar',
        description: pageDescription,
        ...(siteUrl ? { url: siteUrl } : {}),
      },
      {
        '@type': 'Person',
        name: siteName,
        alternateName: 'Muhammad Ali al-Sabuni',
        description: 'عالم ومفسّر ومؤلّف سوري، صاحب صفوة التفاسير وروائع البيان، درّس في مكة المكرمة والمسجد الحرام.',
        birthDate: '1930',
        deathDate: '2021',
        birthPlace: 'حلب، سوريا',
      },
    ],
  };

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="ar_SA" />
        <meta property="og:site_name" content={siteName} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:image" content="/images/mosque.webp" />
        {siteUrl && <meta property="og:url" content={siteUrl} />}
        {siteUrl && <link rel="canonical" href={siteUrl} />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        <meta name="twitter:image" content="/images/mosque.webp" />
        <link rel="preload" as="image" href={mosquePhone} media={mosquePhoneMedia} type="image/webp" fetchPriority="high" />
        <link rel="preload" as="image" imageSrcSet={mosqueImages.srcSet} imageSizes={mosqueImages.sizes} media="not all and (max-width: 767px) and (max-aspect-ratio: 8/15)" type="image/webp" fetchPriority="high" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </Head>
      <a className="skip-link" href="#hero-title">تخطَّ إلى المحتوى</a>
      <main className="home-canvas">
        <section id="hero" className="hero" aria-labelledby="hero-title" ref={hero}>
          <div className="hero-photo" ref={photo} aria-hidden="true">
            <div className="entrance-photo">
              <picture>
                <source media={mosquePhoneMedia} srcSet={mosquePhone} type="image/webp" />
                <img src="/images/mosque-1200.webp" {...mosqueImages} alt="" width={1820} height={864} loading="eager" decoding="async" fetchPriority="high" />
              </picture>
            </div>
            <div className="photo-shade" />
          </div>
          <div className="hero-shell shell">
            <div className="hero-stage">
              <div className="hero-copy" ref={copy}>
                <h1 id="hero-title" tabIndex={-1}>
                  <span className="hero-title-line"><span>الشيخ محمد علي</span></span>
                  <span className="hero-title-line hero-title-accent"><span>الصابوني</span></span>
                </h1>
                <HeroSlogan />
                <p className="hero-purpose">أرشيف كتبه وفتاواه ومجالسه: اسأل، ويأتيك الجواب بنصّه مع مصدره</p>
                <HeroQuestion
                  onSelectFatwa={(id, query) => { void rememberSearch(router, query).then(() => router.push(`/fatwas/${id}`)); }}
                  onSelectBook={(_categoryIndex, bookId, query) => openBookPage(bookId, query)}
                />
                <NewsTicker />
              </div>
              <div className="hero-portrait" ref={portrait}>
                <div className="entrance-portrait">
                  {/* Phones never show the portrait (hidden by CSS): a 1px placeholder there, so it doesn't compete with the first screen. */}
                  <picture>
                    <source media="(max-width: 767px)" srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
                    <img src="/images/portrait-760.webp" {...portraitImages} alt={siteName} width={1165} height={1350} loading="eager" decoding="async" fetchPriority="high" />
                  </picture>
                </div>
              </div>
            </div>
            <a className="scroll-cue" href="#about">
              <span className="scroll-line" aria-hidden="true" />
              <span>اكتشف السيرة والمسيرة</span>
              <Icon name="down" />
            </a>
          </div>
          <div ref={heroShade} className="hero-end-shade" aria-hidden="true" />
        </section>
        <ScrollAbout ref={about} onBiography={openBiography} />
        <ScrollLibrary ref={library} />
        <ScrollFatwas ref={fatwas} />
        <ScrollAudio ref={audio} playback={mediaPlayback} />
        <ScrollVideo ref={video} playback={mediaPlayback} />
        <ScrollIndex />
        <ScrollContact ref={contact} />
      </main>
      <SiteFooter />
      <BiographySheet ref={biography} />
    </>
  );
}
