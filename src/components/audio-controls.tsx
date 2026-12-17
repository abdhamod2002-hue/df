import { useRef, useState, type CSSProperties } from 'react';
import type { AudioPlayer } from '../lib/audio-player';
import { mediaTime } from '../lib/media-library';
import { Icon } from './icon';

/*
 * Playback controls shared by the homepage section, /audio and the dock. Media controls are not
 * mirrored in RTL (Apple HIG, Material): time runs left to right, so the whole transport is dir="ltr".
 */

const ar = (n: number) => n.toLocaleString('ar-EG');

/** Draggable timeline. While the thumb is held, the time follows the finger and is applied on release. */
export function SeekBar({ player, className = '', peaks, bars = 64 }: { player: AudioPlayer; className?: string; peaks?: string; bars?: number }) {
  const total = player.lengthOf(player.current);
  const holding = useRef(false);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? Math.min(player.position, total);
  const progress = total ? Math.min(1, shown / total) : 0;
  const levels = peaks ? peaks.split('').map(Number) : [];
  const low = levels.length ? Math.min(...levels) : 0;
  const high = levels.length ? Math.max(...levels) : 9;

  function commit(value: number) {
    holding.current = false;
    setDrag(null);
    player.seek(value);
  }

  return (
    <div className={`pl-seek ${peaks !== undefined ? 'pl-seek-wave' : ''} ${className}`} dir="ltr" data-dragging={drag !== null || undefined}
      style={{ '--p': progress } as CSSProperties}>
      {peaks !== undefined && (
        <span className="pl-wave" aria-hidden="true">
          {Array.from({ length: bars }, (_, i) => {
            const peak = peaks[Math.floor((i / bars) * (peaks.length - 1))];
            const h = peak ? 0.22 + ((Number(peak) - low) / Math.max(1, high - low)) * 0.78 : 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
            return <i key={i} style={{ '--h': h.toFixed(2) } as CSSProperties} data-past={(i + 0.5) / bars <= progress || undefined} />;
          })}
        </span>
      )}
      <span className="pl-track" aria-hidden="true"><span className="pl-fill" /></span>
      <input
        type="range" min={0} max={Math.max(1, Math.round(total))} step={1} value={Math.round(shown)}
        aria-label="موضع التشغيل" aria-valuetext={`${mediaTime(shown)} من ${mediaTime(total)}`}
        onPointerDown={() => { holding.current = true; }}
        onChange={(e) => { const v = Number(e.target.value); if (holding.current) setDrag(v); else player.seek(v); }}
        onPointerUp={(e) => commit(Number(e.currentTarget.value))}
        onPointerCancel={(e) => commit(Number(e.currentTarget.value))}
        onBlur={() => { if (holding.current && drag !== null) commit(drag); }}
      />
      {drag !== null && <span className="pl-seek-tip" aria-hidden="true">{mediaTime(drag)}</span>}
    </div>
  );
}

export function SeekTimes({ player }: { player: AudioPlayer }) {
  const total = player.lengthOf(player.current);
  return (
    <div className="pl-times" dir="ltr">
      <span>{mediaTime(player.position)}</span>
      <span>-{mediaTime(Math.max(0, total - player.position))}</span>
    </div>
  );
}

export function AudioTransport({ player, size = 'lg', onPlay }: { player: AudioPlayer; size?: 'lg' | 'sm'; onPlay?: () => void }) {
  const { playing, loading } = player;
  return (
    <div className={`pl-transport pl-${size}`} dir="ltr">
      <button type="button" className="pl-btn pl-track-btn" aria-label="التسجيل السابق" onClick={player.previous}><Icon name="trackPrev" /></button>
      <button type="button" className="pl-btn pl-jump" aria-label="رجوع ١٥ ثانية" onClick={() => player.seek(player.position - 15)}>
        <Icon name="back15" /><span>15</span>
      </button>
      <button type="button" className="pl-main" aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'} data-loading={(loading && playing) || undefined}
        onClick={() => { onPlay?.(); player.toggle(); }}>
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      <button type="button" className="pl-btn pl-jump" aria-label="تقديم ١٥ ثانية" onClick={() => player.seek(player.position + 15)}>
        <Icon name="forward15" /><span>15</span>
      </button>
      <button type="button" className="pl-btn pl-track-btn" aria-label="التسجيل التالي" disabled={!player.hasNext} onClick={player.next}><Icon name="trackNext" /></button>
    </div>
  );
}

export function VolumeControl({ player }: { player: AudioPlayer }) {
  const level = player.muted ? 0 : player.volume;
  return (
    <div className="pl-volume" dir="ltr">
      <button type="button" className="pl-btn" aria-label={level ? 'كتم الصوت' : 'إلغاء الكتم'} onClick={player.toggleMute}>
        <Icon name={level ? 'volume' : 'volumeOff'} />
      </button>
      <span className="pl-volume-range" style={{ '--p': level } as CSSProperties}>
        <span className="pl-track" aria-hidden="true"><span className="pl-fill" /></span>
        <input type="range" min={0} max={1} step={0.02} value={level} aria-label="مستوى الصوت" aria-valuetext={`${ar(Math.round(level * 100))}٪`}
          onChange={(e) => player.setVolume(Number(e.target.value))} />
      </span>
    </div>
  );
}

export function RateButton({ player }: { player: AudioPlayer }) {
  return (
    <button type="button" className="pl-rate" aria-label={`سرعة التشغيل ${player.rate}، اضغط للتغيير`} onClick={player.nextRate}>
      <bdi>{player.rate}×</bdi>
    </button>
  );
}

export function ReadButton({ player }: { player: AudioPlayer }) {
  return (
    <button type="button" className="pl-read" onClick={player.openReading} aria-haspopup="dialog">
      <span className="pl-read-lines" aria-hidden="true"><i /><i /><i /></span>
      تابع القراءة
    </button>
  );
}
