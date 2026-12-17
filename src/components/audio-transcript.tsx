import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioPlayer } from '../lib/audio-player';
import { transcriptFor } from '../lib/transcripts';
import { Icon } from './icon';

/*
 * Read-along transcript. The spoken word is highlighted from the live playhead (requestAnimationFrame,
 * not the ~4 Hz timeupdate), by toggling attributes on the existing spans rather than re-rendering.
 * The current line stays centred while following; scrolling by hand pauses following until resumed.
 */

function lastAtOrBefore(starts: number[], t: number) {
  let lo = 0, hi = starts.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= t) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

export function AudioTranscript({ player }: { player: AudioPlayer }) {
  const lines = useMemo(() => transcriptFor(player.current), [player.current]);
  const flat = useMemo(() => lines.flatMap((line, l) => line.words.map((w) => ({ ...w, line: l }))), [lines]);
  const starts = useMemo(() => flat.map((w) => w.start), [flat]);
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLElement[]>([]);
  const rows = useRef<HTMLElement[]>([]);
  const marker = useRef<HTMLSpanElement>(null);
  const now = useRef({ word: -1, line: -1 });
  const [follow, setFollow] = useState(true);
  const followRef = useRef(follow);
  followRef.current = follow;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    words.current = Array.from(el.querySelectorAll<HTMLElement>('[data-w]'));
    rows.current = Array.from(el.querySelectorAll<HTMLElement>('[data-l]'));
    now.current = { word: -1, line: -1 };
    if (marker.current) marker.current.style.opacity = '0';
  }, [flat]);

  // The gold line glides to the spoken word: one element, transform and width only.
  function place(word: HTMLElement | undefined) {
    const bar = marker.current;
    if (!bar) return;
    if (!word) { bar.style.opacity = '0'; return; }
    bar.style.opacity = '1';
    bar.style.width = `${word.offsetWidth}px`;
    bar.style.transform = `translate(${word.offsetLeft}px, ${word.offsetTop + word.offsetHeight - 6}px)`;
  }

  function centre(line: HTMLElement, smooth: boolean) {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: line.offsetTop - el.clientHeight / 2 + line.offsetHeight / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  function paint(t: number, smooth = true) {
    const i = lastAtOrBefore(starts, t);
    const prev = now.current.word;
    if (i === prev) return;
    // Words already spoken read at full strength; the rest wait, dimmed.
    if (i > prev) for (let k = Math.max(prev, 0); k <= i; k++) words.current[k]?.setAttribute('data-said', '');
    else for (let k = i + 1; k <= prev; k++) words.current[k]?.removeAttribute('data-said');
    words.current[prev]?.removeAttribute('data-now');
    const line = i >= 0 ? flat[i].line : -1;
    const speaking = i >= 0 && t <= flat[i].end + 0.6;
    if (speaking) words.current[i]?.setAttribute('data-now', '');
    place(speaking ? words.current[i] : undefined);
    if (line !== now.current.line) {
      rows.current[now.current.line]?.removeAttribute('data-active');
      const row = rows.current[line];
      if (row) {
        row.setAttribute('data-active', '');
        if (followRef.current) centre(row, smooth);
      }
    }
    now.current = { word: i, line };
  }

  // While playing, follow the live playhead every frame.
  useEffect(() => {
    if (!player.playing || !flat.length) return;
    let frame = 0;
    const tick = () => { paint(player.time()); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [player.playing, flat]); // eslint-disable-line react-hooks/exhaustive-deps

  // Paused: reflect seeks and the saved position.
  useEffect(() => {
    if (flat.length && !player.playing) paint(player.position, false);
  }, [player.position, player.playing, flat]); // eslint-disable-line react-hooks/exhaustive-deps

  function resume() {
    setFollow(true);
    const row = rows.current[now.current.line];
    if (row) centre(row, true);
  }

  if (!lines.length) {
    return <div className="tr"><p className="tr-note" role="status">لم يتوفّر تفريغ هذا التسجيل بعد.</p></div>;
  }
  return (
    <div className="tr">
      <div className="tr-head">
        <button type="button" className="tr-follow" data-on={follow || undefined} onClick={() => (follow ? setFollow(false) : resume())} aria-pressed={follow}>
          {follow ? 'يتابع القراءة' : 'العودة إلى موضع القراءة'}
          {!follow && <Icon name="down" />}
        </button>
      </div>
      <div className="tr-box" ref={box} tabIndex={0} data-lenis-prevent aria-label={`نص ${player.current.title}`}
        onWheel={() => setFollow(false)} onTouchMove={() => setFollow(false)}
        onKeyDown={(e) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) setFollow(false); }}>
        <span className="tr-marker" ref={marker} aria-hidden="true" />
        {(() => {
          let k = 0;
          return lines.map((line, l) => (
            <p key={l} className="tr-line" data-l={l}>
              {line.words.map((w) => {
                const at = w.start;
                const idx = k++;
                return (
                  <Fragment key={idx}>
                    <span data-w={idx} className="tr-word" onClick={() => { setFollow(true); player.seek(at); }}>{w.text}</span>{' '}
                  </Fragment>
                );
              })}
            </p>
          ));
        })()}
      </div>
    </div>
  );
}
