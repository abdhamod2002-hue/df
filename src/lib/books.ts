export const categories = ['التفسير', 'علوم القرآن', 'الحديث', 'الفقه والعقيدة'] as const;
export type Category = (typeof categories)[number];

const titles = [
  ['safwat-al-tafasir', 'صفوة التفاسير', 0, '#592922', 'تأليف', 'تفسير للقرآن الكريم جامع بين المأثور والمعقول'],
  ['rawai-al-bayan', 'روائع البيان في تفسير آيات الأحكام', 0, '#203b30', 'تأليف'],
  ['mukhtasar-tafsir-ibn-kathir', 'مختصر تفسير ابن كثير', 0, '#25384e', 'اختصار'],
  ['mukhtasar-tafsir-al-tabari', 'مختصر تفسير الطبري', 0, '#42332a', 'اختصار'],
  ['qabas-min-nur-al-quran', 'قبس من نور القرآن الكريم', 0, '#513a27', 'تأليف'],
  ['al-tafsir-al-wadih-al-muyassar', 'التفسير الواضح الميسر', 0, '#284246', 'تأليف'],
  ['durrat-al-tafasir', 'درة التفاسير', 0, '#483a2c', 'تأليف', 'على هامش المصحف'],
  ['al-tibyan-fi-ulum-al-quran', 'التبيان في علوم القرآن', 1, '#662f32', 'تأليف'],
  ['ijaz-al-bayan', 'إيجاز البيان في سور القرآن', 1, '#333a25', 'تأليف'],
  ['harakat-al-ard', 'حركة الأرض ودورانها حقيقة علمية أثبتها القرآن', 1, '#4b4131', 'تأليف'],
  ['maani-al-quran', 'معاني القرآن', 1, '#26394a', 'تحقيق', 'لأبي جعفر النحاس'],
  ['fath-al-rahman', 'فتح الرحمن بكشف ما يلتبس في القرآن', 1, '#293e38', 'تحقيق', 'لزكريا الأنصاري'],
  ['min-kunuz-al-sunnah', 'من كنوز السنة', 2, '#4d2a4e', 'تأليف', undefined, 'دراسات أدبية ولغوية من الحديث الشريف، أصلها محاضرات ألقاها الشيخ على طلابه في كلية الشريعة، انتقى فيها أحاديث من الصحاح، وكشف عن وجوه بلاغتها وأسرار بيانها.'],
  ['al-sunnah-al-nabawiyyah', 'السنة النبوية قسم من الوحي الإلهي المنزل', 2, '#293e32', 'تأليف'],
  ['sharh-riyad-al-salihin', 'شرح رياض الصالحين', 2, '#293950', 'شرح'],
  ['al-muntaqa-al-mukhtar', 'المنتقى المختار من كتاب الأذكار', 2, '#59362a', 'انتقاء', 'للإمام النووي'],
  ['al-mawarith', 'المواريث في الشريعة الإسلامية', 3, '#443329', 'تأليف'],
  ['mawsuat-al-fiqh-al-muyassar', 'موسوعة الفقه الشرعي الميسر', 3, '#244345', 'تأليف', 'سلسلة التفقه في الدين'],
  ['al-nubuwwa-wal-anbiya', 'النبوة والأنبياء', 3, '#582d34', 'تأليف'],
  ['risalat-al-salah', 'رسالة الصلاة', 3, '#254234', 'تأليف'],
  ['salat-al-tarawih', 'الهدي النبوي الصحيح في صلاة التراويح', 3, '#303751', 'تأليف'],
] as const;

/* --------------------------------------------------------------------------
   Store catalogue (/books and /books/[slug])
   Covers: real edition covers gathered for review (Goodreads / Noor Book).
   Books without a usable cover fall back to a typeset cloth cover.
   OWNER: replace `buyUrl` with the real product page for each book, and
   review every `description` before launch.
   -------------------------------------------------------------------------- */

type CatalogueExtra = { slug: string; cover?: string; rank: number; description: string; original?: string };

const extras: CatalogueExtra[] = [
  { slug: 'safwat-al-tafasir', cover: 'safwat-al-tafasir', rank: 1, description: 'تفسير جامع للقرآن الكريم، يجمع بين المأثور والمعقول، استخلصه الشيخ من أوثق كتب التفسير وصاغه بعبارة واضحة ميسّرة؛ وهو أشهر مؤلفاته وأوسعها انتشاراً في العالم الإسلامي.' },
  { slug: 'rawai-al-bayan', cover: 'rawai-al-bayan', rank: 2, description: 'تفسير لآيات الأحكام في القرآن الكريم، يعرض كل آية ومعناها ووجوه القراءة والإعراب، ثم ما تدل عليه من أحكام وأقوال الفقهاء فيها؛ وأصله محاضرات ألقاها الشيخ على طلاب كلية الشريعة.' },
  { slug: 'mukhtasar-tafsir-ibn-kathir', cover: 'mukhtasar-ibn-kathir', rank: 3, description: 'اختصار لتفسير الحافظ ابن كثير، يحافظ على مقاصده ومنهجه في تفسير القرآن بالقرآن وبالسنة، ويحذف المكرر والأسانيد ليقرب الكتاب من القارئ.', original: 'لابن كثير' },
  { slug: 'mukhtasar-tafsir-al-tabari', rank: 9, description: 'اختصار لتفسير الإمام الطبري «جامع البيان»، يقدّم خلاصة أقواله في معاني الآيات بعبارة موجزة.', original: 'للإمام الطبري' },
  { slug: 'qabas-min-nur-al-quran', cover: 'qabas-min-nur-al-quran', rank: 6, description: 'سلسلة «دراسات قرآنية» تتناول سور القرآن الكريم سورةً سورة بالتحليل والبيان، وتستخرج ما فيها من هدايات وأحكام.' },
  { slug: 'al-tafsir-al-wadih-al-muyassar', cover: 'al-tafsir-al-wadih', rank: 5, description: 'تفسير موجز ميسّر للقرآن الكريم، كُتب لعموم القرّاء بعبارة سهلة تجمع المعنى في أقرب لفظ.' },
  { slug: 'durrat-al-tafasir', cover: 'durrat-al-tafasir', rank: 10, description: 'تفسير مختصر مطبوع على هامش المصحف الشريف، يبيّن معاني الكلمات والآيات إلى جانب النص القرآني.' },
  { slug: 'al-tibyan-fi-ulum-al-quran', rank: 4, description: 'مدخل جامع إلى علوم القرآن: نزوله وجمعه وترتيبه، والناسخ والمنسوخ، والإعجاز، ومناهج المفسرين؛ وهو من الكتب المقررة في كليات الشريعة.' },
  { slug: 'ijaz-al-bayan', cover: 'ijaz-al-bayan', rank: 12, description: 'عرض موجز لمقاصد سور القرآن الكريم وموضوعاتها، يعين القارئ على فهم السورة جملةً قبل تفاصيلها.' },
  { slug: 'harakat-al-ard', cover: 'harakat-al-ard', rank: 16, description: 'رسالة في حركة الأرض ودورانها، يعرض فيها الشيخ دلالة الآيات القرآنية على هذه الحقيقة العلمية.' },
  { slug: 'maani-al-quran', cover: 'maani-al-quran', rank: 11, description: 'تحقيق الشيخ لكتاب «معاني القرآن» لأبي جعفر النحاس، أحد أقدم كتب المعاني واللغة في تفسير القرآن.', original: 'لأبي جعفر النحاس' },
  { slug: 'fath-al-rahman', rank: 17, description: 'تحقيق لكتاب زكريا الأنصاري في متشابه القرآن، يبيّن ما قد يلتبس على القارئ من الآيات المتشابهة.', original: 'لزكريا الأنصاري' },
  { slug: 'min-kunuz-al-sunnah', cover: 'min-kunuz-al-sunnah', rank: 7, description: 'دراسات أدبية ولغوية من الحديث الشريف، أصلها محاضرات ألقاها الشيخ على طلابه في كلية الشريعة، انتقى فيها أحاديث من الصحاح، وكشف عن وجوه بلاغتها وأسرار بيانها.' },
  { slug: 'al-sunnah-al-nabawiyyah', rank: 18, description: 'رسالة في مكانة السنة النبوية، تبيّن أنها وحي من الله تعالى وأنها المصدر الثاني للتشريع بعد القرآن الكريم.' },
  { slug: 'sharh-riyad-al-salihin', cover: 'sharh-riyad-al-salihin', rank: 8, description: 'شرح وتعليق على «رياض الصالحين» للإمام النووي، يوضح معاني الأحاديث وفوائدها للقارئ المعاصر.', original: 'للإمام النووي' },
  { slug: 'al-muntaqa-al-mukhtar', rank: 19, description: 'انتقاء من كتاب «الأذكار» للإمام النووي، يجمع أهم الأذكار والأدعية المأثورة في كتاب صغير يسهل حمله.', original: 'للإمام النووي' },
  { slug: 'al-mawarith', cover: 'al-mawarith', rank: 13, description: 'كتاب في علم المواريث في ضوء الكتاب والسنة، يشرح أحكام الفرائض وطرق حسابها بأمثلة تطبيقية.' },
  { slug: 'mawsuat-al-fiqh-al-muyassar', cover: 'al-fiqh-al-muyassar', rank: 14, description: 'موسوعة في الفقه الشرعي الميسّر ضمن سلسلة «التفقه في الدين»، تعرض أحكام العبادات والمعاملات بأسلوب واضح مقرون بالأدلة.' },
  { slug: 'al-nubuwwa-wal-anbiya', cover: 'al-nubuwwa', rank: 15, description: 'دراسة في النبوة وقصص الأنبياء عليهم السلام كما وردت في القرآن الكريم، مع ما فيها من عبر ودروس.' },
  { slug: 'risalat-al-salah', rank: 20, description: 'رسالة في أحكام الصلاة وفضلها وكيفيتها، كُتبت لتكون مرجعاً قريباً لكل مصلٍّ.' },
  { slug: 'salat-al-tarawih', cover: 'salat-al-tarawih', rank: 21, description: 'رسالة في صلاة التراويح وعدد ركعاتها، يعرض فيها الشيخ الهدي النبوي الصحيح بأدلته.' },
];

const editions = new Map(extras.map(edition => [edition.slug, edition]));
if (editions.size !== extras.length || new Set(titles.map(([id]) => id)).size !== titles.length || titles.length !== extras.length) {
  throw new Error('Duplicate or unmatched catalogue identifiers');
}
function editionFor(workId: string) {
  const edition = editions.get(workId);
  if (!edition) throw new Error('Missing edition for ' + workId);
  return edition;
}

// id is the current carousel position only. Persist workId across imports.
export const books = titles.map(([workId, title, category, cloth, contribution, note, summary], id) => ({
  ...editionFor(workId), workId, id, title, category: categories[category], cloth, contribution, note, summary,
  height: [1, .98, 1, .97, .985, 1, .96][id % 7],
  thickness: [1.03, .9, .96, .86, .95, 1, .82][id % 7],
}));
export type Book = (typeof books)[number];

const featuredWorks = ['qabas-min-nur-al-quran', 'al-tibyan-fi-ulum-al-quran', 'min-kunuz-al-sunnah', 'al-mawarith'];
export const featured = featuredWorks.map(workId => {
  const book = books.find(b => b.workId === workId);
  if (!book) throw new Error('Missing featured work: ' + workId);
  return book.id;
});
export const defaultBook = featured[0];

export const catalogue = books;
export type CatalogueBook = (typeof catalogue)[number];

export const contributions = ['تأليف', 'اختصار', 'تحقيق', 'شرح', 'انتقاء'] as const;

export function bookBySlug(slug: string) {
  return catalogue.find((b) => b.slug === slug);
}

export function coverSrc(book: CatalogueBook) {
  return book.cover ? `/images/books/${book.cover}.webp` : null;
}

/** OWNER: swap for the direct product page once each book is listed. */
export function buyUrl(book: CatalogueBook) {
  return `https://www.amazon.com/s?k=${encodeURIComponent(`${book.title} الصابوني`)}&i=stripbooks-intl-ship`;
}

export function contributionLine(book: CatalogueBook) {
  const who = 'محمد علي الصابوني';
  if (book.contribution === 'تأليف') return `تأليف ${who}`;
  return `${book.contribution} ${who}${book.original ? ` · الأصل ${book.original}` : ''}`;
}
