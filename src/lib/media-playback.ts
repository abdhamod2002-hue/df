type MediaKind = 'audio' | 'video';
const claimEvent = 'sabouni-media-claim';

export function createMediaPlayback() {
  let owner: { kind: MediaKind; suspend: () => void } | undefined;
  const positions = new Map<string, number>();
  const prefix = 'sabouni-media-position:';
  const id = Math.random().toString(36).slice(2);

  // Pages keep their own coordinator, and the site-wide audio player has another. They tell each
  // other when they start, so a video anywhere pauses the audio and the audio pauses a video.
  if (typeof window !== 'undefined') {
    window.addEventListener(claimEvent, (event) => {
      const { kind, from } = (event as CustomEvent<{ kind: MediaKind; from: string }>).detail;
      if (from === id || !owner || owner.kind === kind) return;
      const previous = owner;
      owner = undefined;
      previous.suspend();
    });
  }

  return {
    claim(kind: MediaKind, suspend: () => void) {
      const previous = owner;
      owner = { kind, suspend };
      if (previous && previous.kind !== kind) previous.suspend();
      window.dispatchEvent(new CustomEvent(claimEvent, { detail: { kind, from: id } }));
    },
    release(kind: MediaKind) {
      if (kind === owner?.kind) owner = undefined;
    },
    position(id: string) {
      const cached = positions.get(id);
      if (cached !== undefined) return cached;
      let saved = 0;
      try {
        const value = Number(window.localStorage.getItem(prefix + id));
        if (Number.isFinite(value) && value >= 0) saved = value;
      } catch {
        // Playback remains available when storage is disabled.
      }
      positions.set(id, saved);
      return saved;
    },
    remember(id: string, value: number) {
      if (!Number.isFinite(value) || value < 0) return;
      const seconds = Math.floor(value);
      if (positions.get(id) === seconds) return;
      positions.set(id, seconds);
      try {
        window.localStorage.setItem(prefix + id, String(seconds));
      } catch {
        // The current page can still resume from the in-memory position.
      }
    },
  };
}

export type MediaPlayback = ReturnType<typeof createMediaPlayback>;
