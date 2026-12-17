export type CountryDialCode = {
  iso: string;
  name: string;
  dial: string;
};

export const countryDialCodes: readonly CountryDialCode[] = [
  { iso: 'SA', name: 'السعودية', dial: '+966' },
  { iso: 'SY', name: 'سوريا', dial: '+963' },
  { iso: 'AE', name: 'الإمارات', dial: '+971' },
  { iso: 'JO', name: 'الأردن', dial: '+962' },
  { iso: 'EG', name: 'مصر', dial: '+20' },
  { iso: 'KW', name: 'الكويت', dial: '+965' },
  { iso: 'QA', name: 'قطر', dial: '+974' },
  { iso: 'BH', name: 'البحرين', dial: '+973' },
  { iso: 'OM', name: 'عُمان', dial: '+968' },
  { iso: 'LB', name: 'لبنان', dial: '+961' },
  { iso: 'MA', name: 'المغرب', dial: '+212' },
  { iso: 'TR', name: 'تركيا', dial: '+90' },
  { iso: 'GB', name: 'المملكة المتحدة', dial: '+44' },
  { iso: 'US', name: 'الولايات المتحدة', dial: '+1' },
];

export const contactCategories = [
  'استفسار علمي',
  'طلب مرجع أو مؤلَّف',
  'ملاحظة أو تصويب أرشيفي',
  'تعاون بحثي وإعلامي',
  'رسالة عامة',
] as const;

export type ContactCategory = (typeof contactCategories)[number];

export const MAX_CONTACT_MESSAGE_LENGTH = 1200;

export type ContactPayload = {
  name: string;
  email: string;
  dialCode?: string;
  phone?: string;
  category: string;
  message: string;
  website?: string;
};

export type ContactValidationErrors = {
  name?: string;
  email?: string;
  phone?: string;
  category?: string;
  message?: string;
};

export function isHoneypotTripped(website?: string): boolean {
  return typeof website === 'string' && website.trim().length > 0;
}

export function validateContactPayload(payload: ContactPayload): ContactValidationErrors {
  const errors: ContactValidationErrors = {};
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const category = typeof payload.category === 'string' ? payload.category.trim() : '';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';

  if (name.length < 2 || name.length > 120) {
    errors.name = 'اكتب اسمك ليعرف المرسَل إليه من يخاطب.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 180) {
    errors.email = 'البريد ناقص؛ اكتبه كاملاً مثل name@example.com لنردّ عليك.';
  }

  if (phone) {
    const digits = phone.replace(/[^\d]/g, '');
    if (digits.length < 6 || digits.length > 15) {
      errors.phone = 'الرقم غير مكتمل؛ صحّحه أو اترك الحقل فارغاً.';
    }
  }

  if (!(contactCategories as readonly string[]).includes(category)) {
    errors.category = 'اختر موضوع الرسالة.';
  }

  if (message.length < 10) {
    errors.message = 'الرسالة قصيرة جداً؛ اكتب ١٠ أحرف على الأقل.';
  } else if (message.length > MAX_CONTACT_MESSAGE_LENGTH) {
    errors.message = `الرسالة أطول من ${MAX_CONTACT_MESSAGE_LENGTH} حرف؛ اختصرها قليلاً.`;
  }

  return errors;
}

export function validateNewsletterEmail(email: string): string | null {
  const value = typeof email === 'string' ? email.trim() : '';
  if (!value) return 'يرجى إدخال البريد الإلكتروني.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) || value.length > 180) {
    return 'البريد ناقص؛ اكتبه كاملاً مثل name@example.com لنردّ عليك.';
  }
  return null;
}

const configuredEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || '';
const configuredPhone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || '';

export const contactInfo = {
  locationLabel: 'المقر الأرشيفي',
  locationValue: 'مكة المكرمة · المملكة العربية السعودية',
  emailLabel: 'البريد الإلكتروني',
  emailValue: configuredEmail,
  phoneLabel: 'التواصل المباشر',
  phoneValue: configuredPhone,
  directChannelLabel: 'المراسلة الرسمية',
  directChannelValue: 'عبر نموذج التواصل المباشر في هذه الصفحة',
  photoCredit: 'الكعبة المشرفة · المسجد الحرام، مكة المكرمة',
};
