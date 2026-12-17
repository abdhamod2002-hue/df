/*
 * «الأنشطة»: the Sheikh's travels, waqf, school, foundation and exhibition.
 * Only facts with a public source are written here. Everything the family will supply
 * (photos, figures, dates, names) is listed under `awaiting` and shown as such on the page;
 * once it arrives, fill `facts` / `figures` / `photos` and empty `awaiting`.
 */

export type Source = { label: string; href: string };
export type Station = { when: string; place: string; country: string; text: string; source?: Source };
export type Figure = { value: string; label: string };
export type Photo = { src: string; alt: string; caption?: string };

export type ActivitySection = {
  id: 'travels' | 'waqf' | 'school' | 'charity' | 'exhibition';
  title: string;
  lead: string;
  facts: { text: string; source?: Source }[];
  figures: Figure[];
  photos: Photo[];
  /** Named frames shown until the photos arrive, so the gallery's shape is already designed. */
  slots: string[];
  /** What is still to come from the Sheikh's family. Empty once the section is complete. */
  awaiting: string[];
};

const sources = {
  biography: { label: 'السيرة في هذا الموقع', href: '/about' },
  rabita: { label: 'رابطة العلماء السوريين', href: 'https://islamsyria.com/biographies/%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D9%84%D9%8A-%D8%A7%D9%84%D8%B5%D8%A7%D8%A8%D9%88%D9%86%D9%8A' },
  dubai: { label: 'البيان', href: 'https://www.albayan.ae/across-the-uae/2009-09-01-1.467496' },
  surabaya: { label: 'NU Online', href: 'https://nu.or.id/daerah/syaikh-ali-ash-shobuni-ajak-jaga-aswaja-1tptY' },
  jakarta: { label: 'MINA', href: 'https://en.minanews.net/president-yudhoyono-recives-islamic-scholars/' },
  funeral: { label: 'عربي 21', href: 'https://arabi21.com/story/1346016' },
} satisfies Record<string, Source>;

export const stations: Station[] = [
  { when: '١٩٤٩', place: 'حلب', country: 'سوريا', text: 'تخرّج بتفوق في الثانوية الشرعية «الخُسرَويّة»، وابتُعث على حساب وزارة الأوقاف إلى الأزهر.', source: sources.biography },
  { when: '١٩٥٢ – ١٩٥٤', place: 'القاهرة', country: 'مصر', text: 'نال شهادة كلية الشريعة من الأزهر الشريف، ثم شهادة العالمية في القضاء الشرعي.', source: sources.biography },
  { when: '١٩٥٤ – ١٩٦٢', place: 'حلب', country: 'سوريا', text: 'عاد مدرّساً في ثانويات حلب ومعاهدها الشرعية.', source: sources.biography },
  { when: '١٩٦٢', place: 'مكة المكرمة', country: 'السعودية', text: 'انتُدب على رأس البعثة السورية للتدريس في كلية الشريعة (جامعة أم القرى لاحقاً)، وبقي فيها قرابة ثلاثين عاماً.', source: sources.biography },
  { when: 'الدورة ١١', place: 'دبي', country: 'الإمارات', text: 'اختارته جائزة دبي الدولية للقرآن الكريم «شخصية العام الإسلامية».', source: sources.dubai },
  { when: '٢٠١٢', place: 'سورابايا وسارانغ', country: 'إندونيسيا', text: 'خطب الجمعة في مسجد الأكبر الوطني بسورابايا، وزار معهد الأنوار في سارانغ والتقى الشيخ ميمون زبير.', source: sources.surabaya },
  { when: '٢٠١٣', place: 'جاكرتا', country: 'إندونيسيا', text: 'ترأس وفداً من العلماء استقبله الرئيس الإندونيسي في التاسع من يناير.', source: sources.jakarta },
  { when: '٢٠٢١', place: 'يلوا', country: 'تركيا', text: 'أقام فيها آخر حياته وتوفي بها في التاسع عشر من مارس، وشُيّع من جامع الفاتح بإسطنبول.', source: sources.funeral },
];

export const activitySections: ActivitySection[] = [
  {
    id: 'travels',
    title: 'الرحلات',
    lead: 'من حلب إلى القاهرة فمكة المكرمة، ثم رحلات الدعوة والتكريم، حتى إقامته الأخيرة في تركيا.',
    facts: [], figures: [], photos: [],
    slots: ['الأزهر الشريف، القاهرة', 'مكة المكرمة', 'سورابايا، إندونيسيا'],
    awaiting: ['صور من الرحلات', 'رحلات أخرى بأسماء البلدان وسنواتها'],
  },
  {
    id: 'waqf',
    title: 'الوقف',
    lead: 'الوقف أن يحبس المالك شيئاً من ماله، بيتاً أو أرضاً أو مكتبة، فلا يُباع ولا يُوهب ولا يُورث، ويبقى نفعه جارياً في وجه من وجوه الخير.',
    facts: [{ text: 'أقام الشيخ في تركيا آخر حياته، ووقف فيها بيته ومكتبته على طلاب العلم.', source: sources.rabita }],
    figures: [], photos: [],
    slots: ['البيت الموقوف', 'المكتبة الموقوفة', 'من داخل المكتبة'],
    awaiting: ['مكان الوقف وتاريخه', 'ما تضمّه المكتبة الموقوفة', 'من يستفيد منه اليوم', 'صور البيت والمكتبة'],
  },
  {
    id: 'school',
    title: 'المدرسة',
    lead: 'التعليم كان عمل الشيخ الأول: درس في «الخسروية» بحلب، ودرّس في ثانوياتها، ثم في كلية الشريعة بمكة قرابة ثلاثين عاماً.',
    facts: [], figures: [], photos: [],
    slots: ['مبنى المدرسة', 'في الفصول', 'الشيخ مع طلابه'],
    awaiting: ['اسم المدرسة ومكانها وسنة تأسيسها', 'مراحلها وعدد طلابها', 'صور المدرسة'],
  },
  {
    id: 'charity',
    title: 'المؤسسة والأعمال الخيرية',
    lead: 'المؤسسة التي تحمل رسالة الشيخ، ومشاريعها في خدمة العلم وأهله.',
    facts: [], figures: [], photos: [],
    slots: ['مقر المؤسسة', 'من أعمال المؤسسة', 'من الميدان'],
    awaiting: ['اسم المؤسسة الرسمي ومقرّها', 'مشاريعها مع أرقامها', 'صور من الأعمال'],
  },
  {
    id: 'exhibition',
    title: 'المعرض',
    lead: 'معرض يعرّف الزائر بالشيخ ومؤلفاته وآثاره.',
    facts: [], figures: [], photos: [],
    slots: ['قاعة المعرض', 'المخطوطات والمقتنيات', 'زوّار المعرض'],
    awaiting: ['مكان المعرض وتاريخه', 'ما يعرضه من مقتنيات ومخطوطات', 'صور المعرض'],
  },
];

/**
 * Sections that have something verified to show. A section with no facts, figures or photos yet
 * stays off the page and out of the menu, and appears on its own once its material is added above.
 */
export const publishedSections = activitySections.filter(
  (s) => s.id === 'travels' || s.facts.length > 0 || s.figures.length > 0 || s.photos.length > 0,
);
