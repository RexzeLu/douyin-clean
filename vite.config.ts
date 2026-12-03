import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import monkey, { cdn } from 'vite-plugin-monkey';
import path from 'node:path'


// https://vitejs.dev/config/
export default defineConfig({

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    vue(),
    monkey({
      entry: 'src/main.ts',
      userscript: {
        name: {
          '': '抖音网页版净化',
          en: 'Douyin Clean',
        },
        author: 'RexzeLu',
        license: 'MIT',
        description: {
          '': '抖音网页版净化：自动跳过广告、自动切到最高画质、翻页后自动维持清屏',
          en: 'Douyin web cleanup: skips promoted videos, forces the highest quality, and keeps the clear-screen mode across swipes.',
        },
        homepageURL: 'https://github.com/RexzeLu/douyin-clean',
        supportURL: 'https://github.com/RexzeLu/douyin-clean/issues',
        icon: 'https://lf1-cdn-tos.bytegoofy.com/goofy/ies/douyin_web/public/favicon.ico',
        // No @antifeature here on purpose. GreasyFork's `ads` flag means
        // "this script INJECTS ads", not "it blocks them" — declaring it put a
        // warning on the install page claiming the script adds advertising.
        // No updateURL/downloadURL here on purpose: GreasyFork injects its own
        // when the script is published there, and a hard-coded GitHub URL makes
        // the two install paths fight over the same entry.
        // One stable identity for both paths, so either install upgrades in
        // place instead of leaving two engines on one player.
        namespace: 'https://github.com/RexzeLu/douyin-clean',
        match: ['https://douyin.com/*', 'https://*.douyin.com/*'],
        'run-at': 'document-idle',
        // Needed so the debug bridge can be published on the *page* window:
        // inside Tampermonkey's sandbox, `window.__fd` is invisible to the
        // page console (`__fd is not defined`).
        grant: ['unsafeWindow'],
      },
      build: {
        // Pinned: the file name is referenced by the README install link and by
        // GreasyFork's "import from URL", so it must not follow @name.
        fileName: 'douyin-clean.user.js',
        externalGlobals: {
          vue: cdn.jsdelivr('Vue', 'dist/vue.global.prod.js'),
        },
      },
    }),
  ],
});
