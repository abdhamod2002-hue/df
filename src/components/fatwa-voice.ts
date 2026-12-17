import { useEffect, useRef, useState } from 'react';

type Recognition = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function detach(active: Recognition) {
  active.onstart = active.onend = active.onresult = active.onerror = null;
}

type Phase = 'idle' | 'starting' | 'listening' | 'processing';

export function useFatwaVoice(onTranscript: (value: string) => void) {
  const session = useRef<Recognition | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [status, setStatus] = useState('');

  useEffect(() => () => {
    const active = session.current;
    session.current = null;
    if (active) {
      detach(active);
      active.abort();
    }
  }, []);

  function cancel(message = '') {
    const active = session.current;
    session.current = null;
    if (active) {
      detach(active);
      active.abort();
    }
    setPhase('idle');
    setStatus(message);
  }

  function toggle() {
    const current = session.current;
    if (current) {
      if (phase === 'listening') {
        setPhase('processing');
        setStatus('جارٍ تحويل الصوت إلى نص…');
        current.stop();
      }
      return;
    }

    const browser = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const SpeechRecognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('البحث الصوتي غير متاح في هذا المتصفح. يمكنك كتابة السؤال.');
      return;
    }

    const active = new SpeechRecognition();
    let heard = false;
    let failed = false;
    active.lang = 'ar';
    active.onstart = () => {
      setPhase('listening');
      setStatus('جارٍ الاستماع. تحدّث الآن أو اضغط لإيقاف التسجيل.');
    };
    active.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript.trim();
      if (!text) return;
      heard = true;
      setStatus('راجع النص، ثم اضغط زر البحث.');
      onTranscript(text);
    };
    active.onerror = ({ error }) => {
      failed = true;
      setStatus(error === 'not-allowed' || error === 'service-not-allowed'
        ? 'لم يُسمح باستخدام الميكروفون. يمكنك كتابة السؤال.'
        : error === 'no-speech' ? 'لم نلتقط كلاماً واضحاً. جرّب مرة أخرى أو اكتب السؤال.'
        : 'تعذّر التعرّف على الصوت. يمكنك كتابة السؤال.');
    };
    active.onend = () => {
      detach(active);
      session.current = null;
      setPhase('idle');
      if (!heard && !failed) setStatus('لم نلتقط كلاماً واضحاً. جرّب مرة أخرى أو اكتب السؤال.');
    };
    try {
      session.current = active;
      setPhase('starting');
      setStatus('جارٍ تشغيل الميكروفون…');
      active.start();
    } catch {
      detach(active);
      session.current = null;
      setPhase('idle');
      setStatus('تعذّر تشغيل الميكروفون. يمكنك كتابة السؤال.');
    }
  }

  return { phase, status, toggle, cancel };
}
