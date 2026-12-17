import { Button } from '@ui-sdk/react/button';
import { Radio, RadioGroup } from '@ui-sdk/react/radio';
import Link from 'next/link';
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { books, categories, defaultBook, featured, type Category } from '../lib/books';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { useLenis } from '../lib/motion/lenis-provider';
import { scrollProgress } from '../lib/scroll-progress';
import { BookDetail, type OpenVolume } from './book-detail';
import { Icon } from './icon';
import { LibraryShelf, type ShelfControls } from './library-shelf';
import { LibrarySearch } from './library-search';

// Scroll-driven values go straight to the property they drive (round 3). They used to be inherited
// custom properties, which re-styled the whole photo/heading subtree on every scroll frame.
function setBgIn(el: HTMLElement | null, value: number) {
  if (!el) return;
  const clip = value >= 1 ? '' : `inset(${((1 - value) * 34).toFixed(2)}% 0 0 0)`;
  if (el.style.clipPath !== clip) el.style.clipPath = clip;
}
function setClearance(el: HTMLElement | null, value: number) {
  if (!el) return;
  const opacity = value >= 1 ? '' : value.toFixed(3);
  if (el.style.opacity !== opacity) el.style.opacity = opacity;
}

const libraryNumber = new Intl.NumberFormat('ar-EG');
const categoryTotals = categories.map((category) => books.filter((book) => book.category === category).length);

export type LibraryFrame = {
  navigate(category: number, book?: number): void;
};

export function LibrarySection({ ref }: { ref: Ref<LibraryFrame> }) {
  const section = useRef<HTMLElement>(null);
  const background = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLElement>(null);
  const shelfPanel = useRef<HTMLDivElement>(null);
  const segment = useRef<HTMLDivElement>(null);
  const rule = useRef<HTMLSpanElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const details = useRef<HTMLButtonElement>(null);
  const controls = useRef<ShelfControls>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(defaultBook);
  const [volume, setVolume] = useState<OpenVolume | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const { scrollTo } = useLenis();

  const selectedBook = books[selected];
  const locked = modalBusy || volume !== null;

  const handleCloseVolume = useCallback(() => {
    setVolume(null);
  }, []);

  const handleOpenVolume = useCallback((index: number, cover: HTMLElement, trigger: HTMLElement) => {
    if (modalBusy || volume) return;
    setVolume({ book: books[index], cover, trigger });
  }, [modalBusy, volume]);

  useImperativeHandle(ref, () => ({
    navigate(category, book) {
      controls.current?.select(book ?? featured[category] ?? defaultBook);
      if (window.location.hash !== '#library') {
        window.history.pushState(null, '', '#library');
      }
      if (section.current) scrollTo(section.current);
    },
  }), [scrollTo]);

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const root = section.current;
    const bgEl = background.current;
    const headingEl = heading.current;
    const photoEl = photo.current;
    const ruleEl = rule.current;
    if (!root || !bgEl || !headingEl || !photoEl || !ruleEl) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
        isMobile: '(max-width: 767px)',
        isCompactNav: '(max-width: 1023px)',
      },
      (context) => {
        const { isReduced, isMobile, isCompactNav } = context.conditions ?? {};

        if (isReduced) {
          root.removeAttribute('data-entering');
          root.dataset.reveal = 'done';
          bgEl.style.opacity = '';
          photoEl.style.transform = '';
          ruleEl.style.transform = '';
          setBgIn(bgEl, 1);
          setClearance(headingEl, 1);
          return;
        }

        // One authored entrance: the title rises out of a mask once, then stays put.
        // Scrolling back up never hides it again.
        const alreadyPast = root.getBoundingClientRect().top < window.innerHeight * 0.6;
        root.dataset.reveal = alreadyPast ? 'done' : 'pending';
        const revealTrigger = ScrollTrigger.create({
          trigger: headingEl,
          start: 'top 96%',
          once: true,
          onEnter: () => { root.dataset.reveal = 'done'; },
        });

        // The room (photo + gold rule) is the only thing tied to the scrollbar.
        ScrollTrigger.create({
          trigger: root,
          start: 'top bottom',
          end: 'top 10%',
          scrub: true,
          onUpdate: (self) => {
            const room = scrollProgress(self.progress, 0.08, 0.86);
            const line = scrollProgress(self.progress, 0.18, 0.62);
            const entering = self.progress > 0 && self.progress < 1;
            if (entering !== root.hasAttribute('data-entering')) root.toggleAttribute('data-entering', entering);

            bgEl.style.opacity = String(isMobile ? room : 0.2 + room * 0.8);
            photoEl.style.transform =
              isMobile || room === 1
                ? ''
                : `translate3d(0, ${((1 - room) * 28).toFixed(1)}px, 0) scale(${(1 + (1 - room) * 0.06).toFixed(4)})`;
            ruleEl.style.transform = `scaleX(${line.toFixed(3)})`;
            setBgIn(bgEl, isMobile ? 1 : room);
          },
        });

        const navBottom = isCompactNav ? 66 : 76;
        ScrollTrigger.create({
          trigger: headingEl,
          start: `top ${navBottom + 24}px`,
          end: `top ${navBottom}px`,
          scrub: true,
          onUpdate: (self) => {
            setClearance(headingEl, 1 - self.progress);
          },
          onLeave: () => {
            setClearance(headingEl, 0);
          },
          onLeaveBack: () => {
            setClearance(headingEl, 1);
          },
        });

        return () => {
          revealTrigger.kill();
          root.removeAttribute('data-reveal');
        };
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  // The thumb shows the chapter the visitor pressed at once; the shelf catches up behind it.
  const [pressed, setPressed] = useState<Category | null>(null);
  const shownCategory = pressed ?? selectedBook.category;
  useEffect(() => {
    if (!pressed) return;
    if (pressed === selectedBook.category) { setPressed(null); return; }
    const t = window.setTimeout(() => setPressed(null), 2500);
    return () => window.clearTimeout(t);
  }, [pressed, selectedBook.category]);

  useIsomorphicLayoutEffect(() => {
    const seg = segment.current;
    if (!seg) return;
    const place = () => {
      const tab = seg.querySelector<HTMLElement>(`[data-cat="${shownCategory}"]`);
      if (!tab) return;
      const a = seg.getBoundingClientRect();
      const r = tab.getBoundingClientRect();
      seg.style.setProperty('--thumb-x', `${(r.left - a.left).toFixed(1)}px`);
      seg.style.setProperty('--thumb-w', `${r.width.toFixed(1)}px`);
      seg.dataset.thumb = 'ready';
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(seg);
    return () => ro.disconnect();
  }, [shownCategory]);

  function step(direction: number) {
    controls.current?.step(direction);
  }

  function selectCategory(category: Category | null) {
    if (!category) return;
    controls.current?.select(featured[categories.indexOf(category)]);
  }

  return (
    <section id="library" className="library" aria-labelledby="library-title" ref={section}>
      <div className="library-background" ref={background} aria-hidden="true">
        <img ref={photo} src="/images/library-stage.webp" alt="" width={1673} height={940} loading="lazy" decoding="async" />
      </div>
      <span className="library-rule" ref={rule} aria-hidden="true" />
      <header className="library-heading" ref={heading}>
        <div className="library-heading-main">
          <h2 id="library-title">المكتبة العلمية</h2>
          <p className="library-subtitle">مختارات من مؤلفات الشيخ محمد علي الصابوني</p>
        </div>
        <Link className="library-all-books" href="/books">
          تصفّح كل الكتب ({libraryNumber.format(books.length)})<Icon name="left" />
        </Link>
      </header>
      {/* One toolbar to find a book: browse by chapter, or type its name. */}
      <div className="library-tools">
        <div className="library-seg" ref={segment}>
          {/* The selection is one physical thumb that slides between chapters (spatial continuity). */}
          <span className="library-seg-thumb" aria-hidden="true" />
          <RadioGroup
            className="library-tabs"
            aria-label="أبواب المكتبة"
            value={selectedBook.category}
            onValueChange={selectCategory}
          >
            {categories.map((category, index) => (
              <Radio key={category} value={category} aria-label={category}
                data-cat={category}
                data-active={category === shownCategory || undefined}
                onPointerDown={() => setPressed(category)}
                onClick={() => {
                  setPressed(category);
                  if (category === selectedBook.category && selected !== featured[index]) selectCategory(category);
                }}>
                {category}
                <small aria-hidden="true">{libraryNumber.format(categoryTotals[index])}</small>
              </Radio>
            ))}
          </RadioGroup>
        </div>
        <div className="library-search">
          <LibrarySearch onSelect={(book) => {
            controls.current?.select(book.id);
            details.current?.focus({ preventScroll: true });
          }} />
        </div>
      </div>
      <div className="library-shelf-panel" ref={shelfPanel}>
        <div className="library-shelf-scene">
          <LibraryShelf
            selected={selected}
            onSelect={setSelected}
            controls={controls}
            hiddenBook={volume?.book.id ?? null}
            locked={locked}
            onOpen={handleOpenVolume}
          />
        </div>
        {/* One bar for the chosen book: its name, moving between books, and opening it. */}
        <div className="library-controls">
          <p className="library-controls-title" aria-live="polite" aria-atomic="true">{selectedBook.title}</p>
          <div className="library-pager" role="group" aria-label="التنقل بين الكتب">
            <Button className="library-shelf-arrow" onClick={() => step(-1)} aria-label="الكتاب السابق">
              <Icon name="right" />
            </Button>
            <span className="library-position">
              <bdi>{libraryNumber.format(selected + 1)}</bdi>
              <span>من</span>
              <bdi>{libraryNumber.format(books.length)}</bdi>
            </span>
            <Button className="library-shelf-arrow" onClick={() => step(1)} aria-label="الكتاب التالي">
              <Icon name="left" />
            </Button>
          </div>
          <Button
            className="library-details-button"
            ref={details}
            aria-haspopup="dialog"
            disabled={locked}
            onClick={() => controls.current?.open()}
          >
            عرض تفاصيل الكتاب<Icon name="arrow" />
          </Button>
        </div>
      </div>
      <BookDetail
        volume={volume}
        dialogRef={dialog}
        onClose={handleCloseVolume}
        onBusyChange={setModalBusy}
      />
    </section>
  );
}
