import test from 'node:test';
import assert from 'node:assert/strict';
import next from 'next';
import { createServer } from 'node:http';
import pw from 'playwright';
import Axe from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import './typescript-imports.mjs';
const { catalogue } = await import('../src/lib/books.ts');
const { fatwaEntries, fatwaGroups } = await import('../src/lib/fatwas.ts');
const { getVideos } = await import('../src/lib/videos.ts');
const videoPageSize = 24;
const initialVideoCount = Math.min(videoPageSize, getVideos().length);

const app = next({
  dev: false,
  hostname: '127.0.0.1'
});
let server, b, url;
const log = console.log;
test.before(async () => {
  await app.prepare();
  server = createServer(app.getRequestHandler());
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  url = 'http://127.0.0.1:' + server.address().port;
  b = await pw.chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome'
  });
});
test.after(async () => {
  await b?.close();
  server?.closeAllConnections();
  server?.close();
  await app.close();
});
async function init(b, w = 390) {
  let c = await b.newContext({
    viewport: {
      width: w,
      height: w >= 1000 ? 900 : 844
    },
    reducedMotion: 'reduce'
  });
  await c.route('**/*', r => {
    let u = new URL(r.request().url());
    if (u.origin !== url) return r.abort();
    if (u.pathname === '/api/videos') return r.fulfill({
      json: {
        mode: 'rss',
        items: [],
        nextPageToken: null
      }
    });
    if (r.request().method() === 'POST') return r.fulfill({
      status: 503,
      json: {
        ok: false,
        error: 'غير متاح'
      }
    });
    return r.continue();
  });
  let p = await c.newPage();
  p.setDefaultTimeout(4500);
  return p;
}
let p,
  errors = [];
const wait = t => p.waitForTimeout(t),
  go = async (r, w = 1440) => {
    if (p) await p.context().close();
    p = await init(b, w);
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(url + r, {
      waitUntil: 'domcontentloaded'
    });
    await p.waitForFunction(() => window.next?.router?.isReady, undefined, {
      timeout: 15000
    });
    await wait(440);
  },
  q = s => p.locator(s).first(),
  click = async s => {
    await q(s).click();
    await wait(360);
  },
  count = s => p.locator(s).count();
test.afterEach(async () => {
  if (p) await p.context().close();
  p = null;
  assert.deepEqual(errors.splice(0), []);
});
test('all exported pages have a single main and heading', async () => {
  let manifest = JSON.parse(readFileSync('.next/prerender-manifest.json', 'utf8'));
  for (let path of Object.keys(manifest.routes)) {
    let response = await fetch(url + path);
    if (path === '/404' || path === '/500') continue;
    assert.equal(response.status, 200, path);
    let html = await response.text();
    for (let tag of ['main', 'h1']) assert.equal(html.split('<' + tag).length, 2, path + ' ' + tag);
  }
});
test('1 navigation', async () => {
  const cases = [
    ['/books', 'مكتبة', '.store-card', catalogue.length, catalogue.filter(b => b.category === 'التفسير').length],
    ['/fatwas', 'فتاو', '.ft-item', fatwaEntries.length, fatwaEntries.filter(f => fatwaGroups[0].topics.includes(f.topic)).length],
    ['/videos', 'المرئيات', '.vlib-card', initialVideoCount, Math.min(videoPageSize, getVideos('تفسير').length)]
  ];
  for (const [r, label, selector, total, n] of cases) {
    await go(r);
    let btn = p.locator('.nav-trigger').filter({
      hasText: label
    }).first();
    await btn.focus();
    await p.keyboard.press('Enter');
    let sub = q('#' + (await btn.getAttribute('aria-controls')) + ' button');
    await sub.focus();
    await p.keyboard.press('Enter');
    await wait(650);
    log(r, p.url(), await count(selector));
    assert.equal(await count(selector), n);
    await p.goBack();
    await wait(570);
    assert.equal(await count(selector), total);
    await p.goForward();
    await wait(520);
    assert.equal(await count(selector), n);
    await p.reload({
      waitUntil: 'domcontentloaded'
    });
    await wait(790);
    assert.equal(await count(selector), n);
  }
});
test('2 404 recovery', async () => {
  for (let [term, match, w] of [['صفوه التفاسير', '/books/safwat-al-tafasir', 390], ['التيمم', '/fatwas/tayammum', 1440]]) {
    await go('/missing-test', w);
    await click('main button');
    await p.keyboard.insertText(term);
    await wait(350);
    if (w === 390) await click('.as-row-top');else {
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('Enter');
    }
    await p.waitForURL('**' + match, {
      timeout: 13000
    });
    log(p.url());
    await p.goBack();
    await wait(450);
    assert.ok(p.url().includes('missing-test'));
  }
});
test('3 mobile filters', async () => {
  for (let w of [320, 390, 768]) {
    await go('/fatwas', w);
    let a = p.locator('.ft-groups button');
    assert.equal(await a.count(), fatwaGroups.length + 1);
    for (let i of [...fatwaGroups.map((_, i) => i + 1), 0]) {
      await a.nth(i).click();
      await wait(110);
      assert.equal(await a.nth(i).getAttribute('aria-pressed'), 'true');
    }
    log(w, await count('.ft-item'));
    assert.equal(await count('.ft-item'), fatwaEntries.length);
  }
});
test('4 receipt', async () => {
  await go('/contact', 390);
  let keys = [],
    res;
  await p.route('**/api/contact', r => {
    keys.push(r.request().headers()['idempotency-key']);
    return r.fulfill(res);
  });
  for (let [k, v] of Object.entries({
    name: 'قارئ',
    email: 'example@example.com',
    message: 'هذه رسالة للتجربة فقط'
  })) await q('#contact-form [name=' + k + ']').fill(v);
  for (res of [{
    json: {
      ok: true
    }
  }, {
    status: 502,
    body: 'oops'
  }, {
    status: 400,
    json: {
      ok: false,
      fields: {
        email: 'رفض البريد'
      }
    }
  }, {
    json: {
      ok: true,
      mode: 'recorded',
      referenceId: 'x'
    }
  }]) {
    await click('#contact-form .cx-send');
    assert.equal(await q('textarea').inputValue(), 'هذه رسالة للتجربة فقط');
    if (res.status === 400) assert.equal(await p.evaluate(() => document.activeElement.name), 'email');
  }
  res = {
    json: {
      ok: true,
      mode: 'webhook',
      referenceId: 'test'
    }
  };
  await click('#contact-form .cx-send');
  assert.equal(await count('.cx-done'), 1);
  assert.equal(new Set(keys).size, 1);
  log(keys.length);
  await click('.cx-send');
  assert.equal(await q('textarea').inputValue(), '');
});
test('6 browse all', async () => {
  for (let [r, s, n] of [['/books', '.store-card', catalogue.length], ['/videos', '.vlib-card', initialVideoCount]]) {
    for (let search of ['?q=xyzUNKNOWN', '?q=xyzUNKNOWN&category=التفسير']) {
      await go(r + search, 390);
      await p.getByText('تصفّح الكل', {
        exact: true
      }).first().click();
      await wait(430);
      log(p.url(), await count(s));
      assert.equal(await count(s), n);
      assert.equal(p.url(), url + r);
      assert.equal(await p.evaluate(() => document.activeElement.id), 'main');
    }
  }
});
test('7 shared links', async () => {
  await go('/books?category=wrong&kind=wrong', 390);
  assert.equal(p.url(), url + '/books');
  assert.equal(await count('.store-card'), catalogue.length);
  await go('/books?kind=تحقيق&q=القرآن', 320);
  let sel = q('.store-mobile-cats select');
  assert.equal(await sel.inputValue(), 'تحقيق');
  await sel.selectOption('');
  await wait(330);
  assert.equal(new URL(p.url()).searchParams.get('q'), 'القرآن');
  assert.ok(!p.url().includes('kind'));
  await sel.selectOption('تأليف');
  await wait(350);
  assert.equal(new URL(p.url()).searchParams.get('kind'), 'تأليف');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await go('/books', 1440);
  assert.equal(await count('.store-mobile-cats select:visible'), 0);
});
test('8 shelf accessibility', async () => {
  await go('/');
  let s = q('.library-shelf');
  let scan = async () => {
    let v = (await new Axe({
      page: p
    }).withRules(['aria-valid-attr-value']).analyze()).violations;
    log(v.map(x => x.nodes.map(n => n.target)));
    assert.equal(v.length, 0);
  };
  await scan();
  await s.scrollIntoViewIfNeeded();
  await p.waitForSelector('.shelf-volume');
  await wait(550);
  await s.focus();
  await p.keyboard.press('ArrowLeft');
  await wait(500);
  log(await s.getAttribute('aria-activedescendant'));
  await scan();
  await s.focus();
  await p.keyboard.press('Enter');
  await p.waitForSelector('.book-detail[open]');
  assert.ok(await count('#book-detail-title'));
  await p.keyboard.press('Escape');
});
test('9 manual copy', async () => {
  for (let [path, sel] of [['/books/safwat-al-tafasir', 'button.store-btn'], ['/fatwas/tayammum?x=1#test', 'button.ftd-btn']]) {
    await go(path, 390);
    await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw Error();
        }
      }
    }));
    let a = p.locator(sel);
    for (let i = 0; i < (await a.count()); i++) {
      await a.nth(i).click();
      let txt = await q('textarea[readonly]').inputValue();
      log(txt.slice(0, 60));
      assert.ok(txt);
      if (i === 1) assert.equal(txt, url + '/fatwas/tayammum');
    }
    await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async text => window.copied = text
      }
    }));
    await click(sel);
    assert.ok(await p.evaluate(() => window.copied));
    assert.equal(await count('textarea[readonly]'), 0);
  }
});
test('10 unavailable transcript', async () => {
  await go('/audio', 390);
  await click('.pl-read:visible');
  assert.match(await q('dialog[open]').innerText(), /لم يتوفّر/);
  assert.equal(await count('.tr-word,.tr-follow'), 0);
  await p.keyboard.press('Escape');
  await wait(400);
  assert.equal(await count('dialog[open]'), 0);
});
test('11 video retry', async () => {
  await go('/contact');
  let batch = {
    mode: 'youtube',
    items: [{
      id: 'testvideo01',
      title: 'مقطع اختبار',
      description: '',
      thumbnail: '/images/logo.webp',
      category: 'تفسير'
    }],
    nextPageToken: 'B'
  };
  await p.route('**/api/videos*', r => r.request().url().includes('pageToken') ? r.fulfill({
    status: 503,
    json: {}
  }) : r.fulfill({
    json: batch
  }));
  await p.goto(url + '/videos', {
    waitUntil: 'domcontentloaded'
  });
  await p.waitForSelector('.vlib-channel button', {
    timeout: 8500
  });
  assert.equal(await count('.vlib-card'), Math.min(videoPageSize, getVideos().length + 1));
  batch.nextPageToken = null;
  await click('.vlib-channel button');
  assert.equal(await count('.vlib-card'), Math.min(videoPageSize, getVideos().length + 1));
  assert.match(await q('.vlib-channel').innerText(), /اكتمل/);
  log('preserved batch, retry, dedup');
});
test('12 newsletter', async () => {
  await go('/contact', 390);
  let input = q('.footer-newsletter-form input[type=email]');
  await input.fill('test@example.com');
  await click('.footer-newsletter-submit');
  assert.equal(await input.inputValue(), 'test@example.com');
  await p.route('**/api/newsletter', r => r.fulfill({
    json: {
      ok: true,
      mode: 'webhook',
      referenceId: 'NL-1'
    }
  }));
  await click('.footer-newsletter-submit');
  assert.equal(await input.inputValue(), '');
  assert.match(await q('footer').innerText(), /استلام طلب الاشتراك/);
});
test('14 history', async () => {
  for (let [r, s] of [['/about', '.ab-toc a'], ['/activities', '.act-jump a']]) {
    await go(r);
    let a = p.locator(s);
    for (let i of [0, 1]) {
      await a.nth(i).click();
      await wait(650);
      log(p.url());
    }
    await p.goBack();
    await wait(900);
    let y = await p.evaluate(() => document.querySelector(location.hash).getBoundingClientRect().top);
    log('back', p.url(), y);
    assert.equal(new URL(p.url()).hash, await a.first().getAttribute('href'));
    assert.ok(y >= 70 && y < 220);
    await p.reload({
      waitUntil: 'domcontentloaded'
    });
    await wait(900);
    assert.ok(await p.evaluate(() => document.querySelector(location.hash).getBoundingClientRect().top >= 70));
  }
  await go('/contact');
  await click('.header-search');
  await p.keyboard.insertText('صفوه التفاسير');
  await wait(300);
  await click('.as-row-top');
  await p.waitForURL('**/books/safwat-al-tafasir');
  await p.goBack();
  await wait(800);
  log(p.url(), await count('dialog[open]'));
  assert.equal(p.url(), url + '/contact');
  assert.equal(await count('dialog[open]'), 1);
  await p.keyboard.press('Escape');
  await wait(350);
  assert.equal(await count('dialog[open]'), 0);
});
test('15 touch and focus', async () => {
  for (let w of [320, 390, 1440]) {
    await go('/', w);
    for (let sel of ['.fatwas-all', '.footer-privacy-trigger']) {
      let a = q(sel);
      await a.evaluate(e => e.scrollIntoView({
        block: 'center'
      }));
      await wait(650);
      let hit = await a.evaluate(e => {
        let r = e.getBoundingClientRect();
        return [-20, 20].map(d => e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2 + d)));
      });
      log(w, sel, hit);
      assert.ok(hit.every(Boolean));
    }
    await click('.footer-privacy-trigger');
    for (let key of ['Tab', 'Shift+Tab']) {
      await p.keyboard.press(key);
      assert.equal(await p.evaluate(() => document.activeElement.className), 'footer-privacy-close');
    }
    await p.keyboard.press('Escape');
    await wait(250);
    assert.equal(await p.evaluate(() => document.activeElement.className), 'footer-privacy-trigger');
    await p.evaluate(() => document.documentElement.style.fontSize = '200%');
    await wait(300);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
});
