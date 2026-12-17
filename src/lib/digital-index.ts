import { clamp01, scrollProgress } from './scroll-progress';

export type DigitalIndexRow = {
  id: string;
  linkLabel: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  href: string;
  objectPosition?: string;
};

export type IndexRowRevealState = {
  open: number;
  focus: number;
};

/**
 * Pure scroll-linked reveal calculation for each Digital Index row.
 * Uses a generous ~58% viewport travel distance with smoothstep easing so
 * images progressively unveil in calm coordination with scrolling rather than
 * snapping open instantaneously.
 */
export function computeIndexRowReveal(
  rowTop: number,
  rowHeight: number,
  viewportHeight: number,
  reduced: boolean,
): IndexRowRevealState {
  if (reduced) {
    return { open: 1, focus: 1 };
  }

  const safeViewport = Math.max(320, viewportHeight);
  const start = safeViewport * 0.94;
  const end = safeViewport * 0.34;
  const open = scrollProgress(start - rowTop, 0, Math.max(220, start - end));

  // Soft reading-band focus: peaks near center of viewport and transitions
  // gently between neighbouring archive categories without harsh jumps.
  const centerRatio = (rowTop + rowHeight * 0.5) / safeViewport;
  const distanceFromBand =
    centerRatio < 0.24 ? 0.24 - centerRatio : centerRatio > 0.68 ? centerRatio - 0.68 : 0;
  const focus = clamp01(1 - scrollProgress(distanceFromBand, 0, 0.38) * 0.55);

  return { open, focus };
}

export const digitalIndexRows: readonly DigitalIndexRow[] = [
  {
    id: 'about',
    linkLabel: 'اقرأ السيرة',
    title: 'عن الشيخ',
    description: 'تعرّف على الشيخ محمد علي الصابوني، واقرأ عن نشأته ومسيرته في التعليم والتأليف وخدمة علوم القرآن.',
    image: '/images/graded/portrait-1165.webp',
    imageAlt: 'الشيخ محمد علي الصابوني',
    href: '/about',
    objectPosition: '50% top',
  },
  {
    id: 'library',
    linkLabel: 'تصفّح المؤلفات',
    title: 'الكتب',
    description: 'تصفّح مؤلفات الشيخ في التفسير وعلوم القرآن والفقه، ومنها صفوة التفاسير وروائع البيان.',
    image: '/images/graded/library.webp',
    imageAlt: '',
    href: '#library',
  },
  {
    id: 'fatwas',
    linkLabel: 'تصفّح الفتاوى',
    title: 'الفتاوى',
    description: 'اقرأ أجوبة الشيخ عن أسئلة العبادات والمعاملات، وتصفّح الفتاوى حسب موضوعها.',
    image: '/images/mosque-1200.webp',
    imageAlt: '',
    href: '/fatwas',
    objectPosition: '50% 42%',
  },
];
