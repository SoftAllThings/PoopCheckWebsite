#!/usr/bin/env node
/**
 * Tall pictures (1000x1500) for Pinterest, one per article that has a header
 * illustration, and the list the Pinterest feeds are made from.
 *
 *   node scripts/pins/generate.mjs              draw what is missing, update the list
 *   node scripts/pins/generate.mjs --only slug  draw one article again
 *   node scripts/pins/generate.mjs --readers f  put the backlog in this order: [["/poopcheck-blog/slug", readers], …]
 *
 * Pinterest reads /feeds/pinterest-articles.xml and /feeds/pinterest-charts.xml
 * and makes a Pin of every new item. The backlog is released a few a day (see
 * PER_DAY): a new account that posts 80 Pins at once looks like spam. An article
 * written later is released on its own date.
 *
 * Drawn with Chrome, which this Mac and GitHub's Ubuntu runners both have, so
 * the pictures use the site's own font. The deploy workflow runs this for new
 * articles; without Chrome it says so and the deploy goes on.
 */
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const BLOG = path.join(ROOT, 'src/content/blog');
const PUBLIC = path.join(ROOT, 'public');
const OUT = path.join(PUBLIC, 'images/pins');
const LIST = path.join(ROOT, 'src/data/pins.json');
const PER_DAY = { articles: 3, charts: 1 };
const DAY = 864e5;
/** Written for researchers, nobody looks for these on Pinterest. */
const SKIP = /dataset/;

/** The site's own charts are tall already. The best known first, the printable ones after all others. */
const CHARTS = [
  ['/poop-color-chart/', 'poop-color-chart', 'Poop Color Chart: What Every Stool Color Means', 'Brown, green, yellow, orange, red, black or pale: what each stool color usually means, and which ones need a doctor.'],
  ['/bristol/', 'bristol-stool-chart', 'Bristol Stool Chart: All 7 Types With Pictures', 'The 7 stool types from hard pebbles to liquid, what each one says about your digestion, and how to get back to types 3 and 4.'],
  ['/high-fiber-foods-chart/', 'high-fiber-foods-chart', 'High-Fiber Foods Chart: Grams Per Serving', 'Beans, berries, seeds, vegetables and whole grains, sorted by grams of fiber per serving.'],
  ['/baby-poop-color-chart/', 'baby-poop-color-chart', 'Baby Poop Color Chart: What Every Diaper Color Means', 'Mustard yellow, green, brown, red or white: what is normal in a diaper, and when to call the pediatrician.'],
  ['/low-fodmap-food-list/', 'low-fodmap-food-list', 'Low FODMAP Food List: What to Eat and What to Avoid', 'Low and high FODMAP foods side by side, for the elimination phase and for the fridge door.'],
  ['/high-fiber-foods-chart/', 'high-fiber-foods-chart-printable', 'Printable High-Fiber Foods Chart', 'A white version to print: grams of fiber per serving for the foods you already buy.'],
  ['/low-fodmap-food-list/', 'low-fodmap-food-list-printable', 'Printable Low FODMAP Food List', 'A white version to print and take along to the store.'],
  ['/poop-color-chart/', 'poop-color-chart-printable', 'Printable Poop Color Chart', 'A white version to print: every stool color, what it usually means, and when to see a doctor.'],
  ['/baby-poop-color-chart/', 'baby-poop-color-chart-printable', 'Printable Baby Poop Color Chart', 'A white version for the changing table: what every diaper color means.'],
];

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const only = option('--only');
const day = (ms) => new Date(ms).toISOString().slice(0, 10);

const articles = fs.readdirSync(BLOG).filter((f) => /\.mdx?$/.test(f)).map((f) => {
  const head = fs.readFileSync(path.join(BLOG, f), 'utf8').split(/^---$/m)[1] ?? '';
  const field = (name) => { const raw = head.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'))?.[1].trim() ?? ''; return raw.startsWith('"') ? JSON.parse(raw) : raw.replace(/^'(.*)'$/, '$1'); };
  return { slug: f.replace(/\.mdx?$/, ''), title: field('title'), description: field('description'), date: field('date').slice(0, 10), image: field('image'), draft: field('draft') === 'true' };
}).filter((a) => a.image && !a.draft && !SKIP.test(a.slug) && fs.existsSync(path.join(PUBLIC, a.image)));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = (weight) => pathToFileURL(path.join(ROOT, `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`));

/** The text, then the text without its last sentence, and so on, then the first sentence without its last words. "1.5" and "vs." end no sentence. */
export function shorter(text) {
  const sentences = text.split(/(?<=[.!?])(?<!\b(?:vs|approx|e\.g|i\.e|Dr|St)\.)\s+/);
  const whole = sentences.map((_, i) => sentences.slice(0, sentences.length - i).join(' '));
  const words = sentences[0].split(' ');
  return [...whole, ...words.slice(1).map((_, i) => `${words.slice(0, words.length - 1 - i).join(' ').replace(/[\s,;:.\u2014-]+$/, '')}\u2026`)];
}

async function page({ title, description, image }) {
  const file = path.join(PUBLIC, image);
  // The illustrations sit on a flat, almost black ground. Taking it from the picture hides the seam.
  const [r, g, b] = await sharp(file).extract({ left: 6, top: 600, width: 24, height: 24 }).resize(1, 1).raw().toBuffer();
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Inter; font-weight: 400; src: url(${font(400)}); }
@font-face { font-family: Inter; font-weight: 700; src: url(${font(700)}); }
* { box-sizing: border-box; margin: 0; }
body { width: 1000px; height: 1500px; overflow: hidden; background: rgb(${r},${g},${b}); color: #F5F2E9; font-family: Inter, sans-serif; display: flex; flex-direction: column; }
.picture { height: 600px; flex: none; margin-top: 24px; background: url(${pathToFileURL(file)}) center / 100% auto no-repeat; -webkit-mask-image: linear-gradient(transparent 6%, #000 16%, #000 84%, transparent 94%); }
main { flex: 1; min-height: 0; padding: 16px 72px 36px; }
.bar { width: 120px; height: 10px; border-radius: 5px; background: linear-gradient(90deg, #9BF0FF, #A3FFBF); margin-bottom: 40px; }
h1 { font-size: 100px; line-height: 1.08; font-weight: 700; letter-spacing: -0.025em; text-wrap: balance; }
p { margin-top: 32px; font-size: 36px; line-height: 1.42; color: #B9C6BE; }
footer { flex: none; padding: 0 72px 64px; display: flex; align-items: center; gap: 24px; font-size: 38px; font-weight: 700; }
footer img { width: 76px; height: 76px; border-radius: 20px; }
</style><div class="picture"></div><main><div class="bar"></div><h1>${esc(title)}</h1><p>${esc(description)}</p></main>
<footer><img src="${pathToFileURL(path.join(PUBLIC, 'icon-192.png'))}">poopcheck.app</footer>
<script>document.fonts.ready.then(() => { 
  const m = document.querySelector('main'), h = document.querySelector('h1'), p = document.querySelector('p');
  // Three lines at most: the longest of the versions that fits (see shorter()).
  for (const text of ${JSON.stringify(shorter(description)).replace(/</g, '\\u003c')}) { p.textContent = text; if (p.offsetHeight <= 3 * 36 * 1.42 + 2) break; }
  for (let s = 100; s > 56 && m.scrollHeight > m.clientHeight; s -= 2) h.style.fontSize = s + 'px'; });</script>`;
}

function chrome() {
  const known = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter((p) => p && fs.existsSync(p));
  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) { try { known.push(execFileSync('which', [name], { encoding: 'utf8' }).trim()); } catch { /* not this one */ } }
  return known[0];
}

async function draw(article, browser) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pin-'));
  try {
    fs.writeFileSync(path.join(work, 'pin.html'), await page(article));
    const shot = path.join(work, 'pin.png');
    await promisify(execFile)(browser, ['--headless=new', `--user-data-dir=${path.join(work, 'profile')}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', ...(process.env.CI ? ['--no-sandbox'] : []), '--window-size=1000,1500', '--virtual-time-budget=3000', `--screenshot=${shot}`, String(pathToFileURL(path.join(work, 'pin.html')))], { timeout: 60_000 }).catch((error) => { if (!fs.existsSync(shot)) throw error; });
    await sharp(shot).resize(1000, 1500).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT, `${article.slug}.jpg`));
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
}

fs.mkdirSync(OUT, { recursive: true });
const drawn = (a) => fs.existsSync(path.join(OUT, `${a.slug}.jpg`));
const todo = articles.filter((a) => (only ? a.slug === only : !drawn(a)));
const browser = todo.length ? chrome() : null;
if (todo.length && !browser) console.log(`No Chrome here: ${todo.length} Pin picture(s) not drawn.`);
if (browser) {
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (todo.length) { const a = todo.shift(); try { await draw(a, browser); console.log(`drawn   ${a.slug}`); } catch (error) { console.log(`FAILED  ${a.slug}: ${error.message.slice(0, 200)}`); } }
  }));
}

// The list. What has a release date keeps it, so nothing is ever announced twice.
const before = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : { articles: [], charts: [] };
const known = new Map(before.articles.map((a) => [a.slug, a.release]));
const today = day(Date.now());
const first = before.articles.length === 0;
const start = Date.parse(today);
if (first) {
  const readers = new Map(option('--readers') ? JSON.parse(fs.readFileSync(option('--readers'), 'utf8')).map(([p, n]) => [p.split('/').at(-1), Number(n)]) : []);
  articles.filter(drawn).sort((a, b) => (readers.get(b.slug) ?? 0) - (readers.get(a.slug) ?? 0) || (a.date < b.date ? 1 : -1)).forEach((a, i) => known.set(a.slug, day(start + Math.floor(i / PER_DAY.articles) * DAY)));
}
const size = (image) => fs.statSync(path.join(PUBLIC, image)).size;
const list = {
  articles: articles.filter(drawn).map(({ slug, title, description, date }) => ({ slug, path: `/poopcheck-blog/${slug}/`, title, description, image: `/images/pins/${slug}.jpg`, bytes: size(`images/pins/${slug}.jpg`), release: known.get(slug) ?? (date > today ? date : today) })),
  charts: CHARTS.map(([link, name, title, description], i) => ({ slug: name, path: link, title, description, image: `/images/charts/${name}.png`, bytes: size(`images/charts/${name}.png`), release: before.charts.find((c) => c.slug === name)?.release ?? day(start + Math.floor(i / PER_DAY.charts) * DAY) })),
};
for (const part of Object.values(list)) part.sort((a, b) => (a.release === b.release ? (a.slug < b.slug ? -1 : 1) : a.release < b.release ? -1 : 1));
fs.writeFileSync(LIST, `${JSON.stringify(list, null, 1)}\n`);
console.log(`${list.articles.length} articles and ${list.charts.length} charts, the last of them on ${list.articles.at(-1)?.release}.`);
