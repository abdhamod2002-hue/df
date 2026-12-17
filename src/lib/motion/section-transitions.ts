import { gsap, registerGsapPlugins, useIsomorphicLayoutEffect } from './gsap-registry';

/**
 * Section-to-section hand-offs, designed and previewed in Figma
 * (file pXEL9ptKjO8nmT6P4c4d9X, page "Transitions (motion)").
 *
 *  A · Library → Fatwas   : the library steps back and dims while the milk reading room rises over it.
 *  B · Fatwas  → Audio    : the reading room shrinks and fades as the dawn window opens (window itself lives in audio-archive).
 *  C · Video   → Index    : the candle room sinks and darkens, the parchment index slides over it, rows arrive in order.
 *
 * Every scrubbed tween moves one element with transform/opacity only. A dim layer is a real
 * element injected once, so nothing restyles a section root per frame.
 */
function dimLayer(section: HTMLElement) {
  let layer = section.querySelector<HTMLElement>(':scope > .section-exit-dim');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'section-exit-dim';
    layer.setAttribute('aria-hidden', 'true');
    section.appendChild(layer);
  }
  return layer;
}

export function useSectionTransitions() {
  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const $ = (s: string) => document.querySelector<HTMLElement>(s);
    const library = $('#library'), fatwas = $('#fatwas'), audio = $('#audio'), video = $('#video'), index = $('#digital-index');
    const layers: HTMLElement[] = [];
    const mm = gsap.matchMedia();

    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 768px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions ?? {};
      if (!motion) return;
      const recede = wide ? 0.98 : 0.99;

      // A · Library → Fatwas
      if (library && fatwas) {
        const dim = dimLayer(library); layers.push(dim);
        gsap.fromTo(dim, { opacity: 0 }, { opacity: 0.14, ease: 'none', scrollTrigger: { trigger: fatwas, start: 'top bottom', end: 'top 25%', scrub: 0.2 } });
      }

      // B · Fatwas → Audio
      const fatwasInner = fatwas?.querySelector<HTMLElement>('.fatwas-inner');
      if (fatwas && audio && fatwasInner) {
        const dim = dimLayer(fatwas); layers.push(dim);
        const tl = gsap.timeline({ scrollTrigger: { trigger: audio, start: 'top bottom', end: 'top 20%', scrub: 0.2 } });
        tl.fromTo(fatwasInner, { scale: 1, opacity: 1, transformOrigin: '50% 100%' }, { scale: recede - 0.02, opacity: 0.94, ease: 'power1.in' }, 0)
          .fromTo(dim, { opacity: 0 }, { opacity: 0.15, ease: 'power2.in' }, 0);
      }

      // C · Video → Digital index
      const videoShell = video?.querySelector<HTMLElement>('.video-shell');
      if (video && index && videoShell) {
        const dim = dimLayer(video); layers.push(dim);
        const tl = gsap.timeline({ scrollTrigger: { trigger: index, start: 'top bottom', end: 'top 15%', scrub: 0.2 } });
        tl.fromTo(videoShell, { scale: 1, yPercent: 0, transformOrigin: '50% 100%' }, { scale: recede, yPercent: -3, ease: 'power1.in' }, 0)
          .fromTo(dim, { opacity: 0 }, { opacity: 0.16, ease: 'none' }, 0);

        const rows = index.querySelectorAll<HTMLElement>('.digital-index-row');
        const title = index.querySelector<HTMLElement>('.digital-index-head');
        const stage = index.querySelector<HTMLElement>('.digital-index-stage');
        const enter = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 0.4 } });
        if (title) enter.from(title, { opacity: 0.9, y: 10, clearProps: 'opacity,transform' }, 0);
        if (stage) enter.from(stage, { opacity: 0.9, scale: 1.01, clearProps: 'opacity,transform' }, 0.1);
        if (rows.length) enter.from(rows, { opacity: 0.9, y: 8, stagger: 0.025, clearProps: 'opacity,transform' }, 0.18);
        enter.scrollTrigger?.kill();
        gsap.timeline({ scrollTrigger: { trigger: index, start: 'top 96%', once: true, onEnter: () => { enter.play(); } } });
        // Already past it (reload mid-page): show everything at once.
        if (index.getBoundingClientRect().top < window.innerHeight * 0.96) enter.progress(1);
      }
    });

    return () => {
      mm.revert();
      layers.forEach((l) => l.remove());
    };
  }, []);
}
