import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import Link from 'next/link';
import { audioRecordings, mediaTime, searchMedia } from '../lib/media-library';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import type { MediaPlayback } from '../lib/media-playback';
import { useAudioPlayer } from '../lib/audio-player';
import { AudioTransport, RateButton, ReadButton, SeekBar, SeekTimes, VolumeControl } from './audio-controls';
import { Icon } from './icon';
import { MediaResultsStatus } from './media-search';

export type AudioFrame = Record<string, never>;

const AUDIO_SHELVES = [
  { category: 'كتاب صوتي', label: 'كتب صوتية' },
  { category: 'مجلس مسجّل', label: 'مجالس' },
] as const;

export function AudioArchive({ ref, playback }: { ref: Ref<AudioFrame>; playback: MediaPlayback }) {
  const section = useRef<HTMLElement>(null);
  const feature = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLImageElement>(null);
  const player = useAudioPlayer();
  const { current: recording, playing, loading, failed, position, saved, started, setStageVisible } = player;
  const [query, setQuery] = useState('');
  const [shelf, setShelf] = useState<string | null>(null);

  const shelves = AUDIO_SHELVES.map((entry) => ({ ...entry, count: audioRecordings.filter((item) => item.category === entry.category).length }));
  // Same grammar as the video library: the shelf filter and the search work together.
  const onShelf = shelf ? audioRecordings.filter((item) => item.category === shelf) : audioRecordings;
  const items = query.trim() ? searchMedia(onShelf, query) : onShelf;
  const searchField = useRef<HTMLInputElement>(null);
  const resumePosition = started ? position : saved[recording.id] ?? 0;

  // While the full player is on screen the site-wide dock stays away.
  useEffect(() => {
    const el = feature.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setStageVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    return () => { observer.disconnect(); setStageVisible(false); };
  }, [setStageVisible]);

  useImperativeHandle(ref, () => ({}), []);

  // Scroll story: the dawn photograph opens from an inset window to full bleed
  // while it settles in scale (scrubbed), then the title, player and list arrive once.
  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const room = section.current;
    const photo = backdrop.current;
    const frame = photo?.parentElement;
    if (!room || !photo || !frame) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
        mobile: '(max-width: 720px)',
      },
      (context) => {
        if (context.conditions?.isReduced) {
          room.dataset.reveal = 'done';
          return;
        }
        const mobile = Boolean(context.conditions?.mobile);
        room.dataset.reveal = 'pending';

        gsap.timeline({
          // Fully open by the time the title reaches the upper third, so the whole
          // photograph is visible before the visitor finishes reading the section.
          scrollTrigger: { trigger: room, start: 'top bottom', end: mobile ? 'top 55%' : 'top 35%', scrub: 0.2 },
        })
          .fromTo(frame,
            { opacity: 0.85 }, { opacity: 1, ease: 'none' }, 0)
          .fromTo(photo, { scale: 1.16, yPercent: 6 }, { scale: 1.06, yPercent: 0, ease: 'none' }, 0);

        // Drift continues from exactly where the opening ended (yPercent 0, scale 1.06).
        // A plain .to() captured the photo's *initial* yPercent (6) at creation, so the
        // image snapped back 6% the moment this range began: the visible "shake".
        gsap.fromTo(photo, { yPercent: 0 }, {
          yPercent: -7,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: { trigger: room, start: 'top top', end: 'bottom top', scrub: 0.2 },
        });

        ScrollTrigger.create({
          trigger: room,
          start: 'top 96%',
          once: true,
          onEnter: () => { room.dataset.reveal = 'done'; },
        });
      },
    );
    return () => {
      mm.revert();
      delete room.dataset.reveal;
    };
  }, []);

  return (
    <section id="audio" className="audio-archive" ref={section} aria-labelledby="audio-title">
      <div className="audio-backdrop" aria-hidden="true">
        <img ref={backdrop} src="/images/graded/audio-dawn.webp?v=2" alt="" width="1920" height="1080" loading="lazy" decoding="async" />
      </div>
      <div className="audio-room">
        <header className="media-heading audio-heading">
          <div>
            <h2 id="audio-title"><span>المكتبة الصوتية</span></h2>
            <p>استمع إلى قراءات من مؤلفات الشيخ ومجالس من الأرشيف.</p>
          </div>
        </header>
        {/* The same toolbar as the video library: the search is always open (no click to reveal it),
            then the shelves, then the way to the full audio library. */}
        <div className="video-controls audio-controls">
          <form className="video-search-wrap" role="search" aria-label="ابحث في الصوتيات" onSubmit={(event) => {
            event.preventDefault();
            if (query.trim()) document.getElementById('audio-results-status')?.focus();
          }} onKeyDown={(event) => {
            if (event.key === 'Escape' && query) { event.preventDefault(); setQuery(''); }
          }}>
            <label className="video-search-bar">
              <span className="video-search-icon" aria-hidden="true"><Icon name="search" /></span>
              <input ref={searchField} type="search" enterKeyHint="search" dir="rtl" autoComplete="off" aria-label="ابحث في الصوتيات"
                aria-controls="audio-results-status" placeholder="ابحث في الكتب الصوتية والمجالس..." value={query}
                onChange={(event) => setQuery(event.target.value)} />
              {query && <button type="button" className="video-search-clear" aria-label="مسح البحث" onClick={() => {
                setQuery('');
                searchField.current?.focus({ preventScroll: true });
              }}><Icon name="close" /></button>}
            </label>
          </form>
          <div className="video-chips" role="group" aria-label="تصفية التسجيلات">
            <button type="button" className="video-chip" aria-pressed={shelf === null} onClick={() => setShelf(null)}>الكل</button>
            {shelves.map((entry) => <button key={entry.category} type="button" className="video-chip" aria-pressed={shelf === entry.category}
              onClick={() => setShelf(entry.category)}>{entry.label}</button>)}
          </div>
          <div className="video-header-actions">
            <Link className="video-browse-all" href="/audio"><span>الكتاب الصوتي كاملاً</span><Icon name="left" /></Link>
          </div>
        </div>
        <div className="audio-layout">
          <article className="audio-feature" ref={feature} aria-labelledby="audio-recording-title">
            <div className="audio-feature-intro">
              <div className="audio-portrait"><img src="/images/portrait-760.webp" decoding="async" alt="" width="1165" height="1350" loading="lazy" /></div>
              <div className="audio-feature-copy" aria-live="polite">
                <p className="media-category">{playing ? 'يُستمع الآن' : recording.category}</p>
                <h3 id="audio-recording-title">{recording.title}</h3>
                <p>{recording.credit}</p>
              </div>
            </div>
            <div className="audio-player">
              <SeekBar player={player} peaks={recording.peaks ?? ''} bars={64} />
              <SeekTimes player={player} />
              <div className="audio-actions">
                <AudioTransport player={player} />
                <div className="audio-settings">
                  <RateButton player={player} />
                  <VolumeControl player={player} />
                </div>
              </div>
            </div>
            <footer className="audio-source">
              <ReadButton player={player} />
              <a href={recording.source} target="_blank" rel="noopener">مصدر التسجيل <Icon name="external" /></a>
              <p role="status">{failed ? 'تعذّر التشغيل. أعد المحاولة أو افتح المصدر.' : loading && playing ? 'جارٍ تحميل التسجيل…' : ''}</p>
              {!playing && resumePosition > 1 && !failed && <span className="audio-resume" role="note">متابعة من <bdi>{mediaTime(resumePosition)}</bdi></span>}
            </footer>
          </article>
          <section className="audio-index" aria-labelledby="audio-index-title">
            <div className="video-playlist-head">
              <h3 id="audio-index-title" className="video-playlist-heading">{query.trim() ? 'نتائج البحث' : 'قائمة التسجيلات'}</h3>
              <span className="video-playlist-count">{new Intl.NumberFormat('ar-EG').format(items.length)} تسجيلات</span>
            </div>
            <MediaResultsStatus id="audio-results-status" query={query} count={items.length} />
            <ul>{items.map((entry) => {
              const active = started && recording.id === entry.id;
              return <li key={entry.id}>
                <button type="button" aria-current={active ? 'true' : undefined}
                  aria-label={`${active && playing ? 'إيقاف' : 'تشغيل'} ${entry.title}`} onClick={() => player.choose(entry)}>
                  <span className="audio-row-icon"><Icon name={active && playing ? 'pause' : 'play'} /></span>
                  <span className="media-row-copy"><strong>{entry.title}</strong><small>{entry.category}{entry.series && entry.series !== entry.title && ` · ${entry.series}`}</small></span>
                  <bdi>{mediaTime(entry.duration)}</bdi>
                </button>
              </li>;
            })}</ul>
          </section>
        </div>
      </div>
    </section>
  );
}
