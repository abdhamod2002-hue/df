import { type CSSProperties, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  computeAboutWordLighting,
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { linearProgress, scrollProgress } from '../lib/scroll-progress';
import { archiveTitle } from '../lib/about';
import { useArchivalPlayback } from './archival-playback';
import { Icon } from './icon';

export type AboutFrame = Record<string, never>;

type CopyRun = { text: string; accent?: boolean };
type CopyBlock = { id: string; lead?: boolean; runs: CopyRun[] };

const aboutBlocks: CopyBlock[] = [
  {
    id: 'origin',
    lead: true,
    runs: [
      { text: 'بدأ رحلته العلمية في حلب، وواصل دراسته في ' },
      { text: 'الأزهر الشريف،', accent: true },
      { text: ' ليكرّس حياته لخدمة ' },
      { text: 'كتاب الله وعلومه.', accent: true },
    ],
  },
  {
    id: 'legacy',
    runs: [
      { text: 'درّس قرابة ' },
      { text: 'ثلاثين عاماً في مكة المكرمة،', accent: true },
      { text: ' وألقى دروسه في المسجد الحرام، وألّف في التفسير والحديث والفقه، وفي مقدمتها ' },
      { text: '«صفوة التفاسير».', accent: true },
    ],
  },
  {
    id: 'archive',
    runs: [
      { text: 'يجمع هذا ' },
      { text: 'الأرشيف الرقمي', accent: true },
      { text: ' مؤلفاته العلمية وفتاواه الموثقة ومجالسه المسجّلة؛ لتكون قريبةً وميسّرةً لكل قارئ وباحث.' },
    ],
  },
];

type IndexedWord = { word: string; accent?: boolean; index: number };

const indexedBlocks: { id: string; lead?: boolean; words: IndexedWord[] }[] = (() => {
  let cursor = 0;
  return aboutBlocks.map((block) => {
    const words: IndexedWord[] = [];
    for (const run of block.runs) {
      for (const token of run.text.trim().split(/\s+/)) {
        if (!token) continue;
        words.push({ word: token, accent: run.accent, index: cursor });
        cursor += 1;
      }
    }
    return { id: block.id, lead: block.lead, words };
  });
})();

const totalWords = indexedBlocks.reduce((sum, block) => sum + block.words.length, 0);

export function AboutSection({ ref, onBiography }: { ref: Ref<AboutFrame>; onBiography: () => void }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLElement>(null);
  const mediaInner = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const wordNodes = useRef<(HTMLSpanElement | null)[]>([]);
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [reduced, setReduced] = useState(false);
  const archive = useArchivalPlayback({ visible, enabled, reduced });

  useImperativeHandle(ref, () => ({}), []);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');

    let timer = 0;
    let visibleEnough = false;
    let autoplayQueued = false;
    function queueAutoplay() {
      window.clearTimeout(timer);
      // Poster-first on small / coarse viewports so reading owns the About beat.
      const ambientAutoplay = window.matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)').matches;
      if (autoplayQueued || !visibleEnough || preference.matches || document.hidden || !ambientAutoplay) return;
      const position = window.scrollY;
      timer = window.setTimeout(() => {
        if (Math.abs(window.scrollY - position) > 2) {
          queueAutoplay();
          return;
        }
        autoplayQueued = true;
        setEnabled(true);
      }, 450);
    }
    function sync() {
      const isReduced = preference.matches;
      setReduced(isReduced);
      if (isReduced) setEntered(true);
      queueAutoplay();
    }

    sync();
    preference.addEventListener('change', sync);
    document.addEventListener('visibilitychange', queueAutoplay);

    const observer = new IntersectionObserver(
      ([entry]) => {
        const ratio = entry.intersectionRatio;
        visibleEnough = ratio >= 0.3;
        setVisible(visibleEnough);
        // The text is there from the first pixel; the entrance only settles it, so start it as soon as the section shows.
        if (ratio >= 0.05) setEntered(true);
        queueAutoplay();
      },
      { threshold: [0, 0.05, 0.3] },
    );
    observer.observe(element);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      preference.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', queueAutoplay);
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const root = section.current;
    const stageEl = stage.current;
    const mediaEl = media.current;
    const mediaInnerEl = mediaInner.current;
    const copyEl = copy.current;
    if (!root || !stageEl || !mediaEl || !mediaInnerEl || !copyEl) return;

    const cachedOpacities = new Float32Array(totalWords).fill(-1);
    const cachedCurrent = new Int8Array(totalWords).fill(-1);

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
        isMobile: '(max-width: 767px)',
        isTablet: '(min-width: 768px) and (max-width: 1279px)',
        isDesktop: '(min-width: 1280px)',
      },
      (context) => {
        const { isReduced, isMobile, isTablet } = context.conditions ?? {};

        if (isReduced) {
          root.removeAttribute('data-transitioning');
          gsap.set([stageEl, mediaEl, mediaInnerEl, copyEl], { clearProps: 'transform,opacity' });
          for (let i = 0; i < totalWords; i += 1) {
            const node = wordNodes.current[i];
            if (!node) continue;
            node.style.opacity = '';
            node.removeAttribute('data-current');
          }
          return;
        }

        const mediaTravel = isMobile ? 0 : isTablet ? 9 : 18;
        const copyTravel = isMobile ? 0 : isTablet ? 3 : 6;
        const maxScaleOffset = isMobile ? 0 : isTablet ? 0.02 : 0.04;

        // Measured once per refresh (resize, fonts), never inside the frame: reading layout right after
        // the transforms below would force a fresh layout on every scroll frame.
        let viewport = window.innerHeight || 1;
        let height = root.offsetHeight || 1;
        ScrollTrigger.create({
          trigger: root,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onRefresh: () => {
            viewport = window.innerHeight || 1;
            height = root.offsetHeight || 1;
          },
          onUpdate: (self) => {
            const progress = self.progress;
            const totalTravel = viewport + height;
            const rectTop = viewport - progress * totalTravel;
        
            const readProgress = linearProgress(
              viewport * 0.84 - rectTop,
              0,
              Math.max(viewport * 0.72, height * 0.54),
            );

            for (let i = 0; i < totalWords; i += 1) {
              const node = wordNodes.current[i];
              if (!node) continue;
              const { opacity, current } = computeAboutWordLighting(readProgress, i, totalWords, false);
              if (cachedOpacities[i] !== opacity) {
                cachedOpacities[i] = opacity;
                node.style.opacity = String(opacity);
              }
              const currentFlag = current ? 1 : 0;
              if (cachedCurrent[i] !== currentFlag) {
                cachedCurrent[i] = currentFlag;
                if (current) node.dataset.current = 'true';
                else node.removeAttribute('data-current');
              }
            }

            const centered = (progress - 0.5) * 2;
            const mediaEntry = scrollProgress(viewport - rectTop, viewport * 0.06, viewport * 0.68);
            const entryScale = 1 + (1 - mediaEntry) * maxScaleOffset;

            mediaEl.style.transform = mediaTravel
              ? `translate3d(0, ${(centered * -mediaTravel).toFixed(1)}px, 0)`
              : '';
            mediaInnerEl.style.transform = entryScale > 1.0005 ? `scale(${entryScale.toFixed(4)})` : '';
            copyEl.style.transform = copyTravel
              ? `translate3d(0, ${(centered * -copyTravel).toFixed(1)}px, 0)`
              : '';

            // About stays fully solid while it leaves: no fade-out, no dead gap before the Library.
            const transitioning = mediaEntry > 0.002 && mediaEntry < 0.998;
            if (transitioning !== root.hasAttribute('data-transitioning')) {
              if (transitioning) root.dataset.transitioning = 'true';
              else root.removeAttribute('data-transitioning');
            }
          },
        });
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  return (
    <section
      id="about"
      className="about"
      aria-labelledby="about-title"
      ref={section}
      data-entered={entered ? 'true' : 'false'}
    >
      <div className="about-stage shell" ref={stage}>
        <div className="about-copy" ref={copy}>
          <h2 id="about-title" className="about-heading about-reveal" style={{ '--reveal-index': 1 } as CSSProperties}>
            <span className="about-title-accent">عُمرٌ</span> في خدمة القرآن
          </h2>
          <div className="about-blocks">
            {indexedBlocks.map((block, blockIndex) => (
              <p
                key={block.id}
                className={`about-block${block.lead ? ' about-lead' : ''} about-reveal`}
                style={{ '--reveal-index': blockIndex + 2 } as CSSProperties}
              >
                {block.words.map(({ word, accent, index }, idx) => (
                  <span key={`${block.id}-${index}`}>
                    <span
                      ref={(node) => { wordNodes.current[index] = node; }}
                      className="about-word"
                      data-accent={accent ? 'true' : undefined}
                    >
                      {word}
                    </span>
                    {idx < block.words.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
            ))}
          </div>
          <div className="about-actions about-reveal" style={{ '--reveal-index': 5 } as CSSProperties}>
            <button type="button" className="about-cta" onClick={onBiography}>
              <span>تابع السيرة</span>
              <span className="about-cta-arrow" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            </button>
          </div>
        </div>

        <figure className="about-media" ref={media} data-playing={archive.playing ? 'true' : 'false'} data-waiting={archive.waiting && !archive.playing ? 'true' : undefined}>
          <div className="about-media-mask">
            <div className="about-framing" ref={mediaInner}>
              <div className="archive-video" ref={archive.host} aria-hidden="true" />
              <img
                className={archive.hasPlayed && visible ? 'archive-poster playing' : 'archive-poster'}
                src="/images/graded/about-archive.webp"
                alt="لقطة أرشيفية للشيخ محمد علي الصابوني في مكتبته"
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="about-media-shade" aria-hidden="true" />
            <button
              type="button"
              className="about-play-cover"
              aria-label="تشغيل التسجيل"
              tabIndex={archive.playing ? -1 : 0}
              aria-hidden={archive.playing ? 'true' : undefined}
              onClick={archive.togglePlayback}
            >
              <span className="about-play-disc" aria-hidden="true">
                <Icon name="play" />
              </span>
              <span className="about-play-label">{archive.waiting ? 'جارٍ تحميل التسجيل…' : 'شاهد الكلمة'}</span>
            </button>
            <div className="about-controls">
              <button
                type="button"
                className="about-control"
                aria-label={archive.playing ? 'إيقاف التسجيل مؤقتاً' : 'تشغيل التسجيل'}
                onClick={archive.togglePlayback}
              >
                <Icon name={archive.playing ? 'pause' : 'play'} />
                <span>{archive.playing ? 'إيقاف' : 'تشغيل'}</span>
              </button>
              <button
                type="button"
                className="about-control"
                aria-label={archive.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                aria-pressed={!archive.muted}
                onClick={archive.toggleSound}
              >
                <Icon name={archive.muted ? 'volumeOff' : 'volume'} />
                <span>{archive.muted ? 'الصوت مكتوم' : 'الصوت'}</span>
              </button>
            </div>
          </div>
          <figcaption className="about-caption">
            <span className="about-caption-kicker">من الأرشيف المرئي</span>
            <span className="about-caption-title">{archiveTitle}</span>
          </figcaption>
        </figure>
      </div>

    </section>
  );
}
