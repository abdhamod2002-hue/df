/**
 * A long loop (microinteractions): the fatwa list remembers what this reader has already opened,
 * so returning readers see at a glance what is new to them. Stored only in this browser.
 */
const KEY = 'sabouni:read-fatwas';

export function readFatwaIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function markFatwaRead(id: string) {
  try {
    const ids = readFatwaIds();
    if (ids.has(id)) return;
    ids.add(id);
    window.localStorage.setItem(KEY, JSON.stringify([...ids].slice(-200)));
  } catch {
    /* storage may be blocked; the list simply stays unmarked */
  }
}
