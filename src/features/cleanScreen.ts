/**
 * Auto clean screen.
 *
 * The control is a **switch**, not a button: a gray/pink track followed by the
 * static label「清屏」. Its text never changes, so waiting for「退出清屏」made
 * every press look like a failure. State is read from the switch instead:
 *
 *   1. `aria-checked` / `aria-pressed` / `<input type=checkbox>.checked`
 *   2. the track's accent colour — "on" is Douyin's pink (#FE2C55), "off" a
 *      neutral gray. Rendered colour outlives hashed class names.
 *
 * The switch is located by geometry, not by class: the small control sitting
 * immediately left of the「清屏」text on the same row.
 *
 * Intent is sticky. Once cleared, every new video is cleared again after Douyin
 * resets the player — that is the whole point. Turning the switch off by hand
 * flips the intent so the engine stops countermanding you, until the page is
 * reloaded or the feature is re-enabled in the panel.
 *
 * The control bar is frequently hidden (opacity / display:none) while the feed
 * is idle, so the finder accepts a hidden candidate and the engine re-checks on
 * pointer movement — pressing an invisible element still reaches Douyin's React
 * handler, because the click is dispatched at the element, not hit-tested.
 */

import { watch } from 'vue';
import { config } from '@/config/store';
import { isVisible, pressElement } from './dom';

const LABEL_EXACT = /^清屏$/;

/** Poll is cheap (cached element); this is only the floor for reaction time. */
const POLL_MS = 500;
/** A switch reacts instantly — wait this long before re-pressing. */
const SETTLE_MS = 800;
/** Stop trying after this many presses that never produced a visible "on". */
const MAX_BLIND_PRESSES = 3;
const BLIND_COOLDOWN_MS = 20_000;
/** Rescan the DOM at most this often; the bar is rebuilt, but not every 500ms. */
const SCAN_MS = 800;

type Result =
  | 'synced'
  | 'pressed'
  | 'settling'
  | 'no-switch'
  | 'detect-failed'
  | 'disabled';

interface Note {
  /** ms since engine start. */
  at: number;
  result: Result;
  found: boolean;
  state: boolean | null;
  accent: number;
  desired: boolean;
  presses: number;
}

const startedAt = Date.now();
const notes: Note[] = [];

let timer: number | undefined;
let started = false;

/** What the user wants. `true` means "keep the player cleared". */
let desiredOn = true;
let lastPressAt = 0;
/** Set the instant a real click lands on the switch, before its state settles. */
let userClickAt = 0;
let blindPresses = 0;
let blindUntil = 0;
let presses = 0;
let lastResult: Result = 'no-switch';
let lastAccent = 0;

let cachedSwitch: HTMLElement | null = null;
let lastScanAt = 0;
let lastLabelBox: number[] | null = null;

function isFeedHost(): boolean {
  return location.hostname === 'www.douyin.com' || location.hostname === 'douyin.com';
}

function note(el: HTMLElement | null, state: boolean | null, result: Result): void {
  notes.push({
    at: Date.now() - startedAt,
    result,
    found: Boolean(el),
    state,
    accent: lastAccent,
    desired: desiredOn,
    presses,
  });
  if (notes.length > 24) notes.shift();
}

/** The「清屏」label element (not the switch — they are siblings). */
function findLabel(): HTMLElement | null {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const data = node.nodeValue;
      if (!data) return NodeFilter.FILTER_REJECT;
      const text = data.trim();
      if (text.length > 3) return NodeFilter.FILTER_REJECT;
      return LABEL_EXACT.test(text) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  let fallback: HTMLElement | null = null;
  let node = walker.nextNode();
  while (node) {
    const el = node.parentElement;
    if (el) {
      // A faded-out control bar still has layout; a `display:none` one does not.
      // Keep the first hidden candidate rather than giving up on it.
      if (isVisible(el)) {
        const r = el.getBoundingClientRect();
        lastLabelBox = [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
        return el;
      }
      fallback = fallback ?? el;
    }
    node = walker.nextNode();
  }
  return fallback;
}

/** How pink is this subtree? Pink track ⇒ large `r - g`; gray track ⇒ ~0. */
function accentScore(el: HTMLElement): number {
  let score = 0;
  const nodes: Element[] = [el, ...el.querySelectorAll('*')].slice(0, 12);
  for (const node of nodes) {
    const bg = getComputedStyle(node).backgroundColor;
    const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(bg);
    if (!match) continue;
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    if (r < 120) continue;
    // Douyin pink: r≈254, g≈44. Neutral gray: r≈g. Blue/white never qualifies.
    score = Math.max(score, r - g + (b > g ? 10 : 0));
  }
  return score;
}

/**
 * The switch is a small control immediately left of the label on the same row.
 * Walking up from the label catches whatever wrapper depth Douyin uses without
 * depending on any of their class names.
 */
function switchNear(label: HTMLElement): HTMLElement | null {
  const lr = label.getBoundingClientRect();
  let scope: HTMLElement | null = label.parentElement;

  for (let depth = 0; depth < 3 && scope; depth += 1, scope = scope.parentElement) {
    let best: HTMLElement | null = null;
    let bestRight = -Infinity;
    let bestWidth = 0;

    for (const el of scope.querySelectorAll<HTMLElement>('*')) {
      const r = el.getBoundingClientRect();
      if (r.width < 14 || r.width > 96) continue;
      if (r.height < 10 || r.height > 42) continue;
      if (r.right > lr.left + 2) continue;
      if (r.right < lr.left - 120) continue;

      const vOverlap = Math.min(r.bottom, lr.bottom) - Math.max(r.top, lr.top);
      if (vOverlap < Math.min(r.height, lr.height) * 0.55) continue;

      // Closest to the label wins; on a tie the wider element wins — that is the
      // track, and the knob is nested inside it anyway.
      const closer = r.right > bestRight + 1;
      const tieWider = Math.abs(r.right - bestRight) <= 1 && r.width > bestWidth;
      if (closer || tieWider) {
        bestRight = r.right;
        bestWidth = r.width;
        best = el;
      }
    }

    if (best) return best;
  }
  return null;
}

function ensureSwitch(): HTMLElement | null {
  if (cachedSwitch && cachedSwitch.isConnected) return cachedSwitch;

  cachedSwitch = null;
  const now = Date.now();
  if (now - lastScanAt < SCAN_MS) return null;
  lastScanAt = now;

  const label = findLabel();
  if (!label) return null;
  cachedSwitch = switchNear(label);
  return cachedSwitch;
}

function readState(el: HTMLElement): boolean {
  const aria = el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed');
  if (aria === 'true') return true;
  if (aria === 'false') return false;
  if (el instanceof HTMLInputElement && el.type === 'checkbox') return el.checked;

  lastAccent = accentScore(el);
  return lastAccent >= 60;
}

function press(el: HTMLElement): void {
  lastPressAt = Date.now();
  presses += 1;
  lastResult = 'pressed';
  pressElement(el);
}

function evaluate(): void {
  if (!config.enabled || config.video.autoClean !== true) {
    lastResult = 'disabled';
    note(null, null, 'disabled');
    return;
  }

  const now = Date.now();
  if (now < blindUntil) {
    lastResult = 'detect-failed';
    note(cachedSwitch, null, 'detect-failed');
    return;
  }
  // A click of yours is landing: its new state is not readable yet, and pressing
  // now would undo exactly what you just did.
  if (now - userClickAt < 400) {
    lastResult = 'settling';
    note(cachedSwitch, null, 'settling');
    return;
  }

  const el = ensureSwitch();
  if (!el) {
    lastResult = 'no-switch';
    note(null, null, 'no-switch');
    return;
  }

  const on = readState(el);

  if (on === desiredOn) {
    lastResult = 'synced';
    blindPresses = 0;
    note(el, on, 'synced');
    return;
  }

  if (lastPressAt && now - lastPressAt < SETTLE_MS) {
    lastResult = 'settling';
    note(el, on, 'settling');
    return;
  }

  // The state keeps reading "off" no matter how often we press: the colour probe
  // is wrong about this build. Stop toggling blindly and report it.
  if (blindPresses >= MAX_BLIND_PRESSES) {
    blindPresses = 0;
    blindUntil = now + BLIND_COOLDOWN_MS;
    lastResult = 'detect-failed';
    note(el, on, 'detect-failed');
    return;
  }

  blindPresses += 1;
  press(el);
  note(el, on, 'pressed');
}

function schedule(): void {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  if (!config.enabled || config.video.autoClean !== true) return;
  evaluate();
  timer = window.setInterval(evaluate, POLL_MS);
}

/** React within ~150ms of a feed swipe instead of waiting for the next poll. */
let kickHandle: number | undefined;
function kick(): void {
  if (kickHandle !== undefined) return;
  kickHandle = window.setTimeout(() => {
    kickHandle = undefined;
    if (config.enabled && config.video.autoClean === true) evaluate();
  }, 150);
}

/** The control bar only mounts/looks right once the pointer is over the player. */
let moveAt = 0;
function onMove(): void {
  const now = Date.now();
  if (now - moveAt < 500) return;
  moveAt = now;
  if (config.enabled && config.video.autoClean === true) evaluate();
}

/** A click on the switch that we did not synthesise is the user's intent. */
function onAnyClick(event: MouseEvent): void {
  if (Date.now() - lastPressAt < 600) return;
  const target = event.target as Element | null;
  const sw = cachedSwitch;
  if (!target || !sw || !sw.isConnected) return;
  if (sw !== target && !sw.contains(target)) return;

  userClickAt = Date.now();
  window.setTimeout(() => {
    desiredOn = readState(sw);
    blindPresses = 0;
    blindUntil = 0;
  }, 120);
}

/** Console bridge: `__fd.clean()`. */
export function debugCleanScreen() {
  const el = cachedSwitch?.isConnected ? cachedSwitch : ensureSwitch();
  const rect = el?.getBoundingClientRect();
  return {
    enabled: config.enabled && config.video.autoClean === true,
    desiredOn,
    state: el ? readState(el) : null,
    accent: lastAccent,
    presses,
    blindPresses,
    cooling: Date.now() < blindUntil,
    lastResult,
    lastLabelBox,
    switch: el && rect
      ? {
          tag: el.tagName.toLowerCase(),
          aria: el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed'),
          class: String(el.className ?? '').slice(0, 60),
          box: [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)],
        }
      : null,
    recent: notes.slice(-12),
  };
}

/** `__fd.cleanProbe()` — every labelled control currently on screen. */
export function probeClearScreen() {
  const rows: Array<Record<string, unknown>> = [];
  for (const el of document.querySelectorAll<HTMLElement>('[aria-label],[title],[data-e2e]')) {
    const aria = el.getAttribute('aria-label');
    const title = el.getAttribute('title');
    const e2e = el.getAttribute('data-e2e');
    if (!aria && !title && !e2e) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) continue;
    rows.push({
      tag: el.tagName.toLowerCase(),
      aria,
      title,
      e2e,
      text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 10),
      box: [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)],
    });
    if (rows.length >= 60) break;
  }
  return rows;
}

/** `__fd.clean(true)` — force "on" again and drop every cache. */
export function retryCleanScreen(): void {
  desiredOn = true;
  blindPresses = 0;
  blindUntil = 0;
  lastPressAt = 0;
  userClickAt = 0;
  cachedSwitch = null;
  lastScanAt = 0;
  evaluate();
}

export function startCleanScreenEngine(): void {
  if (!isFeedHost() || started) return;
  started = true;

  schedule();
  document.addEventListener('click', onAnyClick, true);
  window.addEventListener('pointermove', onMove, { capture: true, passive: true });
  window.addEventListener('wheel', kick, { capture: true, passive: true });
  window.addEventListener('keydown', kick, { capture: true });
  window.addEventListener('scroll', kick, { capture: true, passive: true });

  watch(
    () => [config.enabled, config.video.autoClean],
    () => {
      if (config.enabled && config.video.autoClean === true) {
        desiredOn = true;
        blindPresses = 0;
        blindUntil = 0;
        cachedSwitch = null;
        lastScanAt = 0;
        schedule();
        return;
      }
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    },
  );
}
