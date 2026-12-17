import { publishedSections } from './activities';
import { normalizeArabic } from './arabic-search';
import { books, categories } from './books';
import { fatwaEntries } from './fatwas';

export const siteName = 'الشيخ محمد علي الصابوني';

/*
 * Menu items are [title, description, href?]. An item with an href is a plain link to that page;
 * the others keep the home page's in-place behaviour (open a shelf, a fatwa topic, a video category).
 * `hub` is the section's own main page, always offered first in its menu (desktop and phone).
 */
export const navigation: readonly { id: 'about' | 'library' | 'fatwas' | 'video' | 'activities'; label: string; hub?: { label: string; href: string }; items: readonly (readonly string[])[] }[] = [
  { id: 'about', label: 'عن الشيخ', items: [
    ['السيرة والمسيرة العلمية', 'محطات من حياة الشيخ من حلب إلى مكة المكرمة'],
    ['عُمرٌ في خدمة القرآن', 'نافذة على الشيخ في مكتبته'],
    ['شاهد التسجيل الأصلي', 'التسجيل الأرشيفي الكامل على يوتيوب'],
  ] },
  { id: 'library', label: 'المكتبة العلمية', hub: { label: 'كل المكتبة العلمية', href: '/books' }, items: [
    ['التفسير', 'صفوة التفاسير ومختصرات أمهات التفسير'],
    ['علوم القرآن', 'التبيان وإيجاز البيان والتحقيقات'],
    ['الحديث', 'من كنوز السنة وشرح رياض الصالحين'],
    ['الفقه والعقيدة', 'المواريث والموسوعة الفقهية والنبوة'],
    ['المكتبة الصوتية', '«من كنوز السنة» مقروءاً كاملاً ومجالس مسجّلة', '/audio'],
  ] },
  { id: 'fatwas', label: 'الفتاوى', hub: { label: 'كل الفتاوى', href: '/fatwas' }, items: [
    ['العبادات', 'الصلاة والصيام والزكاة'],
    ['المعاملات', 'البيوع والعقود والشراكات'],
    ['الأسرة', 'الطلاق والعدة وبر الوالدين'],
    ['الأيمان والكفارات', 'اليمين اللغو وكفارة اليمين'],
    ['الأطعمة والأشربة', 'المباح والمحرّم من الطعام والشراب'],
  ] },
  { id: 'video', label: 'المرئيات', hub: { label: 'كل المرئيات', href: '/videos' }, items: [
    ['تفسير', 'مجالس صفوة التفاسير والبيان القرآني'],
    ['دروس', 'دروس علمية في السنة والآداب الشرعية'],
    ['فقه', 'روائع البيان وأحكام العبادات والمواريث'],
    ['خطب', 'خطب منبرية ومواعظ مختارة'],
  ] },
  { id: 'activities', label: 'الأنشطة', hub: { label: 'كل الأنشطة', href: '/activities' }, items: [
    ...([
      ['الرحلات', 'محطات الشيخ في طلب العلم والدعوة', '/activities#travels'],
      ['الوقف', 'بيته ومكتبته وقفاً على طلاب العلم', '/activities#waqf'],
      ['المدرسة', 'رسالة الشيخ في التعليم', '/activities#school'],
      ['المؤسسة والأعمال الخيرية', 'المؤسسة ومشاريعها', '/activities#charity'],
      ['المعرض', 'معرض يعرّف بالشيخ وآثاره', '/activities#exhibition'],
    ] as const).filter((item) => publishedSections.some((section) => item[2].endsWith(`#${section.id}`))),
  ] },
];

export type HeroSearchResult =
  | { kind: 'fatwa'; id: string; title: string; subtitle: string; query: string }
  | { kind: 'book'; id: number; categoryIndex: number; title: string; subtitle: string }
  | { kind: 'section'; id: string; title: string; subtitle: string };

const sectionTargets: Array<{ id: string; title: string; subtitle: string; keywords: string }> = [
  { id: 'about', title: 'عن الشيخ والسيرة العلمية', subtitle: 'محطات من حياة الشيخ من حلب إلى مكة المكرمة', keywords: 'سيره عن الشيخ حلب الازهر مكه' },
  { id: 'library', title: 'المكتبة العلمية والمؤلفات', subtitle: 'صفوة التفاسير وروائع البيان والتبيان في علوم القرآن', keywords: 'كتب مؤلفات تفسير حديث فقه عقيده' },
  { id: 'fatwas', title: 'الفتاوى والأجوبة الشرعية', subtitle: 'أجوبة موثقة من كتب الشيخ بالكتاب والموضع والصفحة', keywords: 'فتاوى فتوى صلاه صيام زكاه حج معاملات ربا دعاء' },
  { id: 'audio', title: 'المكتبة الصوتية', subtitle: 'قراءات من مؤلفات الشيخ ومجالس مسجّلة', keywords: 'صوتيات كتاب صوتي من كنوز السنه استماع' },
  { id: 'video', title: 'المكتبة المرئية', subtitle: 'دروس التفسير ومجالس العلم والخطب المصوّرة', keywords: 'مرئيات فيديو دروس خطب تفسير' },
  { id: 'activities', title: 'الأنشطة', subtitle: 'الرحلات والوقف والمدرسة والأعمال الخيرية والمعرض', keywords: 'انشطه رحلات وقف مدرسه مؤسسه اعمال خيريه معرض' },
];

export function matchesArchiveQuery(query: string, value: string) {
  const haystack = normalizeArabic(value);
  return normalizeArabic(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}

// Question words carry no topic: «ما حكم …» must not match every ruling that says «حكم».
const questionWords = new Set(['ما', 'ماذا', 'هل', 'في', 'عن', 'من', 'على', 'الى', 'الي', 'حكم', 'ان', 'او', 'مع', 'كيف', 'لماذا', 'متي', 'متى', 'اين', 'هو', 'هي', 'يجوز']);

export function searchHeroArchive(query: string, limit = 5): HeroSearchResult[] {
  return searchHeroArchiveDetailed(query, limit).items;
}

/** `direct` is true when at least one result contains every topic word of the question. */
export function searchHeroArchiveDetailed(query: string, limit = 5): { items: HeroSearchResult[]; direct: boolean } {
  const allWords = normalizeArabic(query).split(/\s+/).filter(Boolean);
  const topicWords = allWords.filter((w) => !questionWords.has(w));
  const words = topicWords.length ? topicWords : allWords;
  if (!words.length) return { items: [], direct: false };

  const matches: Array<{ score: number; full: boolean; item: HeroSearchResult }> = [];

  for (const fatwa of fatwaEntries) {
    const haystack = normalizeArabic([fatwa.title, fatwa.topic, fatwa.preview, fatwa.keywords, fatwa.source.book].join(' '));
    const hits = words.filter((w) => haystack.includes(w)).length;
    if (hits > 0) {
      matches.push({
        full: hits === words.length,
        score: hits * 10 + (hits === words.length ? 12 : 0),
        item: {
          kind: 'fatwa',
          id: fatwa.id,
          title: fatwa.title,
          subtitle: `الفتاوى · ${fatwa.source.book}`,
          query: fatwa.title,
        },
      });
    }
  }

  for (const book of books) {
    const haystack = normalizeArabic([book.title, book.category, book.contribution, book.note ?? '', book.summary ?? ''].join(' '));
    const hits = words.filter((w) => haystack.includes(w)).length;
    if (hits > 0) {
      matches.push({
        full: hits === words.length,
        score: hits * 9 + (hits === words.length ? 10 : 0),
        item: {
          kind: 'book',
          id: book.id,
          categoryIndex: categories.indexOf(book.category),
          title: book.title,
          subtitle: `المكتبة العلمية · ${book.category}`,
        },
      });
    }
  }

  for (const sec of sectionTargets) {
    const haystack = normalizeArabic(`${sec.title} ${sec.subtitle} ${sec.keywords}`);
    const hits = words.filter((w) => haystack.includes(w)).length;
    if (hits > 0) {
      matches.push({
        full: hits === words.length,
        score: hits * 5,
        item: { kind: 'section', id: sec.id, title: sec.title, subtitle: sec.subtitle },
      });
    }
  }

  const top = matches.sort((a, b) => b.score - a.score).slice(0, limit);
  return { items: top.map(({ item }) => item), direct: top.some((m) => m.full) };
}

export function searchCatalogue(query: string): [string, string][] {
  return searchHeroArchive(query, 5).map((item) => [item.title, item.subtitle]);
}

export const arabicNumber = new Intl.NumberFormat('ar-EG', { minimumIntegerDigits: 2 });
