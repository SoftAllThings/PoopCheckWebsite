import type { APIRoute } from 'astro';
import list from '../data/pins.json';
import { SITE } from './seo';

/**
 * The feeds Pinterest makes its Pins from: every new item becomes one Pin that
 * links to the page. `src/data/pins.json` says on which day an item appears
 * (scripts/pins/generate.mjs), so the route has to run on request, not at build.
 */
const FEEDS = {
  articles: { title: 'PoopCheck: gut health, explained', about: 'Plain answers about digestion, stool and gut health.' },
  charts: { title: 'PoopCheck: stool charts and food lists', about: 'Charts and lists to save or print.' },
} as const;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function pinFeed(kind: keyof typeof FEEDS, now = new Date()): string {
  const today = now.toISOString().slice(0, 10);
  const items = list[kind].filter((item) => item.release <= today).reverse();
  const xml = items.map((item) => {
    const link = `${SITE.url}${item.path}?utm_source=pinterest&utm_medium=social&utm_campaign=${kind}`;
    return `<item><title>${esc(item.title)}</title><link>${esc(link)}</link><guid isPermaLink="false">pin-${kind}-${item.slug}</guid><pubDate>${new Date(`${item.release}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(item.description)}</description><enclosure url="${SITE.url}${item.image}" length="${item.bytes}" type="image/${item.image.endsWith('.png') ? 'png' : 'jpeg'}"/></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(FEEDS[kind].title)}</title><link>${SITE.url}/</link><description>${esc(FEEDS[kind].about)}</description><language>en-us</language>\n${xml.join('\n')}\n</channel></rss>\n`;
}

export const feedRoute = (kind: keyof typeof FEEDS): APIRoute => () =>
  new Response(pinFeed(kind), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
      'X-Robots-Tag': 'noindex',
    },
  });
