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
        name: '抖音净化 · 自改版',
        license: "MIT",
        homepageURL: "https://github.com/RexzeLu/douyin-clean",
        // Tampermonkey's "check for updates" compares `@version` against the
        // bundle served here, so the built file is committed to `main`.
        updateURL:
          "https://raw.githubusercontent.com/RexzeLu/douyin-clean/main/dist/douyin-clean.user.js",
        downloadURL:
          "https://raw.githubusercontent.com/RexzeLu/douyin-clean/main/dist/douyin-clean.user.js",
        description: '抖音网页版净化（个人自改版：预判跳过广告、自动最高画质、自动清屏）',
        icon: 'https://lf1-cdn-tos.bytegoofy.com/goofy/ies/douyin_web/public/favicon.ico',
        // Must differ from upstream (which uses the GitHub URL), otherwise
        // Tampermonkey treats this build as the same script and installing one
        // silently replaces the other. Kept as-is so existing installs are
        // upgraded in place instead of piling up as a second entry.
        namespace: 'local.douyin-clean.custom',
        match: [
          'https://douyin.com/*',
          'https://www.douyin.com/*',
          'https://*.douyin.com/*',
          'https://live.douyin.com/*',
        ],
        'run-at': 'document-idle',
        // Needed so the debug bridge can be published on the *page* window:
        // inside Tampermonkey's sandbox, `window.__fd` is invisible to the
        // page console (`__fd is not defined`).
        grant: ['unsafeWindow'],
      },
      build: {
        externalGlobals: {
          vue: cdn.jsdelivr('Vue', 'dist/vue.global.prod.js'),
        },
      },
    }),
  ],
});
