// Tracking for the website's free photo check.
//
// From 11 to 24 Dec 2026 half of visitors got the whole result ('full') and
// half a short one ('teaser'), to see whether the whole result cost app
// installs. It was a tie: on phones 6 of 96 tapped a store link after the full
// result and 8 of 102 after the short one. The short one was kept because it
// does not give away what the app sells (utils/photoCheckResult.ts).
//
// The names from the test stay, so the numbers before and after compare:
// - PostHog: `check_result` marks a finished check and carries `arm`.
// - Installs: once someone has a result, every store link they see carries
//   `web-check-teaser` for 30 days (`web-check-full` for those who last got
//   the whole result during the test). Android: Firebase
//   `traffic_source.name` on `first_open`. iPhone: App Store Connect campaigns
//   (hidden when a campaign has few downloads), and not the Safari app banner.

import { APP_STORE_ID, PLAY_PACKAGE, appStoreUrl, playStoreUrl } from './storeLinks';

type CheckArm = 'full' | 'teaser';

/** The result everyone gets now. */
export const CHECK_ARM: CheckArm = 'teaser';
export const CHECK_CAMPAIGN = `web-check-${CHECK_ARM}`;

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
    // Storage is off: this visitor's store links keep the page's own tag.
  }
}

/** Overwrites the side a browser drew during the test, on every later event. */
export function registerArm(): void {
  window.posthog?.register?.({ check_arm: CHECK_ARM });
}

export function trackCheck(event: string, props: Record<string, unknown> = {}): void {
  window.pcTrack?.(event, props);
}

/** A result was shown: from now on this visitor's store links say so. */
export function markCheckDone(): void {
  write(DONE_KEY, JSON.stringify({ arm: CHECK_ARM, at: Date.now() }));
}

/** The store-link tag of a visitor who got a result in the last 30 days. */
export function checkCampaign(): string | null {
  const raw = read(DONE_KEY);
  if (!raw) return null;
  try {
    const done = JSON.parse(raw) as { arm?: unknown; at?: unknown };
    if (!isArm(done.arm) || typeof done.at !== 'number') return null;
    if (Date.now() - done.at > TAG_DAYS * DAY_MS) return null;
    return `web-check-${done.arm}`;
  } catch {
    return null;
  }
}

/**
 * Tag every PoopCheck store link on the page as coming from a photo check. Does nothing for someone who has not run a check.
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
