#!/usr/bin/env node
/**
 * Header illustrations for blog posts, drawn by OpenAI's image model.
 *
 * For each entry of posts.json that has no file yet, asks the model for one
 * illustration in the site's colours, crops it to the 1200x630 header shape
 * and saves public/images/headers/<slug>.jpg. A post shows it once its
 * frontmatter has `image: "/images/headers/<slug>.jpg"` and `imageAlt`;
 * `--apply` writes those two lines into the post.
 *
 * The deploy workflow runs this before every build (`--apply --ci --max 3`)
 * and commits what it drew, so a post gets its header on the deploy that
 * publishes it. The blog writer only adds the entry to posts.json. A failed
 * drawing changes nothing: the post goes out without a header and the next
 * deploy tries again.
 *
 * Only for decoration. The brief must never ask for stool, a toilet, a
 * chart, text or numbers: an image model invents those. Pictures that carry
 * facts are drawn by scripts/generate-images.mjs instead.
 *
 *   OPENAI_API_KEY=... node scripts/header-illustrations/generate.mjs [--apply]
 *   node scripts/header-illustrations/generate.mjs --env-file /path/to/.env [--force] [--only slug]
 *   --max N   draw at most N pictures in this run (a cap on what one run can spend)
 *   --ci      never fail the run: no key or a failed drawing only prints a line
 *   --concurrency N   draw N pictures at a time (default 1)
 *
 * Billed per image (medium quality was about 5 cents in Dec 2026). The key
 * is never printed. Not free under OpenAI's daily free tokens: those cover
 * text models only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const OUT = path.join(ROOT, 'public/images/headers');
const MODEL = 'gpt-image-2';
const QUALITY = 'medium';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const envFile = flag('--env-file');
const only = flag('--only');
const force = args.includes('--force');
const apply = args.includes('--apply');
const ci = args.includes('--ci');
const max = Number(flag('--max') ?? Infinity);
const concurrency = Number(flag('--concurrency') ?? 1);
const BLOG = path.join(ROOT, 'src/content/blog');

/** Give the post its header: the two frontmatter lines, unless it has an image already. */
function applyToPost(post) {
  const file = path.join(BLOG, `${post.slug}.mdx`);
  if (!fs.existsSync(file)) return 'no post file';
  const text = fs.readFileSync(file, 'utf8');
  const end = text.indexOf('---\n', 4);
  if (!text.startsWith('---\n') || end < 0) return 'no frontmatter';
  if (/^image:/m.test(text.slice(0, end))) return 'already set';
  const lines = `image: "/images/headers/${post.slug}.jpg"\nimageAlt: "${post.alt.replace(/"/g, '\\"')}"\n`;
  fs.writeFileSync(file, text.slice(0, end) + lines + text.slice(end));
  return 'set';
}

let key = process.env.OPENAI_API_KEY;
if (!key && envFile) {
  key = fs.readFileSync(envFile, 'utf8').match(/^OPENAI_API_KEY\s*=\s*(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '');
}
if (!key) {
  console.error('No OpenAI key: set OPENAI_API_KEY or pass --env-file <file that has it>. No header was drawn.');
  process.exit(ci ? 0 : 1);
}

// One look for every header, so the blog reads as one set.
const STYLE =
  'Flat editorial illustration for the top of a health article. Dark background #121212. ' +
  'Use only these colours unless the brief names another: mint green #A3FFBF, cyan #9BF0FF, off-white #F5F2E9, dark grey #2A2A2A. ' +
  'Simple rounded shapes, generous empty space, calm and serious. ' +
  'Keep every object inside the middle band of the picture and leave the top and bottom fifth empty. ' +
  'No text, no letters, no numbers, no logos, no faces, no human bodies. Nothing that depicts stool or a toilet. Landscape format.';

const { posts } = JSON.parse(fs.readFileSync(path.join(HERE, 'posts.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });

// Decide first what this run draws, so the cap holds however many run at once.
const todo = [];
for (const post of posts) {
  if (only && post.slug !== only) continue;
  const file = path.join(OUT, `${post.slug}.jpg`);
  if (fs.existsSync(file) && !force) {
    // A picture drawn earlier whose post never got its two lines.
    if (apply && applyToPost(post) === 'set') console.log(`applied  ${post.slug}`);
    continue;
  }
  if (apply && !fs.existsSync(path.join(BLOG, `${post.slug}.mdx`))) {
    console.log(`skipped  ${post.slug}: no post with that slug`);
    continue;
  }
  if (todo.length >= max) {
    console.log(`waiting  ${post.slug}: this run's limit of ${max} is reached`);
    continue;
  }
  todo.push(post);
}

async function draw(post) {
  const file = path.join(OUT, `${post.slug}.jpg`);
  try {
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, prompt: `${post.brief}\n\n${STYLE}`, size: '1536x1024', quality: QUALITY, n: 1 }),
    });
    if (!res.ok) {
      console.log(`FAILED   ${post.slug}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      if (!ci) process.exitCode = 1;
      return;
    }
    const json = await res.json();
    const item = json.data[0];
    const png = item.b64_json ? Buffer.from(item.b64_json, 'base64') : Buffer.from(await (await fetch(item.url)).arrayBuffer());
    // 1536x1024 down to the header's 1200x630: the brief keeps the subject in the middle band.
    await sharp(png).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 86, mozjpeg: true }).toFile(file);
    const applied = apply ? `, frontmatter ${applyToPost(post)}` : '';
    console.log(`drawn    ${post.slug}  (${(fs.statSync(file).size / 1024).toFixed(0)} KB, ${json.usage?.output_tokens ?? '?'} output tokens${applied})`);
  } catch (error) {
    console.log(`FAILED   ${post.slug}: ${error.message}`);
    if (!ci) process.exitCode = 1;
  }
}

// A few at a time: one picture takes about 25 seconds.
const workers = Array.from({ length: Math.min(concurrency, todo.length) }, async () => {
  while (todo.length) await draw(todo.shift());
});
await Promise.all(workers);
