import Link from 'next/link';
import Router from 'next/router';
import { useImperativeHandle, useRef, type Ref } from 'react';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { Icon } from './icon';

export type ContactFrame = {
  open(): void;
};

/**
 * The homepage's closing invitation. The conversation itself lives on /contact,
 * so every contact entry point on the site lands on that one page.
 */
export function ContactSection({ ref }: { ref: Ref<ContactFrame> }) {
  const sectionRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);

  useImperativeHandle(ref, () => ({ open() { void Router.push('/contact'); } }), []);

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        if (isReduced) {
          el.dataset.reveal = 'done';
          return;
        }
        el.dataset.reveal = 'pending';
        const photo = photoRef.current;
        if (photo) {
          gsap.fromTo(photo, { scale: 1.14, yPercent: -3 }, {
            scale: 1, yPercent: 3, ease: 'none',
            scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.2 },
          });
        }
        ScrollTrigger.create({
          trigger: el,
          start: 'top 96%',
          once: true,
          onEnter: () => { el.dataset.reveal = 'done'; },
        });
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  return (
    <section
      id="contact"
      ref={sectionRef}
      dir="rtl"
      lang="ar"
      className="contact-stage"
      aria-labelledby="contact-title"
    >
      <div className="contact-frame">
        <img
          className="contact-stage-photo"
          ref={photoRef}
          src="/images/graded/contact-kaaba.webp"
          alt="الكعبة المشرفة في المسجد الحرام بمكة المكرمة"
          width={1920}
          height={1072}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        <div className="contact-stage-scrim" aria-hidden="true" />

        <div className="contact-card-content">
          <div className="contact-stage-copy">
            <h2 id="contact-title"><span>لنبقِ هذا الإرث العلمي</span> <span>حيّاً للأجيال القادمة</span></h2>
            <p>هل واجهت خطأ في الأرشيف أو لديك ملاحظة أو مساهمة؟ يسعدنا تواصلك معنا.</p>
          </div>

          <Link className="contact-launch" href="/contact">
            <span className="contact-launch-label">تواصل معنا</span>
            <span className="contact-launch-arrow" aria-hidden="true">
              <Icon name="arrow" />
            </span>
          </Link>
        </div>
      </div>

    </section>
  );
}
