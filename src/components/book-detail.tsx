import { useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type RefObject } from 'react';
import Link from 'next/link';
import type { Book } from '../lib/books';
import { Icon } from './icon';
import { shelfVolumeRotation, Volume } from './library-volume';

export type OpenVolume = { book: Book; cover: HTMLElement; trigger: HTMLElement };

const SHELF_POSE = shelfVolumeRotation(1);
const OPEN_POSE = 'rotateZ(0deg) rotateX(0deg) rotateY(84deg)';
const RESTING_STAGE = 'translate3d(0, 0, 0) scale(1, 1)';

function coverTransform(destination: DOMRect, cover: DOMRect, stage: DOMRect) {
  const sx = destination.width / cover.width;
  const sy = destination.height / cover.height;
  const originX = stage.left + stage.width / 2;
  const originY = stage.top + stage.height / 2;
  const dx = destination.left + destination.width / 2 - originX - (cover.left + cover.width / 2 - originX) * sx;
  const dy = destination.top + destination.height / 2 - originY - (cover.top + cover.height / 2 - originY) * sy;
  return `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
}

function visibleCover(rect: DOMRect) {
  return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
}

function lockScrollWithoutShift() {
  const savedY = window.scrollY;
  document.documentElement.classList.add('book-open-lock');
  return savedY;
}

function unlockScrollWithoutShift(savedY: number) {
  document.documentElement.classList.remove('book-open-lock');
  if (Math.abs(window.scrollY - savedY) > 1) {
    window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
  }
}

// Quint-out: lands decisively instead of creeping for the last third of the flight.
const FLIGHT_EASE = 'cubic-bezier(.22, 1, .36, 1)';

export function BookDetail({ volume, onClose, dialogRef, onBusyChange }: {
  volume: OpenVolume | null;
  onClose(): void;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const scrim = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const volumeWrap = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const phase = useRef<'idle' | 'opening' | 'open' | 'closing'>('idle');
  const animations = useRef<Animation[]>([]);
  const savedScroll = useRef<number | null>(null);

  function cancelFlight() {
    for (const animation of animations.current) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations.current = [];
  }

  function restoreScroll() {
    if (savedScroll.current === null) return;
    unlockScrollWithoutShift(savedScroll.current);
    savedScroll.current = null;
  }

  useEffect(() => () => {
    cancelFlight();
    restoreScroll();
  }, []);

  function finishClose() {
    const dialog = dialogRef.current;
    if (!dialog?.open) return;
    if (volume) {
      // Reveal the shelf copy synchronously, before the dialog's copy vanishes,
      // so there is never a frame with no book on screen.
      volume.cover.closest('.shelf-volume')?.setAttribute('data-in-flight', 'false');
      const shadow = document.querySelectorAll<HTMLElement>('.shelf-shadow')[volume.book.id];
      shadow?.setAttribute('data-in-flight', 'false');
    }
    dialog.close();
    cancelFlight();
    restoreScroll();
    phase.current = 'idle';
    onBusyChange?.(false);
    onClose();
    requestAnimationFrame(() => volume?.trigger.focus({ preventScroll: true }));
  }

  function close() {
    const dialog = dialogRef.current;
    const stageEl = stage.current;
    const volumeEl = volumeWrap.current;
    const scrimEl = scrim.current;
    if (!volume || !dialog?.open || phase.current === 'closing') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !stageEl || !volumeEl || !scrimEl) {
      finishClose();
      return;
    }

    const destination = volume.cover.getBoundingClientRect();
    const cover = volumeEl.querySelector<HTMLElement>('.volume-front');
    const currentCover = cover?.getBoundingClientRect();
    if (!cover || !currentCover || !visibleCover(currentCover) || !visibleCover(destination)) {
      finishClose();
      return;
    }

    const currentStagePose = getComputedStyle(stageEl).transform;
    const currentVolumePose = phase.current === 'open' ? OPEN_POSE : getComputedStyle(volumeEl).transform;
    const currentScrim = getComputedStyle(scrimEl).opacity;
    const easing = FLIGHT_EASE;
    const duration = phase.current === 'opening' ? 280 : 420;

    phase.current = 'closing';
    onBusyChange?.(true);
    cancelFlight();
    dialog.dataset.phase = 'closing-flight';

    // Measure at the arriving tilt, since rotating the cover changes its projected center and size.
    volumeEl.style.transform = SHELF_POSE;
    const destinationPose = coverTransform(destination, cover.getBoundingClientRect(), stageEl.getBoundingClientRect());
    volumeEl.style.removeProperty('transform');

    const timing = { duration, easing, fill: 'both' } as const;
    const flight = stageEl.animate([
      { transform: currentStagePose === 'none' ? RESTING_STAGE : currentStagePose },
      { transform: destinationPose },
    ], timing);
    animations.current = [
      flight,
      volumeEl.animate([{ transform: currentVolumePose }, { transform: SHELF_POSE }], timing),
      scrimEl.animate([{ opacity: currentScrim }, { opacity: 0 }], timing),
    ];
    flight.onfinish = finishClose;
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const stageEl = stage.current;
    const volumeEl = volumeWrap.current;
    const scrimEl = scrim.current;
    if (!dialog || !volume || !stageEl || !volumeEl || !scrimEl || dialog.open) return;

    const source = volume.cover.getBoundingClientRect();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const easing = FLIGHT_EASE;
    savedScroll.current = lockScrollWithoutShift();
    phase.current = 'opening';
    onBusyChange?.(true);
    dialog.dataset.phase = 'opening';
    dialog.showModal();
    dialog.scrollTop = 0;
    closeButton.current?.focus({ preventScroll: true });

    function finishOpen() {
      if (phase.current !== 'opening' || !dialog) return;
      phase.current = 'open';
      dialog.dataset.phase = 'open';
      cancelFlight();
      onBusyChange?.(false);
    }

    const cover = volumeEl.querySelector<HTMLElement>('.volume-front');
    if (reduced || !cover || !visibleCover(source)) {
      finishOpen();
      return;
    }

    volumeEl.style.transform = SHELF_POSE;
    const origin = coverTransform(source, cover.getBoundingClientRect(), stageEl.getBoundingClientRect());
    volumeEl.style.removeProperty('transform');

    const timing = { duration: 480, easing, fill: 'both' } as const;
    const flight = stageEl.animate([{ transform: origin }, { transform: RESTING_STAGE }], timing);
    animations.current = [
      flight,
      volumeEl.animate([{ transform: SHELF_POSE }, { transform: OPEN_POSE }], timing),
      scrimEl.animate([{ opacity: 0 }, { opacity: 1 }], timing),
    ];
    flight.onfinish = finishOpen;
  }, [dialogRef, onBusyChange, volume]);

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const focusables = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="book-detail"
      aria-labelledby={volume ? 'book-detail-title' : undefined}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="book-detail-scrim" ref={scrim} onClick={close} aria-hidden="true" />
      {volume && (
        <div
          className="book-detail-frame"
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <button
            ref={closeButton}
            type="button"
            className="book-detail-close"
            aria-label="إغلاق تفاصيل الكتاب"
            onClick={close}
          >
            <Icon name="close" />
          </button>
          <div
            className="book-detail-layout"
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <div
              className="book-detail-stage"
              ref={stage}
              style={{ '--volume-thickness': volume.book.thickness } as CSSProperties}
            >
              <div className="book-detail-volume" ref={volumeWrap}>
                <Volume book={volume.book} />
              </div>
              <div className="book-detail-ground-shadow" aria-hidden="true" />
            </div>
            <div className="book-detail-copy">
              <p className="book-detail-eyebrow book-detail-reveal" style={{ '--detail-index': 0 } as CSSProperties}>
                {volume.book.category}
              </p>
              <h2 id="book-detail-title" className="book-detail-reveal" style={{ '--detail-index': 1 } as CSSProperties}>
                {volume.book.title}
              </h2>
              <dl className="book-detail-author book-detail-reveal" style={{ '--detail-index': 2 } as CSSProperties}>
                <dt>{volume.book.contribution}</dt>
                <dd>محمد علي الصابوني</dd>
              </dl>
              <p className="book-detail-status book-detail-reveal" style={{ '--detail-index': 3 } as CSSProperties}>
                لا تتوفر هنا نسخة رقمية للقراءة أو التنزيل حالياً؛ تجد تفاصيل الكتاب ورابط اقتنائه في صفحته.
              </p>
              <p className="book-detail-note book-detail-reveal" style={{ '--detail-index': 4 } as CSSProperties}>
                {volume.book.description}
              </p>
              <div className="book-detail-actions book-detail-reveal" style={{ '--detail-index': 5 } as CSSProperties}>
                <Link className="book-detail-page-link" href={`/books/${volume.book.slug}`}>
                  صفحة الكتاب واقتناؤه <Icon name="left" />
                </Link>
                <button type="button" className="book-detail-back" onClick={close}>
                  <Icon name="right" /> العودة إلى الرف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
