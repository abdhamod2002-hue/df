import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getArabicHighlightSegments } from '../lib/arabic-search';
import type { MediaPlayback } from '../lib/media-playback';
import dynamic from 'next/dynamic';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { useLenis } from '../lib/motion/lenis-provider';
import { collapsiblePanelVariants } from '../lib/motion/motion-presets';
import {
  getVideoEmbedUrl,
  getVideoWatchUrl,
  IS_YOUTUBE_CHANNEL_CONFIGURED,
  YOUTUBE_CHANNEL_URL,
} from '../lib/video-config';
import {
  formatVideoDate,
  formatVideoDuration,
  getLatestVideos,
  searchVideos,
  suggestVideos,
  videoCategories,
  videoSearchExamples,
  type VideoCategory,
  type VideoItem,
} from '../lib/videos';
import { Icon } from './icon';
const VideoViewer = dynamic(() => import('./video-viewer').then((module) => module.VideoViewer), { ssr: false });

export type VideoFrame = {
  navigate(category?: VideoCategory | null): void;
};

type ActiveViewerState = {
  video: VideoItem;
  originRect: DOMRect | null;
  originElement: HTMLElement | null;
};

const PLAYLIST_LIMIT = 4;

function HighlightedTitle({ text, query }: { text: string; query: string }) {
  const segments = useMemo(() => getArabicHighlightSegments(text, query), [text, query]);
  return (
    <>
      {segments.map((seg, index) =>
        seg.match ? (
          <mark key={index} className="video-mark">
            {seg.text}
          </mark>
        ) : (
          <span key={index}>{seg.text}</span>
        ),
      )}
    </>
  );
}

export function VideoLibrarySection({
  ref,
  playback,
}: {
  ref: Ref<VideoFrame>;
  playback: MediaPlayback;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const playbackButtonRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const [entered, setEntered] = useState(false);
  const [liveLatest, setLiveLatest] = useState<VideoItem[] | null>(null);
  const [activeCategory, setActiveCategory] = useState<VideoCategory | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [viewer, setViewer] = useState<ActiveViewerState | null>(null);
  const [discoveryOpen, setDiscoveryOpen] = useState(true);
  const { scrollTo } = useLenis();

  // Sync latest videos from Sheikh Al-Sabouni's official YouTube channel (/api/videos)
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/videos?limit=12`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { mode?: string; items?: VideoItem[] } | null) => {
        const isLive = payload?.mode === 'youtube' || payload?.mode === 'live' || payload?.mode === 'rss';
        if (controller.signal.aborted || !isLive || !Array.isArray(payload?.items) || payload.items.length < 3) {
          return;
        }
        setLiveLatest(payload.items);
      })
      .catch(() => {
        // Keep verified official channel catalog cleanly
      });
    return () => controller.abort();
  }, []);

  // GSAP ScrollTrigger entrance reveal & Audio -> Video gradient bridge
  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const node = sectionRef.current;
    if (!node) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        if (isReduced) {
          setEntered(true);
          return;
        }

        ScrollTrigger.create({
          trigger: node,
          start: 'top 96%',
          end: 'bottom top',
          onEnter: () => setEntered(true),
          onEnterBack: () => setEntered(true),
          onRefresh: (self) => {
            if (self.isActive || self.progress > 0) setEntered(true);
          },
        });

        // Candlelight: the warm pool brightens as the room comes into view.
        const glow = glowRef.current;
        if (glow) {
          gsap.fromTo(glow, { opacity: 0.15, scale: 0.85 }, {
            opacity: 1, scale: 1, ease: 'none',
            scrollTrigger: { trigger: node, start: 'top bottom', end: 'top 15%', scrub: 0.2 },
          });
        }

        // The screen comes forward: stage panel grows out of a smaller rounded
        // window while the playlist slides in from its side. Plays once, so scrolling
        // back up never hides the player.
        const stage = node.querySelector<HTMLElement>('.video-stage-panel');
        const list = node.querySelector<HTMLElement>('.video-playlist-panel');
        const grid = node.querySelector<HTMLElement>('.video-cinema-grid');
        if (stage && grid) {
          const narrow = window.matchMedia('(max-width: 1023px)').matches;
          const tl = gsap.timeline({
            defaults: { duration: 0.45, ease: 'expo.out' },
            scrollTrigger: { trigger: grid, start: 'top 96%', once: true },
          });
          tl.fromTo(stage,
            { scale: 0.985, y: 12 },
            { scale: 1, y: 0, clearProps: 'transform' }, 0);
          if (list) {
            tl.fromTo(list, { x: narrow ? 0 : -10, y: 10, opacity: 0.9 },
              { x: 0, y: 0, opacity: 1, duration: 0.4, clearProps: 'transform,opacity' }, 0.05);
          }
        }
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  // 150ms debounce for Arabic search & live suggestions
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Dismiss suggestions dropdown on outside pointer click
  useEffect(() => {
    function handleOutside(event: PointerEvent) {
      if (searchWrapRef.current?.contains(event.target as Node)) return;
      setSuggestionsOpen(false);
      setActiveSuggestion(-1);
    }
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, []);

  // Release playback coordination on unmount
  useEffect(() => {
    return () => playback.release('video');
  }, [playback]);

  useImperativeHandle(
    ref,
    () => ({
      navigate(category?: VideoCategory | null) {
        if (category !== undefined) {
          setActiveCategory(category);
          setQuery('');
          setDebouncedQuery('');
          setDiscoveryOpen(true);
        }
        if (window.location.hash !== '#video') {
          window.history.pushState(null, '', '#video');
        }
        if (sectionRef.current) scrollTo(sectionRef.current);
      },
    }),
    [scrollTo],
  );

  const isSearching = debouncedQuery.trim().length > 0;
  const catalogSource = liveLatest && liveLatest.length >= 6 ? liveLatest : undefined;

  const playlistVideos = useMemo(() => {
    if (isSearching) {
      return searchVideos(debouncedQuery, activeCategory, catalogSource).slice(0, PLAYLIST_LIMIT);
    }
    return getLatestVideos(PLAYLIST_LIMIT, activeCategory, catalogSource);
  }, [isSearching, debouncedQuery, activeCategory, catalogSource]);

  const searchTotalMatches = useMemo(
    () => (isSearching ? searchVideos(debouncedQuery, activeCategory, catalogSource).length : 0),
    [isSearching, debouncedQuery, activeCategory, catalogSource],
  );

  const featuredVideo = useMemo(() => {
    if (!playlistVideos.length) return null;
    if (selectedId) {
      const match = playlistVideos.find((item) => item.id === selectedId);
      if (match) return match;
    }
    return playlistVideos[0];
  }, [playlistVideos, selectedId]);
  const featuredId = featuredVideo?.id;
  const isPlayingInline = Boolean(playingId && featuredId === playingId);

  const stopInlinePlay = useCallback(() => {
    if (!playingId) return;
    setPlayingId(null);
    playback.release('video');
  }, [playback, playingId]);

  useEffect(() => {
    if (playingId && playingId !== featuredId) stopInlinePlay();
  }, [featuredId, playingId, stopInlinePlay]);

  const suggestions = useMemo(
    () => suggestVideos(debouncedQuery, 5, activeCategory, catalogSource),
    [debouncedQuery, activeCategory, catalogSource],
  );
  const showSuggestions = suggestionsOpen && debouncedQuery.trim().length >= 2 && suggestions.length > 0;

  function selectSuggestion(video: VideoItem) {
    stopInlinePlay();
    setSelectedId(video.id);
    searchInputRef.current?.focus({ preventScroll: true });
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
  }

  function startInlinePlay(video: VideoItem) {
    playback.claim('video', () => setPlayingId(null));
    setPlayingId(video.id);
  }

  function playFromPlaylist(video: VideoItem) {
    setSelectedId(video.id);
    startInlinePlay(video);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      playbackButtonRef.current?.focus({ preventScroll: true });
      stageRef.current?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
    }
  }

  const openTheaterModal = useCallback(
    (video: VideoItem, trigger: HTMLElement | null) => {
      stopInlinePlay();
      const rect = stageRef.current?.getBoundingClientRect() ?? trigger?.getBoundingClientRect() ?? null;
      setSuggestionsOpen(false);
      setActiveSuggestion(-1);
      setViewer({
        video,
        originRect: rect,
        originElement: trigger,
      });
    },
    [stopInlinePlay],
  );

  const handleCloseViewer = useCallback(() => setViewer(null), []);

  const handleSelectRelated = useCallback((nextVideo: VideoItem) => {
    setSelectedId(nextVideo.id);
    setViewer((prev) => (prev ? { ...prev, video: nextVideo } : null));
  }, []);

  const handleClearSearch = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    searchInputRef.current?.focus({ preventScroll: true });
  }, []);

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      if (!showSuggestions) return;
      event.preventDefault();
      setActiveSuggestion((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      if (!showSuggestions) return;
      event.preventDefault();
      setActiveSuggestion((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === 'Enter') {
      if (showSuggestions && activeSuggestion >= 0 && suggestions[activeSuggestion]) {
        event.preventDefault();
        selectSuggestion(suggestions[activeSuggestion]);
      } else {
        setSuggestionsOpen(false);
        setActiveSuggestion(-1);
      }
    } else if (event.key === 'Escape') {
      if (showSuggestions) {
        event.preventDefault();
        setSuggestionsOpen(false);
        setActiveSuggestion(-1);
      } else if (query) {
        event.preventDefault();
        handleClearSearch();
      }
    }
  }

  const browseAllHref = isSearching
    ? `/videos?q=${encodeURIComponent(debouncedQuery.trim())}`
    : activeCategory
      ? `/videos?category=${encodeURIComponent(activeCategory)}`
      : '/videos';

  const featuredWatchUrl = featuredVideo ? getVideoWatchUrl(featuredVideo.id, featuredVideo.isDemo) : null;
  const featuredDate = featuredVideo ? formatVideoDate(featuredVideo.publishedAt) : '';
  const featuredDuration = featuredVideo ? formatVideoDuration(featuredVideo.durationSec) : '';

  return (
    <section
      id="video"
      ref={sectionRef}
      className="video-section"
      data-entered={entered ? 'true' : 'false'}
      aria-labelledby="video-title"
    >
      <div className="video-candle" ref={glowRef} aria-hidden="true" />
      <div className="video-shell">
        {/* Editorial Header */}
        <header className="video-header video-reveal" style={{ '--reveal-index': 0 } as CSSProperties}>
          <div className="video-header-copy">
            <h2 id="video-title">المكتبة المرئية</h2>
            <p className="video-subtitle">
              شاهد أحدث مجالس التفسير والدروس الفقهية والخطب المصوّرة مباشرةً من قناة فضيلة الشيخ محمد علي الصابوني الرسمية.
            </p>
          </div>
        </header>

        {/* Discovery: collapsed by default (shared expand grammar with Audio) */}
        <div
          className="video-controls video-reveal"
          style={{ '--reveal-index': 1 } as CSSProperties}
          data-open={discoveryOpen || isSearching || activeCategory ? 'true' : 'false'}
        >
          <AnimatePresence mode="wait" initial={false}>
            {!discoveryOpen && !isSearching && !activeCategory ? (
              <motion.button
                key="video-discovery-trigger"
                type="button"
                className="video-discovery-trigger"
                aria-expanded={false}
                aria-controls="video-discovery-panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => {
                  setDiscoveryOpen(true);
                  requestAnimationFrame(() => searchInputRef.current?.focus({ preventScroll: true }));
                }}
              >
                <Icon name="search" />
                ابحث أو صفِّ المرئيات
              </motion.button>
            ) : (
              <motion.div
                key="video-discovery-panel"
                id="video-discovery-panel"
                className="video-discovery-panel"
                variants={collapsiblePanelVariants}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
              >
              <div className="video-search-wrap" ref={searchWrapRef}>
                <form
                  className="video-search-bar"
                  role="search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setDebouncedQuery(query);
                    setSuggestionsOpen(false);
                    setActiveSuggestion(-1);
                  }}
                >
                  <span className="video-search-icon" aria-hidden="true">
                    <Icon name="search" />
                  </span>
                  <input
                    ref={searchInputRef}
                    type="search"
                    enterKeyHint="search"
                    role="combobox"
                    aria-label="ابحث في المكتبة المرئية"
                    aria-autocomplete="list"
                    aria-expanded={showSuggestions}
                    aria-controls={listboxId}
                    aria-activedescendant={
                      showSuggestions && activeSuggestion >= 0
                        ? `${listboxId}-opt-${activeSuggestion}`
                        : undefined
                    }
                    autoComplete="off"
                    placeholder="ابحث في الدروس والتفسير والخطب…"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSuggestionsOpen(true);
                      setActiveSuggestion(-1);
                    }}
                    onFocus={() => {
                      if (query.trim().length >= 2) setSuggestionsOpen(true);
                    }}
                    onKeyDown={handleSearchKeyDown}
                  />
                  {query && (
                    <button
                      type="button"
                      className="video-search-clear"
                      aria-label="مسح البحث"
                      onClick={handleClearSearch}
                    >
                      <Icon name="close" />
                    </button>
                  )}
                </form>

                {showSuggestions && (
                  <ul id={listboxId} className="video-suggestions" role="listbox" aria-label="اقتراحات المرئيات">
                    {suggestions.map((item, idx) => {
                      const isActive = idx === activeSuggestion;
                      return (
                        <li
                          key={item.id}
                          id={`${listboxId}-opt-${idx}`}
                          role="option"
                          aria-selected={isActive}
                          className={`video-suggestion-item${isActive ? ' is-active' : ''}`}
                        >
                          <button
                            type="button"
                            tabIndex={-1}
                            onMouseEnter={() => setActiveSuggestion(idx)}
                            onClick={() => selectSuggestion(item)}
                          >
                            <span className="video-suggestion-thumb">
                              <img src={item.thumbnail} alt="" width={120} height={68} loading="lazy" />
                            </span>
                            <span className="video-suggestion-copy">
                              <strong>
                                <HighlightedTitle text={item.title} query={debouncedQuery} />
                              </strong>
                              <small>
                                {item.category}
                                {item.series ? ` · ${item.series}` : ''}
                              </small>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="video-chips" role="group" aria-label="تصفية حسب التصنيف">
                <button
                  type="button"
                  className="video-chip"
                  aria-pressed={activeCategory === null}
                  onClick={() => {
                    setActiveCategory(null);
                    stopInlinePlay();
                  }}
                >
                  الكل
                </button>
                {videoCategories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    className="video-chip"
                    aria-pressed={activeCategory === category}
                    onClick={() => {
                      setActiveCategory(category);
                      stopInlinePlay();
                    }}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </motion.div>
            )}
          </AnimatePresence>
          <div className="video-header-actions">
            <Link href={browseAllHref} className="video-browse-all">
              <span>تصفّح الأرشيف</span>
              <Icon name="left" />
            </Link>
            {IS_YOUTUBE_CHANNEL_CONFIGURED && YOUTUBE_CHANNEL_URL && (
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="video-youtube-btn"
              >
                <span>يوتيوب</span>
                <Icon name="external" />
              </a>
            )}
          </div>
        </div>

        {/* Active Search Status */}
        {isSearching && (
          <div className="video-search-meta" role="status">
            <p>
              {searchTotalMatches > 0
                ? `عرض ${new Intl.NumberFormat('ar-EG').format(playlistVideos.length)} من أصل ${new Intl.NumberFormat('ar-EG').format(searchTotalMatches)} نتيجة لـ «${debouncedQuery.trim()}»`
                : `لا توجد مرئيات مطابقة لـ «${debouncedQuery.trim()}»`}
            </p>
            <div className="video-search-meta-actions">
              {searchTotalMatches > PLAYLIST_LIMIT && (
                <Link href={browseAllHref} className="video-inline-link">
                  عرض جميع النتائج
                </Link>
              )}
              <button type="button" className="video-inline-reset" onClick={handleClearSearch}>
                مسح البحث
              </button>
            </div>
          </div>
        )}

        {/* Featured Cinema Layout (RTL):
            - RIGHT (RTL start): 6-Video Selectable Playlist
            - LEFT  (RTL end):   Large 16:9 Featured Playable Video Stage */}
        {featuredVideo && playlistVideos.length > 0 ? (
          <div
            className="video-cinema-grid video-reveal"
            style={{ '--reveal-index': 2 } as CSSProperties}
          >
            {/* RIGHT COLUMN (RTL Start): 6-Video Playlist */}
            <aside className="video-playlist-panel" aria-label="قائمة المقاطع المرئية">
              <div className="video-playlist-head">
                <span className="video-playlist-heading">قائمة المقاطع</span>
                <span className="video-playlist-count">
                  {new Intl.NumberFormat('ar-EG').format(playlistVideos.length)} مقاطع
                </span>
              </div>

              <ul className="video-playlist-list">
                {playlistVideos.map((video, index) => {
                  const isCurrent = video.id === featuredVideo.id;
                  const published = formatVideoDate(video.publishedAt);
                  const dur = formatVideoDuration(video.durationSec);
                  return (
                    <li key={video.id} className={`video-playlist-row${isCurrent ? ' is-current' : ''}`}>
                      <button
                        type="button"
                        className="video-playlist-btn"
                        aria-pressed={isCurrent}
                        onClick={() => playFromPlaylist(video)}
                      >
                        <span className="video-playlist-index" aria-hidden="true">
                          {new Intl.NumberFormat('ar-EG', { minimumIntegerDigits: 2 }).format(index + 1)}
                        </span>
                        <span className="video-playlist-thumb" data-video-thumb={video.id}>
                          <img
                            src={video.thumbnail}
                            alt=""
                            width={160}
                            height={90}
                            loading="lazy"
                            decoding="async"
                          />
                          <span className="video-playlist-play-dot" aria-hidden="true">
                            <Icon name="play" />
                          </span>
                          {dur && (
                            <span className="video-playlist-dur">
                              <bdi>{dur}</bdi>
                            </span>
                          )}
                        </span>
                        <span className="video-playlist-copy">
                          <strong className="video-playlist-title">
                            {isSearching ? <HighlightedTitle text={video.title} query={debouncedQuery} /> : video.title}
                          </strong>
                          <span className="video-playlist-meta">
                            {video.category && <span>{video.category}</span>}
                            {video.category && published && <span aria-hidden="true">·</span>}
                            {published && <span>{published}</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* LEFT COLUMN (RTL End): Large Featured Cinema Player */}
            <article className="video-stage-panel">
              <div ref={stageRef} className="video-stage-frame" data-playing={isPlayingInline ? 'true' : 'false'}>
                {isPlayingInline ? (
                  <iframe
                    key={featuredVideo.id}
                    src={getVideoEmbedUrl(featuredVideo.id, true)}
                    title={featuredVideo.title}
                    className="video-stage-iframe"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <button
                    type="button"
                    className="video-stage-poster-btn"
                    aria-label={`تشغيل ${featuredVideo.title}`}
                    onClick={() => {
                      playbackButtonRef.current?.focus({ preventScroll: true });
                      startInlinePlay(featuredVideo);
                    }}
                  >
                    <img
                      src={featuredVideo.thumbnail}
                      alt=""
                      width={960}
                      height={540}
                      loading="lazy"
                      decoding="async"
                      className="video-stage-poster-img"
                    />
                    <span className="video-stage-scrim" aria-hidden="true" />
                    <span className="video-stage-play" aria-hidden="true">
                      <Icon name="play" />
                    </span>
                    <span className="video-stage-hint">اضغط للتشغيل المباشر</span>
                  </button>
                )}
              </div>

              <div className="video-stage-info">
                <div className="video-stage-meta">
                  {featuredVideo.category && <span className="video-stage-cat">{featuredVideo.category}</span>}
                  {featuredVideo.series && <span>{featuredVideo.series}</span>}
                  {featuredDate && <span>{featuredDate}</span>}
                  {featuredDuration && (
                    <span>
                      <bdi>{featuredDuration}</bdi>
                    </span>
                  )}
                </div>

                <h3 className="video-stage-title">{featuredVideo.title}</h3>
                <div className="video-stage-actions">
                  <button
                    ref={playbackButtonRef}
                    type="button"
                    className="video-stage-play-cta"
                    onClick={() => isPlayingInline ? stopInlinePlay() : startInlinePlay(featuredVideo)}
                  >
                    <Icon name={isPlayingInline ? 'close' : 'play'} />
                    <span>{isPlayingInline ? 'إيقاف التشغيل' : 'تشغيل المقطع'}</span>
                  </button>
                  <button
                    type="button"
                    className="video-stage-expand"
                    onClick={(event) => openTheaterModal(featuredVideo, event.currentTarget)}
                  >
                    <span>نافذة المشاهدة الكاملة</span>
                    <Icon name="left" />
                  </button>
                  {featuredWatchUrl && (
                    <a
                      href={featuredWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="video-stage-yt"
                    >
                      <span>شاهد على يوتيوب</span>
                      <Icon name="external" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          </div>
        ) : (
          <div className="video-empty">
            <h3>لم نجد مقطعاً بهذا العنوان</h3>
            <p>جرّب كلمة أقصر أو اختر أحد المواضيع المقترحة:</p>
            <div className="video-empty-examples">
              {videoSearchExamples.map((example) => (
                <button
                  key={example}
                  type="button"
                  className="video-chip"
                  onClick={() => {
                    setQuery(example);
                    setDebouncedQuery(example);
                    setSuggestionsOpen(false);
                  }}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {viewer && (
        <VideoViewer
          video={viewer.video}
          originRect={viewer.originRect}
          originElement={viewer.originElement}
          playback={playback}
          onSelectRelated={handleSelectRelated}
          onCloseComplete={handleCloseViewer}
        />
      )}
    </section>
  );
}
