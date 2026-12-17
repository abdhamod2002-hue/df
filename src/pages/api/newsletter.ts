import { deliver, receipt, retryAfter } from '../../lib/form-delivery';
import type { NextApiRequest, NextApiResponse } from 'next';
import { isHoneypotTripped, validateNewsletterEmail } from '../../lib/contact';

type NewsletterApiResponse =
  | { ok: true; referenceId: string; mode: 'webhook' | 'accepted' }
  | { ok: false; error: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<NewsletterApiResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'طريقة الطلب غير مدعومة.' });
  }

  const delay = retryAfter(req, 'newsletter');
  if (delay) {
    res.setHeader('Retry-After', String(delay));
    return res.status(429).json({
      ok: false,
      error: 'تم استلام عدة طلبات متتالية. يرجى المحاولة بعد قليل.',
    });
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    email?: unknown;
    website?: unknown;
  };

  if (typeof body.website === 'string' && isHoneypotTripped(body.website)) {
    return res.status(200).json({ ok: true, referenceId: 'accepted', mode: 'accepted' });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const error = validateNewsletterEmail(email);
  if (error) {
    return res.status(400).json({ ok: false, error });
  }

  const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return res.status(503).json({ ok: false, error: 'خدمة النشرة غير مفعّلة بعد.' });
  }
  const referenceId = receipt(req, 'NL', email);
  const accepted = await deliver(webhookUrl, referenceId, {
    type: 'newsletter_subscription',
    subscribedAt: new Date().toISOString(),
    email,
  });
  if (!accepted) {
    return res.status(502).json({ ok: false, error: 'تعذّر تأكيد طلب الاشتراك. حاول لاحقاً.' });
  }
  return res.status(200).json({ ok: true, referenceId, mode: 'webhook' });
}
