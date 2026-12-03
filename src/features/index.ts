/**
 * Feature-application layer entry point.
 *
 * `src/config` declares *what* is configurable; this directory implements *how*
 * those flags act on the Douyin page. Each feature reads the reactive `config`
 * from the store so panel toggles take effect live. `startFeatures()` is called
 * once from main.ts after the app mounts.
 *
 * Each engine is started inside its own try/catch: one engine throwing used to
 * abort the rest of the chain silently, so a single bad selector could disable
 * every feature after it (skip ran first, which meant quality never started).
 */

import { startSkipEngine } from './skip';
import { startQualityEngine } from './quality';
import { startLiveEngine } from './live';
import { startVideoActionsEngine } from './videoActions';
import { startCleanScreenEngine } from './cleanScreen';

export interface EngineFailure {
  engine: string;
  message: string;
}

/** Failures collected during startup, surfaced by `window.__fd.errors`. */
export const engineFailures: EngineFailure[] = [];

function start(name: string, run: () => void): void {
  try {
    run();
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    engineFailures.push({ engine: name, message });
    console.error(`[fuck-douyin] ${name} 启动失败 →`, error);
  }
}

export function startFeatures(): void {
  start('skip', startSkipEngine);
  start('quality', startQualityEngine);
  start('videoActions', startVideoActionsEngine);
  start('cleanScreen', startCleanScreenEngine);
  start('live', startLiveEngine);
}
