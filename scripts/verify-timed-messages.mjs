import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const messages = 'dist/messages';
const { releases: registry } = JSON.parse(await readFile(`${messages}/release-times.json`, 'utf8'));
function get(url) {
  return fetch(url, {
    headers: { 'user-agent': 'arthur-show-scheduled-publish-check' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
}
const homepage = await get('https://arthur-show.com/');
assert.equal(homepage.status, 200);
const homeHtml = await homepage.text();
const localHome = await readFile('dist/index.html', 'utf8');
let checked = 0;
for (const slug of await readdir(messages)) {
  const entry = registry[createHash('sha256').update(slug).digest('hex')];
  if (!entry) continue;
  const url = `https://arthur-show.com/messages/${slug}/`;
  const file = await readFile(`${messages}/${slug}/index.php`, 'utf8');
  const marker = file.match(/\/embed\/[A-Za-z0-9_-]{11}\?rel=0/)?.[0];
  assert.ok(marker, slug);
  for (const suffix of ['index.php', '']) {
    const response = await get(url + suffix);
    const html = await response.text();
    const servedAt = Date.parse(response.headers.get('date')) / 1000;
    assert.ok(Number.isFinite(servedAt), slug);
    if (suffix || servedAt < entry.at) {
      assert.equal(response.headers.get('x-message-release-at'), String(entry.at), slug);
    }
    if (servedAt < entry.at) {
      assert.equal(response.status, 404, slug);
      assert.ok(!html.includes(marker), slug);
      assert.match(response.headers.get('cache-control') ?? '', /no-store/i, slug);
    } else {
      assert.equal(response.status, 200, slug);
      assert.ok(html.includes(marker) && html.includes(`<link rel="canonical" href="${url}">`), slug);
    }
  }
  const href = `href="/messages/${slug}/"`;
  assert.equal(homeHtml.includes(href), localHome.includes(href), slug);
  checked++;
}
assert.equal(checked, Object.keys(registry).length);
assert.ok(checked > 0);
console.log(`Verified ${checked} article release(s) on the public host.`);
