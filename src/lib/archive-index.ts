import { editDistanceWithin, normalizeArabic, stripArabicPrefix } from './arabic-search';
import { catalogue } from './books';
import { fatwaEntries } from './fatwas';
import { audioLibrary } from './media-library';
import { getVideos } from './videos';

/**
 * One ranked index over the whole archive for «اكتشف». Every document is scored by where the
 * query lands (whole title, start of the title, start of a word, inside the text), then the
 * results are grouped by kind so a visitor sees the best book, the best fatwa and the best
 * recording at once, instead of scrolling past one long list to reach another kind.
 */

export type ArchiveKind = 'section' | 'book' | 'fatwa' | 'audio' | 'video';

export type ArchiveHit = {
  kind: ArchiveKind;
  id: string;
  title: string;
  meta: string;
  href: string;
  score: number;
};

export type ArchiveGroup = {
  kind: ArchiveKind;
  label: string;
  total: number;
  hits: ArchiveHit[];
  /** The kind's own page, already filtered by the query. */
  allHref: string;
};

export const kindLabels: Record<ArchiveKind, { one: string; many: string }> = {
  section: { one: 'قسم', many: 'الأقسام' },
  book: { one: 'كتاب', many: 'الكتب' },
  fatwa: { one: 'فتوى', many: 'الفتاوى' },
  audio: { one: 'تسجيل صوتي', many: 'الصوتيات' },
  video: { one: 'مقطع مرئي', many: 'المرئيات' },
};

type Doc = Omit<ArchiveHit, 'score'> & {
  normTitle: string;
  titleWords: string[];
  normText: string;
  /** The item's own category (the meta before « · »): a match here is nearly as good as the title. */
  categoryWords: string[];
  /** Small, fixed preference for the archive's best-known items (0–6). */
  weight: number;
};

const words = (text: string) => text.split(/\s+/).filter(Boolean);

function doc(kind: ArchiveKind, id: string, title: string, meta: string, href: string, text: string, weight = 0): Doc {
  const normTitle = normalizeArabic(title);
  return { kind, id, title, meta, href, weight, normTitle, titleWords: words(normTitle), normText: normalizeArabic(`${meta} ${text}`),
    categoryWords: words(normalizeArabic(meta.split(' · ')[0] ?? '')) };
}

const docs: Doc[] = [
  doc('section', 'about', 'عن الشيخ', 'السيرة والمسيرة العلمية', '/about', 'السيرة حياة الشيخ حلب الأزهر مكة'),
  doc('section', 'books', 'المكتبة العلمية', 'مؤلفات الشيخ وتحقيقاته', '/books', 'الكتب المؤلفات التفسير علوم القرآن الحديث الفقه'),
  doc('section', 'fatwas', 'الفتاوى والأجوبة', 'مسائل شرعية موثّقة من مؤلفات الشيخ', '/fatwas', 'فتوى فتاوى أسئلة أحكام'),
  doc('section', 'audio', 'المكتبة الصوتية', 'كتب صوتية ومجالس مسجّلة', '/audio', 'صوت صوتيات استماع كتاب صوتي'),
  doc('section', 'videos', 'المكتبة المرئية', 'دروس وخطب مصوّرة', '/videos', 'فيديو مرئيات دروس خطب'),
  doc('section', 'activities', 'الأنشطة', 'الرحلات والوقف', '/activities', 'رحلات وقف'),
  doc('section', 'contact', 'تواصل معنا', 'راسل إدارة الأرشيف', '/contact', 'تواصل مراسلة سؤال'),
  ...catalogue.map((book) => doc('book', book.slug, book.title, book.category, `/books/${book.slug}`,
    `${book.note ?? ''} ${book.description ?? ''}`, Math.max(0, 6 - Math.floor((book.rank ?? 12) / 2)))),
  ...fatwaEntries.map((entry) => doc('fatwa', entry.id, entry.title, `${entry.topic} · ${entry.source.book}`, `/fatwas/${entry.id}`,
    `${entry.keywords} ${entry.preview}`)),
  ...audioLibrary.map((entry) => doc('audio', entry.id, entry.title, `${entry.category} · ${entry.credit}`,
    `/audio?q=${encodeURIComponent(entry.title.split(': ')[1] ?? entry.title)}`, `${entry.description} ${entry.series ?? ''}`)),
  ...getVideos().map((video) => doc('video', video.id, video.title, [video.category, video.series].filter(Boolean).join(' · '),
    `/videos?q=${encodeURIComponent(video.title)}`, video.description ?? '')),
];

function scoreToken(token: string, d: Doc): number {
  const bare = stripArabicPrefix(token);
  if (d.titleWords.some((w) => w === token || stripArabicPrefix(w) === bare)) return 30;
  if (d.titleWords.some((w) => w.startsWith(token) || stripArabicPrefix(w).startsWith(bare))) return 22;
  if (token.length >= 3 && d.categoryWords.some((w) => w === token || stripArabicPrefix(w) === bare)) return 24;
  // A single letter only ever counts at the start of a word; inside words it matches everything.
  if (token.length >= 2 && d.normTitle.includes(token)) return 12;
  if (token.length >= 3 && d.normText.includes(token)) return 6;
  if (token.length >= 4 && d.titleWords.some((w) => editDistanceWithin(w, token, 1) <= 1)) return 8;
  return 0;
}

function scoreDoc(query: string, tokens: string[], d: Doc): number {
  let score = 0;
  if (d.normTitle === query) score += 120;
  else if (d.normTitle.startsWith(query)) score += 70;
  else if (query.length >= 3 && d.normTitle.includes(query)) score += 40;

  let matched = 0;
  for (const token of tokens) {
    const s = scoreToken(token, d);
    if (s) { matched += 1; score += s; }
  }
  if (!matched && score === 0) return 0;
  // Every word found is worth far more than some words found.
  if (tokens.length > 1) score *= matched === tokens.length ? 1.25 : 0.45;
  return score + d.weight;
}

const allHref: Record<ArchiveKind, (q: string) => string> = {
  section: () => '/',
  book: (q) => `/books?q=${encodeURIComponent(q)}`,
  fatwa: (q) => `/fatwas?q=${encodeURIComponent(q)}`,
  audio: (q) => `/audio?q=${encodeURIComponent(q)}`,
  video: (q) => `/videos?q=${encodeURIComponent(q)}`,
};

export type ArchiveResults = { top: ArchiveHit | null; groups: ArchiveGroup[]; total: number };

/**
 * Ranked, grouped results. `perGroup` hits per kind (more when only one kind matches); the single
 * clearly-best match is lifted out as `top`.
 */
export function searchArchive(rawQuery: string, perGroup = 3): ArchiveResults {
  const query = normalizeArabic(rawQuery.trim());
  if (!query) return { top: null, groups: [], total: 0 };
  const tokens = words(query);

  const scored = docs
    .map((d) => ({ d, score: scoreDoc(query, tokens, d) }))
    .filter(({ score }) => score >= (query.length === 1 ? 22 : 6))
    .sort((a, b) => b.score - a.score);
  // Faint matches (a word found only in a source's name, say) never ride along with strong ones.
  const floor = (scored[0]?.score ?? 0) * 0.3;
  const hits: ArchiveHit[] = scored
    .filter(({ score }) => score >= floor)
    .map(({ d, score }) => ({ kind: d.kind, id: d.id, title: d.title, meta: d.meta, href: d.href, score }));

  // A clear winner (well ahead of the next) is shown on its own, above the groups.
  const top = hits[0] && hits[0].score >= 60 && (!hits[1] || hits[0].score >= hits[1].score * 1.15) ? hits[0] : null;
  const rest = top ? hits.slice(1) : hits;

  const byKind = new Map<ArchiveKind, ArchiveHit[]>();
  for (const hit of rest) byKind.set(hit.kind, [...(byKind.get(hit.kind) ?? []), hit]);
  const single = byKind.size === 1;
  const groups = [...byKind.entries()]
    .sort((a, b) => b[1][0].score - a[1][0].score)
    .map(([kind, list]) => ({
      kind,
      label: kindLabels[kind].many,
      total: list.length + (top?.kind === kind ? 1 : 0),
      hits: list.slice(0, single ? perGroup * 2 : perGroup),
      allHref: allHref[kind](rawQuery.trim()),
    }));

  return { top, groups, total: hits.length };
}
