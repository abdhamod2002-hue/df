import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeArabic } from './arabic-search';
import { isHoneypotTripped, validateContactPayload, validateNewsletterEmail } from './contact';
import { searchHeroArchive } from './content';
import { searchFatwas } from './fatwas';
import { computeIndexRowReveal } from './digital-index';
import { computeAboutWordLighting, computeHeroExitFrame } from './motion/gsap-registry';
import { clamp01, scrollProgress } from './scroll-progress';
import { formatVideoDuration } from './videos';

test('normalizeArabic strips diacritics and unifies hamza/ta-marbuta/alef-maqsura', () => {
  assert.equal(normalizeArabic('الصَّلاةُ والتَّيَمُّمُ'), 'الصلاه والتيمم');
  assert.equal(normalizeArabic('أحكام إسلامية على الهدى'), 'احكام اسلاميه علي الهدي');
});

test('searchHeroArchive finds real fatwas and books with Arabic normalization', () => {
  const fatwaHits = searchHeroArchive('تيمم');
  assert.ok(fatwaHits.length > 0);
  assert.equal(fatwaHits[0].kind, 'fatwa');

  const bookHits = searchHeroArchive('صفوه التفاسير');
  assert.ok(bookHits.some((hit) => hit.kind === 'book' && hit.title.includes('صفوة التفاسير')));
});

test('searchFatwas matches natural Arabic questions across spelling variants', () => {
  const results = searchFatwas('متى افطر في رمضان للمريض');
  assert.ok(results.length >= 1);
  assert.equal(results[0].id, 'ramadan-fasting');
});

test('validateContactPayload validates required fields, email, phone, and category', () => {
  const invalid = validateContactPayload({
    name: 'أ',
    email: 'invalid-email',
    phone: '12',
    category: 'غير موجود',
    message: 'قصيرة',
  });
  assert.ok(invalid.name);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.category);
  assert.ok(invalid.message);

  const valid = validateContactPayload({
    name: 'عبد الله الصابوني',
    email: 'reader@example.com',
    phone: '501234567',
    category: 'استفسار علمي',
    message: 'أرغب بالاستفسار عن طبعة كتاب صفوة التفاسير المعتمدة في الأرشيف.',
  });
  assert.deepEqual(valid, {});
});

test('isHoneypotTripped detects filled hidden bot field cleanly', () => {
  assert.equal(isHoneypotTripped(''), false);
  assert.equal(isHoneypotTripped('   '), false);
  assert.equal(isHoneypotTripped('https://spam.example'), true);
});

test('validateNewsletterEmail accepts valid emails and rejects empty or malformed addresses', () => {
  assert.equal(validateNewsletterEmail(''), 'يرجى إدخال البريد الإلكتروني.');
  assert.equal(validateNewsletterEmail('bad-email'), 'البريد ناقص؛ اكتبه كاملاً مثل name@example.com لنردّ عليك.');
  assert.equal(validateNewsletterEmail('scholar@example.com'), null);
});

test('formatVideoDuration formats minutes and hours reliably', () => {
  assert.equal(formatVideoDuration(44 * 60 + 5), '44:05');
  assert.equal(formatVideoDuration(3665), '1:01:05');
  assert.equal(formatVideoDuration(0), '');
});

test('scrollProgress and clamp01 bound progress strictly to [0, 1]', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.8), 1);
  assert.equal(scrollProgress(0.5, 0, 1), 0.5);
  assert.equal(scrollProgress(2, 0.2, 0.8), 1);
});

test('computeIndexRowReveal progresses smoothly across scroll travel and respects reduced motion', () => {
  const viewport = 900;
  const height = 280;

  const belowFold = computeIndexRowReveal(920, height, viewport, false);
  assert.equal(belowFold.open, 0);

  const entering = computeIndexRowReveal(720, height, viewport, false);
  const midScroll = computeIndexRowReveal(560, height, viewport, false);
  const settled = computeIndexRowReveal(260, height, viewport, false);

  assert.ok(entering.open > 0 && entering.open < 0.3, `expected gentle start, got ${entering.open}`);
  assert.ok(midScroll.open > entering.open && midScroll.open < 0.85, `expected smooth mid reveal, got ${midScroll.open}`);
  assert.equal(settled.open, 1);

  const centered = computeIndexRowReveal(310, height, viewport, false);
  assert.equal(centered.focus, 1);

  const reduced = computeIndexRowReveal(980, height, viewport, true);
  assert.deepEqual(reduced, { open: 1, focus: 1 });
});

test('computeAboutWordLighting lights words deterministically and disables highlight on reduced motion', () => {
  const start = computeAboutWordLighting(0, 5, 20, false);
  assert.equal(start.opacity, 0.62);
  assert.equal(start.current, false);

  const activeWord = computeAboutWordLighting(0.5, 10, 21, false);
  assert.equal(activeWord.current, true);
  assert.ok(activeWord.opacity > 0.75);

  const done = computeAboutWordLighting(1, 5, 20, false);
  assert.equal(done.opacity, 1);
  assert.equal(done.current, false);

  const reduced = computeAboutWordLighting(0.5, 10, 21, true);
  assert.deepEqual(reduced, { opacity: 1, current: false });
});

test('computeHeroExitFrame interpolates GPU transforms cleanly and resets on reduced motion', () => {
  const initial = computeHeroExitFrame(0, false);
  assert.deepEqual(initial, {
    shadeOpacity: 0,
    photoScale: 1,
    photoOpacity: 1,
    portraitYvh: 0,
    portraitOpacity: 1,
    copyYvh: 0,
    copyOpacity: 1,
  });

  const mid = computeHeroExitFrame(0.5, false);
  assert.ok(mid.shadeOpacity > 0.4 && mid.shadeOpacity < 0.7);
  assert.equal(mid.photoScale, 1.04);
  assert.equal(mid.portraitYvh, -3);
  assert.equal(mid.copyYvh, -4);

  const full = computeHeroExitFrame(1.4, false);
  assert.equal(full.shadeOpacity, 1);
  assert.equal(full.copyOpacity, 0);

  const reduced = computeHeroExitFrame(0.8, true);
  assert.deepEqual(reduced, initial);
});
