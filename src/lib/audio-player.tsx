import Link from 'next/link';
import { useRouter } from 'next/router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../components/icon';
import { AudioTransport, ReadButton, SeekBar, VolumeControl } from '../components/audio-controls';
import { ReadAlong } from '../components/read-along';
import { audioLibrary, mediaTime, type AudioRecording } from './media-library';
import { createMediaPlayback } from './media-playback';

/*
 * One player for the whole site. The <audio> element lives in the app shell, so a recording keeps
 * playing between pages, and every surface (the homepage section, /audio, the dock) drives the same one.
 */

export const playbackRates = [1, 1.25, 1.5, 2, 0.75];
const volumeKey = 'sabouni-audio-volume';

export type AudioPlayer = {
  current: AudioRecording;
  started: boolean;
  playing: boolean;
  loading: boolean;
  failed: boolean;
  position: number;
  rate: number;
  volume: number;
  muted: boolean;
  saved: Record<string, number>;
  hasNext: boolean;
  lengthOf(r: AudioRecording): number;
  choose(r: AudioRecording): void;
  toggle(): void;
  pause(): void;
  seek(to: number): void;
  next(): void;
  previous(): void;
  nextRate(): void;
  setVolume(v: number): void;
  toggleMute(): void;
  /** Stop and put the player away entirely (the dock's ×). */
  close(): void;
  openReading(): void;
  /** The live playhead, for work that needs more than the ~4 Hz timeupdate (word highlighting). */
  time(): number;
  setStageVisible(visible: boolean): void;
};

const Context = createContext<AudioPlayer | null>(null);

export function useAudioPlayer() {
  const value = useContext(Context);
  if (!value) throw new Error('useAudioPlayer needs AudioPlayerProvider');
  return value;
}

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const audio = useRef<HTMLAudioElement>(null);
  const playback = useMemo(() => (typeof window === 'undefined' ? null : createMediaPlayback()), []);
  const [current, setCurrent] = useState<AudioRecording>(audioLibrary[0]);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [position, setPosition] = useState(0);
  const [lengths, setLengths] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<Record<string, number>>({});
  const [rate, setRate] = useState(1);
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [stageVisible, setStageVisible] = useState(false);
  const [reading, setReading] = useState(false);
  const currentRef = useRef(current);
  currentRef.current = current;

  const lengthOf = useCallback((r: AudioRecording) => lengths[r.id] ?? r.duration, [lengths]);

  // Where the listener stopped in each recording, and the volume they left it at.
  useEffect(() => {
    if (!playback) return;
    setSaved(Object.fromEntries(audioLibrary.map((r) => [r.id, playback.position(r.id)])));
    setPosition(playback.position(audioLibrary[0].id));
    try {
      const v = Number(window.localStorage.getItem(volumeKey));
      if (window.localStorage.getItem(volumeKey) !== null && Number.isFinite(v)) setVolumeState(Math.min(1, Math.max(0, v)));
    } catch { /* storage disabled */ }
  }, [playback]);

  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = volume;
    audio.current.muted = muted;
  }, [volume, muted]);

  // One voice at a time: another <audio>/<video> on the page pauses this one.
  useEffect(() => {
    const onPlay = (event: Event) => {
      if (event.target !== audio.current && audio.current && !audio.current.paused) audio.current.pause();
    };
    document.addEventListener('play', onPlay, true);
    return () => document.removeEventListener('play', onPlay, true);
  }, []);

  const remember = useCallback((at = audio.current?.currentTime ?? 0) => {
    if (!playback || at < 1) return;
    const id = currentRef.current.id;
    playback.remember(id, at);
    setSaved((s) => (s[id] === Math.floor(at) ? s : { ...s, [id]: Math.floor(at) }));
  }, [playback]);

  useEffect(() => {
    const leave = () => remember();
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, [remember]);

  const resumeAt = useCallback((media: HTMLAudioElement, at: number) => {
    media.addEventListener('loadedmetadata', () => { if (at && at < media.duration - 5) media.currentTime = at; }, { once: true });
  }, []);

  const start = useCallback(async (media: HTMLAudioElement) => {
    if (!media.getAttribute('src')) {
      media.src = currentRef.current.streams.original;
      resumeAt(media, saved[currentRef.current.id] ?? 0);
    }
    media.playbackRate = rate;
    setStarted(true);
    setLoading(true);
    try { await media.play(); setFailed(false); } catch (e) { if ((e as Error).name !== 'AbortError') setFailed(true); }
    setLoading(false);
  }, [rate, resumeAt, saved]);

  const choose = useCallback((r: AudioRecording) => {
    const media = audio.current;
    if (!media) return;
    if (r.id === currentRef.current.id && media.getAttribute('src')) {
      if (media.paused) void start(media); else media.pause();
      return;
    }
    remember();
    setCurrent(r);
    currentRef.current = r;
    setFailed(false);
    setPosition(saved[r.id] ?? 0);
    media.src = r.streams.original;
    resumeAt(media, saved[r.id] ?? 0);
    void start(media);
  }, [remember, resumeAt, saved, start]);

  const toggle = useCallback(() => {
    const media = audio.current;
    if (!media) return;
    if (media.paused) void start(media); else media.pause();
  }, [start]);

  const pause = useCallback(() => { audio.current?.pause(); }, []);

  const seek = useCallback((to: number) => {
    const media = audio.current;
    const total = lengths[currentRef.current.id] ?? currentRef.current.duration;
    const target = Math.max(0, Math.min(total - 0.5, to));
    setPosition(target);
    if (!media) return;
    if (media.getAttribute('src') && media.readyState > 0) { media.currentTime = target; return; }
    // Not loaded yet: remember the spot, so pressing play starts from it.
    setSaved((s) => ({ ...s, [currentRef.current.id]: target }));
  }, [lengths]);

  const index = audioLibrary.findIndex((r) => r.id === current.id);
  const nextUp = audioLibrary[index + 1];
  const before = audioLibrary[index - 1];

  const next = useCallback(() => { if (nextUp) choose(nextUp); }, [choose, nextUp]);
  const previous = useCallback(() => {
    const at = audio.current?.currentTime ?? 0;
    if (at > 3 || !before) seek(0); else choose(before);
  }, [before, choose, seek]);

  const nextRate = useCallback(() => {
    setRate((value) => {
      const n = playbackRates[(playbackRates.indexOf(value) + 1) % playbackRates.length];
      if (audio.current) audio.current.playbackRate = n;
      return n;
    });
  }, []);

  const setVolume = useCallback((v: number) => {
    const clean = Math.min(1, Math.max(0, v));
    setVolumeState(clean);
    setMuted(clean === 0);
    try { window.localStorage.setItem(volumeKey, String(clean)); } catch { /* storage disabled */ }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      if (m && volume === 0) setVolumeState(0.6);
      return !m;
    });
  }, [volume]);

  const close = useCallback(() => {
    const media = audio.current;
    if (media) { remember(); media.pause(); }
    setReading(false);
    setStarted(false);
    setLoading(false);
  }, [remember]);

  const openReading = useCallback(() => setReading(true), []);

  // Whoever starts last plays: audio here tells the page's video players, and they tell it.
  useEffect(() => {
    if (playing && playback) playback.claim('audio', () => audio.current?.pause());
  }, [playing, playback]);

  const time = useCallback(() => audio.current?.currentTime ?? 0, []);

  const value = useMemo<AudioPlayer>(() => ({
    current, started, playing, loading, failed, position, rate, volume, muted, saved, hasNext: Boolean(nextUp),
    lengthOf, choose, toggle, pause, seek, next, previous, nextRate, setVolume, toggleMute, close, openReading, time, setStageVisible,
  }), [current, started, playing, loading, failed, position, rate, volume, muted, saved, nextUp, lengthOf, choose, toggle, pause, seek, next, previous, nextRate, setVolume, toggleMute, close, openReading, time]);

  const total = lengthOf(current);
  const onAudioPage = router.pathname === '/audio';
  const dockShown = started && (playing || position > 1) && !stageVisible && !reading;

  return (
    <Context.Provider value={value}>
      {children}
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => { setPlaying(false); remember(); }}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onError={() => { if (audio.current?.getAttribute('src')) { setFailed(true); setLoading(false); } }}
        onLoadedMetadata={(e) => { const d = Math.round(e.currentTarget.duration); const id = currentRef.current.id; if (d) setLengths((l) => ({ ...l, [id]: d })); }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setPosition(t);
          if (Math.floor(t) % 10 === 0) remember(t);
        }}
        onEnded={() => {
          playback?.remember(currentRef.current.id, 0);
          setSaved((s) => ({ ...s, [currentRef.current.id]: 0 }));
          if (nextUp) choose(nextUp);
        }}
      />
      <div className="aud-dock" data-shown={dockShown || undefined} aria-hidden={!dockShown || undefined} inert={!dockShown || undefined} dir="rtl" lang="ar" role="region" aria-label="المشغّل">
        <SeekBar className="aud-dock-seek" player={value} />
        <div className="aud-dock-row">
          <div className="aud-dock-text">
            <strong>{current.title}</strong>
            <bdi>{mediaTime(position)} / {mediaTime(total)}</bdi>
          </div>
          <AudioTransport player={value} size="sm" />
          <div className="aud-dock-end">
            <ReadButton player={value} />
            <VolumeControl player={value} />
            {!onAudioPage && <Link className="aud-dock-open" href="/audio">المكتبة الصوتية</Link>}
            <button type="button" className="pl-btn aud-dock-close" aria-label="إغلاق المشغّل وإيقاف الصوت" onClick={close}><Icon name="close" /></button>
          </div>
        </div>
      </div>
      <ReadAlong player={value} open={reading} onClose={() => setReading(false)} />
    </Context.Provider>
  );
}
