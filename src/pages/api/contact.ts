import { deliver, receipt, retryAfter } from '../../lib/form-delivery';
import type { NextApiRequest, NextApiResponse } from 'next';
import {
  isHoneypotTripped,
  validateContactPayload,
  type ContactPayload,
  type ContactValidationErrors,
} from '../../lib/contact';

type ContactApiResponse =
  | { ok: true; referenceId: string; mode: 'webhook' | 'accepted' }
  | { ok: false; error: string; fields?: ContactValidationErrors };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ContactApiResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'طريقة الطلب غير مدعومة.' });
  }

  const delay = retryAfter(req, 'contact');
  if (delay) {
    res.setHeader('Retry-After', String(delay));
    return res.status(429).json({
      ok: false,
      error: 'تم استلام عدة طلبات متتالية. يرجى المحاولة مجدداً بعد بضع دقائق.',
    });
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<ContactPayload>;

  // Silent bot trap: pretend success without triggering external webhooks
  if (isHoneypotTripped(body.website)) {
    return res.status(200).json({ ok: true, referenceId: 'accepted', mode: 'accepted' });
  }

  const payload: ContactPayload = {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim() : '',
    dialCode: typeof body.dialCode === 'string' ? body.dialCode.trim() : '',
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    category: typeof body.category === 'string' ? body.category.trim() : '',
    message: typeof body.message === 'string' ? body.message.trim() : '',
  };

  const fields = validateContactPayload(payload);
  if (Object.keys(fields).length > 0) {
    return res.status(400).json({
      ok: false,
      error: 'يرجى التحقق من الحقول المطلوبة ثم إعادة المحاولة.',
      fields,
    });
  }

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return res.status(503).json({ ok: false, error: 'خدمة المراسلة غير مفعّلة بعد.' });
  }
  const referenceId = receipt(req, 'SB', payload);
  const accepted = await deliver(webhookUrl, referenceId, {
    submittedAt: new Date().toISOString(),
    name: payload.name,
    email: payload.email,
    phone: payload.phone ? `${payload.dialCode || ''} ${payload.phone}`.trim() : undefined,
    category: payload.category,
    message: payload.message,
  });
  if (!accepted) {
    return res.status(502).json({ ok: false, error: 'تعذّر تأكيد الاستلام. ما زال نص الرسالة في هذه الصفحة.' });
  }
  return res.status(200).json({ ok: true, referenceId, mode: 'webhook' });
}
