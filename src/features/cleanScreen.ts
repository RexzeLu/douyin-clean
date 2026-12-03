/**
 * Auto keep-clear — hold the player in「清屏」(immersive) mode across the feed.
 *
 * Everything below was verified against the live page over CDP, because three
 * earlier versions of this file guessed and were wrong. What the page actually
 * does:
 *
 *   1. The control is `.immersive-switch` — a label「清屏」plus a
 *      `button.douyin-player-switch` / `button.xg-switch`.
 *   2. **`aria-checked` is a static attribute.** It is written once when the
 *      switch is created and never updated, so it reads "true" for a switch that
 *      is off. Reading it (as this file used to) makes every card look synced,
 *      which is why the effect was never re-applied.
 *   3. The real state is a class on the player container:
 *      `immersive-player-switch-on` (+ `-hide-video-info`, `-hide-bottom-brand-ad`,
 *      `-hide-recommend-tag`). The switch button's own `-checked` class agrees
 *      with it, but the container class is what describes the picture.
 *   4. **A card change drops that class.** The next card's player starts
 *      un-cleared, so one press restores it. No off→on dance is needed.
 *   5. `el.click()` is enough — Douyin does not check `isTrusted` here.
 *
 * Card identity never has to be tracked: the state is re-read from the player
 * that holds the active video on every pass, so a fresh card simply reports
 * "not cleared" and gets pressed.
 */

import { watch } from 'vue';
import { config } from '@/config/store';
import { activeVideo, pressElement } from './dom';

/** Class token Douyin puts on the player container while cleared. */
const CLEARED_CLASS = 'immersive-player-switch-on';
/** Wrapper that holds the label and the switch. */
const SWITCH_HOST = '.immersive-switch';

const POLL_MS = 400;
/** The class flips synchronously on click; give it a beat, then judge. */
const SETTLE_MS = 320;
const MAX_ATTEMPTS = 3;
const COOLDOWN_MS = 15_000;

type Result =
  | 'cleared'
  | 'pressed'
  | 'settling'
  | 'no-switch'
  | 'detect-failed'
  | 'disabled';

interface Note {
  at: number;
  result: Result;
  found: boolean;
  cleared: boolean | null;
  presses: number;
  attempt: number;
}

interface Pick {
  /** `.immersive-switch` belonging to the card on screen. */
  host: HTMLElement;
  btn: HTMLElement;
  /** How far up the page had to be walked to find a container holding both. */
  depth: number;
}

const startedAt = Date.now();
const notes: Note[] = [];

let timer: number | undefined;
let started = false;

/** What the user wants. `true` means "keep the player cleared". */
let desiredOn = true;
let lastPressAt = 0;
/** Set the moment a real click lands on the switch, before its state settles. */
let userClickAt = 0;
/** Which escalation rung the current run is on. Reset as soon as it reads cleared. */
let attempt = 0;
let presses = 0;
let cooldownUntil = 0;
let lastResult: Result = 'no-switch';
let cached: Pick | null = null;

function note(pick: Pick | null, cleared: boolean | null, result: Result): void {
  notes.push({
    at: Date.now() - startedAt,
    result,
    found: Boolean(pick),
    cleared,
    presses,
    attempt,
  });
  if (notes.length > 24) notes.shift();
}

function box(el: HTMLElement): number[] {
  const r = el.getBoundingClientRect();
  return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
}

/**
 * The switch that belongs to the card on screen.
 *
 * Each card carries its own copy, and during a swipe several exist at once — so
 * "the first one in the document" is the previous card's. Ownership is decided
 * structurally: walk up from the switch until an ancestor contains the active
 * `<video>`. Two different cards never share an ancestor that close.
 */
function pickSwitch(): Pick | null {
  const video = activeVideo();
  if (!video) return null;

  let best: Pick | null = null;
  for (const host of document.querySelectorAll<HTMLElement>(SWITCH_HOST)) {
    let parent = host.parentElement;
    for (let depth = 0; depth < 6 && parent; depth += 1, parent = parent.parentElement) {
      if (!parent.contains(video)) continue;
      if (!best || depth < best.depth) {
        const btn = host.querySelector<HTMLElement>('button,[role="switch"]');
        if (btn) best = { host, btn, depth };
      }
      break;
    }
  }
  return best;
}

/**
 * Real state of the picture, read from the player container. `aria-checked`
 * cannot be used: see the header.
 */
function isCleared(pick: Pick): boolean {
  let node: HTMLElement | null = pick.host;
  for (let depth = 0; depth < 7 && node; depth += 1, node = node.parentElement) {
    if (String(node.className || '').includes(CLEARED_CLASS)) return true;
  }
  return false;
}

/**
 * Rungs of the escalation ladder: the button, then whatever a real pointer would
 * hit at its centre, then its wrapper. Only used when a press changed nothing.
 */
function targetsFor(pick: Pick): HTMLElement[] {
  const list: HTMLElement[] = [pick.btn];

  const r = pick.btn.getBoundingClientRect();
  const hit = document.elementFromPoint(
    Math.round(r.left + r.width / 2),
    Math.round(r.top + r.height / 2),
  );
  if (hit instanceof HTMLElement && !list.includes(hit)) list.push(hit);

  const parent = pick.btn.parentElement;
  if (parent && parent !== document.body && parent !== document.documentElement) {
    if (!list.includes(parent)) list.push(parent);
  }
  return list;
}

function evaluate(): void {
  if (!config.enabled || config.video.autoClean !== true) {
    lastResult = 'disabled';
    note(null, null, 'disabled');
    return;
  }

  const now = Date.now();
  // A click of yours is landing: its new state is not readable yet, and pressing
  // now would undo exactly what you just did.
  if (now - userClickAt < 400) {
    lastResult = 'settling';
    note(cached, null, 'settling');
    return;
  }

  const pick = pickSwitch();
  cached = pick;
  if (!pick) {
    attempt = 0;
    lastResult = 'no-switch';
    note(null, null, 'no-switch');
    return;
  }

  const cleared = isCleared(pick);

  if (cleared) {
    // Whatever the switch claims, the picture is right — nothing to do.
    attempt = 0;
    cooldownUntil = 0;
    lastResult = 'cleared';
    note(pick, true, 'cleared');
    return;
  }

  // Turned off by hand: never push back until reload / re-enable.
  if (!desiredOn) {
    attempt = 0;
    lastResult = 'cleared';
    note(pick, false, 'cleared');
    return;
  }

  if (now < cooldownUntil) {
    lastResult = 'detect-failed';
    note(pick, false, 'detect-failed');
    return;
  }

  if (lastPressAt && now - lastPressAt < SETTLE_MS) {
    lastResult = 'settling';
    note(pick, false, 'settling');
    return;
  }

  const targets = targetsFor(pick);
  if (attempt >= Math.min(targets.length, MAX_ATTEMPTS)) {
    // Pressing does nothing on this build. Stop flickering and say so.
    attempt = 0;
    cooldownUntil = now + COOLDOWN_MS;
    lastResult = 'detect-failed';
    note(pick, false, 'detect-failed');
    return;
  }

  const target = targets[Math.min(attempt, targets.length - 1)];
  lastPressAt = now;
  presses += 1;
  lastResult = 'pressed';
  note(pick, false, 'pressed');
  // `attempt` only advances here, and only a cleared reading resets it — so a
  // press that works never escalates, and one that does not gets the next rung.
  attempt += 1;
  pressElement(target);
}

function schedule(): void {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  if (!config.enabled || config.video.autoClean !== true) return;
  evaluate();
  timer = window.setInterval(evaluate, POLL_MS);
}

/** React within ~150ms of a swipe instead of waiting for the next poll. */
let kickHandle: number | undefined;
function kick(): void {
  if (kickHandle !== undefined) return;
  kickHandle = window.setTimeout(() => {
    kickHandle = undefined;
    // A new card needs a fresh ladder: the previous card's failed rung says
    // nothing about this one.
    attempt = 0;
    lastPressAt = 0;
    if (config.enabled && config.video.autoClean === true) evaluate();
  }, 150);
}

function isFeedHost(): boolean {
  return location.hostname === 'www.douyin.com' || location.hostname === 'douyin.com';
}

/** A click on the switch that we did not synthesise is the user's intent. */
function onAnyClick(event: MouseEvent): void {
  if (Date.now() - lastPressAt < 600) return;
  const target = event.target as Element | null;
  const btn = cached?.btn;
  if (!target || !btn || !btn.isConnected) return;
  if (btn !== target && !btn.contains(target)) return;

  userClickAt = Date.now();
  window.setTimeout(() => {
    const pick = pickSwitch();
    cached = pick;
    desiredOn = pick ? isCleared(pick) : false;
    attempt = 0;
    cooldownUntil = 0;
  }, 150);
}

/**
 * Console bridge: `__fd.clean()`. Returns (and logs) one readable block on
 * purpose — an object dump is collapsed in devtools and tells the user nothing.
 */
export function debugCleanScreen(): string {
  const pick = pickSwitch();
  cached = pick;
  const cleared = pick ? isCleared(pick) : null;
  const hostClass = pick
    ? (() => {
        let node: HTMLElement | null = pick.host;
        for (let i = 0; i < 7 && node; i += 1, node = node.parentElement) {
          const cls = String(node.className || '');
          if (cls.includes(CLEARED_CLASS)) return cls.slice(0, 80);
        }
        return '(no immersive class)';
      })()
    : '-';

  const lines = [
    `enabled=${config.enabled && config.video.autoClean === true}`
      + ` desired=${desiredOn} cleared=${cleared}`,
    `picked host=${pick ? box(pick.host).join(',') : '-'}`
      + ` btn=${pick ? box(pick.btn).join(',') : '-'}`
      + ` depth=${pick?.depth ?? '-'}`,
    `btnClass="${pick ? String(pick.btn.className) : '-'}"`
      + ` aria=${pick?.btn.getAttribute('aria-checked') ?? '-'} (aria 是静态的，不可用)`,
    `hostClass="${hostClass}"`,
    `presses=${presses} attempt=${attempt} result=${lastResult}`
      + ` cooling=${Date.now() < cooldownUntil}`,
    `recent ${notes.slice(-6).map((n) => `${Math.round(n.at / 1000)}s:${n.result}/${n.cleared ? 'on' : 'off'}/a${n.attempt}`).join(' ')}`,
  ];

  const text = lines.join('\n');
  console.log(text);
  return text;
}

/**
 * `__fd.cleanProbe()` — every `.immersive-switch` on the page, one readable line
 * each. `*` marks the one the engine would press.
 */
export function probeClearScreen(): string[] {
  const picked = pickSwitch();
  const video = activeVideo();
  const hosts = [...document.querySelectorAll<HTMLElement>(SWITCH_HOST)];
  if (!hosts.length) return ['<no .immersive-switch found>'];

  return hosts.map((host) => {
    const mark = picked && host === picked.host ? '*' : ' ';
    const btn = host.querySelector<HTMLElement>('button,[role="switch"]');
    const own = Boolean(video && (() => {
      let parent = host.parentElement;
      for (let i = 0; i < 6 && parent; i += 1, parent = parent.parentElement) {
        if (parent.contains(video)) return true;
      }
      return false;
    })());
    const cleared = (() => {
      let node: HTMLElement | null = host;
      for (let i = 0; i < 7 && node; i += 1, node = node.parentElement) {
        if (String(node.className || '').includes(CLEARED_CLASS)) return true;
      }
      return false;
    })();
    return `${mark} host=${box(host).join(',')} own=${own ? 'Y' : 'n'} cleared=${cleared ? 'Y' : 'n'}`
      + ` btnClass="${btn ? String(btn.className) : '-'}"`
      + ` aria=${btn?.getAttribute('aria-checked') ?? '-'}`;
  });
}

/** `__fd.clean(true)` — force "on" again and drop the escalation state. */
export function retryCleanScreen(): void {
  desiredOn = true;
  attempt = 0;
  cooldownUntil = 0;
  lastPressAt = 0;
  userClickAt = 0;
  cached = null;
  evaluate();
}

export function startCleanScreenEngine(): void {
  if (!isFeedHost() || started) return;
  started = true;

  schedule();
  document.addEventListener('click', onAnyClick, true);
  window.addEventListener('wheel', kick, { capture: true, passive: true });
  window.addEventListener('keydown', kick, { capture: true });
  window.addEventListener('scroll', kick, { capture: true, passive: true });

  watch(
    () => [config.enabled, config.video.autoClean],
    () => {
      if (config.enabled && config.video.autoClean === true) {
        desiredOn = true;
        attempt = 0;
        cooldownUntil = 0;
        cached = null;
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
