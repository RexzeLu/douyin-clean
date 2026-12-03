/**
 * Shared DOM helpers for the feature engines.
 *
 * Douyin keeps previous/current/next videos mounted at all times (virtual
 * list), so "which video is the user watching" must be decided by geometry —
 * never by `document.querySelector('video')`, which returns the first (often
 * offscreen) one.
 */

/** Collapse whitespace + zero-width characters so text comparisons are stable. */
export function stripText(text: string): string {
  return text.replace(/[\s\u200b-\u200f\ufeff]+/g, '');
}

/** Rendered at a non-trivial size (0×0 nodes are hidden menu/overlay leftovers). */
export function isVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  return rect.width > 4 && rect.height > 4;
}

export function centerOf(el: Element): { x: number; y: number } {
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** Compact [left, top, width, height] for debug output. */
export function boxOf(el: Element): [number, number, number, number] {
  const rect = el.getBoundingClientRect();
  return [
    Math.round(rect.left),
    Math.round(rect.top),
    Math.round(rect.width),
    Math.round(rect.height),
  ];
}

/** Same-frame memo, see `activeVideo`. */
let memoVideo: HTMLVideoElement | null = null;
let memoStamp = -1;

/**
 * The video the user is actually looking at: largest visible area wins,
 * playing preferred over paused at equal area.
 *
 * The answer is memoised for 8ms because several watchers ask for it on every
 * animation frame, and each answer costs a `querySelectorAll` plus one rect read
 * per <video>. On a page this large that steady stream of forced layout is what
 * made paging feel heavy. The worst case of the memo is one stale frame during a
 * swipe, which callers already absorb (they all wait for a few still frames).
 */
export function activeVideo(): HTMLVideoElement | null {
  const stamp = Math.floor(performance.now() / 8);
  if (stamp === memoStamp) return memoVideo;

  const windowHeight = window.innerHeight || 0;
  const windowWidth = window.innerWidth || 0;
  let best: HTMLVideoElement | null = null;
  let bestScore = -1;

  for (const video of document.querySelectorAll<HTMLVideoElement>('video')) {
    const rect = video.getBoundingClientRect();
    const visibleWidth = Math.min(rect.right, windowWidth) - Math.max(rect.left, 0);
    const visibleHeight = Math.min(rect.bottom, windowHeight) - Math.max(rect.top, 0);
    if (visibleWidth <= 0 || visibleHeight <= 0) continue;

    const score = visibleWidth * visibleHeight + (video.paused ? 0 : 1);
    if (score > bestScore) {
      bestScore = score;
      best = video;
    }
  }

  memoVideo = best;
  memoStamp = stamp;
  return best;
}

/**
 * Sandbox-safe event factories.
 *
 * Inside a userscript sandbox `window` is *not* the page's Window object, so
 * `new MouseEvent(type, { view: window })` throws:
 *   TypeError: Failed to read the 'view' property from 'UIEventInit':
 *              Failed to convert value to 'Window'
 * That single line silently killed every simulated interaction (quality menu,
 * live-room clicks) while the engine kept reporting itself as healthy.
 *
 * `document.defaultView` is the real page window. If even that is refused, the
 * property is dropped — `view` is optional.
 */
export function mouseEvent(type: string, init: MouseEventInit = {}): MouseEvent {
  const base: MouseEventInit = { bubbles: true, cancelable: true, button: 0, ...init };
  const view = document.defaultView;

  if (view) {
    try {
      return new MouseEvent(type, { ...base, view });
    } catch {
      // Sandbox refused the page window — retry without `view`.
    }
  }

  const plain: MouseEventInit = { ...base };
  delete plain.view;
  return new MouseEvent(type, plain);
}

export function pointerEvent(type: string, init: PointerEventInit = {}): PointerEvent | null {
  if (typeof PointerEvent === 'undefined') return null;

  const base: PointerEventInit = {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    isPrimary: true,
    pointerType: 'mouse',
    ...init,
  };
  const view = document.defaultView;

  if (view) {
    try {
      return new PointerEvent(type, { ...base, view });
    } catch {
      // Fall through without `view`.
    }
  }

  const plain: PointerEventInit = { ...base };
  delete plain.view;
  try {
    return new PointerEvent(type, plain);
  } catch {
    return null;
  }
}

export function wheelEvent(init: WheelEventInit = {}): WheelEvent {
  const base: WheelEventInit = { bubbles: true, cancelable: true, deltaMode: 0, ...init };
  const view = document.defaultView;

  if (view) {
    try {
      return new WheelEvent('wheel', { ...base, view });
    } catch {
      // Fall through without `view`.
    }
  }

  const plain: WheelEventInit = { ...base };
  delete plain.view;
  return new WheelEvent('wheel', plain);
}

/**
 * A full press sequence. `Element.click()` alone only fires `click`, while many
 * Douyin components act on `pointerdown`/`mouseup` — which is why clicking the
 * player's "next" arrow did nothing.
 *
 * Exactly **one** `click` is emitted. An earlier version dispatched a synthetic
 * `click` *and* called `el.click()`; on a handler wired to `click` that fires
 * twice, so the feed advanced two cards — and Douyin snaps back when asked to
 * jump past the last loaded card, which looked like "scrolling upwards".
 */
export function pressElement(el: HTMLElement): void {
  const rect = el.getBoundingClientRect();
  const point = {
    clientX: Math.round(rect.left + rect.width / 2),
    clientY: Math.round(rect.top + rect.height / 2),
  };

  const down = pointerEvent('pointerdown', { ...point, buttons: 1 });
  if (down) el.dispatchEvent(down);
  el.dispatchEvent(mouseEvent('mousedown', { ...point, buttons: 1 }));

  const up = pointerEvent('pointerup', { ...point, buttons: 0 });
  if (up) el.dispatchEvent(up);
  el.dispatchEvent(mouseEvent('mouseup', { ...point, buttons: 0 }));

  // `el.click()` already dispatches a trusted-shape `click`; do not add a second.
  el.click();
}

/**
 * Identity of the media currently loaded in a `<video>`. Douyin's virtual list
 * sometimes reuses one element for several cards, in which case element identity
 * alone cannot tell "already advanced" from "still here".
 */
export function mediaKeyOf(video: HTMLVideoElement): string {
  const src = video.currentSrc || video.getAttribute('src') || '';
  if (!src) return '';
  const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;
  return `${src.slice(-48)}|${duration}|${video.videoWidth}x${video.videoHeight}`;
}

/**
 * Smallest ancestor holding more than one feed video — used to bound text
 * scans to the feed instead of the whole document (comments, sidebar, menus).
 */
export function feedRoot(video: HTMLVideoElement | null): HTMLElement {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('video')];
  let node: HTMLElement | null = video?.parentElement ?? null;

  for (let depth = 0; node && depth < 8; depth += 1) {
    const candidate: HTMLElement = node;
    if (videos.filter((item) => candidate.contains(item)).length >= 2) return candidate;
    node = node.parentElement;
  }

  return document.body;
}
