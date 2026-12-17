import { useEffect, useRef, useState } from 'react';

export function useCopyFeedback(identity: string) {
  const [copied, setCopied] = useState('');
  const [manual, setManual] = useState('');
  const generation = useRef(0);
  useEffect(() => {
    setCopied('');
    setManual('');
    return () => { generation.current++; };
  }, [identity]);

  async function copyText(kind: string, text: string) {
    const ticket = ++generation.current;
    setCopied('');
    setManual('');
    try {
      await navigator.clipboard.writeText(text);
      if (ticket !== generation.current) return;
      setCopied(kind);
      window.setTimeout(() => {
        if (ticket === generation.current) setCopied('');
      }, 2300);
    } catch {
      if (ticket === generation.current) setManual(text);
    }
  }

  const feedback = manual && (
    <div>
      <p role="status">تعذّر النسخ التلقائي. حدّد النص وانسخه يدوياً.</p>
      <textarea aria-label="النص للنسخ اليدوي" readOnly dir="auto" rows={3} style={{ width: '100%' }}
        value={manual} onFocus={event => event.currentTarget.select()} />
    </div>
  );
  return { copied, copyText, feedback };
}
