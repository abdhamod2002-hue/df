import type { NextApiRequest, NextApiResponse } from 'next';
import { DEFAULT_YOUTUBE_CHANNEL_ID, getYoutubeThumbUrl } from '../../lib/video-config';
import type { VideoCategory, VideoItem } from '../../lib/videos';

type CacheEntry = {
  expiresAt: number;
  payload: ApiResponse;
};

type ApiResponse = {
  mode: 'youtube' | 'rss';
  fetchedAt: string;
  partial: boolean;
  items: VideoItem[];
  nextPageToken: string | null;
};

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

function remember(key: string, payload: ApiResponse) {
  const now = Date.now();
  for (const [id, entry] of cache) if (entry.expiresAt <= now) cache.delete(id);
  if (cache.size >= 100) cache.delete(cache.keys().next().value!);
  cache.set(key, { expiresAt: now + CACHE_TTL_MS, payload });
}

function parseIsoDuration(iso?: string): number | undefined {
  if (!iso) return undefined;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return undefined;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  return h * 3600 + m * 60 + s;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function inferCategory(title: string): VideoCategory {
  if (/زواج|نكاح|الوزن|الكيل|الزكاة|الصيام|فقه|حكم|أحكام/.test(title)) return 'فقه';
  if (/خطبة|التوبة|رحمة|كلمة|موعظة/.test(title)) return 'خطب';
  if (/تفسير|سورة|القرآن|البعث|قيام الليل|آية|أفراح/.test(title)) return 'تفسير';
  return 'دروس';
}

function cleanVideoTitle(raw: string): string {
  return decodeXmlEntities(raw).replace(/#shorts\b/gi, '').replace(/\s+/g, ' ').trim();
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse | { error: string }>) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const channelId = process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID?.trim() || DEFAULT_YOUTUBE_CHANNEL_ID;
  const pageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.slice(0, 64) : '';
  const maxResults = Math.min(24, Math.max(6, Math.trunc(Number(req.query.limit)) || 12));
  const cacheKey = `${apiKey ? 'api' : 'rss'}:${channelId}:${pageToken}:${maxResults}`;

  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).json(cached.payload);
    return;
  }

  const signal = AbortSignal.timeout(8000);
  function unavailable() {
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).json({ error: 'تعذّر تحديث المقاطع حالياً.' });
  }

  // Path 1: YouTube Data API v3 when YOUTUBE_API_KEY is configured
  if (apiKey) {
    try {
      const uploadsPlaylistId = channelId.startsWith('UC') ? `UU${channelId.slice(2)}` : channelId;
      const listUrl = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      listUrl.searchParams.set('part', 'snippet,contentDetails');
      listUrl.searchParams.set('playlistId', uploadsPlaylistId);
      listUrl.searchParams.set('maxResults', String(maxResults));
      listUrl.searchParams.set('key', apiKey);
      if (pageToken) listUrl.searchParams.set('pageToken', pageToken);

      const listRes = await fetch(listUrl.toString(), { signal });
      if (listRes.ok) {
        const listJson = (await listRes.json()) as {
          nextPageToken?: string;
          items?: Array<{
            contentDetails?: { videoId?: string; videoPublishedAt?: string };
            snippet?: {
              title?: string;
              description?: string;
              publishedAt?: string;
              thumbnails?: { maxres?: { url: string }; high?: { url: string }; medium?: { url: string } };
            };
          }>;
        };

        if (!Array.isArray(listJson.items)) throw new Error('Invalid playlist');
        const rawItems = listJson.items;
        const videoIds = rawItems
          .map((item) => item.contentDetails?.videoId)
          .filter((id): id is string => Boolean(id));

        const durations = new Map<string, number | undefined>();
        if (videoIds.length > 0) {
          const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
          detailsUrl.searchParams.set('part', 'contentDetails');
          detailsUrl.searchParams.set('id', videoIds.join(','));
          detailsUrl.searchParams.set('key', apiKey);
          const detailsRes = await fetch(detailsUrl.toString(), { signal });
          if (detailsRes.ok) {
            const detailsJson = (await detailsRes.json()) as {
              items?: Array<{ id?: string; contentDetails?: { duration?: string } }>;
            };
            for (const item of detailsJson.items ?? []) {
              if (item.id) durations.set(item.id, parseIsoDuration(item.contentDetails?.duration));
            }
          }
        }

        const items: VideoItem[] = rawItems
          .filter((item) => Boolean(item.contentDetails?.videoId))
          .map((item) => {
            const id = item.contentDetails!.videoId!;
            const thumbs = item.snippet?.thumbnails;
            const title = cleanVideoTitle(item.snippet?.title ?? '');
            return {
              id,
              title,
              description: item.snippet?.description ?? '',
              thumbnail: thumbs?.high?.url ?? thumbs?.medium?.url ?? getYoutubeThumbUrl(id),
              durationSec: durations.get(id),
              publishedAt: item.contentDetails?.videoPublishedAt ?? item.snippet?.publishedAt,
              category: inferCategory(title),
              isDemo: false,
            };
          });

        const payload: ApiResponse = {
          mode: 'youtube', fetchedAt: new Date().toISOString(), partial: Boolean(listJson.nextPageToken),
          items,
          nextPageToken: listJson.nextPageToken ?? null,
        };
        remember(cacheKey, payload);
        res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
        res.status(200).json(payload);
        return;
      }
    } catch {
      // Fall through cleanly to public YouTube RSS feed
    }
  }

  if (pageToken) return unavailable();

  // Path 2: Live public YouTube Channel RSS feed for @Eilo0o (works without API key)
  try {
    const rssRes = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      { signal, headers: { 'User-Agent': 'Al-Sabouni-Archive/1.0' } },
    );
    if (!rssRes.ok) return unavailable();
    const xml = await rssRes.text();
    if (!xml.includes('<feed') || !xml.includes('</feed>')) return unavailable();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, maxResults);
    const items: VideoItem[] = entries
      .map((match) => {
        const block = match[1];
        const id = (block.match(/<yt:videoId>(.*?)<\/yt:videoId>/) || [])[1]?.trim();
        const rawTitle = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] ?? '';
        const publishedAt = (block.match(/<published>(.*?)<\/published>/) || [])[1]?.trim();
        const rawDesc = (block.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] ?? '';
        if (!id) return null;
        const title = cleanVideoTitle(rawTitle);
        return {
          id,
          title,
          description: decodeXmlEntities(rawDesc).trim() || `مقطع مرئي من القناة الرسمية لفضيلة الشيخ محمد علي الصابوني رحمه الله.`,
          thumbnail: getYoutubeThumbUrl(id),
          publishedAt,
          category: inferCategory(title),
          series: 'القناة الرسمية للشيخ',
          isDemo: false,
        } satisfies VideoItem;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const payload: ApiResponse = {
      mode: 'rss', fetchedAt: new Date().toISOString(), partial: true,
      items,
      nextPageToken: null,
    };
    remember(cacheKey, payload);
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).json(payload);
  } catch {
    unavailable();
  }
}
