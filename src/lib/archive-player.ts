type ArchivePlayer = {
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
  getPlayerState?(): number;
  getCurrentTime(): number;
  getDuration(): number;
  loadVideoById(args: { videoId: string; startSeconds: number }): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
};

type ArchiveApi = {
  Player: new (target: HTMLIFrameElement, options: {
    events: {
      onReady(event: { target: ArchivePlayer }): void;
      onStateChange(event: { data: number }): void;
      onError(): void;
      onAutoplayBlocked?(): void;
    };
  }) => ArchivePlayer;
};

type ArchiveWindow = Window & {
  YT?: ArchiveApi;
  onYouTubeIframeAPIReady?: () => void;
};

let pendingApi: Promise<ArchiveApi> | undefined;

export function loadArchiveApi(): Promise<ArchiveApi> {
  const host = window as ArchiveWindow;
  if (host.YT?.Player) return Promise.resolve(host.YT);
  if (pendingApi) return pendingApi;

  pendingApi = new Promise<ArchiveApi>((resolve, reject) => {
    const oldCallback = host.onYouTubeIframeAPIReady;
    const script = document.createElement('script');

    function cleanup() {
      window.clearTimeout(timeout);
      host.onYouTubeIframeAPIReady = oldCallback;
      script.onerror = null;
    }

    function fail() {
      cleanup();
      script.remove();
      reject(new Error('Unable to load the YouTube IFrame API'));
    }

    const timeout = window.setTimeout(fail, 8000);
    host.onYouTubeIframeAPIReady = () => {
      if (host.YT?.Player) {
        cleanup();
        resolve(host.YT);
      } else {
        fail();
      }
      oldCallback?.();
    };

    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  }).catch((error) => {
    pendingApi = undefined;
    throw error;
  });

  return pendingApi;
}
