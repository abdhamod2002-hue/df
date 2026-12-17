import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { archiveUrl } from '../lib/about';
import { catalogue, categories } from '../lib/books';
import { isSamePage, rememberSearch, takeSearch, useChapterLink, useShell } from '../lib/shell';
import { navigation, siteName } from '../lib/content';
import { useLenis } from '../lib/motion/lenis-provider';
import type { VideoCategory } from '../lib/videos';
import { Icon } from './icon';
import { ArchiveSearch, type ArchiveDestination } from './archive-search';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * The one header of the whole archive. It lives in the app shell, so it never
 * remounts between pages. On the homepage it borrows the sections' own handlers;
 * elsewhere the same menu items navigate to the matching page or section.
 */
export function SiteHeader() {
  const router = useRouter();
  const { home } = useShell();
  const onHome = router.pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // On the homepage the hero has its own search box; one search at a time, so «اكتشف» waits until it scrolls away.
  const [heroSearchInView, setHeroSearchInView] = useState(false);
  useEffect(() => {
    if (!onHome) { setHeroSearchInView(false); return; }
    const box = document.querySelector('.hero .question');
    if (!box) return;
    const io = new IntersectionObserver(([entry]) => setHeroSearchInView(entry.isIntersecting), { rootMargin: '-80px 0px 0px 0px' });
    io.observe(box);
    return () => io.disconnect();
  }, [onHome]);

  const page = router.pathname.startsWith('/books') ? 'library' : router.pathname.startsWith('/videos') ? 'video' : router.pathname === '/about' ? 'about' : router.pathname === '/audio' ? 'audio' : router.pathname.startsWith('/fatwas') ? 'fatwas' : null;
  const active = home?.active ?? page;
  const compact = home ? home.compact : scrolled;
  const aboutActive = active === 'about';
  const libraryActive = active === 'library';
  const fatwasActive = active === 'fatwas';
  const audioActive = active === 'audio';
  const videoActive = active === 'video';
  const digitalIndexActive = active === 'digital-index';
  const contactActive = active === 'contact';
  const homeHref = (hash: string) => (onHome ? `#${hash}` : `/#${hash}`);

  // Fatwas live on their own pages: a menu topic opens its list, a search result opens the fatwa itself.
  const onFatwas = (topic: string) => { void router.push({ pathname: '/fatwas', query: { topic } }); };
  const onBiography = () => { void router.push('/about'); };
  const onLibrary = home?.onLibrary ?? ((category: number, book?: number) => {
    void router.push(book !== undefined ? `/books/${catalogue[book].slug}` : { pathname: '/books', query: { category: categories[category] } });
  });
  const onVideo = home?.onVideo ?? ((category?: VideoCategory | null) => { void router.push(category ? { pathname: '/videos', query: { category } } : '/videos'); });

  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [mobileIndex, setMobileIndex] = useState<number | null>(null);
  const [panel, setPanel] = useState<'search' | 'mobile' | null>(null);
  const [seedQuery, setSeedQuery] = useState('');
  const nav = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const biographyAfterClose = useRef(false);
  const pinnedMenu = useRef<number | null>(null);
  const { scrollTo } = useLenis();
  const leaving = useRef(false);

  // One panel for every menu (as on apple.com): it drops once, then reshapes and slides its
  // content as the pointer moves between categories, instead of each menu opening on its own.
  const [stageHeight, setStageHeight] = useState(0);
  const [stageInstant, setStageInstant] = useState(true);
  const lastMenu = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  useIsoLayoutEffect(() => {
    const fromClosed = lastMenu.current === null;
    lastMenu.current = openMenu;
    if (openMenu === null) return;
    const card = document.querySelector<HTMLElement>(`#navigation-${openMenu} .dropdown-card`);
    if (card) setStageHeight(card.offsetHeight);
    setStageInstant(fromClosed);
  }, [openMenu]);
  useEffect(() => () => { if (closeTimer.current) window.clearTimeout(closeTimer.current); }, []);
  function holdMenu() {
    if (closeTimer.current) { window.clearTimeout(closeTimer.current); closeTimer.current = null; }
  }
  function releaseMenu() {
    holdMenu();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      if (pinnedMenu.current === null && !nav.current?.contains(document.activeElement)) setOpenMenu(null);
    }, 180);
  }

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (nav.current?.contains(event.target as Node)) return;
      pinnedMenu.current = null;
      setOpenMenu(null);
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !panel) return;
    if (!element.open) element.showModal();
    if (panel === 'search') element.querySelector<HTMLInputElement>('input[type=search]')?.focus({ preventScroll: true });
    else element.querySelector<HTMLButtonElement>('.dialog-close')?.focus();
  }, [panel]);

  // The hero search hands desktop queries to this dialog (see hero-question.tsx).
  useEffect(() => {
    function openFromHero(event: Event) {
      const query = (event as CustomEvent<{ query: string }>).detail?.query ?? '';
      setSeedQuery(query);
      openPanel('search', document.activeElement as HTMLElement | null);
    }
    window.addEventListener('archive-search:open', openFromHero);
    return () => window.removeEventListener('archive-search:open', openFromHero);
  }, []);

  const chapter = useChapterLink();
  useEffect(() => {
    function reopen() {
      const q = takeSearch();
      if (!q) return;
      setSeedQuery(q);
      setPanel('search');
    }
    function onStart(url: string, { shallow }: { shallow: boolean }) {
      if (isSamePage(url, shallow) || !dialog.current?.open) return;
      leaving.current = true;
      dialog.current.close();
    }
    function onComplete(_url: string, { shallow }: { shallow: boolean }) {
      // The header's listener runs before the shell records the new page, so this compares with the page left.
      if (!isSamePage(_url, shallow)) reopen();
    }
    reopen();
    router.events.on('routeChangeStart', onStart);
    router.events.on('routeChangeComplete', onComplete);
    return () => {
      router.events.off('routeChangeStart', onStart);
      router.events.off('routeChangeComplete', onComplete);
    };
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps


  function openPanel(next: 'search' | 'mobile', trigger: HTMLElement | null) {
    restoreFocus.current = trigger;
    pinnedMenu.current = null;
    setOpenMenu(null);
    setPanel(next);
  }

  function selectAboutItem(itemIndex: number, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    if (itemIndex === 0) {
      if (dialog.current?.open) {
        biographyAfterClose.current = true;
        dialog.current.close();
      } else {
        trigger?.focus({ preventScroll: true });
        onBiography();
      }
    } else {
      dialog.current?.close();
      if (itemIndex === 1) {
        if (window.location.hash !== '#about') {
          window.history.pushState(null, '', '#about');
        }
        const aboutEl = document.getElementById('about');
        if (aboutEl) scrollTo(aboutEl);
        else void router.push('/#about');
      } else {
        window.open(archiveUrl, '_blank', 'noopener');
      }
    }
  }

  function selectLibraryItem(category: number, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    onLibrary(category);
  }

  function selectFatwasItem(topic: string, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    onFatwas(topic);
  }

  function selectMedia(id: string, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    if (id === 'audio') { void router.push('/audio'); return; }
    if (id === 'activities') { void router.push('/activities'); return; }
    const target = document.getElementById(id);
    if (!target) {
      void router.push(`/#${id}`);
      return;
    }
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(window.history.state, '', `#${id}`);
    }
    scrollTo(target);
  }

  // A plain page link from a menu item. On the same page, a hash only scrolls to its section.
  function goTo(href: string) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    const [path, hash] = href.split('#');
    if (hash && router.pathname === path) {
      chapter(hash);
      return;
    }
    leaving.current = true;
    void router.push(href);
  }

  function selectVideoItem(itemIndex: number, label: string, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    void itemIndex;
    onVideo(label as VideoCategory);
  }

  function chooseArchive(destination: ArchiveDestination, query = '') {
    if (destination.kind === 'biography') {
      selectAboutItem(0);
    } else if (destination.kind === 'section') {
      selectMedia(destination.id);
    } else {
      dialog.current?.close();
      if (destination.kind === 'book') {
        // A book always opens its own page; the query stays in the URL so Back returns to these results.
        const slug = catalogue[destination.id]?.slug;
        leaving.current = true;
        if (slug) void rememberSearch(router, query).then(() => router.push(`/books/${slug}`));
      }
      if (destination.kind === 'fatwa') {
        leaving.current = true;
        void rememberSearch(router, query).then(() => router.push(`/fatwas/${destination.id}`));
      }
      if (destination.kind === 'page') {
        leaving.current = true;
        void rememberSearch(router, query).then(() => router.push(destination.href));
      }
      if (destination.kind === 'source') window.open(destination.url, '_blank', 'noopener');
    }
  }

  return (
    <header className={`site-header${compact ? ' compact' : ''}${contactActive ? '' : videoActive ? ' on-video' : audioActive ? ' on-audio' : ''}`}>
      <div className="header-bar shell">
        <Link className="logo" href={onHome ? '#hero' : '/'} scroll={!onHome} aria-label={siteName + '، الصفحة الرئيسية'}
          onClick={(event) => {
            // On the homepage the logo glides back up to the hero instead of jumping there.
            if (!onHome || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            setOpenMenu(null);
            chapter('hero');
          }}>
          <img src="/images/logo-180.webp" srcSet="/images/logo-180.webp 180w, /images/logo-320.webp 320w" sizes="(max-width: 1023px) 72px, 110px" alt="" width={500} height={322} decoding="async" />
        </Link>
        <nav className="desktop-nav entrance-settle" aria-label="التنقل الرئيسي" ref={nav} onKeyDown={(event) => {
          if (event.key !== 'Escape' || openMenu === null) return;
          nav.current?.querySelector<HTMLButtonElement>(`[aria-controls="navigation-${openMenu}"]`)?.focus();
          pinnedMenu.current = null;
          setOpenMenu(null);
        }}>
          <ul>
            <li><Link className="nav-home" href={onHome ? '#hero' : '/'} aria-current={onHome && !aboutActive && !libraryActive && !fatwasActive && !audioActive && !videoActive && !digitalIndexActive && !contactActive ? 'page' : undefined} onClick={() => setOpenMenu(null)}>الرئيسية</Link></li>
            {navigation.map(({ id, label, hub, items }, index) => id === 'about' ? (
              <li key={label}><Link className="nav-home" href="/about" aria-current={router.pathname === '/about' ? 'page' : aboutActive ? 'location' : undefined} onClick={() => setOpenMenu(null)}>{label}</Link></li>
            ) : (
              <li key={label} className="nav-group"
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'mouse') return;
                  holdMenu();
                  if (pinnedMenu.current === null || openMenu !== null) { pinnedMenu.current = null; setOpenMenu(index); }
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === 'mouse' && pinnedMenu.current === null) releaseMenu();
                }}
                onBlur={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget)) return;
                  if (pinnedMenu.current === index) pinnedMenu.current = null;
                  setOpenMenu((current) => current === index ? null : current);
                }}
              >
                <button type="button" className="nav-trigger" aria-current={{ about: aboutActive, library: libraryActive || router.pathname === '/audio', fatwas: fatwasActive, video: videoActive, activities: router.pathname === '/activities' }[id] ? 'location' : undefined} aria-expanded={openMenu === index} aria-controls={`navigation-${index}`}
                  onClick={() => {
                    pinnedMenu.current = pinnedMenu.current === index ? null : index;
                    setOpenMenu(pinnedMenu.current);
                  }}
                >
                  {label}<Icon name="chevron" />
                </button>
                <div className="dropdown" id={`navigation-${index}`} inert={openMenu !== index}
                  data-side={openMenu === null || openMenu === index ? undefined : index < openMenu ? 'before' : 'after'}>
                  <ul className="dropdown-card">
                    {hub && (
                      <li className="dropdown-hub">
                        <Link href={hub.href} onClick={() => { pinnedMenu.current = null; setOpenMenu(null); }}>
                          <strong>{hub.label}</strong><Icon name="left" />
                        </Link>
                      </li>
                    )}
                    {items.map((item, itemIndex) => (
                      <li key={item[0]}>
                        <button type="button" onClick={() => {
                          const trigger = nav.current?.querySelector<HTMLElement>(`[aria-controls="navigation-${index}"]`);
                          if (item[2]) { goTo(item[2]); return; }
                          if (id === 'library') { selectLibraryItem(itemIndex, trigger); return; }
                          if (id === 'fatwas') { selectFatwasItem(item[0], trigger); return; }
                          selectVideoItem(itemIndex, item[0], trigger);
                        }}>
                          <strong>{item[0]}</strong><small>{item[1]}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
            <li className="nav-stage" aria-hidden="true" data-open={openMenu !== null || undefined} data-instant={stageInstant || undefined}
              style={{ height: stageHeight }} onPointerEnter={holdMenu} onPointerLeave={() => { if (pinnedMenu.current === null) releaseMenu(); }} />
            <li><Link className="nav-home" href="/contact" aria-current={router.pathname === '/contact' ? 'page' : undefined} onClick={() => setOpenMenu(null)}>تواصل</Link></li>
          </ul>
        </nav>
        <div className="header-actions entrance-settle">
          <button
            className="icon-button header-search"
            data-hidden={heroSearchInView || undefined}
            tabIndex={heroSearchInView ? -1 : undefined}
            aria-hidden={heroSearchInView || undefined}
            aria-label={compact ? 'البحث في الأرشيف' : 'اكتشف الأرشيف وابحث فيه'}
            aria-haspopup="dialog"
            type="button"
            onClick={(event) => openPanel('search', event.currentTarget)}
          >
            <span className="header-search-label" aria-hidden={compact || undefined}><span>اكتشف</span></span>
            <Icon name="search" />
          </button>
          <button className="icon-button mobile-toggle" aria-label="القائمة الرئيسية" aria-haspopup="dialog" type="button" onClick={(event) => { setMobileIndex(null); openPanel('mobile', event.currentTarget); }}><Icon name="menu" /></button>
        </div>
      </div>
      <dialog className={`site-dialog ${panel === 'search' ? 'search-dialog' : ''}`} ref={dialog}
        aria-labelledby="dialog-title" onClose={() => {
          setPanel(null);
          leaving.current = false;
          setSeedQuery('');
          restoreFocus.current?.focus({ preventScroll: true });
          if (biographyAfterClose.current) {
            biographyAfterClose.current = false;
            onBiography();
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          dialog.current?.close();
        }}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        {panel === 'search' ? <ArchiveSearch key={seedQuery} initialQuery={seedQuery} onChoose={chooseArchive} onClose={() => dialog.current?.close()} /> : (
        <div className="dialog-content">
          <div className="dialog-heading">
            <h2 id="dialog-title">القائمة الرئيسية</h2>
            <button type="button" className="icon-button dialog-close" aria-label="إغلاق" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          </div>
          {panel === 'mobile' && (
            <nav className="mobile-nav" aria-label="التنقل على الجوال">
              <Link href={onHome ? '#hero' : '/'} aria-current={onHome && !aboutActive && !libraryActive && !fatwasActive && !audioActive && !videoActive && !digitalIndexActive && !contactActive ? 'page' : undefined} onClick={() => dialog.current?.close()}>الرئيسية</Link>
              {navigation.map(({ id, label, hub, items }, index) => id === 'about' ? (
                <Link key={label} href="/about" aria-current={router.pathname === '/about' ? 'page' : undefined} onClick={() => dialog.current?.close()}>{label}</Link>
              ) : (
                <div key={label}>
                  <button type="button" aria-expanded={mobileIndex === index} aria-controls={`mobile-navigation-${index}`} onClick={() => setMobileIndex(mobileIndex === index ? null : index)}>
                    {label}<Icon name="chevron" />
                  </button>
                  <ul hidden={mobileIndex !== index} id={`mobile-navigation-${index}`}>
                    {hub && <li className="mobile-hub"><Link href={hub.href} onClick={() => dialog.current?.close()}>{hub.label}<Icon name="left" /></Link></li>}
                    {items.map((item, itemIndex) => <li key={item[0]}><button type="button" onClick={() => {
                      if (item[2]) goTo(item[2]);
                      else if (id === 'library') selectLibraryItem(itemIndex);
                      else if (id === 'fatwas') selectFatwasItem(item[0]);
                      else selectVideoItem(itemIndex, item[0]);
                    }}>{item[0]}</button></li>)}
                  </ul>
                </div>
              ))}
              <a href={homeHref('digital-index')} onClick={() => dialog.current?.close()}>الفهرس الرقمي</a>
              <Link href="/contact" aria-current={router.pathname === '/contact' ? 'page' : undefined} onClick={() => dialog.current?.close()}>تواصل معنا</Link>
            </nav>
          )}
        </div>
        )}
      </dialog>
    </header>
  );
}
