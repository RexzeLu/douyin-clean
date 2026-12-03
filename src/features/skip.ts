/**
 * Auto-skip engine for the recommend feed.
 *
 * Goal: the ad should not be *seen*, but it must not be replaced by a black hole
 * either — a 300ms black card is worse than 300ms of ad. So instead of hiding
 * the card, the transition is collapsed: the swap lands in a single frame.
 *
 *  cut     Douyin animates the switch over ~300ms. `armFastCut()` pins CSS
 *          durations to 1ms for the feed subtree *and* finishes every running
 *          animation in it, so `next` lands on the same frame it is pressed.
 *          `finish()` (not `cancel()`) leaves elements at their final value and
 *          still fires `transitionend`, which the app relies on to commit the
 *          new index.
 *
 *  precut  The collapse is armed the moment a condemned card starts sliding in,
 *          not after it has arrived: the ad never gets half a swipe of screen.
 *          An incoming normal card releases the collapse at once, so ordinary
 *          paging keeps its animation.
 *
 *  detect  A `requestAnimationFrame` watcher compares the active <video> every
 *          frame. Douyin's feed has no native scroller (proved on-page:
 *          `scroller: null`), so there is no `scroll` event to listen to.
 *          `play`/`playing` capture listeners give a second, even earlier hook.
 *
 *  judge   Verdicts are pre-computed for the mounted prev/current/next cards and
 *          cached per element, so the answer already exists when a card becomes
 *          active. A synchronous re-scan is 1ms if it is missing.
 *
 *  act     One action only: the player's own "next" button. An earlier version
 *          escalated through wheel → scroll → seek-end when verification timed
 *          out; every one of those is either a no-op here or, in the case of
 *          `wheel`, **backwards** — so a slow first press silently taught the
 *          engine to go to the *previous* video from then on. Removed.
 *
 *  dislike After the card is gone, its "更多 → 不感兴趣" menu is triggered: the
 *          card stays mounted off screen, so this costs the skip path nothing
 *          and nothing pops up in front of the user. Best effort only.
 *
 * Markers are associated with a video by geometry (±56px band), never by the
 * hashed card class names, and text scanning walks text nodes only — no
 * `innerText`/`getBoundingClientRect` on every element.
 */

import { config } from '@/config/store';
import { activeVideo, boxOf, feedRoot, mediaKeyOf, pressElement, stripText } from './dom';
import { showToast } from './toast';

const DEFAULT_DETECT_INTERVAL_MS = 500;
const MIN_DETECT_INTERVAL_MS = 100;
const MAX_DETECT_INTERVAL_MS = 5000;

/** How long a card is left alone right after we acted on it. */
const COOLDOWN_MS = 350;
/** The card must be this far in before it is committed: one press, not two. */
const CUT_RATIO = 0.45;
/** Sound is cut as soon as a condemned card is even this visible. */
const SILENCE_RATIO = 0.02;
/** Retry delays after a press that produced no movement. */
const ADVANCE_RETRY_MS = [120, 170, 240];
/** How long the transition stays collapsed around a skip. */
const CUT_MS = 700;
/**
 * How long the collapse is held *after* a swap is verified.
 *
 * Douyin frequently starts the slide transition a frame or two after the press.
 * Releasing the marker the moment the new card is detected let that late
 * transition run at its full 300ms — the swap then looked like it crawled
 * compared with a hard cut, which is exactly how "slower than before" feels.
 */
const CUT_TAIL_MS = 220;
/**
 * Lockout after a press produced nothing. This used to be 4s, so one missed
 * press parked the ad on screen for four full seconds.
 */
const GIVE_UP_MS = 1200;
const MIN_CLASSIFY_MS = 60;
const MUTATION_TICK_MS = 40;
/** Markers are looked up within this vertical padding around a video's box. */
const BAND_PAD = 56;

const AD_LABEL_MAX_TEXT_LENGTH = 12;
const AD_LABEL_MAX_WIDTH = 160;
const AD_LABEL_MAX_HEIGHT = 56;
const AD_CTA_MAX_TEXT_LENGTH = 24;
const AD_CTA_MAX_WIDTH = 260;
const AD_CTA_MAX_HEIGHT = 72;

const AD_LABEL_RE = /(^|[·|｜/\\\-【[(（])(?:广告|品牌广告)([·|｜/\\\-】\])）]|$)/;
const AD_CTA_RE = /推广|赞助|立即(了解|查看|领取|体验|下载|预约|咨询|购买)|去看看|查看详情|了解详情/;
/**
 * Some ads render the "广告" badge as an SVG glyph instead of text. This is the
 * leading vector signature of that glyph's `<path d="…">`.
 */
const AD_BADGE_PATH_PREFIX = 'M9.492 2.004';

type Kind = 'ad' | 'live' | 'shop';

/**
 * What a verdict was based on, in the order the scan found it.
 *
 * Kept because a wrong skip is otherwise impossible to explain after the fact:
 * the card is gone by the time anyone looks, and "it said 广告" is not a bug
 * report. `__fd.skip()` prints this, and a skip logs it to the console.
 */
interface Evidence {
  kind: Kind;
  from: 'badge' | 'cta' | 'svg' | 'cart';
  text: string;
  box: [number, number, number, number];
}

interface Verdict {
  ad: boolean;
  live: boolean;
  shop: boolean;
  /**
   * True when the ad verdict came from an explicit "广告" badge or its SVG glyph
   * rather than from CTA wording.
   */
  adStrong: boolean;
  evidence: Evidence[];
}

interface Band {
  video: HTMLVideoElement;
  top: number;
  bottom: number;
  left: number;
  right: number;
  middle: number;
}

interface ScanStats {
  walked: number;
  matched: number;
}

const verdicts = new WeakMap<HTMLVideoElement, Verdict>();

let timer: number | undefined;
let observer: MutationObserver | undefined;
let rafId = 0;
let skipUntil = 0;
let dirty = true;
let lastClassifyAt = 0;
let lastClassifyMs = 0;
let tickScheduled = false;
let lastScanError = '';
let lastAction = '';
/** Outcome of the last advance attempt — surfaced by `__fd.skip()` only. */
const advanceStat = { presses: 0, ms: -1 };
let lastWatched: HTMLVideoElement | null = null;
let stats: ScanStats = { walked: 0, matched: 0 };
/** An advance sequence is in flight — never start a second one. */
let advancing = false;
/** A card that resisted every press: leave it alone for a while. */
let failedVideo: HTMLVideoElement | null = null;
let failedUntil = 0;

function detectInterval(): number {
  const value = config.video.detectInterval;
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_DETECT_INTERVAL_MS;
  return Math.min(Math.max(value, MIN_DETECT_INTERVAL_MS), MAX_DETECT_INTERVAL_MS);
}

function isFeedHost(): boolean {
  return location.hostname === 'www.douyin.com' || location.hostname === 'douyin.com';
}

/* ------------------------------ geometry ------------------------------ */

/** Fraction of the video's own box that is inside the viewport. */
function visibleRatio(video: HTMLVideoElement): number {
  const rect = video.getBoundingClientRect();
  if (rect.height <= 0) return 0;

  const height = window.innerHeight || 0;
  const visible = Math.min(rect.bottom, height) - Math.max(rect.top, 0);
  if (visible <= 0) return 0;

  return visible / Math.min(rect.height, height);
}

/* ------------------------------ fast cut ------------------------------ */
/**
 * Collapsing the switch is what makes "no flash" possible without a black card:
 * the outgoing card leaves and the incoming one arrives on the same frame.
 *
 * Two mechanisms, because Douyin mixes CSS transitions with Web Animations:
 *   1. a stylesheet pinning `transition-duration` inside the feed subtree;
 *   2. `getAnimations().finish()` on everything already running, polled while
 *      the cut is armed (a transition started by the press must be caught too).
 */
const CUT_ATTR = 'data-fd-cut';
const CUT_STYLE_ID = 'fd-cut-style';

let cutRoot: HTMLElement | null = null;
let cutTimer = 0;
let cutPoller = 0;
let cutArmedAt = 0;

function ensureCutStyle(): void {
  if (document.getElementById(CUT_STYLE_ID) || !document.head) return;

  const style = document.createElement('style');
  style.id = CUT_STYLE_ID;
  style.textContent =
    `[${CUT_ATTR}],[${CUT_ATTR}] *{transition-duration:1ms!important;transition-delay:0s!important;}`;
  document.head.appendChild(style);
}

function collapseAnimations(): void {
  if (!cutRoot) return;

  let animations: Animation[];
  try {
    animations = cutRoot.getAnimations({ subtree: true });
  } catch {
    return;
  }

  for (const animation of animations) {
    try {
      // `finish` jumps to the end state *and* fires the transitionend/finish
      // event; `cancel` would rewind and leave the app mid-transition.
      animation.finish();
    } catch {
      // Infinite animations (spinners, pulses) cannot finish — leave them be.
    }
  }
}

/**
 * Remove the marker from *every* element that carries it.
 *
 * `disarmFastCut` used to clear only the element it remembered, so any earlier
 * root kept its marker forever. Because the rule is `[marker] *`, a stale marker
 * on a wide ancestor pins every transition below it to 1ms — the whole feed
 * stops animating, permanently, with nothing in the UI to explain why.
 */
function clearCutMarks(): void {
  for (const el of document.querySelectorAll<HTMLElement>(`[${CUT_ATTR}]`)) {
    el.removeAttribute(CUT_ATTR);
  }
}

function armFastCut(target?: HTMLVideoElement | null): void {
  const root = feedRoot(target ?? activeVideo());

  // `feedRoot` falls back to <body> whenever the list holds fewer than two
  // videos — which happens on load and during a rebuild. Marking that would
  // collapse every animation on the page. Skipping the cut is the cheap failure.
  if (!root || root === document.body || root === document.documentElement) return;

  clearCutMarks();
  ensureCutStyle();
  cutRoot = root;
  cutArmedAt = Date.now();
  root.setAttribute(CUT_ATTR, '');
  collapseAnimations();

  window.clearTimeout(cutTimer);
  window.clearInterval(cutPoller);
  cutPoller = window.setInterval(collapseAnimations, 16);
  cutTimer = window.setTimeout(disarmFastCut, CUT_MS);
}

function disarmFastCut(): void {
  window.clearTimeout(cutTimer);
  window.clearInterval(cutPoller);
  cutPoller = 0;
  cutRoot = null;
  clearCutMarks();
}

/**
 * Hold the collapse for a short tail after a verified swap.
 *
 * The 16ms poller is deliberately left running — it is the only thing that can
 * catch a transition Douyin starts *after* the press. Releasing everything at
 * once made those late transitions play at full length.
 */
function keepCutTail(): void {
  if (!cutRoot) {
    disarmFastCut();
    return;
  }
  window.clearTimeout(cutTimer);
  cutTimer = window.setTimeout(disarmFastCut, CUT_TAIL_MS);
}

/* ------------------------------ actions ------------------------------- */

/**
 * Douyin's player exposes its own "next video" affordance.
 */
function nextButton(video: HTMLVideoElement | null): HTMLElement | null {
  const buttons = [...document.querySelectorAll<HTMLElement>('.xgplayer-playswitch-next')];
  if (buttons.length === 0) return null;
  if (buttons.length === 1 || !video) return buttons[0];

  const rect = video.getBoundingClientRect();
  const middle = rect.top + rect.height / 2;
  let best = buttons[0];
  let bestDistance = Infinity;
  for (const button of buttons) {
    const box = button.getBoundingClientRect();
    const distance = Math.abs(box.top + box.height / 2 - middle);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = button;
    }
  }
  return best;
}

function pressNext(): boolean {
  const button = nextButton(activeVideo());
  if (!button) return false;
  pressElement(button);
  return true;
}

/** Nearest scrollable ancestor of the playing video, if the page has one. */
function scrollContainer(video: HTMLVideoElement | null): HTMLElement | null {
  let node: HTMLElement | null = video?.parentElement ?? null;

  for (let depth = 0; node && depth < 16; depth += 1) {
    if (node.scrollHeight > node.clientHeight + 8) {
      const overflow = getComputedStyle(node).overflowY;
      if (overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay') return node;
    }
    node = node.parentElement;
  }
  return null;
}

/** Vertical distance between two consecutive cards in the feed. */
function pitchOf(video: HTMLVideoElement | null): number {
  if (!video) return window.innerHeight;

  const rect = video.getBoundingClientRect();
  let pitch = Infinity;
  for (const other of document.querySelectorAll<HTMLVideoElement>('video')) {
    if (other === video) continue;
    const gap = other.getBoundingClientRect().top - rect.top;
    if (gap > 10 && gap < pitch) pitch = gap;
  }

  if (Number.isFinite(pitch)) return Math.round(pitch);
  return Math.round(rect.height) || window.innerHeight;
}

/* ------------------------------- audio -------------------------------- */

/**
 * The card being condemned, with the values to put back.
 *
 * Douyin's feed reuses one <video> node for several cards, so restoring is not
 * optional: a forgotten `muted = true` would silence everything after the ad.
 */
let silenced: { video: HTMLVideoElement; muted: boolean; volume: number } | null = null;
let silenceTimer = 0;

/** Kill the sound the moment a card is condemned — before it moves a pixel. */
function silenceForSkip(video: HTMLVideoElement): void {
  // Called every frame while the card slides in: only do the work once.
  if (silenced && silenced.video === video) return;
  if (silenced) restoreAudio();

  silenced = { video, muted: video.muted, volume: video.volume };
  video.muted = true;
  video.volume = 0;

  // Watchdog: no code path may leave the feed permanently silent.
  window.clearTimeout(silenceTimer);
  silenceTimer = window.setTimeout(restoreAudio, 3000);
}

function restoreAudio(): void {
  window.clearTimeout(silenceTimer);
  silenceTimer = 0;

  const state = silenced;
  silenced = null;
  if (!state) return;

  state.video.muted = state.muted;
  state.video.volume = state.volume;
}

/* ----------------------------- direction ------------------------------ */

/**
 * Which way the feed is moving. Skips only happen while moving forward: scrolling
 * back up to re-watch something must never be yanked away.
 */
let movingForward = true;
/** Last *real* input direction: -1 up, 1 down, 0 none yet. */
let inputDirection = 0;
let inputDirectionAt = 0;
/** How long one input keeps describing the next card change. */
const INPUT_WINDOW_MS = 900;

function noteInput(direction: number): void {
  inputDirection = direction;
  inputDirectionAt = Date.now();
}

function onWheelInput(event: WheelEvent): void {
  if (event.deltaY === 0) return;
  noteInput(event.deltaY > 0 ? 1 : -1);
}

function onKeyInput(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown' || event.key === 'PageDown') {
    noteInput(1);
  } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
    noteInput(-1);
  }
}

/**
 * Drag and touch never emit `wheel`, and this feed is dragged more often than
 * it is wheeled. Without this the last "real" direction could be minutes old, so
 * a card reached by dragging was judged from DOM order alone — occasionally
 * reading as backwards, which then suppressed the skip altogether.
 */
let pointerStartY = -1;

function onPointerDown(event: PointerEvent): void {
  if (!event.isPrimary) return;
  pointerStartY = event.clientY;
}

function onPointerMove(event: PointerEvent): void {
  if (!event.isPrimary || pointerStartY < 0) return;
  const delta = event.clientY - pointerStartY;
  // A plain click wobbles a pixel or two; only a real drag counts.
  if (Math.abs(delta) < 12) return;
  // Dragging the content upwards advances the feed.
  noteInput(delta < 0 ? 1 : -1);
  pointerStartY = event.clientY;
}

function onPointerUp(): void {
  pointerStartY = -1;
}

/** Is `other` rendered below `anchor`? Douyin keeps DOM order == visual order. */
function isBelow(anchor: HTMLVideoElement, other: HTMLVideoElement): boolean {
  const position = anchor.compareDocumentPosition(other);
  if (position & Node.DOCUMENT_POSITION_FOLLOWING) return true;
  if (position & Node.DOCUMENT_POSITION_PRECEDING) return false;
  return true; // recycled nodes: assume forward, which is the usual case
}

/**
 * Called exactly when the active card changes, while both elements are still
 * mounted. A real input in the last moment beats the DOM order, and the DOM
 * order beats a guess.
 */
function noteCardChange(previous: HTMLVideoElement | null, current: HTMLVideoElement | null): void {
  if (!current) return;

  if (Date.now() - inputDirectionAt <= INPUT_WINDOW_MS) {
    movingForward = inputDirection >= 0;
    return;
  }

  movingForward = previous ? isBelow(previous, current) : true;
}

/* --------------------------- advance the feed -------------------------- */

/** Did the feed really move off this card? */
function movedOnFrom(video: HTMLVideoElement, startTop: number, startKey: string): boolean {
  if (activeVideo() !== video) return true;
  if (Math.abs(video.getBoundingClientRect().top - startTop) > 40) return true;
  // Douyin sometimes reuses one <video> element for several cards: same node,
  // same position, different media. That still means the card changed.
  const key = mediaKeyOf(video);
  return startKey !== '' && key !== '' && key !== startKey;
}

/**
 * Press "next" and retry while the card is demonstrably still here.
 *
 * Only one action is ever used. Pressing is the only thing that moves the feed
 * forward; `wheel`/`scroll`/`seek-end` are removed because on this page they are
 * either inert or they move the feed *backwards*, and a single mis-verified
 * attempt used to poison every later skip.
 */
function advanceOne(): void {
  const video = activeVideo();
  if (!video) return;

  advancing = true;

  // Collapse the running slide *before* the baseline is read.
  //
  // `armFastCut` jumps the incoming card straight to its final position. With
  // the baseline taken before that, the card kept moving on its own and the
  // "did the feed move?" check answered *yes* 120ms later even when the press
  // had done nothing — so a missed press was recorded as `next-button ✓` and
  // never retried, leaving the ad playing to the end.
  armFastCut();
  const startTop = video.getBoundingClientRect().top;
  const startKey = mediaKeyOf(video);
  const pressedAt = Date.now();
  let presses = 0;

  const succeed = (): void => {
    advancing = false;
    skipUntil = Date.now() + 120;
    failedVideo = null;
    restoreAudio();
    advanceStat.presses = presses;
    advanceStat.ms = Date.now() - pressedAt;
    keepCutTail();
  };

  const giveUp = (): void => {
    advancing = false;
    lastAction = `all-failed(${presses})`;
    advanceStat.presses = presses;
    advanceStat.ms = -1;
    failedVideo = video;
    failedUntil = Date.now() + GIVE_UP_MS;
    skipUntil = Date.now() + GIVE_UP_MS;
    disarmFastCut();
    restoreAudio();
  };

  const onCheck = (): void => {
    if (movedOnFrom(video, startTop, startKey)) {
      lastAction = presses > 1 ? `next-button ×${presses} ✓` : 'next-button ✓';
      succeed();
      return;
    }

    if (presses >= ADVANCE_RETRY_MS.length) {
      giveUp();
      return;
    }

    presses += 1;
    lastAction = `next-button ×${presses}`;
    armFastCut();
    if (!pressNext()) {
      giveUp();
      return;
    }
    window.setTimeout(onCheck, ADVANCE_RETRY_MS[presses - 1]);
  };

  if (!pressNext()) {
    advancing = false;
    lastAction = 'no-next-button';
    disarmFastCut();
    return;
  }

  presses = 1;
  lastAction = 'next-button';
  window.setTimeout(onCheck, ADVANCE_RETRY_MS[0]);
}

/* ----------------------------- detection ------------------------------ */

function bandsOf(videos: HTMLVideoElement[]): Band[] {
  return videos.map((video) => {
    const rect = video.getBoundingClientRect();
    return {
      video,
      top: rect.top - BAND_PAD,
      bottom: rect.bottom + BAND_PAD,
      left: rect.left - 40,
      right: rect.right + 40,
      middle: rect.top + rect.height / 2,
    };
  });
}

/** Which video's band contains this rect? Nearest vertically on overlap. */
function ownerOf(rect: DOMRect, bands: Band[]): HTMLVideoElement | null {
  if (rect.width < 2 || rect.height < 2) return null;

  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  let best: HTMLVideoElement | null = null;
  let bestDistance = Infinity;

  for (const band of bands) {
    if (x < band.left || x > band.right) continue;
    if (y < band.top || y > band.bottom) continue;
    const distance = Math.abs(y - band.middle);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = band.video;
    }
  }

  return best;
}

function mark(video: HTMLVideoElement, kind: Kind, strong: boolean, evidence?: Evidence): void {
  const verdict = verdicts.get(video);
  if (!verdict) return;
  verdict[kind] = true;
  if (kind === 'ad' && strong) verdict.adStrong = true;
  if (evidence && verdict.evidence.length < 6) verdict.evidence.push(evidence);
}

function assign(
  rect: DOMRect,
  kind: Kind,
  bands: Band[],
  strong = false,
  evidence?: Evidence,
): void {
  const owner = ownerOf(rect, bands);
  if (owner) mark(owner, kind, strong, evidence);
}

function boxOfRect(rect: DOMRect): [number, number, number, number] {
  return [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)];
}

function handleText(node: Node, text: string, bands: Band[]): void {
  let kind: Kind | null = null;
  let maxWidth = Infinity;
  let maxHeight = Infinity;
  let strong = false;

  if (text.length <= AD_LABEL_MAX_TEXT_LENGTH && AD_LABEL_RE.test(text)) {
    kind = 'ad';
    strong = true;
    maxWidth = AD_LABEL_MAX_WIDTH;
    maxHeight = AD_LABEL_MAX_HEIGHT;
  } else if (AD_CTA_RE.test(text)) {
    // Weak evidence: a normal title can contain "去看看".
    kind = 'ad';
    maxWidth = AD_CTA_MAX_WIDTH;
    maxHeight = AD_CTA_MAX_HEIGHT;
  } else if (text === '直播中') {
    kind = 'live';
  } else if (text === '购物' || text === '购物车') {
    kind = 'shop';
  }

  if (!kind) return;
  stats.matched += 1;

  const el = node.parentElement;
  if (!el) return;

  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  if (rect.width > maxWidth || rect.height > maxHeight) return;

  assign(rect, kind, bands, strong, {
    kind,
    from: strong ? 'badge' : 'cta',
    text,
    box: boxOfRect(rect),
  });
}

function walkText(root: HTMLElement, bands: Band[]): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();

  while (node) {
    const raw = node.nodeValue;
    // Cheap rejections first: most nodes die here without touching layout.
    if (raw !== null && raw.length > 0 && raw.length <= 40) {
      stats.walked += 1;
      const text = stripText(raw);
      if (text.length > 0 && text.length <= AD_CTA_MAX_TEXT_LENGTH) {
        handleText(node, text, bands);
      }
    }
    node = walker.nextNode();
  }
}

function classify(): void {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('video')];
  for (const video of videos) {
    verdicts.set(video, { ad: false, live: false, shop: false, adStrong: false, evidence: [] });
  }
  if (videos.length === 0) return;

  const root = feedRoot(activeVideo());
  const bands = bandsOf(videos);
  stats = { walked: 0, matched: 0 };

  for (const path of root.querySelectorAll<SVGPathElement>(`path[d^="${AD_BADGE_PATH_PREFIX}"]`)) {
    const svg = path.closest('svg');
    if (svg) {
      const rect = svg.getBoundingClientRect();
      stats.matched += 1;
      assign(rect, 'ad', bands, true, {
        kind: 'ad',
        from: 'svg',
        text: `svg:${String(path.getAttribute('d') ?? '').slice(0, 24)}`,
        box: boxOfRect(rect),
      });
    }
  }

  for (const entry of root.querySelectorAll<HTMLElement>('[data-e2e="video-cart-entry"]')) {
    const rect = entry.getBoundingClientRect();
    stats.matched += 1;
    assign(rect, 'shop', bands, false, {
      kind: 'shop',
      from: 'cart',
      text: 'video-cart-entry',
      box: boxOfRect(rect),
    });
  }

  walkText(root, bands);
}

function classifyIfNeeded(force = false): void {
  const now = Date.now();
  if (!force && now - lastClassifyAt < MIN_CLASSIFY_MS) return;
  // Nothing changed and the last verdicts are still fresh — reuse them.
  if (!force && !dirty && now - lastClassifyAt < DEFAULT_DETECT_INTERVAL_MS) return;

  lastClassifyAt = now;
  dirty = false;
  const started = performance.now();
  try {
    classify();
    lastScanError = '';
  } catch (error) {
    // A single bad selector must not take the whole engine (and its verdicts) down.
    lastScanError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error('[douyin-clean] skip 扫描失败 →', error);
  }
  lastClassifyMs = Math.round(performance.now() - started);
}

/* ------------------------------ decision ------------------------------ */

/**
 * Ad, live and shop are one pipeline end to end — only the badge that proves
 * them differs — so they share this single lookup.
 */
function skipMessageFor(verdict: Verdict | undefined): string | null {
  if (!verdict) return null;
  if (verdict.ad && config.video.skipAd === true) return '发现广告，已跳过';
  if (verdict.shop && config.video.skipShop === true) return '发现购物，已跳过';
  if (verdict.live && config.video.skipLive === true) return '发现直播，已跳过';
  return null;
}

/** Judge one specific video and act on it now. */
function decide(video: HTMLVideoElement | null): void {
  if (!video || !config.enabled) return;
  if (advancing) return;

  const now = Date.now();
  if (now < skipUntil) return;
  if (video === failedVideo && now < failedUntil) return;

  const verdict = verdicts.get(video);
  const message = skipMessageFor(verdict);
  if (!message) return;

  // Manual scrolls win: a card reached by scrolling *up* is left alone, so the
  // previous video can actually be watched.
  if (!movingForward) return;

  const ratio = visibleRatio(video);

  // Silence the moment the card shows up. Waiting until the press would let the
  // first few hundred milliseconds of audio through — the jarring part.
  if (ratio > SILENCE_RATIO) silenceForSkip(video);

  // Press as soon as the incoming card is committed (past halfway) but before it
  // has finished sliding: the cut then lands the swap on the very next frame.
  if (ratio < CUT_RATIO) return;

  skipUntil = now + COOLDOWN_MS;
  // Leave a trace: a wrong skip cannot be reproduced once the card is gone.
  console.info(`[douyin-clean] ${message}`, verdict?.evidence ?? [], boxOf(video));
  showToast(message);
  advanceOne();
}

/**
 * The card sliding in from below, if there is one.
 *
 * "Entering" is deliberately strict: on screen already, but not yet at the top.
 * A card that is merely preloaded further down is never returned — acting on
 * one of those would skip something the user has not even scrolled to.
 */
function incomingCard(): HTMLVideoElement | null {
  const height = window.innerHeight || 0;
  const current = activeVideo();
  let best: HTMLVideoElement | null = null;
  let bestTop = Infinity;

  for (const video of document.querySelectorAll<HTMLVideoElement>('video')) {
    if (video === current) continue;
    const rect = video.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    // Entering from below: started to show, but still hangs off the bottom edge.
    // The offset matters — a resting card does not sit at `top: 0` on this page
    // (the feed starts ~56px down), so "top > 0" alone would match the card the
    // user is already watching.
    if (rect.top <= 2 || rect.top >= height) continue;
    if (rect.bottom <= height + 2) continue;
    if (rect.top < bestTop) {
      bestTop = rect.top;
      best = video;
    }
  }
  return best;
}

/** The incoming card we last judged — one forced scan per card, not per frame. */
let lastIncoming: HTMLVideoElement | null = null;

/**
 * Kill the page-turn animation itself when the card being swiped into is one we
 * are about to skip.
 *
 * Previously the ad was allowed to slide in and only the *second* transition —
 * the one started by our "next" press — was collapsed. The ad still got half a
 * swipe of screen time, and any transition Douyin started late played at full
 * length, which is what "slower than the last version" actually was.
 *
 * Judging the card the moment it appears and finishing the animation right then
 * means the swap to the following video happens within a frame.
 *
 * The mirror case is just as important: an incoming *normal* card releases any
 * leftover collapse immediately, so ordinary paging keeps its animation.
 */
function collapseIncoming(): void {
  if (!config.enabled || advancing) return;

  const entering = incomingCard();
  if (!entering) {
    // Nothing is moving in: the next entry is a new card, so its verdict must be
    // re-scanned even if the same <video> node comes back around.
    lastIncoming = null;
    return;
  }

  // A fresh upward input must win over a stale `movingForward`: collapsing an
  // animation cannot be undone, and going back up must never be touched.
  const fresh = Date.now() - inputDirectionAt <= INPUT_WINDOW_MS;
  if (fresh ? inputDirection < 0 : !movingForward) return;

  // The verdict on a recycled <video> node can still describe the card that sat
  // in it a second ago, and finishing an animation is irreversible — so an
  // entering card gets exactly one fresh scan, and only when the cached answer
  // would make us act on it. Ordinary paging therefore costs nothing.
  if (entering !== lastIncoming) {
    lastIncoming = entering;
    if (!skipMessageFor(verdicts.get(entering))) {
      if (cutRoot !== null) disarmFastCut();
      return;
    }
    classifyIfNeeded(true);
  }

  if (skipMessageFor(verdicts.get(entering))) {
    // Sound first: the card is already a few pixels on screen.
    silenceForSkip(entering);
    if (cutRoot === null) armFastCut(entering);
    else collapseAnimations();
    return;
  }

  if (cutRoot !== null) disarmFastCut();
}

function tick(): void {
  if (!config.enabled) return;

  classifyIfNeeded();
  decide(activeVideo());
}

/**
 * Per-frame watcher. On this page there is no scroll event to hook (the feed has
 * no native scroller), so "a different card is now the active one" is the only
 * reliable signal — and at 60fps it arrives before the card has been on screen
 * for even one frame.
 */
function watchFrame(): void {
  rafId = window.requestAnimationFrame(watchFrame);
  if (document.hidden || !config.enabled) return;

  // Before anything else: if the card sliding in is one we are going to skip,
  // the animation must not run at all.
  collapseIncoming();

  const current = activeVideo();

  // A silenced card that left the screen without being committed (the user
  // scrolled back) must get its sound back immediately — the feed reuses the node.
  if (silenced) {
    const box = silenced.video.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= window.innerHeight) restoreAudio();
  }

  if (current !== lastWatched) {
    noteCardChange(lastWatched, current);
    lastWatched = current;
    if (current) {
      dirty = true;
      // Pre-computed verdicts usually exist already; this is the 1ms fallback.
      if (!verdicts.get(current)) classifyIfNeeded(true);
    }
  }

  decide(current);
}

/** Coalesce bursts (Douyin mutates the DOM constantly) into one scan. */
function scheduleTick(): void {
  if (tickScheduled) return;
  tickScheduled = true;
  window.setTimeout(() => {
    tickScheduled = false;
    tick();
  }, MUTATION_TICK_MS);
}

function onMediaEvent(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLVideoElement)) return;

  dirty = true;

  // A video just started: judge it before the first frame is on screen.
  if (target === activeVideo()) {
    if (!verdicts.get(target)) classifyIfNeeded(true);
    decide(target);
  }

  scheduleTick();
}

function observe(): void {
  if (observer || !document.body) return;

  observer = new MutationObserver(() => {
    dirty = true;
    scheduleTick();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  for (const type of ['play', 'playing', 'loadeddata', 'durationchange']) {
    document.addEventListener(type, onMediaEvent, true);
  }
}

function startLoop(): void {
  if (timer !== undefined) return;

  // A marker left behind by an earlier load of this script (hot reload) would
  // silence the feed's animations before the engine ever runs.
  clearCutMarks();

  // Capture phase, passive: the feed consumes these itself, we only read which
  // way the user is going.
  window.addEventListener('wheel', onWheelInput, { capture: true, passive: true });
  window.addEventListener('keydown', onKeyInput, { capture: true });
  window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
  window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
  window.addEventListener('pointerup', onPointerUp, { capture: true, passive: true });
  window.addEventListener('pointercancel', onPointerUp, { capture: true, passive: true });

  observe();
  watchFrame();
  tick();
  timer = window.setInterval(scheduleTick, detectInterval());
}

export function startSkipEngine(): void {
  if (!isFeedHost()) return;
  if (document.body) {
    startLoop();
    return;
  }
  window.addEventListener('DOMContentLoaded', startLoop, { once: true });
}

/* ------------------------------------------------------------------ */
/* Diagnostics — exposed as `window.__fd.skip()` for on-page checks.    */
/* ------------------------------------------------------------------ */

export function debugSkip(): Record<string, unknown> {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('video')];
  const current = activeVideo();
  const root = feedRoot(current);
  const scroller = scrollContainer(current);

  return {
    enabled: config.enabled,
    flags: {
      skipAd: config.video.skipAd,
      skipShop: config.video.skipShop,
      skipLive: config.video.skipLive,
    },
    feedRoot: { isBody: root === document.body, tag: root.tagName, cls: String(root.className).slice(0, 60) },
    videoCount: videos.length,
    currentVideoIndex: current ? videos.indexOf(current) : -1,
    videos: videos.map((video, index) => {
      const rect = video.getBoundingClientRect();
      const slot =
        rect.top < -10 ? 'prev' : rect.top > window.innerHeight - 10 ? 'next' : 'current';
      return {
        index,
        slot,
        box: boxOf(video),
        ratio: Math.round(visibleRatio(video) * 100) / 100,
        paused: video.paused,
        verdict: verdicts.get(video) ?? null,
      };
    }),
    lastClassifyMs,
    sinceClassifyMs: Date.now() - lastClassifyAt,
    stats,
    canPressNext: nextButton(current) !== null,
    scroller: scroller
      ? {
          cls: String(scroller.className).slice(0, 40),
          top: Math.round(scroller.scrollTop),
          scrollHeight: scroller.scrollHeight,
          clientHeight: scroller.clientHeight,
        }
      : null,
    pitch: pitchOf(current),
    advancing,
    movingForward,
    silenced: silenced !== null,
    cut: {
      armed: cutRoot !== null,
      forMs: cutRoot ? Date.now() - cutArmedAt : 0,
      // Must be 0 whenever `armed` is false; anything else means a stale marker
      // is still collapsing animations somewhere.
      marks: document.querySelectorAll(`[${CUT_ATTR}]`).length,
    },
    raf: rafId !== 0,
    lastAction,
    lastAdvance: { presses: advanceStat.presses, ms: advanceStat.ms },
    /** What the card sliding in would be skipped as, if anything. */
    incoming: (() => {
      const card = incomingCard();
      return card ? skipMessageFor(verdicts.get(card)) : null;
    })(),
    inputDirection,
    lastScanError,
    now: Date.now(),
  };
}

/** Force one scan + decision right now (for interactive debugging). */
export function forceSkipScan(): void {
  lastClassifyAt = 0;
  dirty = true;
  skipUntil = 0;
  advancing = false;
  failedUntil = 0;
  tick();
}
