/**
 * Auto clean screen.
 *
 * Douyin's player ships its own "清屏" toggle: pressing it hides the side
 * recommendation list, navigation and header, leaving only the video. It is a
 * plain control in the player chrome, and the state resets whenever the page is
 * reloaded (sometimes when the feed re-renders too), so it has to be pressed
 * again by hand — which is exactly what this engine automates.
 *
 * The effect is *not* reproduced with CSS. The real button also flips internal
 * layout state; faking it would leave the player half-cleared.
 *
 * Matching is text/attribute based (`清屏` / `退出清屏`), never class based:
 * Douyin's hashed class names change between deploys, the label does not. When
 * the label cannot be found we do nothing at all — pressing a guessable
 * "probably it" control is worse than staying un-cleared.
 *
 * Opt-out: if you press the button yourself to leave clean screen, the engine
 * stands down for the rest of the page session. Otherwise it would fight you for
 * the button every couple of seconds. `__fd.clean(true)` brings it back.
 */

import { watch } from 'vue';
import { config } from '@/config/store';
import { isVisible, pressElement } from './dom';

const ON_LABEL = /退出清屏/;
/** Short enough to be a button label, not a paragraph. */
const MAX_LABEL_LEN = 6;
const LABEL_RE = /清屏/;

const POLL_MS = 1500;
/** Time Douyin gets to relabel the button before we call the press a failure. */
const SETTLE_MS = 3500;
/** Cooldown after a press that visibly did nothing — stops an on/off flicker loop. */
const FAIL_COOLDOWN_MS = 30_000;

type Result = 'pressed' | 'already-on' | 'no-button' | 'opted-out' | 'cooling' | 'disabled';

let timer: number | undefined;
let started = false;
let lastPressAt = 0;
let cooledUntil = 0;
let optedOut = false;
let presses = 0;
let lastResult: Result = 'no-button';
/** Last control `tick()` resolved, reused by the click listener (a scan per click would be far too costly). */
let currentButton: HTMLElement | null = null;

function isFeedHost(): boolean {
  return location.hostname === 'www.douyin.com' || location.hostname === 'douyin.com';
}

function labelOf(el: Element): string {
  const aria = el.getAttribute('aria-label') ?? '';
  const title = el.getAttribute('title') ?? '';
  const text = (el as HTMLElement).textContent ?? '';
  return `${aria} ${title} ${text}`.replace(/\s+/g, ' ').trim();
}

/** Douyin labels its own controls for screen readers — cheapest reliable hit. */
function findByAttribute(): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>('[aria-label*="清屏"],[title*="清屏"]')) {
    if (isVisible(el)) return el;
  }
  return null;
}

/**
 * Fallback: walk text nodes only. Text is far cheaper than elements here — the
 * length guard rejects the feed's captions before they are ever matched, and the
 * walk is linear instead of reading nested subtrees for every `<span>`.
 */
function findByText(): HTMLElement | null {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const data = node.nodeValue;
      if (!data || data.length > MAX_LABEL_LEN) return NodeFilter.FILTER_REJECT;
      return LABEL_RE.test(data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const node = walker.nextNode();
  const el = node?.parentElement;
  return el && isVisible(el) ? el : null;
}

function findButton(): HTMLElement | null {
  return findByAttribute() ?? findByText();
}

/** `true` while the control reads "退出清屏", i.e. the page is already cleared. */
function isOn(el: Element): boolean {
  return ON_LABEL.test(labelOf(el));
}

function press(btn: HTMLElement): void {
  lastPressAt = Date.now();
  presses += 1;
  lastResult = 'pressed';
  pressElement(btn);
}

function tick(): void {
  if (!config.enabled || config.video.autoClean !== true) {
    lastResult = 'disabled';
    return;
  }
  if (optedOut) {
    lastResult = 'opted-out';
    return;
  }

  const now = Date.now();
  if (now < cooledUntil) {
    lastResult = 'cooling';
    return;
  }

  const btn = findButton();
  currentButton = btn;
  if (!btn) {
    lastResult = 'no-button';
    return;
  }

  if (isOn(btn)) {
    lastResult = 'already-on';
    cooledUntil = 0;
    lastPressAt = 0;
    return;
  }

  // A press of ours is still settling — pressing again would toggle it straight
  // back and produce visible flicker.
  if (lastPressAt) {
    if (now - lastPressAt < SETTLE_MS) return;
    // Still reading "清屏" well after the press: it isn't the control we think it
    // is, or the synthetic click was ignored. Back off instead of hammering it.
    lastPressAt = 0;
    cooledUntil = now + FAIL_COOLDOWN_MS;
    lastResult = 'cooling';
    return;
  }

  press(btn);
}

function schedule(): void {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  if (!config.enabled || config.video.autoClean !== true) return;
  tick();
  timer = window.setInterval(tick, POLL_MS);
}

/** Your own click is never immediately preceded by `press()`. */
function onAnyClick(event: MouseEvent): void {
  if (Date.now() - lastPressAt < 500) return;
  const btn = currentButton;
  const target = event.target as Node | null;
  if (!btn || !btn.isConnected || !target) return;
  if (btn === target || btn.contains(target)) {
    optedOut = true;
    lastResult = 'opted-out';
  }
}

/** Console bridge: `__fd.clean()`. */
export function debugCleanScreen() {
  const btn = findButton();
  const rect = btn?.getBoundingClientRect();
  return {
    enabled: config.enabled && config.video.autoClean === true,
    optedOut,
    cooling: Date.now() < cooledUntil,
    presses,
    lastResult,
    button: btn
      ? {
          label: labelOf(btn),
          on: isOn(btn),
          tag: btn.tagName.toLowerCase(),
          box: rect
            ? [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)]
            : null,
        }
      : null,
  };
}

/** `__fd.clean(true)` — forget the opt-out and try once more. */
export function retryCleanScreen(): void {
  optedOut = false;
  cooledUntil = 0;
  lastPressAt = 0;
  tick();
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

export function startCleanScreenEngine(): void {
  if (!isFeedHost() || started) return;
  started = true;

  schedule();
  document.addEventListener('click', onAnyClick, true);

  watch(
    () => [config.enabled, config.video.autoClean],
    () => {
      if (config.enabled && config.video.autoClean === true) {
        optedOut = false;
        cooledUntil = 0;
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
