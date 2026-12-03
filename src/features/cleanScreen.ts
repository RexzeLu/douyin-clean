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
 *   6. **Pre-clearing the next card does not work.** Measured over CDP: the
 *      next card's switch already sits in the DOM, pressing it does put
 *      `immersive-player-switch-on` on that card's container — and the swipe
 *      throws it away again. The class is gone the frame the card becomes
 *      active, while the card it came from keeps its own. So the state has to
 *      be re-applied *after* the switch, never before it.
 *
 * What that leaves is latency: act on the first frame *after* the picture
 * stops moving. The swipe animation is ~200ms; a 400ms poll on top of a 150ms
 * kick delay made the un-cleared player visible for up to a second. The loop
 * below runs every frame, waits for the active video to hold still for a few
 * frames, and presses once — which lands at the end of the swipe instead of
 * somewhere in the next poll window.
 *
 * Card identity never has to be tracked: the state is re-read from the player
 * that holds the active video on every pass, so a fresh card simply reports
 * "not cleared" and gets pressed.
 *
 *   7. **Nothing happens until asked.** A fresh page load is left exactly as
 *      Douyin renders it — the engine never switches clearing on by itself.
 *      It only starts holding the state once *you* flip the switch on, and
 *      flipping it off again ends that until you turn it back on.
 */

import { watch } from 'vue';
import { config } from '@/config/store';
import { activeVideo, pressElement } from './dom';

/** Class token Douyin puts on the player container while cleared. */
const CLEARED_CLASS = 'immersive-player-switch-on';
/** Wrapper that holds the label and the switch. */
const SWITCH_HOST = '.immersive-switch';

/**
 * Frames the active video must hold still before we treat the swipe as done.
 * At 60fps this is ~50ms — long enough to skip the transition, short enough
 * that the press still feels instant.
 */
const STABLE_FRAMES = 3;
/** Retry gap while the picture is still wrong. */
const MIN_GAP_MS = 120;
/**
 * Re-check gap once the picture is already right. Nothing can change it except
 * a swipe (which resets the gap) or a click / Douyin resetting it on its own,
 * so there is no point querying the DOM 8 times a second forever.
 */
const IDLE_GAP_MS = 250;
/** The class flips synchronously on click; give it a beat, then judge. */
const SETTLE_MS = 320;
const MAX_ATTEMPTS = 3;
const COOLDOWN_MS = 15_000;
/** Before the loop has run once, we have no idea where the card sits. */
const NO_TOP = Number.NaN;
/**
 * How long the per-frame watcher keeps running after a paging input. A swipe is
 * ~200ms, plus 320ms to judge the press — 900ms covers it with room to spare.
 */
const INPUT_WINDOW_MS = 900;
/** Fallback poll for card changes that happen with no input at all (auto-play). */
const IDLE_CHECK_MS = 400;

type Result =
  | 'cleared'
  | 'pressed'
  | 'settling'
  | 'no-switch'
  | 'detect-failed'
  | 'idle'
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

/** rAF handle for the frame loop; `undefined` means the loop is stopped. */
let loopHandle: number | undefined;
/** Moment the frame loop stops on its own; each new input pushes it forward. */
let loopUntil = 0;
/** Fallback poll handle + the video it last saw. */
let idleHandle: number | undefined;
let idleVideo: HTMLVideoElement | null = null;
/** `top` of the active video last frame, and how many frames it has held. */
let lastTop = NO_TOP;
let stableFrames = 0;
/** Timestamp of the last full pass, so the loop cannot run hot. */
let lastPassAt = 0;
/** Earliest time the next full pass may run. */
let nextPassAt = 0;
let started = false;
/**
 * What the user wants, and it starts as "no opinion": a fresh page is never
 * cleared behind the user's back. Only a click on the switch sets this.
 */
let desiredOn = false;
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
 *
 * Matched as an exact class token, not a substring: the page also carries
 * `immersive-player-switch-on-hide-interaction-area` on the right-hand rail,
 * and a substring test would call that "cleared" as well.
 */
function isCleared(pick: Pick): boolean {
  let node: HTMLElement | null = pick.host;
  for (let depth = 0; depth < 10 && node; depth += 1, node = node.parentElement) {
    if (String(node.className || '').split(/\s+/).includes(CLEARED_CLASS)) return true;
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

  // Nobody asked for a cleared picture — either this is a fresh page, or the
  // user turned it off by hand. Leave it exactly as it is.
  if (!desiredOn) {
    attempt = 0;
    lastResult = 'idle';
    note(pick, false, 'idle');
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

function active(): boolean {
  return config.enabled && config.video.autoClean === true;
}

/**
 * One frame of the watch loop.
 *
 * The next frame is queued first, so a throw inside a pass cannot kill the
 * loop — the guard clauses below simply skip this frame.
 */
function frame(): void {
  if (Date.now() > loopUntil) {
    // The window closed: an idle page must not keep forcing layout at 60fps.
    loopHandle = undefined;
    lastTop = NO_TOP;
    stableFrames = 0;
    return;
  }

  loopHandle = window.requestAnimationFrame(frame);
  if (!active()) {
    lastTop = NO_TOP;
    stableFrames = 0;
    return;
  }

  const video = activeVideo();
  if (!video) {
    lastTop = NO_TOP;
    stableFrames = 0;
    return;
  }

  const top = Math.round(video.getBoundingClientRect().top);
  if (top !== lastTop) {
    // Still swiping, or the card just changed. A failed rung from the previous
    // card says nothing about this one, so the ladder starts over — and the
    // next pass is allowed immediately, which is the whole point of this loop.
    lastTop = top;
    stableFrames = 0;
    attempt = 0;
    lastPressAt = 0;
    nextPassAt = 0;
    return;
  }

  stableFrames += 1;
  if (stableFrames < STABLE_FRAMES) return;

  // The picture has stopped. Press now — this is the earliest moment Douyin
  // will let the class stick.
  const now = Date.now();
  if (now < nextPassAt) return;
  lastPassAt = now;
  evaluate();
  const quiet = lastResult === 'cleared' || lastResult === 'idle';
  nextPassAt = now + (quiet ? IDLE_GAP_MS : MIN_GAP_MS);
}

function startLoop(): void {
  if (!active()) return;
  // Every input extends the hot window, so continuous paging stays per-frame
  // without leaving the loop running on a page nobody is touching.
  loopUntil = Date.now() + INPUT_WINDOW_MS;
  if (loopHandle !== undefined) return;
  lastTop = NO_TOP;
  stableFrames = 0;
  lastPassAt = 0;
  nextPassAt = 0;
  loopHandle = window.requestAnimationFrame(frame);
}

function stopLoop(): void {
  loopUntil = 0;
  if (loopHandle === undefined) return;
  window.cancelAnimationFrame(loopHandle);
  loopHandle = undefined;
  lastTop = NO_TOP;
  stableFrames = 0;
  nextPassAt = 0;
}

/**
 * Auto-play moves to the next card with no wheel/key/drag at all. Rather than
 * run the frame loop forever to catch that, poll the active video four times a
 * second — switching cards that way has no animation to race, so a single pass
 * is enough and the cost is a memoised lookup.
 */
function startIdleWatch(): void {
  if (idleHandle !== undefined) return;
  idleHandle = window.setInterval(() => {
    if (!active()) return;
    const video = activeVideo();
    if (video === idleVideo) return;
    idleVideo = video;
    if (!video) return;

    lastTop = NO_TOP;
    stableFrames = 0;
    attempt = 0;
    lastPressAt = 0;
    nextPassAt = 0;
    evaluate();
  }, IDLE_CHECK_MS);
}

function stopIdleWatch(): void {
  if (idleHandle === undefined) return;
  window.clearInterval(idleHandle);
  idleHandle = undefined;
  idleVideo = null;
}

function isFeedHost(): boolean {
  return location.hostname === 'www.douyin.com' || location.hostname === 'douyin.com';
}

/**
 * A click on the switch that we did not synthesise is the user's intent — and
 * it is the only thing that ever sets `desiredOn`. The state is read back a
 * beat later, after Douyin has flipped it, so "I turned it on" and "I turned it
 * off" are captured by the same code path.
 *
 * The target is matched with `closest()` rather than against the cached button:
 * on a fresh page the engine has not run its first pass yet, and the user may
 * reach the switch before that happens.
 */
let settleTimer: number | undefined;
function onAnyClick(event: MouseEvent): void {
  if (Date.now() - lastPressAt < 600) return;
  const target = event.target as Element | null;
  const host = target && target.closest ? target.closest(SWITCH_HOST) : null;
  if (!host) return;

  userClickAt = Date.now();
  if (settleTimer !== undefined) window.clearTimeout(settleTimer);
  settleTimer = window.setTimeout(() => {
    settleTimer = undefined;
    const pick = pickSwitch();
    cached = pick;
    desiredOn = pick ? isCleared(pick) : false;
    attempt = 0;
    cooldownUntil = 0;
    // Turning it on has to stick from this card onward, without waiting for
    // the next idle pass to come round. The frame loop is not running while the
    // page is still, so take one measurement right here.
    lastTop = NO_TOP;
    stableFrames = 0;
    nextPassAt = 0;
    if (desiredOn) evaluate();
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
    `loop=${loopHandle === undefined ? 'stopped' : 'on'}`
      + ` stable=${stableFrames}/${STABLE_FRAMES}`
      + ` top=${Number.isNaN(lastTop) ? '-' : lastTop}`
      + ` pass=${lastPassAt ? `${Date.now() - lastPassAt}ms ago` : '-'}`,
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
  // Act immediately instead of waiting for the loop to see a still picture.
  lastTop = NO_TOP;
  stableFrames = 0;
  lastPassAt = 0;
  nextPassAt = 0;
  evaluate();
}
export function startCleanScreenEngine(): void {
  if (!isFeedHost() || started) return;
  started = true;

  startIdleWatch();
  document.addEventListener('click', onAnyClick, true);

  // A swipe can start from the wheel, the arrow keys, a drag or a tap. Any of
  // them arms the per-frame watcher; there is no reason to run it otherwise.
  for (const type of ['wheel', 'keydown', 'pointerdown', 'touchstart'] as const) {
    window.addEventListener(type, startLoop, { capture: true, passive: true });
  }

  watch(
    () => [config.enabled, config.video.autoClean],
    () => {
      if (active()) {
        // Re-enabling the feature does not switch clearing on by itself — the
        // user may have returned the picture to normal on purpose.
        attempt = 0;
        cooldownUntil = 0;
        cached = null;
        startIdleWatch();
        return;
      }
      stopLoop();
      stopIdleWatch();
    },
  );
}
