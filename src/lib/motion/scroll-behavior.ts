/** One decision for every programmatic scroll: smooth, unless the visitor asked for less motion. */
export function scrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined') return 'auto';
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/**
 * Bring a result list into view after a search and hand keyboard focus to it, so the next Tab
 * continues from the results rather than from the search box. The element keeps its own
 * scroll-margin-top, so it lands below the floating header.
 */
export function revealResults(target: HTMLElement | null) {
  if (!target) return;
  target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}
