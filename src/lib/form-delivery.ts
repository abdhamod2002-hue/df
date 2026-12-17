import { createHash, randomUUID } from 'node:crypto';
import type { NextApiRequest } from 'next';

const windowMs = 600_000;
const clients = new Map<string, { count: number; until: number }>();
const receipts = new Map<string, { promise: Promise<boolean>; until: number }>();

export function retryAfter(req: NextApiRequest, channel: string) {
  const now = Date.now();
  const forwarded = req.headers['x-forwarded-for'];
  const ip = process.env.TRUST_PROXY === 'true' && typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim() : req.socket.remoteAddress;
  const key = channel + ':' + ip;
  for (const [id, entry] of clients) if (entry.until <= now) clients.delete(id);
  const entry = clients.get(key) ?? { count: 0, until: now + windowMs };
  if (entry.count >= 10) return Math.ceil((entry.until - now) / 1000);
  entry.count++;
  clients.set(key, entry);
  return 0;
}

export function receipt(req: NextApiRequest, prefix: string, payload: unknown) {
  const key = req.headers['idempotency-key'];
  return prefix + '-' + (typeof key === 'string' && /^[a-f0-9]{32}$/.test(key)
    ? createHash('sha256').update(key + JSON.stringify(payload)).digest('hex').slice(0, 32)
    : randomUUID());
}

// Coalesce concurrent retries here. Across processes the receiver must honour Idempotency-Key.
export function deliver(url: string, referenceId: string, fields: Record<string, unknown>) {
  const now = Date.now();
  for (const [id, entry] of receipts) if (entry.until <= now) receipts.delete(id);
  const existing = receipts.get(referenceId);
  if (existing) return existing.promise;
  const promise = fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': referenceId },
    signal: AbortSignal.timeout(6000),
    body: JSON.stringify({ referenceId, ...fields }),
  }).then(response => response.ok).catch(() => false).then(ok => {
    if (!ok) receipts.delete(referenceId);
    return ok;
  });
  receipts.set(referenceId, { promise, until: now + windowMs });
  return promise;
}
