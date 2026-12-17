export function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function linearProgress(value: number, start: number, end: number) {
  if (end === start) return value >= end ? 1 : 0;
  return clamp01((value - start) / (end - start));
}

export function scrollProgress(value: number, start: number, end: number) {
  const fraction = linearProgress(value, start, end);
  return fraction * fraction * (3 - 2 * fraction);
}

export function easeOutExpo(t: number) {
  const clamped = clamp01(t);
  return clamped === 1 ? 1 : 1 - 2 ** (-10 * clamped);
}

export type SectionBounds = Pick<DOMRectReadOnly, 'top' | 'bottom' | 'height'>;

export function setScrollProperty(element: HTMLElement | null, property: string, value: string) {
  if (element && element.style.getPropertyValue(property) !== value) element.style.setProperty(property, value);
}
