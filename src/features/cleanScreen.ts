/**
 * Auto clean screen — keep the player's「清屏」switch on across the feed.
 *
 * The control is a **switch**, not a button: a gray/pink track followed by the
 * static label「清屏」. Its text never changes, so waiting for「退出清屏」made
 * every press look like a failure.
 *
 * Two lessons from the field, both fixed here:
 *
 *   1. The bar is persistent — it is not hidden when the pointer leaves — but
 *      it exists **once per card**. Caching "the" switch and trusting
 *      `isConnected` therefore kept pressing the previous card's copy, which
 *      is off screen and does nothing. The candidate is now re-picked every
 *      pass, preferring the label whose bar overlaps the video on screen.
 *   2. The element that sits at the right coordinates is not always the element
 *      that receives the click. A press is therefore verified: if the state is
 *      still wrong after `SETTLE_MS`, the next attempt escalates to the
 *      switch's wrapper and finally to whatever `elementFromPoint` returns.
 *
 * State is read from the switch itself:
 *
 *   1. `aria-checked` / `aria-pressed` / `<input type=checkbox>.checked`
 *   2. the track's rendered colours (background, gradient, border) — "on" is
 *      Douyin's pink (#FE2C55, r≈254 g≈44), "off" a neutral gray where r≈g.
 *
 * Intent is sticky: once cleared, every new video is cleared again after Douyin
 * resets the player. Turning the switch off by hand flips the intent so the
 * engine stops countermanding you, until the page is reloaded or the feature is
 * re-enabled in the panel.
 */

import { watch } from 'vue';
import { config } from '@/config/store';
import { activeVideo, mediaKeyOf, pressElement } from './dom';

const LABEL_EXACT = /^清屏$/;

/** Poll is cheap; this is only the floor for reaction time. */
const POLL_MS = 400;
/** A switch animates fast — wait this long, then judge whether it took. */
const SETTLE_MS = 700;
/** Re-picking the candidate walks text nodes; do not do it every pass. */
const SCAN_MS = 700;
/** Stop after this many failed attempts and cool down instead of toggling. */
const MAX_ATTEMPTS = 3;
const COOLDOWN_MS = 30_000;
/** Wait between the two halves of an off -> on re-apply. */
const REAPPLY_GAP = 300;
/** Never start a second cycle this soon after one finished. */
const CYCLE_FLOOR_MS = 1200;
/** `r - g` above this reads as the pink track. */
const PINK_MIN = 80;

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
  attempt: number;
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
/** Which escalation rung the current "state still wrong" run is on. */
let attempt = 0;
let presses = 0;
let cooldownUntil = 0;
let lastResult: Result = 'no-switch';
let lastAccent = 0;

/**
 * Field evidence: after a swipe the switch still reports `aria-checked="true"`
 * while the player is plainly not cleared — Douyin keeps the preference and
 * drops the visual effect. So `on` cannot answer "is this card cleared", and
 * waiting for it to read `false` means never pressing at all.
 *
 * Every new card therefore queues one off -> on cycle. The first press turns the
 * effect off (invisible: it is already off), the second turns it back on and
 * actually applies it. `cyclePresses` tracks which half we are in.
 */
let cardKey = '';
let keySeen = false;
let cardDirty = false;
let cyclePresses = 0;
let lastCycleAt = 0;

interface Candidate {
  label: HTMLElement;
  sw: HTMLElement;
  /** Painted (not merely laid out). */
  shown: boolean;
  /** Any part inside the viewport. */
  inView: boolean;
  /** Shares a DOM ancestor with the video being watched. */
  sameCard: boolean;
  /** Negative distance from the active video's bottom edge — closer is better. */
  near: number;
  score: number;
}

/** Does `el` live inside the same card container as this `<video>`? */
function sameCardAs(video: HTMLVideoElement | null, el: HTMLElement): boolean {
  if (!video) return false;
  let node: HTMLElement | null = el;
  for (let depth = 0; depth < 14 && node; depth += 1, node = node.parentElement) {
    if (node.contains(video)) return true;
  }
  return false;
}

/**
 * Every「清屏」label in the document, ranked. Field data showed four of them at
 * once — one per card, plus leftovers — and the one at the very top of the page
 * stayed "on" forever, which made the engine think everything was in sync.
 *
 * Ranking, strongest signal first:
 *
 *   1. painted beats laid-out-but-invisible (`opacity:0` copies are common)
 *   2. shares an ancestor with the video on screen — a real ownership test,
 *      not a guess from coordinates
 *   3. inside the viewport
 *   4. closest to that video's bottom edge (where control bars live)
 */
function scanCandidates(): Candidate[] {
  const video = activeVideo();
  const vr = video?.getBoundingClientRect() ?? null;

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const data = node.nodeValue;
      if (!data) return NodeFilter.FILTER_REJECT;
      const text = data.trim();
      if (text.length > 3) return NodeFilter.FILTER_REJECT;
      return LABEL_EXACT.test(text) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  const out: Candidate[] = [];
  let seen = 0;

  for (let node = walker.nextNode(); node && seen < 400; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    seen += 1;

    const sw = switchNear(el);
    if (!sw) continue;

    const area = overlapArea(r);
    out.push({
      label: el,
      sw,
      shown: isShown(el) && isShown(sw),
      inView: area > 0,
      sameCard: sameCardAs(video, el),
      near: vr ? -Math.abs(r.bottom - vr.bottom) : 0,
      score: area,
    });
    if (out.length >= 20) break;
  }

  out.sort((a, b) => {
    if (a.shown !== b.shown) return a.shown ? -1 : 1;
    if (a.inView !== b.inView) return a.inView ? -1 : 1;
    // A control bar sits at the bottom edge of its own card, so proximity to the
    // watched video's bottom is the sharpest geometric signal — much sharper
    // than "same ancestor", which the page-level wrapper spoils.
    if (a.near !== b.near) return b.near - a.near;
    if (a.sameCard !== b.sameCard) return a.sameCard ? -1 : 1;
    return b.score - a.score;
  });
  return out;
}

function findCandidate(): Candidate | null {
  const list = scanCandidates();
  const painted = list.filter((c) => c.shown && c.inView);
  if (painted.length) return painted[0];
  // Everything faded out: a press still reaches Douyin's handler, so a bar that
  // is merely invisible is a better bet than doing nothing.
  const onScreen = list.filter((c) => c.inView);
  return onScreen[0] ?? list[0] ?? null;
}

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
    attempt,
  });
  if (notes.length > 24) notes.shift();
}

function overlapArea(r: DOMRect): number {
  const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
  const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Geometry of the player: the video plus its two nearest ancestors. Clearing the
 * screen widens the player (the right-hand panel goes away), so this vector
 * changes exactly when the visual effect is applied or dropped. A `<video>`'s
 * own element box is not always enough — the wrapper is what resizes.
 */
function layoutSig(): number[] | null {
  const video = activeVideo();
  if (!video) return null;

  const out: number[] = [];
  let node: HTMLElement | null = video;
  for (let depth = 0; depth < 3 && node; depth += 1, node = node.parentElement) {
    const r = node.getBoundingClientRect();
    out.push(Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.top));
  }
  return out.length === 12 ? out : null;
}


/**
 * Actually painted, not merely laid out. The feed keeps several control bars in
 * the document — one per card, plus leftovers — and the inactive copies still
 * report a non-zero rect while being faded to `opacity:0`. Pressing one of
 * those looks exactly like "the switch does nothing".
 */
function isShown(el: HTMLElement): boolean {
  let node: HTMLElement | null = el;
  for (let depth = 0; depth < 12 && node; depth += 1, node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none') return false;
    if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    if (Number(style.opacity) < 0.05) return false;
  }
  return true;
}

/**
 * The switch is a small control immediately left of the label on the same row.
 * Walking up from the label catches whatever wrapper depth Douyin uses without
 * depending on any of their class names.
 */
function switchNear(label: HTMLElement): HTMLElement | null {
  const lr = label.getBoundingClientRect();
  let scope: HTMLElement | null = label.parentElement;

  for (let depth = 0; depth < 4 && scope; depth += 1, scope = scope.parentElement) {
    let best: HTMLElement | null = null;
    let bestRight = -Infinity;
    let bestWidth = 0;

    for (const el of scope.querySelectorAll<HTMLElement>('*')) {
      const r = el.getBoundingClientRect();
      if (r.width < 16 || r.width > 96) continue;
      if (r.height < 8 || r.height > 44) continue;
      if (r.right > lr.left + 2) continue;
      if (r.right < lr.left - 140) continue;

      const vOverlap = Math.min(r.bottom, lr.bottom) - Math.max(r.top, lr.top);
      if (vOverlap < Math.min(r.height, lr.height) * 0.5) continue;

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

let cached: Candidate | null = null;
let cachedKey = '';
let lastScanAt = 0;

/**
 * `mediaKeyOf` is empty for a `<video>` whose source is set internally (blob /
 * MediaSource), which made every card look like "the same video" and pinned the
 * cache to whatever label was found first — the unrelated one at the top of the
 * page. Fall back to element identity so the cache can still tell cards apart.
 */
const videoIds = new WeakMap<HTMLVideoElement, number>();
let nextVideoId = 1;

const labelIds = new WeakMap<HTMLElement, number>();
let nextLabelId = 1;

function videoKey(): string {
  const video = activeVideo();
  if (!video) return '';

  const media = mediaKeyOf(video);
  let base = media;
  if (!base) {
    let id = videoIds.get(video);
    if (id === undefined) {
      id = nextVideoId;
      nextVideoId += 1;
      videoIds.set(video, id);
    }
    base = `el${id}`;
  }

  // Duration separates two videos that share a recycled element; the element id
  // separates two videos of equal length. Neither signal alone is enough.
  const dur = Number.isFinite(video.duration) ? Math.round(video.duration * 10) : 0;
  return `${base}|${dur}`;
}

/**
 * Identity of the card currently on screen. The control bar belongs to one card,
 * so a different bar means a different card — the sharpest signal available,
 * because the video element itself can be recycled behind a MediaSource blob.
 */
function cardId(cand: Candidate | null): string {
  if (!cand) return videoKey();
  let id = labelIds.get(cand.label);
  if (id === undefined) {
    id = nextLabelId;
    nextLabelId += 1;
    labelIds.set(cand.label, id);
  }
  return `${videoKey()}#${id}`;
}

function ensureCandidate(): Candidate | null {
  const now = Date.now();
  const key = videoKey();
  const fresh = now - lastScanAt < SCAN_MS;

  const usable = Boolean(
    cached
      && cached.label.isConnected
      && cached.sw.isConnected
      && isShown(cached.sw)
      && overlapArea(cached.label.getBoundingClientRect()) > 0,
  );

  // Reuse only while it is both usable and recent. An earlier version also
  // short-circuited on "same video key", which never changed (the key was an
  // empty string) and left the engine pressing a stale label forever.
  if (usable && fresh && key === cachedKey) return cached;
  // A different card invalidates the pick immediately — even inside the throttle
  // window, because the old card's bar is the wrong thing to press.
  if (fresh && key === cachedKey) return usable ? cached : null;

  lastScanAt = now;
  cached = findCandidate();
  cachedKey = key;
  return cached;
}

/** How pink is this subtree? Pink track ⇒ large `r - g`; gray track ⇒ ~0. */
function accentScore(el: HTMLElement): number {
  let score = 0;
  const nodes: Element[] = [el, ...el.querySelectorAll('*')].slice(0, 16);
  for (const node of nodes) {
    const style = getComputedStyle(node);
    for (const raw of [style.backgroundColor, style.backgroundImage, style.borderColor]) {
      if (!raw || raw === 'none') continue;
      const colors = raw.match(/rgba?\([^)]*\)/g);
      if (!colors) continue;
      for (const color of colors) {
        const nums = color.match(/[\d.]+/g)?.map(Number);
        if (!nums || nums.length < 3) continue;
        const r = nums[0];
        const g = nums[1];
        const alpha = nums.length > 3 ? nums[3] : 1;
        if (alpha < 0.25) continue;
        // Pink needs a bright red channel and a wide gap from green; white and
        // every gray have r ≈ g, so they can never qualify.
        if (r < 150) continue;
        if (g > r - 60) continue;
        score = Math.max(score, r - g);
      }
    }
  }
  return score;
}

function readState(el: HTMLElement): boolean {
  const aria = el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed');
  if (aria === 'true') return true;
  if (aria === 'false') return false;
  if (el instanceof HTMLInputElement && el.type === 'checkbox') return el.checked;

  lastAccent = accentScore(el);
  return lastAccent >= PINK_MIN;
}

/**
 * Rungs of the escalation ladder: the track itself, its wrapper (some builds
 * bind the handler one level up), then whatever a real pointer would hit.
 */
function targetsFor(sw: HTMLElement): HTMLElement[] {
  const list: HTMLElement[] = [];

  // Whatever a real pointer would land on at the track's centre. Only accept it
  // when it really belongs to the switch — an unrelated overlay would pause the
  // video instead of toggling anything.
  const r = sw.getBoundingClientRect();
  const hit = document.elementFromPoint(
    Math.round(r.left + r.width / 2),
    Math.round(r.top + r.height / 2),
  );
  if (hit instanceof HTMLElement && (hit === sw || sw.contains(hit))) list.push(hit);
  if (!list.includes(sw)) list.push(sw);

  // Last resort: the wrapper. Some builds bind the handler one level up, and
  // this is the only case where pressing a container is acceptable.
  const parent = sw.parentElement;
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
  if (now < cooldownUntil) {
    lastResult = 'detect-failed';
    note(cached?.sw ?? null, null, 'detect-failed');
    return;
  }
  // A click of yours is landing: its new state is not readable yet, and pressing
  // now would undo exactly what you just did.
  if (now - userClickAt < 400) {
    lastResult = 'settling';
    note(cached?.sw ?? null, null, 'settling');
    return;
  }

  const cand = ensureCandidate();
  if (!cand) {
    attempt = 0;
    lastResult = 'no-switch';
    note(null, null, 'no-switch');
    return;
  }

  const sw = cand.sw;
  const on = readState(sw);
  const key = cardId(cand);

  // ---- card change -------------------------------------------------------
  // A new card needs the effect re-applied even though the switch reads "on".
  if (!keySeen) {
    keySeen = true;
    cardKey = key;
  } else if (key !== cardKey) {
    cardKey = key;
    attempt = 0;
    lastPressAt = 0;
    if (desiredOn && now - lastCycleAt > CYCLE_FLOOR_MS) {
      cardDirty = true;
      cyclePresses = 0;
    }
  }

  // Turned off by hand: never push back until reload / re-enable.
  if (!desiredOn) {
    attempt = 0;
    cardDirty = false;
    cyclePresses = 0;
    lastResult = 'synced';
    note(sw, on, 'synced');
    return;
  }

  const targets = targetsFor(sw);

  // ---- queued off -> on cycle --------------------------------------------
  if (cardDirty) {
    if (now - lastPressAt < REAPPLY_GAP) {
      lastResult = 'settling';
      note(sw, on, 'settling');
      return;
    }

    if (cyclePresses === 0) {
      // `lastPressAt` must be set before dispatching: the click we synthesise
      // reaches the document listener too, and only this timestamp stops it from
      // being read as "the user just turned the switch off".
      lastPressAt = now;
      presses += 1;
      lastResult = 'pressed';
      pressElement(targets[0]);
      if (on) {
        // The switch was on: this press only turned the effect off. Come back
        // and press on again, without waiting for the 400ms poll.
        cyclePresses = 1;
        window.setTimeout(() => {
          if (targets[0].isConnected) evaluate();
        }, REAPPLY_GAP + 20);
      } else {
        // It was already off, so a single press applied the effect.
        cardDirty = false;
        lastCycleAt = now;
        attempt = 0;
      }
      note(sw, on, 'pressed');
      return;
    }

    // Second half. Still reading "on" means the first press never landed, so
    // climb the ladder instead of pressing the same element again.
    if (on) {
      attempt += 1;
      if (attempt >= Math.min(targets.length, MAX_ATTEMPTS)) {
        attempt = 0;
        cyclePresses = 0;
        cardDirty = false;
        cooldownUntil = now + COOLDOWN_MS;
        lastResult = 'detect-failed';
        note(sw, on, 'detect-failed');
        return;
      }
    } else {
      attempt = 0;
      cyclePresses = 0;
      cardDirty = false;
      lastCycleAt = now;
    }

    lastPressAt = now;
    presses += 1;
    lastResult = 'pressed';
    pressElement(targets[Math.min(attempt, targets.length - 1)]);
    if (!cardDirty) attempt = 0;
    note(sw, on, 'pressed');
    return;
  }

  // ---- reads "on" and nothing queued: already cleared ---------------------
  if (on) {
    attempt = 0;
    lastResult = 'synced';
    note(sw, on, 'synced');
    return;
  }

  // ---- reads "off": one press applies the effect -------------------------
  if (lastPressAt && now - lastPressAt < SETTLE_MS) {
    lastResult = 'settling';
    note(sw, on, 'settling');
    return;
  }

  if (attempt >= Math.min(targets.length, MAX_ATTEMPTS)) {
    // Three targets and the switch never moved. Stop flickering and report it
    // rather than toggling something we do not understand.
    attempt = 0;
    cooldownUntil = now + COOLDOWN_MS;
    lastResult = 'detect-failed';
    note(sw, on, 'detect-failed');
    return;
  }

  const target = targets[Math.min(attempt, targets.length - 1)];
  attempt += 1;
  lastPressAt = now;
  presses += 1;
  lastResult = 'pressed';
  pressElement(target);
  note(sw, on, 'pressed');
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
    // Card changes are detected inside `evaluate` (it compares the picked bar
    // and the video), so this only pulls the next pass forward. It must not
    // clear `lastPressAt`: that would let the two halves of a cycle fire back to
    // back and cancel each other out.
    if (config.enabled && config.video.autoClean === true) evaluate();
  }, 150);
}

/** The bar mounts late on a cold start; pointer movement is a cheap trigger. */
let moveAt = 0;
function onMove(): void {
  const now = Date.now();
  if (now - moveAt < 400) return;
  moveAt = now;
  if (config.enabled && config.video.autoClean === true) evaluate();
}

/** A click on the switch that we did not synthesise is the user's intent. */
function onAnyClick(event: MouseEvent): void {
  if (Date.now() - lastPressAt < 600) return;
  const target = event.target as Element | null;
  const sw = cached?.sw;
  if (!target || !sw || !sw.isConnected) return;
  if (sw !== target && !sw.contains(target)) return;

  userClickAt = Date.now();
  window.setTimeout(() => {
    desiredOn = readState(sw);
    attempt = 0;
    cooldownUntil = 0;
    // Your click is the final word for this card: no queued cycle may undo it.
    cardDirty = false;
    cyclePresses = 0;
  }, 120);
}

/**
 * Console bridge: `__fd.clean()`. Returns (and logs) one readable block on
 * purpose — an object dump is collapsed in devtools and tells the user nothing,
 * which kept costing us a round trip per diagnosis.
 */
export function debugCleanScreen(): string {
  const cand = cached && cached.sw.isConnected ? cached : ensureCandidate();
  const el = cand?.sw ?? null;
  const sig = layoutSig();
  const quad = (s: number[] | null) =>
    s ? `${s[0]}x${s[1]}+${s[2]}+${s[3]}` : 'null';

  const lines = [
    `enabled=${config.enabled && config.video.autoClean === true}`
      + ` desired=${desiredOn} aria=${el ? (readState(el) ? 'on' : 'off') : 'n/a'}`,
    `picked label=${cand ? box(cand.label).join(',') : '-'}`
      + ` sw=${el ? box(el).join(',') : '-'}`
      + ` aria=${el?.getAttribute('aria-checked') ?? '-'}`
      + ` class=${String(el?.className ?? '').slice(0, 44)}`,
    `sig=${quad(sig)} (诊断用，不参与判断；开控制台会改变它)`,
    `presses=${presses} attempt=${attempt} result=${lastResult}`
      + ` cooling=${Date.now() < cooldownUntil} key="${videoKey()}"`,
    `card="${cardKey}" dirty=${cardDirty} cycle=${cyclePresses}`
      + ` lastCycle=${lastCycleAt ? `${Math.round((Date.now() - lastCycleAt) / 1000)}s ago` : 'never'}`,
    `recent ${notes.slice(-6).map((n) => `${Math.round(n.at / 1000)}s:${n.result}/${n.state ? 'on' : 'off'}/a${n.attempt}`).join(' ')}`,
  ];

  const text = lines.join('\n');
  console.log(text);
  return text;
}

function box(el: HTMLElement): number[] {
  const r = el.getBoundingClientRect();
  return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
}

/**
 * `__fd.cleanProbe()` — one readable line per「清屏」label on the page, already
 * ranked. `*` marks the one the engine would press. Lines instead of objects on
 * purpose: an object dump is collapsed in the console and tells you nothing.
 */
export function probeClearScreen(): string[] {
  const list = scanCandidates();
  if (!list.length) return ['<no 清屏 label found>'];

  const picked = findCandidate();
  return list.map((c, index) => {
    const mark = picked && c.sw === picked.sw ? '*' : ' ';
    const aria = c.sw.getAttribute('aria-checked')
      ?? c.sw.getAttribute('aria-pressed')
      ?? '-';
    return `${mark}#${index} shown=${c.shown ? 'Y' : 'n'} inView=${c.inView ? 'Y' : 'n'}`
      + ` near=${Math.round(c.near)} card=${c.sameCard ? 'Y' : 'n'}`
      + ` label=${box(c.label).join(',')} sw=${box(c.sw).join(',')}`
      + ` aria=${aria} accent=${accentScore(c.sw)} on=${readState(c.sw) ? 'Y' : 'n'}`
      + ` tag=${c.sw.tagName.toLowerCase()}`;
  });
}

/** `__fd.clean(true)` — force "on" again and drop every cache. */
export function retryCleanScreen(): void {
  desiredOn = true;
  attempt = 0;
  cooldownUntil = 0;
  lastPressAt = 0;
  userClickAt = 0;
  cached = null;
  cachedKey = '';
  lastScanAt = 0;
  // Force one off -> on cycle: that is the only thing that re-applies the effect
  // when the switch already reads "on".
  cardDirty = true;
  cyclePresses = 0;
  lastCycleAt = 0;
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
        attempt = 0;
        cooldownUntil = 0;
        cached = null;
        cachedKey = '';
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
