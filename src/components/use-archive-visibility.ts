import { useEffect, useRef, useState, type RefObject } from 'react';

export function useArchiveVisibility(target: RefObject<HTMLElement | null>) {
  const [outside, setOutside] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setOutside(entry.intersectionRatio < .25), {
      rootMargin: '-78px 0px 0px',
      threshold: [.25],
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);
  return outside;
}
