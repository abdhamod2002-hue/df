import { useRouter, type NextRouter } from 'next/router';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollTrigger } from './motion/gsap-registry';
import { useLenis } from './motion/lenis-provider';
import type { VideoCategory } from './videos';

/**
 * The application shell: one header for every page, page-to-page transitions,
 * scroll restoration on Back, and memory of where the reader came from.
 * Pages plug into it; none of them builds its own navigation.
 */

export type SectionId = 'about' | 'library' | 'fatwas' | 'audio' | 'video' | 'digital-index' | 'contact';

/** What the homepage lends the shared header while it is on screen. */
export type HomeBinding = {
  compact: boolean;
  active: SectionId | null;
  onFatwas: (topic: string) => void;
  onBiography: () => void;
  onLibrary: (category: number, book?: number) => void;
  onVideo: (category?: VideoCategory | null) => void;
};

type ShellValue = {
  home: HomeBinding | null;
  setHome: (binding: HomeBinding | null) => void;
  /** The in-app page the reader came from, if any. */
  previous: string | null;
};

const ShellContext = createContext<ShellValue>({ home: null, setHome: () => undefined, previous: null });

export function useShell() {
  return useContext(ShellContext);
}

// Keep only recent in-tab search returns. Private questions should not travel in referrer URLs.
const searches = new Map<string, string>();

export async function rememberSearch(router: NextRouter, query: string) {
  const q = query.trim();
  if (!q || router.pathname === '/404' || router.pathname === '/_error') return;
  if (searches.size >= 12) searches.delete(searches.keys().next().value!);
  searches.set(historyKey(), q);
}

export function takeSearch() {
  const key = historyKey();
  const term = searches.get(key);
  searches.delete(key);
  return term;
}

export function useChapterLink() {
  const router = useRouter();
  const { scrollTo } = useLenis();
  return (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (location.hash !== '#' + id) void router.push('#' + id, undefined, { scroll: false });
    scrollTo(target, { offset: -(parseFloat(getComputedStyle(target).scrollMarginTop) || 0) });
  };
}

/** One-shot instructions for the homepage when another page sends the reader into one of its sections. */
export const INTENT_PARAM = 'open';

export function backLabel(asPath: string | null) {
  if (!asPath) return null;
  const url = new URL(asPath, 'http://x');
  if (url.pathname === '/') return 'العودة إلى الرئيسية';
  if (url.pathname === '/books') return 'العودة إلى المكتبة العلمية';
  if (url.pathname.startsWith('/books/')) return 'العودة إلى الكتاب السابق';
  if (url.pathname === '/videos') return 'العودة إلى المكتبة المرئية';
  if (url.pathname === '/fatwas') {
    const q = url.searchParams.get('q');
    return q ? `العودة إلى نتائج «${q}»` : 'العودة إلى الفتاوى';
  }
  if (url.pathname.startsWith('/fatwas/')) return 'العودة إلى المسألة السابقة';
  if (url.pathname === '/audio') return 'العودة إلى المكتبة الصوتية';
  if (url.pathname === '/about') return 'العودة إلى سيرة الشيخ';
  return 'رجوع';
}

const POSITIONS_KEY = 'sabouni:scroll';

let shownPath = '';
const pathOf = (url: string) => new URL(url, 'http://x').pathname;

/**
 * Next reports Back/Forward onto an entry made by a shallow update as "shallow"
 * even when the page itself changes, so compare the path instead of trusting the flag.
 */
export function isSamePage(url: string, shallow: boolean) {
  return shallow && (!shownPath || pathOf(url) === shownPath);
}

function historyKey() {
  return (window.history.state as { key?: string } | null)?.key ?? window.location.pathname;
}

function readPositions(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(POSITIONS_KEY) || '{}');
  } catch {
    return {};
  }
}

function savePosition(key: string, y: number) {
  try {
    const all = readPositions();
    all[key] = Math.round(y);
    sessionStorage.setItem(POSITIONS_KEY, JSON.stringify(all));
  } catch {
    // Private mode: restoration simply falls back to the top.
  }
}

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void>; ready: Promise<void> } };

export function ShellProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { jumpTo } = useLenis();
  const [home, setHome] = useState<HomeBinding | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);
  const popping = useRef(false);
  const placement = useRef<number | undefined>(undefined);
  const finish = useRef<(() => void) | null>(null);
  // Back/Forward has already swapped history.state by the time the router reports it,
  // so the key of the page being left is tracked here.
  const currentKey = useRef('');

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

    currentKey.current = historyKey();
    if (!shownPath) shownPath = window.location.pathname;
    router.beforePopState(() => {
      popping.current = true;
      return true;
    });

    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function onStart(url: string, { shallow }: { shallow: boolean }) {
      if (isSamePage(url, shallow)) return;
      window.clearTimeout(placement.current);
      finish.current?.();
      savePosition(currentKey.current, window.scrollY);
      setPrevious(router.asPath);
      document.documentElement.dataset.nav = 'client';
      document.documentElement.classList.remove('book-open-lock');

      const doc = document as ViewTransitionDocument;
      if (!doc.startViewTransition || reduced() || document.visibilityState !== 'visible') return;
      let release: () => void;
      const ready = new Promise<void>((resolve) => {
        // Never hold the old frame longer than a slow network deserves.
        const timer = window.setTimeout(resolve, 550);
        release = () => { window.clearTimeout(timer); resolve(); };
      });
      // The header joins the transition as its own layer only while it runs: a named element is a
      // backdrop root, and the header's frosted glass must otherwise blur the page behind it.
      document.documentElement.classList.add('vt-running');
      // A hidden tab aborts the transition; the page still changes, so the rejection is expected.
      finish.current = release!;
      const transition = doc.startViewTransition(() => ready);
      transition.ready.catch(() => {});
      transition.finished.catch(() => {}).finally(() => {
        if (finish.current !== release) return;
        finish.current = null;
        document.documentElement.classList.remove('vt-running');
      });
    }

    function place(target: number | string) {
      ScrollTrigger.refresh();
      if (typeof target === 'number') {
        jumpTo(target);
        return;
      }
      const el = document.getElementById(target);
      // Honour the section's own scroll-margin-top, so its heading lands below the floating header.
      if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
    }

    function onComplete(url: string, { shallow }: { shallow: boolean }) {
      if (isSamePage(url, shallow)) {
        // A shallow update can mint a new history entry key for the same page.
        currentKey.current = historyKey();
        return;
      }
      shownPath = pathOf(url);
      const wasPop = popping.current;
      popping.current = false;
      currentKey.current = historyKey();
      const hash = url.split('#')[1];
      const saved = wasPop ? readPositions()[historyKey()] : undefined;
      const target: number | string = saved ?? (hash || 0);

      // The new page has committed (its layout effects built the scroll scenes). Frames are
      // paused while a view transition waits, so a timer, not requestAnimationFrame.
      placement.current = window.setTimeout(() => {
        try { place(target); } finally { finish.current?.(); }
      }, 0);
    }

    function onError() {
      popping.current = false;
      finish.current?.();
    }

    router.events.on('routeChangeStart', onStart);
    router.events.on('routeChangeComplete', onComplete);
    router.events.on('routeChangeError', onError);
    const onHash = () => {
      currentKey.current = historyKey();
      if (popping.current && ['/about', '/activities'].includes(location.pathname)) place(location.hash.slice(1) || 0);
      popping.current = false;
    };
    router.events.on('hashChangeComplete', onHash);
    return () => {
      router.events.off('hashChangeComplete', onHash);
      router.events.off('routeChangeStart', onStart);
      router.events.off('routeChangeComplete', onComplete);
      router.events.off('routeChangeError', onError);
      router.beforePopState(() => true);
    };
  }, [router, jumpTo]);

  return <ShellContext.Provider value={{ home, setHome, previous }}>{children}</ShellContext.Provider>;
}
