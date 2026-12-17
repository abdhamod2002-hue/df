/**
 * Single configuration source for Sheikh Muhammad Ali al-Sabouni's official YouTube channel.
 * Defaults to the verified official channel (@Eilo0o / UCaua8za4A8AULUZ6FEy1pVQ)
 * and can be overridden via environment variables if needed.
 */

export const DEFAULT_YOUTUBE_CHANNEL_ID = 'UCaua8za4A8AULUZ6FEy1pVQ';
export const DEFAULT_YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@Eilo0o';

const rawChannelUrl = process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL?.trim() ?? '';
const rawChannelId = process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID?.trim() ?? '';

export const YOUTUBE_CHANNEL_ID = rawChannelId || DEFAULT_YOUTUBE_CHANNEL_ID;
export const YOUTUBE_CHANNEL_URL = rawChannelUrl || DEFAULT_YOUTUBE_CHANNEL_URL;

export const IS_YOUTUBE_CHANNEL_CONFIGURED = Boolean(YOUTUBE_CHANNEL_URL);

export function getVideoWatchUrl(videoId: string, isDemo?: boolean): string | null {
  if (isDemo) return YOUTUBE_CHANNEL_URL;
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export function getVideoEmbedUrl(videoId: string, autoplay = true): string {
  const auto = autoplay ? '1' : '0';
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=${auto}&rel=0&modestbranding=1&hl=ar`;
}

export function getYoutubeThumbUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}
