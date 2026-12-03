import { createApp } from 'vue';
import './style.css';
import App from './App.vue';
import { engineFailures, startFeatures } from './features';
import { debugQuality, forceQualityAttempt } from './features/quality';
import { debugSkip, forceSkipScan } from './features/skip';
import {
  debugCleanScreen,
  probeClearScreen,
  retryCleanScreen,
} from './features/cleanScreen';
import { config } from './config/store';
import { BUILD_VERSION } from './version';

/** Granted through `@grant unsafeWindow` (see vite.config.ts). */
declare const unsafeWindow: Window | undefined;

/**
 * On-page diagnostics, published *before* anything else runs so that a failure
 * further down can still be inspected. Usage in the page console:
 *   __fd.quality()   — gear candidates, menu items, engine state
 *   __fd.skip()      — per-video verdicts and the feed root
 *   __fd.errors      — engines that threw during startup
 */
const debugBridge = {
  version: BUILD_VERSION,
  quality: debugQuality,
  qualityTry: forceQualityAttempt,
  skip: debugSkip,
  skipScan: forceSkipScan,
  clean: debugCleanScreen,
  cleanRetry: retryCleanScreen,
  cleanProbe: probeClearScreen,
  config,
  get errors() {
    return engineFailures;
  },
};

/**
 * Tampermonkey runs userscripts inside a sandbox: assigning `window.__fd` there
 * does *not* make it visible to the page's own console (`__fd is not defined`).
 * `unsafeWindow` points at the real page window, so the bridge goes there, with
 * plain `window` kept as a fallback for environments without the grant.
 *
 * The same slot doubles as a **single-instance lock**: if `__fd` already exists,
 * another copy of this userscript is alive in this page (duplicate installs
 * happen easily), and two instances fight over the same DOM — each dispatches
 * its own `ArrowDown` and both open the quality menu at once. Returns false when
 * this instance should stand down.
 */
function publishBridge(): boolean {
  const target = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window) as unknown as {
    __fd?: typeof debugBridge;
  };

  if (target.__fd) {
    console.warn(
      '%c[fuck-douyin]%c 检测到已有一份在运行，本份自动退出（请检查是否重复安装）',
      'color:#fe2c55;font-weight:bold',
      'color:inherit',
    );
    return false;
  }

  target.__fd = debugBridge;
  console.info(
    '%c[fuck-douyin]%c 自改版已加载 · 诊断：__fd.quality() / __fd.skip()',
    'color:#fe2c55;font-weight:bold',
    'color:inherit',
  );
  return true;
}

function boot(): void {
  // Mount into a plain container appended to <body>. Styles are injected by
  // vite-plugin-monkey into the page (GM_addStyle). To avoid touching Douyin's
  // layout, our reset and design tokens are scoped to `.fd-root` and component
  // styles are `scoped` (data-v hashed); we ship no global reset.
  const HOST_ID = 'fd-root-box';
  const host = document.createElement('div');
  host.id = HOST_ID;
  let observedBody: HTMLElement | null = null;

  function attachHost(): boolean {
    if (!document.body) return false;

    const existing = document.getElementById(HOST_ID);
    if (existing === host) return true;
    if (existing) existing.remove();

    document.body.appendChild(host);
    return true;
  }

  const bodyObserver = new MutationObserver(() => {
    attachHost();
  });

  function observeCurrentBody(): void {
    if (document.body === observedBody) return;

    bodyObserver.disconnect();
    observedBody = document.body;
    if (observedBody) {
      bodyObserver.observe(observedBody, { childList: true });
    }
  }

  function ensureHost(): void {
    if (attachHost()) observeCurrentBody();
  }

  function mountWhenBodyReady(): void {
    if (attachHost()) {
      observeCurrentBody();
      return;
    }

    window.addEventListener(
      'DOMContentLoaded',
      () => {
        ensureHost();
      },
      { once: true },
    );
  }

  mountWhenBodyReady();

  try {
    createApp(App).mount(host);
  } catch (error) {
    // A broken panel must never take the feature engines down with it.
    console.error('[fuck-douyin] 面板挂载失败 →', error);
  }

  // Apply the configured purifications to the page (DOM-side feature layer).
  startFeatures();

  new MutationObserver(() => {
    ensureHost();
  }).observe(document.documentElement, { childList: true });
}

if (publishBridge()) boot();
