// The photo-check test, started 2026-12-11: does showing the whole result on
// the website cost app installs?
//
// From 4 Sep to 10 Dec, phone visitors to the homepage who ran the free photo
// check went on to tap a store link 13% of the time; those who did not, 34%.
// The website was also giving away what the app keeps for Premium (what each
// check says, and what to do next).
//
// So half of visitors keep the whole result ('full'). The other half get a
// 'teaser': the Bristol type, any check that came back red (never hidden, the
// app's own rule), and store buttons right under it. What the teaser holds
// back is what a free account sees in the app.
//
// Reading it back:
// - PostHog: `check_result` marks a finished check and carries `arm`; every
//   later event of that browser carries `check_arm`, so `store_click` splits
//   by side.
// - Installs: once someone has a result, every store link they see carries
//   `web-check-full` or `web-check-teaser` for 30 days. Android: Firebase
//   `traffic_source.name` on `first_open`. iPhone: App Store Connect campaigns
//   (hidden when a campaign has few downloads), and not the Safari app banner.
//
// To end the test, make `checkArm` return the winner.

import { APP_STORE_ID, PLAY_PACKAGE, appStoreUrl, playStoreUrl } from './storeLinks';

export type CheckArm = 'full' | 'teaser';

const ARM_KEY = 'pc_check_arm';
const DONE_KEY = 'pc_check_done';
const TAG_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

declare global {
  interface Window {
    /** Set by Analytics.astro. */
    pcTrack?: (event: string, props?: Record<string, unknown>) => void;
    posthog?: { register?: (props: Record<string, unknown>) => void };
  }
}

function isArm(value: unknown): value is CheckArm {
  return value === 'full' || value === 'teaser';
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is off: the visitor stays on 'full' (see checkArm).
  }
}

/**
 * `?check=teaser` or `?check=full` shows one side for a look. It lasts for
 * that page load, is never stored, and its checks are sent with
 * `preview: true` so they can be left out of the count.
 */
export function previewArm(): CheckArm | null {
  const value = new URLSearchParams(location.search).get('check');
  return isArm(value) ? value : null;
}

/** This browser's side of the test, drawn once and kept. */
export function checkArm(): CheckArm {
  const stored = read(ARM_KEY);
  if (isArm(stored)) return stored;
  const drawn: CheckArm = Math.random() < 0.5 ? 'teaser' : 'full';
  write(ARM_KEY, drawn);
  // A browser that cannot keep the draw would get a new one on every visit.
  return read(ARM_KEY) === drawn ? drawn : 'full';
}

/** Tell PostHog which side this browser is on; it then rides on every event. */
export function registerArm(arm: CheckArm): void {
  window.posthog?.register?.({ check_arm: arm });
}

export function trackCheck(event: string, props: Record<string, unknown> = {}): void {
  window.pcTrack?.(event, props);
}

/** A result was shown: from now on this visitor's store links say which side. */
export function markCheckDone(arm: CheckArm): void {
  write(DONE_KEY, JSON.stringify({ arm, at: Date.now() }));
}

export function checkCampaignFor(arm: CheckArm): string {
  return `web-check-${arm}`;
}

/** The store-link tag of a visitor who got a result in the last 30 days. */
export function checkCampaign(): string | null {
  const raw = read(DONE_KEY);
  if (!raw) return null;
  try {
    const done = JSON.parse(raw) as { arm?: unknown; at?: unknown };
    if (!isArm(done.arm) || typeof done.at !== 'number') return null;
    if (Date.now() - done.at > TAG_DAYS * DAY_MS) return null;
    return checkCampaignFor(done.arm);
  } catch {
    return null;
  }
}

/**
 * Point every PoopCheck store link on the page at the visitor's side of the
 * test. Does nothing for someone who has not run a check.
 */
export function tagStoreLinks(): void {
  const campaign = checkCampaign();
  if (!campaign) return;
  const path = location.pathname;
  document
    .querySelectorAll<HTMLAnchorElement>(`a[href*="apps.apple.com"][href*="id${APP_STORE_ID}"]`)
    .forEach(link => {
      link.href = appStoreUrl(path, campaign);
    });
  document
    .querySelectorAll<HTMLAnchorElement>(`a[href*="play.google.com"][href*="${PLAY_PACKAGE}"]`)
    .forEach(link => {
      link.href = playStoreUrl(path, campaign);
    });
}
