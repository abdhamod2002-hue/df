export type TranscriptWord = { text: string; start: number; end: number };
export type TranscriptCue = TranscriptWord & { words?: readonly TranscriptWord[] };

type RecordingMetadata = {
  id: string;
  title: string;
  category: string;
  series?: string;
  description: string;
  duration: number;
  source: string;
  credit: string;
  transcript?: {
    language: 'ar';
    source: string;
    cues: readonly TranscriptCue[];
  };
};

export type AudioRecording = RecordingMetadata & {
  streams: { original: string; noiseReduced?: string };
  // Quantized RMS levels from the original recording, one digit per time bin.
  peaks?: string;
};

export const audioCollection = 'https://www.alukah.net/audio_books/0/25602/';

function audiobook(part: number, title: string, duration: number, peaks: string): AudioRecording {
  return {
    id: `kunuz-${part}`,
    title,
    category: 'كتاب صوتي',
    series: 'من كنوز السنة',
    credit: 'تأليف محمد علي الصابوني، قراءة عبد الله السلمي',
    description: 'قراءة صوتية من كتاب الشيخ محمد علي الصابوني في شرح الأحاديث النبوية.',
    duration,
    peaks: peaks || undefined,
    source: audioCollection,
    streams: { original: `https://dl.alukah.net/maktabah2/mn_knoz_asnh/${part}.mp3` },
  };
}

export const audioRecordings: AudioRecording[] = [
  audiobook(1, 'من كنوز السنة: الجزء الأول', 1671, '6878897877878786678776878879999877787887877688887987767887668886666'),
  {
    id: 'nabulsi-session',
    title: 'كلمة بحضور الشيخ محمد علي الصابوني',
    category: 'مجلس مسجّل',
    series: 'جلسات إرشادية',
    credit: 'من أرشيف موسوعة النابلسي',
    description: 'تسجيل المجلس التاسع من سلسلة جلسات إرشادية بحضور الشيخ محمد علي الصابوني.',
    duration: 719,
    source: 'https://www.nabulsi.com/story/14790',
    streams: { original: 'https://nabulsiaudiocdn.fra1.digitaloceanspaces.com/sound/10nadawat/929-all/929-36.mp3' },
  },
  audiobook(2, 'من كنوز السنة: الجزء الثاني', 1730, '6779776778876677666577877676787768666655656557776556667867687667887'),
  audiobook(3, 'من كنوز السنة: الجزء الثالث', 1735, '9767776577666777646767776876688787667788787688755666557778888898888'),
];

/*
 * The whole audio library for /audio: every part of «من كنوز السنة» published on
 * the source site (twelve), and the recorded session. The homepage keeps its short
 * selection above. Durations of parts 4–12 are estimated from the file size at the
 * collection's constant bitrate; the page replaces them with the real length once loaded.
 */
const ordinals = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
const partLengths = [1671, 1730, 1735, 1859, 1765, 1788, 1832, 1709, 1763, 1658, 1795, 1614];

export const audioLibrary: AudioRecording[] = [
  ...partLengths.map((length, index) => {
    const known = audioRecordings.find((item) => item.id === `kunuz-${index + 1}`);
    return known ?? audiobook(index + 1, `من كنوز السنة: الجزء ${ordinals[index]}`, length, '');
  }),
  audioRecordings.find((item) => item.id === 'nabulsi-session')!,
];

export function mediaTime(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function searchMedia<T extends RecordingMetadata>(entries: T[], query: string) {
  function normalize(value: string) {
    return value.normalize('NFKD').replace(/[\p{M}ـ]/gu, '')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
      .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  const terms = normalize(query).split(' ').filter(Boolean);
  return entries.filter((entry) => {
    const text = normalize([entry.title, entry.category, entry.description, entry.series, entry.credit, mediaTime(entry.duration)].join(' '));
    return terms.every((term) => text.includes(term));
  });
}
