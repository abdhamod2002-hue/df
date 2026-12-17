import type { AudioRecording, TranscriptWord } from './media-library';

export type TimedLine = { start: number; end: number; words: readonly TranscriptWord[] };

export function transcriptFor(recording: AudioRecording): TimedLine[] {
  const transcript = recording.transcript;
  if (!transcript?.source.trim()) return [];
  return transcript.cues.map(({ start, end, words, text }) => ({
    start, end, words: words?.length ? words : [{ text, start, end }],
  }));
}
