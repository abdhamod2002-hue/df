import type { ReactNode } from 'react';

/**
 * Pages cross-fade through the View Transitions API (see lib/shell.tsx).
 * Browsers without it get a short fade-in of the new page instead; nothing
 * waits for an exit, so the scroll position never jumps under a leaving page.
 */
export function PageTransition({ routeKey, children }: { routeKey: string; children: ReactNode }) {
  return (
    <div key={routeKey} className="page-frame">
      {children}
    </div>
  );
}
