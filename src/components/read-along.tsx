import { useEffect, useRef } from 'react';
import type { AudioPlayer } from '../lib/audio-player';
import { AudioTransport, SeekBar, SeekTimes } from './audio-controls';
import { AudioTranscript } from './audio-transcript';
import { Icon } from './icon';

/*
 * «تابع القراءة»: the recording and its text together, over whatever page the listener is on.
 * A modal <dialog> (Esc and focus handled natively; Lenis pauses while a dialog is open).
 * Centred sheet on desktop, a sheet rising from the bottom on phones.
 */
export function ReadAlong({ player, open, onClose }: { player: AudioPlayer; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="ra" dir="rtl" lang="ar" aria-labelledby={open ? 'ra-title' : undefined}
      onClose={onClose} onCancel={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {open && (
        <div className="ra-sheet">
          <header className="ra-head">
            <div className="ra-head-text">
              <p className="ra-kicker">{player.playing ? 'يُستمع الآن' : 'تابع القراءة'}</p>
              <h2 id="ra-title">{player.current.title}</h2>
            </div>
            <button type="button" className="ra-close" aria-label="إغلاق نافذة القراءة" onClick={onClose}><Icon name="close" /></button>
          </header>
          <AudioTranscript player={player} />
          <footer className="ra-player">
            <SeekBar player={player} />
            <SeekTimes player={player} />
            <AudioTransport player={player} size="sm" />
          </footer>
        </div>
      )}
    </dialog>
  );
}
