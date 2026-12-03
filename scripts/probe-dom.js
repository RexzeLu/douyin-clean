/**
 * 现场探测脚本 —— 在 www.douyin.com 的 DevTools Console 里整段粘贴运行。
 * 只读，不修改页面。输出会自动复制到剪贴板（copy() 仅 Chrome/Edge DevTools 可用）。
 *
 * 采集三组事实：
 *  1. videos  —— 页面里挂了几个 <video>，各自的视口位置、是否播放中，以及它所属的"卡片"边界
 *  2. marks   —— 每条卡片里广告角标 / 直播 / 购物的标记是否已渲染（验证"预判下一个"是否可行）
 *  3. quality —— 播放器控制栏里的清晰度按钮候选，用于收紧 quality.ts 的选择器
 */
(() => {
  const vh = innerHeight;
  const rect = (el) => {
    const b = el.getBoundingClientRect();
    return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)];
  };
  const cls = (el) => String(el.className || '').slice(0, 110);

  // 一个 <video> 往上找"高度约等于一屏"的祖先，作为这条视频的卡片边界
  const cardOf = (v) => {
    let cur = v;
    for (let k = 0; k < 10 && cur; k++) {
      const h = cur.getBoundingClientRect().height;
      if (h >= vh * 0.8 && h <= vh * 1.25) return cur;
      cur = cur.parentElement;
    }
    return v;
  };

  const out = { vh, url: location.href, videos: [], quality: [], player: [] };

  const videos = [...document.querySelectorAll('video')];
  out.videoCount = videos.length;

  videos.forEach((v, i) => {
    const card = cardOf(v);
    const text = (card.textContent || '').replace(/\s+/g, ' ').trim();
    out.videos.push({
      i,
      videoRect: rect(v),
      playing: !v.paused,
      src: (v.currentSrc || v.src || '').slice(0, 80),
      cardTag: card.tagName,
      cardCls: cls(card),
      cardRect: rect(card),
      textHead: text.slice(0, 160),
      // 三个判定标记在该卡片内是否已渲染
      adBadgeSvg: !!card.querySelector('path[d^="M9.492 2.004"]'),
      adWord: /(^|[·|｜/\-【[(（])(广告|品牌广告)([·|｜/\-】\])）]|$)/.test(text.replace(/\s+/g, '')),
      liveWord: text.includes('直播中'),
      cartEntry: !!card.querySelector('[data-e2e="video-cart-entry"]'),
    });
  });

  // 清晰度按钮候选：短文本 + 严格标签前缀
  const Q = /^(智能|标清|高清|超清|2K|4K|1080P|720P|540P|蓝光)/;
  for (const el of document.querySelectorAll('span, div')) {
    const t = (el.textContent || '').trim();
    if (!t || t.length > 12 || !Q.test(t)) continue;
    out.quality.push({ t, rect: rect(el), cls: cls(el), tag: el.tagName });
    if (out.quality.length >= 15) break;
  }

  for (const el of document.querySelectorAll('.xgplayer, [class*="xgplayer"]')) {
    out.player.push({ tag: el.tagName, cls: cls(el), rect: rect(el) });
    if (out.player.length >= 4) break;
  }

  // 广告角标 path 是否存在于整页（用于确认那个硬编码前缀还有效）
  out.adPathCountAll = document.querySelectorAll('path[d^="M9.492 2.004"]').length;
  out.adWordAll = [...document.querySelectorAll('span, div')].filter((el) => {
    const t = (el.textContent || '').trim();
    return t === '广告' || t === '品牌广告';
  }).length;

  const json = JSON.stringify(out, null, 1);
  console.log(json);
  try { copy(json); console.log('%c[已复制到剪贴板]', 'color:#0a0'); } catch (e) { console.log(json); }
  return out;
})();
