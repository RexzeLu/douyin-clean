/**
 * Auto-select the highest available quality on Douyin's feed player.
 *
 * Probed on www.douyin.com (2026-12):
 *   trigger  `.gear.isSmoothSwitchClarityLogin` — the control-bar quality button
 *   menu     `.virtual .item`                   — present in DOM, but every item
 *                                                 measures 0×0 until the menu opens
 *
 * The previous version assumed the menu opens on a synthetic `mouseover`. The
 * on-page diagnostic showed it does not: all items stayed 0×0 (`visibleItems: 0`)
 * while the engine's `busy` flag stayed stuck, so no later tick could retry.
 *
 * v3 therefore:
 *  1. Never assumes the menu is open. It walks four escalating strategies and
 *     keeps the first one whose result can be *verified*: direct click on the
 *     mounted node → click the gear → hover → force the CSS-hidden menu open.
 *  2. Treats "the gear label changed" as the only proof of success. A strategy
 *     that silently does nothing is not allowed to end the attempt.
 *  3. Releases `busy` in a `finally`, plus a watchdog for attempts that never
 *     settle — this is what froze the engine before.
 *  4. Reads the current label from `.btn` only. The old fallback `gear.textContent`
 *     contained *every* menu item ("智能超清4K超清2K…"), which made
 *     `label.includes(target)` true for any target.
 */

import { config } from '@/config/store';
import {
  activeVideo,
  boxOf,
  centerOf,
  isVisible,
  mouseEvent,
  pointerEvent,
  pressElement,
  stripText,
} from './dom';

/** Highest first, compared with whitespace stripped. */
const QUALITY_PRIORITY = [
  '超清4K',
  '超清2K',
  '高清1080P',
  '高清720P',
  '标清540P',
  '标清360P',
];

const GEAR_SELECTOR = '.gear.isSmoothSwitchClarityLogin';
const ITEM_SELECTOR = '.virtual .item';
/** Any `.item` whose text looks like a quality label. */
const QUALITY_LABEL_RE = /^(智能|标清|高清|超清|蓝光|HDR|[24]K|1080P|720P|540P|360P)/;

const CHECK_MS = 1200;
const MENU_WAIT_MS = 600;
const VERIFY_MS = 900;
const RETRY_COOLDOWN_MS = 2000;
const MAX_ATTEMPTS_PER_VIDEO = 6;
/** An attempt that never settles must not brick the engine. */
const BUSY_WATCHDOG_MS = 15000;

type Strategy = 'direct' | 'click-gear' | 'hover' | 'forced' | 'already-best' | 'no-items' | 'no-gear';

let timer: number | undefined;
/**
 * Identity-based, plus the media the element is currently carrying: Douyin's
 * virtual list **reuses** `<video>` nodes, so identity alone would leave `done`
 * stuck across videos.
 */
let currentVideo: HTMLVideoElement | null = null;
let currentMediaKey = '';
let attempts = 0;
let lastAttemptAt = 0;
let busy = false;
let done = false;

let lastStrategy: Strategy = 'no-gear';
let lastBefore = '';
let lastAfter = '';
let lastError = '';

function isFeedHost(): boolean {
  return location.hostname === 'www.douyin.com' || location.hostname === 'douyin.com';
}

function enabled(): boolean {
  return config.enabled && config.video.autoHD === true;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/**
 * Multiple videos stay mounted in Douyin's virtual list, so more than one gear
 * can exist. A gear belongs to a video when it sits inside that video's box or
 * in the control bar just below it — measured on-page, the current video's gear
 * is ~7px under its bottom edge, and the *previous* video's gear sits above the
 * top edge. Picking by "nearest centre" was a near-miss there, so membership is
 * checked first and distance only breaks ties.
 */
function findGear(video: HTMLVideoElement | null): HTMLElement | null {
  const gears = [...document.querySelectorAll<HTMLElement>(GEAR_SELECTOR)].filter(isVisible);
  if (gears.length === 0) return null;
  if (gears.length === 1 || !video) return gears[0];

  const rect = video.getBoundingClientRect();
  const owned = gears.filter((gear) => {
    const point = centerOf(gear);
    return (
      point.x >= rect.left &&
      point.x <= rect.right &&
      point.y >= rect.top - 12 &&
      point.y <= rect.bottom + 60
    );
  });
  const pool = owned.length > 0 ? owned : gears;

  // The control bar hugs the bottom-right corner of the card.
  const target = { x: rect.right, y: rect.bottom };
  let best = pool[0];
  let bestDistance = Infinity;
  for (const gear of pool) {
    const point = centerOf(gear);
    const distance = Math.abs(point.x - target.x) + Math.abs(point.y - target.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = gear;
    }
  }
  return best;
}

/**
 * The label the gear currently shows, e.g. "智能" or "高清720P".
 * Only `.btn` is trustworthy — `gear.textContent` also contains every menu item.
 */
function currentLabel(gear: HTMLElement | null): string {
  if (!gear) return '';
  const button = gear.querySelector<HTMLElement>('.btn');
  return stripText(button?.textContent ?? '');
}

function isQualityItem(el: HTMLElement): boolean {
  const text = stripText(el.textContent ?? '');
  if (!text || text.length > 12) return false;
  if (!QUALITY_LABEL_RE.test(text)) return false;
  // "登录即享" style entries cannot be applied without an account.
  return !text.includes('登录');
}

/**
 * Menu items belonging to this gear. Scoped first; a few builds portal the menu
 * elsewhere, in which case we fall back to the document-wide list.
 */
function itemsOf(gear: HTMLElement | null): HTMLElement[] {
  const scoped = gear ? [...gear.querySelectorAll<HTMLElement>(ITEM_SELECTOR)] : [];
  const source = scoped.length > 0 ? scoped : [...document.querySelectorAll<HTMLElement>(ITEM_SELECTOR)];
  return source.filter(isQualityItem);
}

function pickBest(items: HTMLElement[]): HTMLElement | null {
  for (const wanted of QUALITY_PRIORITY) {
    const hit = items.find((item) => stripText(item.textContent ?? '') === wanted);
    if (hit) return hit;
  }
  return null;
}

/* ---------------------------- event plumbing ---------------------------- */

function fireMouse(el: Element, type: string): void {
  el.dispatchEvent(mouseEvent(type));
}

function firePointer(el: Element, type: string, buttons: number): void {
  const event = pointerEvent(type, { buttons });
  if (event) el.dispatchEvent(event);
}

/**
 * A full press sequence (see `pressElement`). React delegates mouse events from
 * the root, so a *hidden* menu item still receives them — that is what makes the
 * "click without opening the menu" strategy viable.
 */
function press(el: HTMLElement): void {
  pressElement(el);
}

let forceStyle: HTMLStyleElement | null = null;

/** Last resort: the menu is hidden purely by CSS, so unhide it for a moment. */
function forceMenuVisible(on: boolean): void {
  if (on) {
    if (forceStyle || !document.head) return;
    forceStyle = document.createElement('style');
    forceStyle.textContent =
      `${GEAR_SELECTOR} .virtual{display:block!important;opacity:1!important;` +
      'visibility:visible!important;pointer-events:auto!important;}';
    document.head.appendChild(forceStyle);
    return;
  }
  if (forceStyle) {
    forceStyle.remove();
    forceStyle = null;
  }
}

/* ------------------------------ the attempt ------------------------------ */

function settled(before: string): boolean {
  const gear = findGear(activeVideo());
  const after = currentLabel(gear);
  lastAfter = after;
  if (after.length > 0 && after !== before) {
    done = true;
    return true;
  }
  return false;
}

/** Click the best *visible* item, if the menu happens to be open. */
function clickVisibleItem(): boolean {
  const visible = itemsOf(findGear(activeVideo())).filter(isVisible);
  if (visible.length === 0) return false;
  const pick = pickBest(visible);
  if (!pick) return false;
  press(pick);
  return true;
}

async function runAttempt(): Promise<void> {
  const gear = findGear(activeVideo());
  if (!gear) {
    lastStrategy = 'no-gear';
    return;
  }

  const before = currentLabel(gear);
  lastBefore = before;

  const items = itemsOf(gear);
  const target = pickBest(items);
  if (!target) {
    lastStrategy = 'no-items';
    return;
  }

  const want = stripText(target.textContent ?? '');
  if (before === want) {
    // Already at the best quality this video offers.
    lastStrategy = 'already-best';
    lastAfter = before;
    done = true;
    return;
  }

  // 1. Click the mounted node directly while the menu is still closed.
  lastStrategy = 'direct';
  press(target);
  await sleep(VERIFY_MS);
  if (settled(before)) return;

  // 2. Toggle the menu by clicking the gear itself, then click a visible item.
  lastStrategy = 'click-gear';
  press(gear);
  await sleep(MENU_WAIT_MS);
  if (clickVisibleItem()) {
    await sleep(VERIFY_MS);
    if (settled(before)) return;
  }

  // 3. Hover (this is what a real mouse does; some builds only react to it).
  lastStrategy = 'hover';
  firePointer(gear, 'pointerover', 0);
  firePointer(gear, 'pointerenter', 0);
  fireMouse(gear, 'mouseover');
  fireMouse(gear, 'mousemove');
  await sleep(MENU_WAIT_MS);
  if (clickVisibleItem()) {
    await sleep(VERIFY_MS);
    if (settled(before)) return;
  }

  // 4. Force the CSS-hidden menu open, click, then restore the page.
  lastStrategy = 'forced';
  forceMenuVisible(true);
  await sleep(300);
  const forcedTarget = pickBest(itemsOf(findGear(activeVideo()))) ?? target;
  press(forcedTarget);
  await sleep(VERIFY_MS);
  settled(before);
}

function attemptSwitch(): void {
  if (busy || done) return;

  busy = true;
  attempts += 1;
  lastAttemptAt = Date.now();

  void runAttempt()
    .catch((error: unknown) => {
      lastError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      console.error('[fuck-douyin] quality 尝试失败 →', error);
    })
    .finally(() => {
      forceMenuVisible(false);
      busy = false;
    });
}

/**
 * What the element is playing right now. An empty `currentSrc` cannot be the only
 * key (Douyin leaves it empty for plenty of videos), but combined with duration
 * it reliably changes when a recycled node picks up a different video.
 */
function mediaKeyOf(video: HTMLVideoElement | null): string {
  if (!video) return '';
  const src = video.currentSrc || video.getAttribute('src') || '';
  const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;
  return `${src}|${duration}`;
}

function switchVideo(video: HTMLVideoElement | null): void {
  const key = mediaKeyOf(video);
  if (video === currentVideo && key === currentMediaKey) return;
  currentVideo = video;
  currentMediaKey = key;
  attempts = 0;
  lastAttemptAt = 0;
  done = false;
  busy = false;
  lastStrategy = 'no-gear';
  lastBefore = '';
  lastAfter = '';
  lastError = '';
}

function tick(): void {
  if (!enabled()) {
    currentVideo = null;
    currentMediaKey = '';
    attempts = 0;
    lastAttemptAt = 0;
    busy = false;
    done = false;
    return;
  }

  // Watchdog: an attempt that never settles must not freeze the engine forever.
  if (busy && Date.now() - lastAttemptAt > BUSY_WATCHDOG_MS) {
    busy = false;
    forceMenuVisible(false);
    lastError = lastError || 'attempt 超时未收尾，已强制释放';
  }

  switchVideo(activeVideo());

  if (done || busy) return;
  if (attempts >= MAX_ATTEMPTS_PER_VIDEO) return;
  if (Date.now() - lastAttemptAt < RETRY_COOLDOWN_MS) return;

  attemptSwitch();
}

export function startQualityEngine(): void {
  if (timer !== undefined) return;
  if (!isFeedHost()) return;

  timer = window.setInterval(tick, CHECK_MS);
  tick();
}

/* ------------------------------------------------------------------ */
/* Diagnostics — exposed as `window.__fd.quality()` for on-page checks. */
/* ------------------------------------------------------------------ */

export function debugQuality(): Record<string, unknown> {
  const video = activeVideo();
  const gear = findGear(video);
  const gears = [...document.querySelectorAll<HTMLElement>(GEAR_SELECTOR)].map((el) => ({
    box: boxOf(el),
    visible: isVisible(el),
    label: currentLabel(el).slice(0, 24),
    scopedItems: el.querySelectorAll(ITEM_SELECTOR).length,
  }));
  const items = [...document.querySelectorAll<HTMLElement>(ITEM_SELECTOR)]
    .filter(isQualityItem)
    .map((el) => ({
      text: stripText(el.textContent ?? '').slice(0, 16),
      box: boxOf(el),
      visible: isVisible(el),
      selected: el.classList.contains('selected'),
    }));

  return {
    enabled: enabled(),
    video: video ? { box: boxOf(video), paused: video.paused, src: (video.currentSrc || '').slice(0, 40) } : null,
    videoCount: document.querySelectorAll('video').length,
    gears,
    items,
    visibleItems: itemsOf(gear).filter(isVisible).length,
    state: {
      attempts,
      busy,
      done,
      sinceAttemptMs: Date.now() - lastAttemptAt,
      strategy: lastStrategy,
      before: lastBefore,
      after: lastAfter,
      error: lastError,
    },
  };
}

/** Bypass cooldown/max-attempts and try right now (for interactive debugging). */
export function forceQualityAttempt(): void {
  attempts = 0;
  lastAttemptAt = 0;
  done = false;
  busy = false;
  attemptSwitch();
}
