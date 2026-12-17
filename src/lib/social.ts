import { YOUTUBE_CHANNEL_URL } from './video-config';

export type SocialId = 'youtube' | 'facebook' | 'instagram' | 'x' | 'whatsapp' | 'telegram';

/**
 * The Sheikh's official accounts. OWNER: put each official link in .env.local
 * (NEXT_PUBLIC_FACEBOOK_URL, NEXT_PUBLIC_INSTAGRAM_URL, NEXT_PUBLIC_X_URL, NEXT_PUBLIC_WHATSAPP_URL, NEXT_PUBLIC_TELEGRAM_URL).
 * An account with no link is shown but not clickable, never pointed at a guess.
 */
export const socialAccounts: { id: SocialId; label: string; note: string; url: string }[] = [
  { id: 'youtube', label: 'يوتيوب', note: 'الدروس المصوّرة', url: YOUTUBE_CHANNEL_URL },
  { id: 'x', label: 'إكس', note: 'الحساب الرسمي', url: process.env.NEXT_PUBLIC_X_URL?.trim() || '' },
  { id: 'facebook', label: 'فيسبوك', note: 'الصفحة الرسمية', url: process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() || '' },
  { id: 'instagram', label: 'إنستغرام', note: 'الحساب الرسمي', url: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() || '' },
  { id: 'whatsapp', label: 'واتساب', note: 'قناة الأرشيف', url: process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim() || '' },
  { id: 'telegram', label: 'تيليغرام', note: 'قناة الأرشيف', url: process.env.NEXT_PUBLIC_TELEGRAM_URL?.trim() || '' },
];
