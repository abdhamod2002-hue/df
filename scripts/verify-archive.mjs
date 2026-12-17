import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import './typescript-imports.mjs';

const { catalogue, coverSrc, bookBySlug } = await import('../src/lib/books.ts');
const { fatwaEntries, fatwaById } = await import('../src/lib/fatwas.ts');
const { famousWorks } = await import('../src/lib/biography.ts');
const { searchArchive } = await import('../src/lib/archive-index.ts');
const { editions, editionBase } = await import('../src/lib/reader.ts');
const paths = new Set();
function check(type, id, title) {
  assert.match(id, /^[a-z0-9-]+$/);
  const path = '/' + type + '/' + id;
  assert(!paths.has(path), 'Duplicate: ' + path);
  paths.add(path);
  const { top, groups } = searchArchive(title, 100);
  assert([top, ...groups.flatMap(g => g.hits)].some(hit => hit?.href === path), 'Missing search result: ' + path);
}
for (const book of catalogue) {
  check('books', book.slug, book.title);
  assert.equal(bookBySlug(book.slug), book);
  const cover = coverSrc(book);
  if (cover) assert(existsSync('public' + cover), cover);
}
// Each free edition has its reader route and its built files.
const readers = new Set();
for (const edition of editions) {
  assert(bookBySlug(edition.slug), edition.slug);
  const base = 'public' + editionBase(edition);
  const manifest = JSON.parse(readFileSync(base + '/manifest.json', 'utf8'));
  for (const file of ['/text.json', '/p/0001.webp', '/p/' + String(manifest.pages).padStart(4, '0') + '.webp']) assert(existsSync(base + file), base + file);
  readers.add('/books/' + edition.slug + '/read');
}
for (const work of famousWorks) if (work.slug) assert(bookBySlug(work.slug), work.slug);
for (const entry of fatwaEntries) {
  check('fatwas', entry.id, entry.title);
  assert.equal(fatwaById(entry.id), entry);
  assert(entry.answer.trim() && entry.source.section.trim() && entry.source.book.trim(), entry.id);
  if (entry.source.bookSlug) assert(bookBySlug(entry.source.bookSlug), entry.id);
}
if (process.argv.includes('--built')) {
  const manifest = JSON.parse(readFileSync('.next/prerender-manifest.json', 'utf8'));
  const actual = Object.keys(manifest.routes).filter(path => /^\/(books|fatwas)\//.test(path));
  assert.deepEqual(new Set(actual), new Set([...paths, ...readers]), 'Build and content routes differ');
  for (const path of [...paths, ...readers]) {
    const data = JSON.parse(readFileSync('.next/server/pages' + path + '.json', 'utf8'));
    assert.equal(data.pageProps.id ?? data.pageProps.slug, path.replace(/\/read$/, '').split('/').pop());
  }
}
console.log('Verified archive paths: ' + paths.size);
