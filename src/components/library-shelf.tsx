import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type MouseEvent, type KeyboardEvent, type CSSProperties, type Ref } from 'react';
import { books, defaultBook } from '../lib/books';
import { shelfTurnDegrees, shelfVolumeRotation, Volume } from './library-volume';

// Each volume's two lighting layers, looked up once (the shelf writes their opacity every frame).
const shadeCache = new WeakMap<HTMLElement, [HTMLElement | null, HTMLElement | null]>();

const count = books.length;
const openTolerance = .1;
const wrap = (value: number) => ((value % count) + count) % count;
const smooth = (value: number) => value * value * (3 - 2 * value);

export type ShelfControls = {
  select(index: number): void;
  step(direction: number): void;
  open(): void;
};

export function LibraryShelf({ selected, onSelect, onOpen, controls, hiddenBook, locked = false }: {
  selected: number;
  onSelect(index: number): void;
  onOpen(index: number, cover: HTMLElement, trigger: HTMLElement): void;
  controls: Ref<ShelfControls>;
  hiddenBook: number | null;
  locked?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const openPointer = useRef<HTMLSpanElement>(null);
  const pointerFrame = useRef(0);
  const pointer = useRef({ x: 0, y: 0, nextX: 0, nextY: 0, time: 0 });
  const nodes = useRef<(HTMLButtonElement | null)[]>([]);
  const shadows = useRef<(HTMLDivElement | null)[]>([]);
  const current = useRef(defaultBook);
  const target = useRef(defaultBook);
  const frame = useRef(0);
  const openAfterSettling = useRef<(() => void) | null>(null);
  const wheelEnd = useRef(0);
  const reduced = useRef(false);
  const height = useRef(420);
  const width = useRef(0);
  const suppressClick = useRef(false);
  const drag = useRef<{ pointer: number; x: number; y: number; start: number; moved: boolean; last: number; time: number; velocity: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  function draw(position: number) {
    current.current = position;
    const settling = Math.abs(position - target.current) >= openTolerance;
    if (stage.current?.hasAttribute('data-settling') !== settling) {
      stage.current?.toggleAttribute('data-settling', settling);
    }
    const h = height.current;
    const depth = h * .53;
    const bookGap = window.innerWidth < 768 ? Math.max(13, h * .064) : Math.max(19, h * .062);
    const start = Math.ceil(position - count / 2);
    const poses = Array.from({ length: count }, (_, slot) => {
      const index = wrap(start + slot);
      const book = books[index];
      const offset = start + slot - position;
      const turn = smooth(Math.max(0, 1 - Math.abs(offset)));
      const angleRadians = turn * shelfTurnDegrees * Math.PI / 180;
      const thickness = h * .17 * book.thickness;
      const width = thickness * Math.cos(angleRadians) + depth * Math.sin(angleRadians) + h * .095 * turn;
      return { index, width, turn, x: 0 };
    });

    for (let i = 1; i < poses.length; i++) {
      poses[i].x = poses[i - 1].x + (poses[i - 1].width + poses[i].width) / 2 + bookGap;
    }
    const left = Math.floor(position) - start;
    const part = position - Math.floor(position);
    const center = poses[left].x + (poses[left + 1].x - poses[left].x) * part;
    for (const pose of poses) {
      const x = center - pose.x;
      const lift = h * -.048 * pose.turn;
      const forward = h * .23 * pose.turn;
      const book = nodes.current[pose.index];
      const shadow = shadows.current[pose.index];
      // Include room for perspective, the cover depth and the entrance motion.
      const outside = width.current > 0 && Math.abs(x) > width.current / 2 + h;
      for (const element of [book, shadow]) {
        if (element && element.hasAttribute('data-shelf-culled') !== outside) {
          element.toggleAttribute('data-shelf-culled', outside);
        }
      }
      if (outside) continue;
      const light = String(pose.turn);
      if (book) {
        // Lighting goes straight to the two tint layers (no inherited variable, so no subtree re-style).
        let shades = shadeCache.get(book);
        if (!shades) {
          shades = [book.querySelector<HTMLElement>('.volume-shade-spine'), book.querySelector<HTMLElement>('.volume-shade-front')];
          shadeCache.set(book, shades);
        }
        const [spineShade, frontShade] = shades;
        const back = String(1 - pose.turn);
        if (spineShade && spineShade.style.opacity !== light) spineShade.style.opacity = light;
        if (frontShade && frontShade.style.opacity !== back) frontShade.style.opacity = back;
        book.style.transform = `translate3d(${x}px, ${lift}px, ${forward}px) ${shelfVolumeRotation(pose.turn)}`;
      }
      if (shadow) {
        shadow.style.transform = `translate3d(${x}px, ${pose.turn * 5}px, 0) scale(${pose.width / depth}, ${1 + pose.turn * .18})`;
      }
    }
  }

  function finishChoice(absolute: number) {
    draw(absolute);
    const openSelected = openAfterSettling.current;
    openAfterSettling.current = null;
    openSelected?.();
  }

  function choose(absolute: number, afterSettling?: () => void) {
    if (lockedRef.current) return;
    window.clearTimeout(wheelEnd.current);
    openAfterSettling.current = afterSettling ?? null;
    target.current = absolute;
    onSelect(wrap(absolute));
    window.cancelAnimationFrame(frame.current);
    const origin = current.current;
    const delta = absolute - origin;
    if (reduced.current || Math.abs(delta) < .002) {
      finishChoice(absolute);
      return;
    }
    stage.current?.toggleAttribute('data-settling', Math.abs(delta) >= openTolerance);
    let lastTime = performance.now();
    function animate(time: number) {
      const remaining = target.current - current.current;
      if (Math.abs(remaining) < .002) {
        frame.current = 0;
        finishChoice(target.current);
        return;
      }
      const elapsed = Math.max(0, Math.min(50, time - lastTime));
      lastTime = time;
      draw(current.current + remaining * (1 - Math.exp(-elapsed / 83)));
      frame.current = window.requestAnimationFrame(animate);
    }
    frame.current = window.requestAnimationFrame(animate);
  }

  function select(index: number, afterSettling?: () => void) {
    const here = Math.round(current.current);
    let distance = index - wrap(here);
    if (Math.abs(distance) > count / 2) distance -= Math.sign(distance) * count;
    choose(here + distance, afterSettling);
  }

  function open(index: number, trigger: HTMLElement) {
    if (lockedRef.current || hiddenBook !== null) return;
    const cover = nodes.current[index]?.querySelector<HTMLElement>('.volume-front');
    if (cover) onOpen(index, cover, trigger);
  }

  const actions = {
    select,
    step(direction: number) { choose(target.current + direction); },
    open() {
      if (locked || hiddenBook !== null) return;
      window.clearTimeout(wheelEnd.current);
      window.cancelAnimationFrame(frame.current);
      openAfterSettling.current = null;
      if (current.current !== target.current) draw(target.current);
      const book = nodes.current[wrap(target.current)];
      if (book) open(wrap(target.current), document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : stage.current ?? book);
    },
  };
  useEffect(() => {
    if (typeof controls === 'function') controls(actions);
    else if (controls) controls.current = actions;
  });

  useLayoutEffect(() => {
    if (!mounted) return;
    draw(current.current);
    setReady(true);
  }, [mounted]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function syncPreference() {
      reduced.current = preference.matches;
      if (preference.matches) {
        setRevealed(true);
        window.cancelAnimationFrame(frame.current);
        if (!drag.current) finishChoice(target.current);
      }
    }
    function measure() {
      const size = element?.querySelector<HTMLElement>('.shelf-size');
      if (!size) return;
      height.current = size.offsetHeight;
      width.current = element!.clientWidth;
      draw(current.current);
    }
    function horizontalWheel(event: WheelEvent) {
      if (lockedRef.current || event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
      const delta = event.deltaX || event.deltaY;
      if (!delta) return;
      event.preventDefault();
      openAfterSettling.current = null;
      window.cancelAnimationFrame(frame.current);
      clearPointer();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width.current : 1;
      draw(current.current + delta * unit / (height.current * .28));
      window.clearTimeout(wheelEnd.current);
      wheelEnd.current = window.setTimeout(() => choose(Math.round(current.current)), 110);
    }
    syncPreference();
    measure();

    const mountObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          mountObserver.disconnect();
          setMounted(true);
        }
      },
      { rootMargin: '360px 0px' },
    );
    mountObserver.observe(element);

    const revealObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          revealObserver.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '180px 0px' },
    );
    const initialRect = element.getBoundingClientRect();
    if (initialRect.top < window.innerHeight && initialRect.bottom > 0) {
      setRevealed(true);
    } else {
      revealObserver.observe(element);
    }

    element.addEventListener('wheel', horizontalWheel, { passive: false });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    preference.addEventListener('change', syncPreference);
    return () => {
      mountObserver.disconnect();
      revealObserver.disconnect();
      observer.disconnect();
      element.removeEventListener('wheel', horizontalWheel);
      window.clearTimeout(wheelEnd.current);
      preference.removeEventListener('change', syncPreference);
      window.cancelAnimationFrame(frame.current);
      clearPointer();
    };
  }, []);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (locked || event.button !== 0 || !event.isPrimary) return;
    suppressClick.current = false;
    drag.current = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY, start: current.current,
      moved: false, last: event.clientX, time: event.timeStamp, velocity: 0,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const session = drag.current;
    if (session?.pointer !== event.pointerId) return;
    const dx = event.clientX - session.x;
    if (!session.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(event.clientY - session.y)) return;
      session.moved = true;
      suppressClick.current = true;
      openAfterSettling.current = null;
      window.clearTimeout(wheelEnd.current);
      window.cancelAnimationFrame(frame.current);
      session.start = current.current;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const stride = height.current * .28;
    const dt = Math.max(8, event.timeStamp - session.time);
    session.velocity = (event.clientX - session.last) / dt / stride;
    session.last = event.clientX;
    session.time = event.timeStamp;
    draw(session.start + dx / stride);
  }

  function clearPointer() {
    openPointer.current?.removeAttribute('data-positioned');
    window.cancelAnimationFrame(pointerFrame.current);
    pointerFrame.current = 0;
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const mark = openPointer.current;
    const hoveredBook = (event.target as Element).closest('.shelf-volume');
    if (!mark || !hoveredBook || event.pointerType !== 'mouse' || event.buttons !== 0) {
      clearPointer();
      return;
    }
    const position = pointer.current;
    position.nextX = event.clientX;
    position.nextY = event.clientY;
    if (!mark.hasAttribute('data-positioned') || reduced.current) {
      position.x = position.nextX;
      position.y = position.nextY;
      mark.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      mark.setAttribute('data-positioned', '');
      return;
    }
    if (pointerFrame.current) return;
    position.time = performance.now();
    function follow(time: number) {
      const fraction = 1 - Math.exp(-Math.min(50, Math.max(0, time - position.time)) / 24);
      position.time = time;
      const moving = Math.hypot(position.nextX - position.x, position.nextY - position.y) > .5;
      position.x = moving ? position.x + (position.nextX - position.x) * fraction : position.nextX;
      position.y = moving ? position.y + (position.nextY - position.y) * fraction : position.nextY;
      openPointer.current?.style.setProperty('transform', `translate3d(${position.x}px, ${position.y}px, 0)`);
      pointerFrame.current = moving ? window.requestAnimationFrame(follow) : 0;
    }
    pointerFrame.current = window.requestAnimationFrame(follow);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.type === 'lostpointercapture' && event.target !== event.currentTarget) return;
    const session = drag.current;
    if (session?.pointer !== event.pointerId) return;
    drag.current = null;
    if (!session.moved) return;
    const velocity = event.type === 'pointerup' && event.timeStamp - session.time < 95 ? session.velocity : 0;
    const drift = reduced.current ? 0 : Math.max(-1.6, Math.min(1.6, velocity * 130));
    choose(Math.round(current.current + drift));
  }

  function volumeAt(event: MouseEvent<HTMLDivElement>, useGeometry: boolean) {
    const targetButton = (event.target as Element).closest<HTMLButtonElement>('button[data-book]');
    let index = targetButton ? Number(targetButton.dataset.book) : -1;

    // The projected cover extends beyond the narrow DOM button for the spine.
    if (index < 0 && useGeometry) {
      let distance = Number.POSITIVE_INFINITY;
      for (const node of nodes.current) {
        if (!node || node.hasAttribute('data-shelf-culled')) continue;
        const isSelected = node.dataset.selected === 'true';
        const box = node.querySelector(isSelected ? '.volume-front' : '.volume-spine')?.getBoundingClientRect();
        if (!box || event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) continue;
        const near = Math.abs(event.clientX - (box.left + box.width / 2));
        if (near >= distance) continue;
        distance = near;
        index = Number(node.dataset.book);
      }
    }
    return index;
  }

  function clickVolume(event: MouseEvent<HTMLDivElement>) {
    if (locked || hiddenBook !== null) return;
    if (suppressClick.current && event.detail > 0) return;
    const index = volumeAt(event, event.detail > 0);
    if (index < 0) return;
    const trigger = event.currentTarget;
    trigger.focus({ preventScroll: true });
    const settled = Math.abs(current.current - target.current) < openTolerance;
    if (settled && selected === index) {
      window.clearTimeout(wheelEnd.current);
      window.cancelAnimationFrame(frame.current);
      openAfterSettling.current = null;
      if (current.current !== target.current) draw(target.current);
      open(index, trigger);
    } else {
      select(index, () => open(index, trigger));
    }
  }

  function shelfKey(event: KeyboardEvent<HTMLDivElement>) {
    if (locked || event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') actions.step(1);
    else if (event.key === 'ArrowRight') actions.step(-1);
    else if (event.key === 'Enter' || event.key === ' ') actions.open();
    else if (event.key === 'Home') select(0);
    else if (event.key === 'End') select(count - 1);
    else return;
    event.preventDefault();
  }

  return (
    <div className="library-shelf-stage">
      <div
        className="library-shelf"
        ref={stage}
        data-ready={ready}
        data-revealed={revealed}
        // A toolbar of book buttons: a role that carries aria-activedescendant, so the active book is announced.
        role="toolbar"
        aria-orientation="horizontal"
        tabIndex={0}
        aria-label="رف المؤلفات، استخدم مفاتيح الأسهم لتصفح الكتب واضغط إدخال لعرض التفاصيل"
        aria-activedescendant={mounted && books[selected] ? `shelf-volume-${selected}` : undefined}
        onPointerDown={startDrag}
        onPointerMove={(event) => {
          moveDrag(event);
          movePointer(event);
        }}
        onPointerLeave={clearPointer}
        onPointerOver={movePointer}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onKeyDown={shelfKey}
        onClick={clickVolume}
      >
        <div className="shelf-size" aria-hidden="true" />
        <div className="shelf-plank" aria-hidden="true" />
        {mounted && <>
          <div className="shelf-shadows" aria-hidden="true">
            {books.map((book) => (
              <div
                key={book.workId}
                className="shelf-shadow"
                data-in-flight={hiddenBook === book.id}
                ref={(node) => { shadows.current[book.id] = node; }}
              />
            ))}
          </div>
          <div className="shelf-perspective">
            <div className="shelf-track">
              {books.map((book) => {
                const rawDist = Math.abs(book.id - defaultBook);
                const circularDist = Math.min(rawDist, count - rawDist);
                const staggerDelay = Math.min(circularDist, 7) * 70;
                return (
                  <button
                    key={book.workId}
                    id={`shelf-volume-${book.id}`}
                    type="button"
                    tabIndex={-1}
                    className="shelf-volume"
                    data-book={book.id}
                    data-selected={selected === book.id}
                    data-in-flight={hiddenBook === book.id}
                    aria-label={book.title}
                    aria-pressed={selected === book.id}
                    aria-haspopup="dialog"
                    ref={(node) => { nodes.current[book.id] = node; }}
                    style={{
                      '--volume-height': book.height,
                      '--volume-thickness': book.thickness,
                      '--reveal-delay': `${staggerDelay}ms`,
                    } as CSSProperties}
                  >
                    <span className="volume-entrance">
                      <span className="volume-hover">
                        <Volume book={book} />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>}
        <span className="shelf-open-pointer" ref={openPointer} aria-hidden="true">
          <span className="shelf-open-hint">افتح</span>
        </span>
      </div>
    </div>
  );
}
