import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
async function call(api, body = {}, query = {}, key = '') {
  let result;
  await require('../src/pages/api/' + api + '.ts').default({
    method: api === 'videos' ? 'GET' : 'POST',
    query,
    body,
    headers: {
      'idempotency-key': key
    },
    socket: {
      remoteAddress: '127.0.0.1'
    }
  }, {
    setHeader() {},
    status(n) {
      this.n = n;
      return this;
    },
    json(x) {
      result = [this.n, x];
    }
  });
  return result;
}
const {
    confirmed
  } = require('../src/lib/submission.ts'),
  {
    transcriptFor
  } = require('../src/lib/transcripts.ts');
test('receipt requires a valid channel and reference', () => {
  for (const x of [null, {
    ok: true
  }, {
    ok: true,
    mode: 'webhook',
    referenceId: ''
  }, {
    ok: true,
    mode: 'recorded',
    referenceId: 'test'
  }]) assert.equal(confirmed(x), false);
  assert.equal(confirmed({
    ok: true,
    mode: 'webhook',
    referenceId: 'SB-123'
  }), true);
});
test('no demo transcript or invented timing', () => {
  assert.deepEqual(transcriptFor({}), []);
  let cues = [{
    start: 1,
    end: 2,
    text: 'أ ب'
  }, {
    start: 3,
    end: 5,
    text: 'ج',
    words: [{
      start: 3,
      end: 4,
      text: 'ج'
    }]
  }];
  assert.deepEqual(transcriptFor({
    transcript: {
      source: 'test',
      cues
    }
  }).flatMap(x => x.words.map(w => w.start)), [1, 3]);
});
const originalFetch = global.fetch;
test.afterEach(() => {
  global.fetch = originalFetch;
});
test('RSS distinguishes failure from empty and refuses an expired cursor', async () => {
  delete process.env.YOUTUBE_API_KEY;
  global.fetch = async () => {
    throw Error();
  };
  let [code] = await call('videos');
  assert.equal(code, 503);
  global.fetch = async () => new Response('<feed></feed>');
  let [ok, data] = await call('videos');
  assert.equal(ok, 200);
  assert.equal(data.items.length, 0);
  assert.ok(data.fetchedAt && data.partial);
  assert.equal((await call('videos', {}, {
    pageToken: 'old'
  }))[0], 503);
  console.log('feed PASS');
});
test('webhook retries coalesce and the two destinations are separate', async () => {
  let body = {
      name: 'قارئ',
      message: 'رسالة تجريبية فقط',
      email: 'example@example.com',
      category: 'طلب مرجع أو مؤلَّف'
    },
    sent = [];
  process.env.CONTACT_WEBHOOK_URL = 'https://contact.invalid';
  delete process.env.NEWSLETTER_WEBHOOK_URL;
  global.fetch = async (u, opts) => {
    sent.push([u, JSON.parse(opts.body)]);
    return new Response('');
  };
  assert.equal((await call('newsletter', body))[0], 503);
  process.env.NEWSLETTER_WEBHOOK_URL = 'https://news.invalid';
  for (let api of ['contact', 'newsletter']) {
    let send = () => call(api, body, {}, 'b'.repeat(32));
    let results = await Promise.all([send(), send(), send()]);
    assert.ok(results.every(x => x[0] === 200 && x[1].referenceId === results[0][1].referenceId));
  }
  assert.equal(sent.length, 2);
  assert.equal(sent[1][1].type, 'newsletter_subscription');
  assert.equal(sent[1][0], 'https://news.invalid');
  global.fetch = async () => new Response('', {
    status: 502
  });
  assert.equal((await call('contact', body))[0], 502);
  console.log('PASS: dedup, receipt, isolated routes, upstream failure');
});
test('contact validates before delivery and returns 429 on excessive attempts', async () => {
  let statuses = [];
  for (let i = 0; i < 12; i++) statuses.push((await call('contact', {}))[0]);
  assert.ok(statuses.includes(400));
  assert.equal(statuses.at(-1), 429);
});

test('contact lengths include the two boundaries after trimming', () => {
  const { validateContactPayload } = require('../src/lib/contact.ts');
  for (const length of [9, 10, 1200, 1201]) {
    const errors = validateContactPayload({
      name: 'قارئ', email: 'reader@example.com', category: 'استفسار علمي',
      message: ' ' + 'أ'.repeat(length) + ' ',
    });
    assert.equal(Boolean(errors.message), length < 10 || length > 1200);
  }
});

test('catalogue references survive a reordered lookup', () => {
  const { books, featured, catalogue } = require('../src/lib/books.ts');
  const reversed = new Map([...catalogue].reverse().map(book => [book.workId, book]));
  assert.equal(reversed.size, books.length);
  for (const book of books) {
    const edition = reversed.get(book.workId);
    assert.equal(edition.slug, book.workId);
    assert.equal(edition.title, book.title);
  }
  assert.deepEqual(featured.map(i => books[i].workId),
    ['qabas-min-nur-al-quran', 'al-tibyan-fi-ulum-al-quran', 'min-kunuz-al-sunnah', 'al-mawarith']);
});
