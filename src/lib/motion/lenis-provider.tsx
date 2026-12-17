import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import Lenis from 'lenis';
import { useRouter } from 'next/router';
import { gsap, registerGsapPlugins, ScrollTrigger } from './gsap-registry';

export type ScrollTarget = string | number | HTMLElement;

export type LenisContextValue = {
  scrollTo: (target: ScrollTarget, options?: { offset?: number; immediate?: boolean }) => void;
  lock: () => void;
  unlock: () => void;
  refreshScrollTriggers: () => void;
  /** Instant jump that keeps Lenis and the native scroll position in step. */
  jumpTo: (y: number) => void;
};

const noop = () => undefined;

const LenisContext = createContext<LenisContextValue>({
  scrollTo: noop,
  lock: noop,
  unlock: noop,
  refreshScrollTriggers: noop,
  jumpTo: noop,
});

function hasOpenModalDialog(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.documentElement.classList.contains('book-open-lock')) return true;
  return document.querySelector('dialog[open]') !== null;
}

export function LenisProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const manualLocksRef = useRef(0);
  // Smooth scrolling belongs to the homepage, whose scenes are scrubbed by scroll. Every other page is
  // for reading and searching, where the browser's own scrolling responds instantly (keys, Back, anchors).
  const { pathname } = useRouter();
  const onHome = pathname === '/';
  const onHomeRef = useRef(onHome);
  onHomeRef.current = onHome;
  const reinitRef = useRef<() => void>(() => undefined);

  const syncLockState = useCallback(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (manualLocksRef.current > 0 || hasOpenModalDialog()) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, []);

  useEffect(() => {
    registerGsapPlugins();
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseTouch = window.matchMedia('(pointer: coarse) and (max-width: 1023px)');

    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    function destroyLenis() {
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
        tickerCallback = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      lenisRef.current = null;
    }

    function initLenis() {
      destroyLenis();

      // Respect reduced motion and leave coarse touch devices on native momentum
      // so mobile touch scrolling avoids frame jitter while keeping ScrollTrigger synced.
      if (reducedQuery.matches || coarseTouch.matches || !onHomeRef.current) {
        ScrollTrigger.refresh();
        return;
      }

      // lerp, not a fixed duration: the page follows the wheel and stops the moment it reverses.
      const instance = new Lenis({
        lerp: 0.12,
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.92,
        touchMultiplier: 1.15,
        autoRaf: false,
      });

      instance.on('scroll', ScrollTrigger.update);
      tickerCallback = (time: number) => {
        instance.raf(time * 1000);
      };

      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      lenis = instance;
      lenisRef.current = instance;
      syncLockState();
      ScrollTrigger.refresh();
    }

    initLenis();
    reinitRef.current = initLenis;

    const modalObserver = new MutationObserver(() => {
      syncLockState();
    });
    modalObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'open'],
      subtree: true,
    });

    function handleAnchorClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;

      event.preventDefault();
      if (window.location.hash !== href) {
        window.history.pushState(null, '', href);
      }

      if (lenisRef.current && !reducedQuery.matches) {
        lenisRef.current.scrollTo(target, { duration: 0.8 });
      } else {
        target.scrollIntoView({ behavior: reducedQuery.matches ? 'auto' : 'smooth', block: 'start' });
      }
    }

    document.addEventListener('click', handleAnchorClick);
    reducedQuery.addEventListener('change', initLenis);
    coarseTouch.addEventListener('change', initLenis);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      reducedQuery.removeEventListener('change', initLenis);
      coarseTouch.removeEventListener('change', initLenis);
      modalObserver.disconnect();
      destroyLenis();
    };
  }, [syncLockState]);

  // Entering or leaving the homepage switches between smooth and native scrolling.
  useEffect(() => { reinitRef.current(); }, [onHome]);

  const scrollTo = useCallback(
    (target: ScrollTarget, options?: { offset?: number; immediate?: boolean }) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const immediate = Boolean(options?.immediate || reduced);

      if (lenisRef.current && !immediate) {
        lenisRef.current.scrollTo(target, {
          offset: options?.offset ?? 0,
          immediate: false,
        });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target + (options?.offset ?? 0), behavior: immediate ? 'auto' : 'smooth' });
        return;
      }

      const el =
        typeof target === 'string'
          ? document.querySelector<HTMLElement>(target)
          : target;
      if (el) {
        // Native scrolling (every page but the homepage): honour the same offset Lenis would.
        if (options?.offset !== undefined) {
          window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + options.offset, behavior: immediate ? 'auto' : 'smooth' });
        } else {
          el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth', block: 'start' });
        }
      }
    },
    [],
  );

  const lock = useCallback(() => {
    manualLocksRef.current += 1;
    syncLockState();
  }, [syncLockState]);

  const unlock = useCallback(() => {
    manualLocksRef.current = Math.max(0, manualLocksRef.current - 1);
    syncLockState();
  }, [syncLockState]);

  const refreshScrollTriggers = useCallback(() => {
    ScrollTrigger.refresh();
  }, []);

  const jumpTo = useCallback((y: number) => {
    const lenis = lenisRef.current;
    if (lenis) {
      // The page just changed; measure the new one before Lenis clamps the target.
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
    }
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  }, []);

  const value = useMemo<LenisContextValue>(
    () => ({ scrollTo, lock, unlock, refreshScrollTriggers, jumpTo }),
    [scrollTo, lock, unlock, refreshScrollTriggers, jumpTo],
  );

  return <LenisContext.Provider value={value}>{children}</LenisContext.Provider>;
}

export function useLenis(): LenisContextValue {
  return useContext(LenisContext);
}
