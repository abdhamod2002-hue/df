import { useEffect, useRef, useState } from 'react';
import { heroNews } from '../lib/hero-news';

const ROTATE_MS = 5000;
const SWAP_MS = 520;

/**
 * Quiet latest-news strip: a label, a hairline, and one headline that glides up
 * and is replaced by the next. Hover or keyboard focus holds the current headline.
 */
export function NewsTicker() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const clear = useRef<number | undefined>(undefined);
  const item = heroNews[index] ?? heroNews[0];

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (paused || reduced || heroNews.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => {
        setLeaving(current);
        window.clearTimeout(clear.current);
        clear.current = window.setTimeout(() => setLeaving(null), SWAP_MS);
        return (current + 1) % heroNews.length;
      });
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);

  useEffect(() => () => window.clearTimeout(clear.current), []);

  const old = leaving !== null ? heroNews[leaving] : null;

  return (
    <div
      className="ticker entrance-settle"
      role="region"
      aria-label="آخر الأخبار"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <span className="ticker-label"><span className="ticker-dot" aria-hidden="true" />آخر الأخبار</span>
      <span className="ticker-viewport" aria-live="off">
        {old && (
          <span key={`out-${leaving}`} className="ticker-story is-leaving" aria-hidden="true">
            <span className="ticker-title">{old.title}</span>
            {old.date && <span className="ticker-date">{old.date}</span>}
          </span>
        )}
        <a key={`in-${index}`} className={`ticker-story${old ? ' is-entering' : ''}`} href={item.href}>
          <span className="ticker-title">{item.title}</span>
          {item.date && <span className="ticker-date">{item.date}</span>}
        </a>
      </span>
    </div>
  );
}
