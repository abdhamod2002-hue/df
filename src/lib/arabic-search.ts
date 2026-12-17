/**
 * Isolated Arabic text normalizer & typo-tolerant matching utility.
 * Kept self-contained so a backend search endpoint can replace client-side matching later.
 */

const TASHKEEL_AND_TATWEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/gu;
const ALEF_VARIANTS = /[أإآٱ]/gu;
const NON_WORD = /[^\p{L}\p{N}]+/gu;
const ARABIC_PREFIX = /^(?:[وف]?[بك]?ال|[وف]?لل)(?=.{3})/u;

export const MAX_ARCHIVE_QUERY_LENGTH = 160;

export function limitArchiveQuery(text: string): string {
  return text.slice(0, MAX_ARCHIVE_QUERY_LENGTH).replace(/[\uD800-\uDBFF]$/u, '');
}

export function normalizeArabic(text: string): string {
  return text
    .normalize('NFC')
    .replace(TASHKEEL_AND_TATWEEL, '')
    .replace(ALEF_VARIANTS, 'ا')
    .replace(/ة/gu, 'ه')
    .replace(/ى/gu, 'ي')
    .replace(/ؤ/gu, 'و')
    .replace(/ئ/gu, 'ي')
    .replace(/ء/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeArabic(text: string): string[] {
  const clean = normalizeArabic(text).replace(NON_WORD, ' ').trim();
  return clean ? clean.split(/\s+/) : [];
}

export function stripArabicPrefix(word: string): string {
  return word.replace(ARABIC_PREFIX, '');
}

/**
 * Bounded Levenshtein distance (returns maxDist + 1 early if exceeded)
 * for lightweight single-character Arabic typo tolerance.
 */
export function editDistanceWithin(a: string, b: string, maxDist = 1): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const lenA = a.length;
  const lenB = b.length;
  let prev = Array.from({ length: lenB + 1 }, (_, i) => i);
  let curr = new Array<number>(lenB + 1);

  for (let i = 1; i <= lenA; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
    [prev, curr] = [curr, prev];
  }
  return prev[lenB];
}

export type HighlightSegment = {
  text: string;
  match: boolean;
};

/**
 * Maps normalized query tokens back onto character offsets in the original Arabic string
 * so matches highlight cleanly without stripping tashkeel or distorting Arabic ligatures.
 */
export function getArabicHighlightSegments(original: string, query: string): HighlightSegment[] {
  const rawTokens = tokenizeArabic(query).filter((token) => token.length >= 2);
  if (!rawTokens.length || !original) return [{ text: original, match: false }];

  const queryForms = new Set<string>();
  for (const token of rawTokens) {
    queryForms.add(token);
    const stripped = stripArabicPrefix(token);
    if (stripped.length >= 2) queryForms.add(stripped);
  }

  // Build normalized string alongside a map from each normalized char index -> original char index
  const chars = Array.from(original);
  const normChars: string[] = [];
  const origIndexMap: number[] = [];

  for (let i = 0; i < chars.length; i++) {
    const piece = normalizeArabic(chars[i]);
    if (!piece) continue;
    for (const nc of Array.from(piece)) {
      normChars.push(nc);
      origIndexMap.push(i);
    }
  }

  const normalizedOriginal = normChars.join('');
  const marked = new Array<boolean>(chars.length).fill(false);

  for (const form of queryForms) {
    let start = 0;
    while (start < normalizedOriginal.length) {
      const found = normalizedOriginal.indexOf(form, start);
      if (found === -1) break;
      const origStart = origIndexMap[found];
      const origEnd = origIndexMap[found + form.length - 1];
      for (let k = origStart; k <= origEnd; k++) {
        marked[k] = true;
      }
      start = found + form.length;
    }
  }

  const segments: HighlightSegment[] = [];
  let buffer = '';
  let currentMatch = marked[0] ?? false;

  for (let i = 0; i < chars.length; i++) {
    if (marked[i] !== currentMatch) {
      if (buffer) segments.push({ text: buffer, match: currentMatch });
      buffer = chars[i];
      currentMatch = marked[i];
    } else {
      buffer += chars[i];
    }
  }
  if (buffer) segments.push({ text: buffer, match: currentMatch });

  return segments.length ? segments : [{ text: original, match: false }];
}
