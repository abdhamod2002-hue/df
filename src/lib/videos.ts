import { editDistanceWithin, normalizeArabic, stripArabicPrefix, tokenizeArabic } from './arabic-search';
import { getYoutubeThumbUrl } from './video-config';

export type VideoCategory = 'تفسير' | 'دروس' | 'فقه' | 'خطب';

export type VideoItem = {
  id: string;
  title: string;
  description?: string;
  thumbnail: string;
  durationSec?: number;
  publishedAt?: string;
  category?: VideoCategory;
  series?: string;
  featured?: boolean;
  isDemo?: boolean;
};

export type VideoShelfData = {
  id: string;
  title: string;
  subtitle?: string;
  items: VideoItem[];
};

// ============================================================================
// Verified real videos from Sheikh Muhammad Ali al-Sabouni's official YouTube
// channel: https://www.youtube.com/@Eilo0o (UCaua8za4A8AULUZ6FEy1pVQ)
// ============================================================================
const CHANNEL_VIDEOS: VideoItem[] = [
  {
    id: 'K-3xvMcTuuI',
    title: 'المحرّمات من الزواج ونكاح المتعة — سورة النساء الآية ٢٤',
    description:
      'شرح تفصيلي لفضيلة الشيخ محمد علي الصابوني رحمه الله للآية الرابعة والعشرين من سورة النساء، وبيان أحكام المحرّمات من الزواج وبطلان نكاح المتعة في الشريعة الإسلامية.',
    thumbnail: getYoutubeThumbUrl('K-3xvMcTuuI'),
    publishedAt: '2022-11-03',
    category: 'فقه',
    series: 'تفسير آيات الأحكام',
    featured: true,
    isDemo: false,
  },
  {
    id: '5SzCwNGEYvk',
    title: 'فرحة المؤمن بالقرآن والإيمان — أفراح وانشراح (الحلقة الأولى)',
    description:
      'مجلس إيماني وتفسيري من سلسلة «أفراح وانشراح» يتناول بهجة المؤمن بكتاب الله، وسكينة القلب بالإيمان الصادق، وأثر التلاوة والتدبّر في حياة المسلم.',
    thumbnail: getYoutubeThumbUrl('5SzCwNGEYvk'),
    publishedAt: '2022-05-02',
    category: 'تفسير',
    series: 'أفراح وانشراح',
    isDemo: false,
  },
  {
    id: '2lBS3Qn04XQ',
    title: 'مجادلة الإنسان الكافر وإثبات البعث بعد الموت — غذاء الوجدان',
    description:
      'درس علمي من سلسلة «غذاء الوجدان» يستعرض الحجج القرآنية البليغة في إثبات البعث والنشور والرد على منكري الحياة الآخرة بأسلوب علمي ميسّر.',
    thumbnail: getYoutubeThumbUrl('2lBS3Qn04XQ'),
    publishedAt: '2022-04-18',
    category: 'تفسير',
    series: 'غذاء الوجدان',
    isDemo: false,
  },
  {
    id: 'Mna0mKJlRzE',
    title: 'كلمة الشيخ محمد علي الصابوني في المجالس العلمية والدعوية',
    description:
      'تسجيل أرشيفي مؤثّر من قناة الشيخ الرسمية يجمع بين التوجيه العلمي والموعظة الصادقة وحمل همّ الأمة على هدي الكتاب والسنة.',
    thumbnail: getYoutubeThumbUrl('Mna0mKJlRzE'),
    publishedAt: '2022-05-06',
    category: 'خطب',
    series: 'كلمات ومواقف',
    isDemo: false,
  },
  {
    id: 'wElM_iIP_oI',
    title: 'الوفاء بالكيل والوزن وخطورة سلب أموال الناس',
    description:
      'بيان قرآني واضح لحرمة التطفيف وأكل أموال الناس بالباطل، ووجوب الأمانة والعدل في المعاملات التجارية واليومية.',
    thumbnail: getYoutubeThumbUrl('wElM_iIP_oI'),
    publishedAt: '2022-05-05',
    category: 'فقه',
    series: 'لطائف التفسير',
    isDemo: false,
  },
  {
    id: '2Q6ek4Ar-Hg',
    title: 'الوفاء بالعهد وخطورة نقضه في ميزان الإسلام',
    description:
      'وقفة علمية وتربوية حول فريضة الوفاء بالعهود والمواثيق، وبيان عاقبة الغدر ونقض العهد في القرآن الكريم والسنة النبوية.',
    thumbnail: getYoutubeThumbUrl('2Q6ek4Ar-Hg'),
    publishedAt: '2022-05-04',
    category: 'دروس',
    series: 'لطائف التفسير',
    isDemo: false,
  },
  {
    id: 'VfVCMKt3UAg',
    title: 'لماذا فُرِضَ قيام الليل على رسول الله ﷺ؟',
    description:
      'لطيفة تفسيرية للشيخ محمد علي الصابوني في الحكمة الإلهية من فرض قيام الليل وتلاوة القرآن في جوف الليل للتهيئة لحمل القول الثقيل.',
    thumbnail: getYoutubeThumbUrl('VfVCMKt3UAg'),
    publishedAt: '2022-04-30',
    category: 'تفسير',
    series: 'لطائف التفسير',
    isDemo: false,
  },
  {
    id: 'hGu4WoBOcJg',
    title: 'من بيان فضل الله على الناس بإنزال القرآن الكريم',
    description:
      'تأملات في نعمة الوحي وإنزال القرآن هدىً ورحمةً للعالمين، وواجب الأمة تجاه كتاب الله تلاوةً وتدبّراً وعملاً.',
    thumbnail: getYoutubeThumbUrl('hGu4WoBOcJg'),
    publishedAt: '2022-04-30',
    category: 'تفسير',
    series: 'لطائف التفسير',
    isDemo: false,
  },
  {
    id: 'E0VfxFvMfi4',
    title: 'قبول التوبة وسعة رحمة الله بالإنسان',
    description:
      'موعظة إيمانية تفتح باب الرجاء وتبيّن سعة مغفرة الله تعالى للتائبين الصادقين، وأثر التوبة النصوح في تزكية النفس.',
    thumbnail: getYoutubeThumbUrl('E0VfxFvMfi4'),
    publishedAt: '2022-04-30',
    category: 'خطب',
    series: 'مواعظ إيمانية',
    isDemo: false,
  },
  {
    id: 'tc6nwNNhorc',
    title: 'دعوة ورسالة الإسلام للعالمين',
    description:
      'كلمة موجزة جامعة في عالمية الرسالة الإسلامية، وخصائصها في الرحمة والعدل والهداية وصلاح البشرية في كل زمان ومكان.',
    thumbnail: getYoutubeThumbUrl('tc6nwNNhorc'),
    publishedAt: '2022-04-30',
    category: 'دروس',
    series: 'مواعظ إيمانية',
    isDemo: false,
  },
  {
    id: '3NbiyB-AehY',
    title: 'الرد العلمي على اتهام الرسول ﷺ بكتابة القرآن',
    description:
      'دحض منطقي وتاريخي لشبهات الطاعنين في مصدر الوحي، وإثبات إعجاز القرآن الكريم وأمّية النبي صلى الله عليه وسلم.',
    thumbnail: getYoutubeThumbUrl('3NbiyB-AehY'),
    publishedAt: '2022-04-30',
    category: 'دروس',
    series: 'ردود وشبهات',
    isDemo: false,
  },
  {
    id: 'XZkaBn6eOzE',
    title: 'سرّ من أسرار خلق الله للإنسان — غذاء الوجدان',
    description:
      'مقتطف من الحلقة الخامسة عشرة من سلسلة «غذاء الوجدان» يتأمل في بديع صنع الله وتكريم الإنسان بالعقل والبيان.',
    thumbnail: getYoutubeThumbUrl('XZkaBn6eOzE'),
    publishedAt: '2022-04-18',
    category: 'تفسير',
    series: 'غذاء الوجدان',
    isDemo: false,
  },
  {
    id: 'aBbDAgcg2ng',
    title: 'هل يكفي الإيمان وحده دون العمل الصالح؟',
    description:
      'توضيح عقائدي وتربوي للعلاقة الوثيقة بين الإيمان القلبي والعمل الصالح كما قرّرها القرآن الكريم في مواضع عديدة.',
    thumbnail: getYoutubeThumbUrl('aBbDAgcg2ng'),
    publishedAt: '2022-04-18',
    category: 'فقه',
    series: 'لطائف التفسير',
    isDemo: false,
  },
];

export const videoCategories: readonly VideoCategory[] = ['تفسير', 'دروس', 'فقه', 'خطب'];

export const videoSearchExamples = [
  'سورة النساء',
  'فرحة المؤمن',
  'قيام الليل',
  'التوبة',
  'غذاء الوجدان',
] as const;

const videoFiller = new Set(
  tokenizeArabic('في عن من على إلى أن هو هي هذا التي فيديو فيديوهات مقطع مقاطع درس عن الشيخ الصابوني'),
);

function indexedVideoTerms(text: string): string[] {
  const set = new Set<string>();
  for (const token of tokenizeArabic(text)) {
    set.add(token);
    set.add(stripArabicPrefix(token));
  }
  return [...set];
}

function buildSearchIndex(list: readonly VideoItem[]) {
  return list.map((item) => ({
    item,
    normTitle: normalizeArabic(item.title),
    normSeries: normalizeArabic(item.series ?? ''),
    normCategory: normalizeArabic(item.category ?? ''),
    titleTerms: indexedVideoTerms(item.title),
    metaTerms: indexedVideoTerms([item.category ?? '', item.series ?? ''].join(' ')),
    descTerms: indexedVideoTerms(item.description ?? ''),
  }));
}

const defaultSearchIndex = buildSearchIndex(CHANNEL_VIDEOS);

function scorePool(term: string, pool: string[]): number {
  for (const candidate of pool) {
    if (candidate === term) return 1;
    if (term.length >= 2 && candidate.startsWith(term)) return 0.85;
    if (term.length >= 3 && (candidate.includes(term) || term.includes(candidate))) return 0.72;
    if (term.length >= 4 && candidate.length >= 4 && editDistanceWithin(term, candidate, 1) <= 1) return 0.65;
  }
  return 0;
}

export function getVideos(category?: VideoCategory | null, source: readonly VideoItem[] = CHANNEL_VIDEOS): VideoItem[] {
  if (!category) return [...source];
  return source.filter((item) => item.category === category);
}

export function getLatestVideos(
  limit = 6,
  category?: VideoCategory | null,
  source: readonly VideoItem[] = CHANNEL_VIDEOS,
): VideoItem[] {
  return [...getVideos(category, source)]
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, limit);
}

export function getFeaturedVideo(category?: VideoCategory | null): VideoItem | null {
  const list = getVideos(category);
  if (!list.length) return null;
  return list.find((item) => item.featured) ?? list[0];
}

export function searchVideos(
  query: string,
  category?: VideoCategory | null,
  source?: readonly VideoItem[],
): VideoItem[] {
  const trimmed = query.trim();
  if (!trimmed) return getVideos(category, source ?? CHANNEL_VIDEOS);

  const normQuery = normalizeArabic(trimmed);
  const rawTokens = tokenizeArabic(trimmed);
  const meaningful = rawTokens.filter((token) => !videoFiller.has(token));
  const activeTokens = (meaningful.length ? meaningful : rawTokens)
    .map(stripArabicPrefix)
    .filter((token) => token.length >= 2);
  if (!activeTokens.length) return [];

  const uniqueTerms = [...new Set(activeTokens)];
  const index = source ? buildSearchIndex(source) : defaultSearchIndex;

  const scored = index
    .filter(({ item }) => !category || item.category === category)
    .map(({ item, normTitle, normSeries, normCategory, titleTerms, metaTerms, descTerms }) => {
      let score = 0;
      let matched = 0;

      if (normTitle.includes(normQuery)) score += 15;
      else if (normSeries.includes(normQuery) || normCategory.includes(normQuery)) score += 9;

      for (const term of uniqueTerms) {
        const best = Math.max(
          scorePool(term, titleTerms) * 6,
          scorePool(term, metaTerms) * 4.5,
          scorePool(term, descTerms) * 2.5,
        );
        if (best > 0) {
          matched += 1;
          score += best;
        }
      }

      if (matched === 0) return { item, score: 0, matched: 0 };
      return { item, score: score + (matched === uniqueTerms.length ? 8 : 0), matched };
    })
    .filter(({ score }) => score > 0);

  const hasFullMatch = scored.some(({ matched }) => matched === uniqueTerms.length);
  const pool = hasFullMatch ? scored.filter(({ matched }) => matched === uniqueTerms.length) : scored;

  return pool.sort((a, b) => b.score - a.score).map(({ item }) => item);
}

export function suggestVideos(
  query: string,
  limit = 6,
  category?: VideoCategory | null,
  source?: readonly VideoItem[],
): VideoItem[] {
  if (normalizeArabic(query).length < 2) return [];
  return searchVideos(query, category, source).slice(0, limit);
}

export function getRelatedVideos(video: VideoItem, limit = 4): VideoItem[] {
  return CHANNEL_VIDEOS.filter((item) => item.id !== video.id)
    .sort((a, b) => {
      const aScore = (a.series && a.series === video.series ? 2 : 0) + (a.category === video.category ? 1 : 0);
      const bScore = (b.series && b.series === video.series ? 2 : 0) + (b.category === video.category ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, limit);
}

export function formatVideoDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatVideoDate(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-EG', { year: 'numeric', month: 'long' }).format(date);
}
