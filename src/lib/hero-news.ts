export type HeroNewsItem = {
  /** Short section label shown as a tag, e.g. «صوتيات». */
  tag: string;
  title: string;
  /** Display date in Arabic, e.g. «٨ ديسمبر». Only for a real, dated announcement. */
  date?: string;
  href: string;
};

// Only what the archive really holds, written short enough to read whole on a phone.
// Dated announcements from the archive team go here with their real date.
export const heroNews: readonly HeroNewsItem[] = [
  { tag: 'صوتيات', title: 'استمع إلى «من كنوز السنة» كاملاً', href: '/audio' },
  { tag: 'مرئيات', title: 'تفسير سورة النساء مصوّراً', href: '/videos' },
  { tag: 'فتاوى', title: 'أحكام الصيام في الفتاوى', href: '/fatwas' },
];
