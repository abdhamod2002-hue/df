import { useImperativeHandle, type Ref } from 'react';

export type FatwaQuranFrame = { draw(opening: number, turning: number): void };

/**
 * Refined, culturally respectful geometric line emblem representing the Mushaf / scholarly book.
 * Matches the site's 1.5px stroke icon family using palette tokens only — no WebGL distortion,
 * no misspelled text, and a calm single-axis cover hinge transform when opened.
 */
export function FatwaQuran({
  ref,
  open = false,
  size = 'sm',
  className = '',
}: {
  ref?: Ref<FatwaQuranFrame>;
  open?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  useImperativeHandle(ref, () => ({
    // Kept for backwards compatibility with any caller driving the legacy frame handle.
    draw() {},
  }), []);

  return (
    <span
      className={`fatwa-book-mark fatwa-book-mark--${size} ${className}`.trim()}
      data-open={open ? 'true' : 'false'}
      aria-hidden="true"
    >
      <span className="fatwa-book-back">
        <svg viewBox="0 0 40 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="32" height="40" rx="3.5" className="fatwa-book-board" />
          <path d="M10 10.5h18M10 17h18M10 23.5h14M10 30h16" className="fatwa-book-lines" />
          <line x1="31" y1="5" x2="31" y2="43" className="fatwa-book-spine" />
        </svg>
      </span>
      <span className="fatwa-book-cover">
        <svg viewBox="0 0 40 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="32" height="40" rx="3.5" className="fatwa-book-front" />
          <rect x="8.5" y="8.5" width="23" height="31" rx="1.5" className="fatwa-book-frame" />
          <line x1="31" y1="5" x2="31" y2="43" className="fatwa-book-spine" />
          {/* Eight-point geometric star medallion (no text) */}
          <rect x="15.5" y="19.5" width="9" height="9" rx="0.6" className="fatwa-book-star" />
          <rect x="15.5" y="19.5" width="9" height="9" rx="0.6" transform="rotate(45 20 24)" className="fatwa-book-star" />
          <circle cx="20" cy="24" r="1.4" fill="currentColor" stroke="none" className="fatwa-book-star" />
        </svg>
      </span>
    </span>
  );
}
