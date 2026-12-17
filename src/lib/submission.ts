export function confirmed(data: unknown): data is { ok: true; referenceId: string; mode: 'webhook' | 'accepted' } {
  if (!data || typeof data !== 'object') return false;
  const { ok, referenceId, mode } = data as Record<string, unknown>;
  return ok === true && typeof referenceId === 'string' &&
    ((mode === 'webhook' && referenceId.trim().length > 0 && referenceId !== 'accepted') ||
     (mode === 'accepted' && referenceId === 'accepted'));
}

// A retry of the same form keeps its identity until the content changes or delivery succeeds.
export function submissionKey(last: { current: { body: string; key: string } | null }, body: string) {
  if (last.current?.body !== body) {
    const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
    last.current = { body, key };
  }
  return last.current.key;
}
