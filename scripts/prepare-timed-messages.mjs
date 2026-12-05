import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const messages = path.resolve(process.argv[2] ?? 'dist/messages');
const staging = path.join(messages, '_scheduled');
const handler = (await readFile(new URL('./timed-message.php', import.meta.url), 'utf8')).trimEnd();
const sha = value => createHash('sha256').update(value).digest('hex');
const registry = {};
let times;
try {
  times = await readdir(staging);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  times = [];
}
for (const timestamp of times) {
  if (!/^\d{10}$/.test(timestamp)) throw new Error('Invalid release timestamp');
  for (const slug of await readdir(path.join(staging, timestamp))) {
    if (!/^[a-z0-9_-]+$/.test(slug)) throw new Error(`Invalid release slug: ${slug}`);
    const html = await readFile(path.join(staging, timestamp, slug, 'index.html'));
    const canonical = `<link rel="canonical" href="https://arthur-show.com/messages/${slug}/">`;
    if (!html.includes(canonical) || !html.includes('/embed/') || html.includes('_scheduled')) {
      throw new Error(`Invalid article or internal staging link: ${slug}`);
    }
    const version = sha(html);
    const directory = path.join(messages, slug);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'index.php'), Buffer.concat([
      Buffer.from(handler.replace('__CONTENT_SHA__', version)), html,
    ]));
    registry[sha(slug)] = { at: Number(timestamp), version };
  }
}
if (times.length) await rm(staging, { recursive: true });
await writeFile(path.join(messages, 'release-times.json'), JSON.stringify({ revision: process.env.GITHUB_SHA ?? null, releases: registry }) + '\n');
console.log(`Prepared ${Object.keys(registry).length} timed article(s).`);
