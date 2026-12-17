/**
 * Books the Sheikh's office publishes free to read on the site. Each edition is the printed book
 * itself, page by page as scanned (same type, same marks), with an OCR text layer for search.
 * Files are built by scripts/build-reader.py into public/reader/<slug>/<volume>/.
 */
export type Edition = {
  slug: string;
  volume: number;
  /** Label shown when a book has more than one volume. */
  volumeLabel: string;
  /** Scan pages before the book's printed page 1 (the cover). Readers and citations use printed numbers. */
  offset: number;
};

export const editions: Edition[] = [
  { slug: 'safwat-al-tafasir', volume: 1, volumeLabel: 'المجلد الأول', offset: 1 },
];

export type Manifest = { pages: number; aspect: number; blank: number[] };

export function editionsOf(slug: string) {
  return editions.filter((e) => e.slug === slug);
}

export function editionBase(e: Edition) {
  return `/reader/${e.slug}/${e.volume}`;
}

/** The printed page number of a scan page, or null for the pages before printed page 1. */
export function printedPage(e: Edition, scan: number) {
  const n = scan - e.offset;
  return n >= 1 ? n : null;
}

export const pageName = (n: number) => String(n).padStart(4, '0');

/**
 * Search folds the spellings a scan and a reader disagree on: short vowels and tatweel,
 * the forms of alif, alif maqsura and ya, ta marbuta and ha, hamza seats.
 */
export function fold(text: string) {
  return text
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export type Hit = { page: number; word: number; length: number; snippet: [string, string, string] };

/** Finds every place the query's words appear in sequence. `pages` holds each page's words. */
export function searchPages(pages: string[][], folded: string[][], query: string, limit = 400): Hit[] {
  const terms = query.split(/\s+/).map(fold).filter(Boolean);
  if (!terms.length) return [];
  const hits: Hit[] = [];
  for (let p = 0; p < folded.length && hits.length < limit; p++) {
    const words = folded[p];
    for (let i = 0; i + terms.length <= words.length; i++) {
      if (!terms.every((t, k) => words[i + k].includes(t))) continue;
      const raw = pages[p];
      hits.push({
        page: p + 1,
        word: i,
        length: terms.length,
        snippet: [raw.slice(Math.max(0, i - 7), i).join(' '), raw.slice(i, i + terms.length).join(' '), raw.slice(i + terms.length, i + terms.length + 7).join(' ')],
      });
      if (hits.length >= limit) break;
      i += terms.length - 1;
    }
  }
  return hits;
}
