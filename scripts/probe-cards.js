/**
 * 第二轮探测 —— 专治"能不能提前预判下一条视频"这件事。
 *
 * 上一轮的 cardOf() 有 bug（循环从 <video> 自己开始，第一次就命中高度条件），
 * 所以 textHead 全空、adWord 全 false，什么也没证明。这一版改成逐层上溯，
 * 把每个 <video> 的 6 层祖先都 dump 出来：谁才是"一条视频"的容器、
 * 以及离屏那条的广告/直播/购物标记到底有没有提前渲染。
 *
 * 用法：在 www.douyin.com 的控制台整段粘贴，结果自动复制到剪贴板。
 * 最好在「正在播放视频」的状态下运行（不要暂停、不要切到后台标签）。
 */
(() => {
  const out = {
    vh: innerHeight,
    vw: innerWidth,
    url: location.href,
    videos: [],
  };

  const round = (n) => Math.round(n);

  [...document.querySelectorAll('video')].forEach((v, i) => {
    const b = v.getBoundingClientRect();
    const chain = [];
    let cur = v.parentElement;
    let depth = 1;

    while (cur && depth <= 6) {
      const r = cur.getBoundingClientRect();
      const text = (cur.textContent || '').replace(/\s+/g, ' ').trim();
      chain.push({
        depth,
        tag: cur.tagName,
        cls: String(cur.className || '').slice(0, 80),
        box: [round(r.left), round(r.top), round(r.width), round(r.height)],
        // 高度接近一屏 → 大概率就是"一条视频"的卡片边界
        viewportish: Math.abs(r.height - innerHeight) < innerHeight * 0.25,
        textLen: text.length,
        textHead: text.slice(0, 70),
        adSvg: !!cur.querySelector('path[d^="M9.492 2.004"]'),
        adWord: text.includes('广告'),
        liveWord: text.includes('直播中'),
        cart: !!cur.querySelector('[data-e2e="video-cart-entry"]'),
        e2e: [...cur.querySelectorAll('[data-e2e]')]
          .slice(0, 8)
          .map((e) => e.getAttribute('data-e2e')),
      });
      cur = cur.parentElement;
      depth += 1;
    }

    out.videos.push({
      i,
      playing: !v.paused,
      readyState: v.readyState,
      src: (v.currentSrc || v.src || '').slice(0, 70),
      box: [round(b.left), round(b.top), round(b.width), round(b.height)],
      // 相对视口的位置：负 = 上一条，0~vh = 当前，> vh = 下一条
      slot: b.top < -10 ? 'prev' : b.top > innerHeight - 10 ? 'next' : 'current',
      chain,
    });
  });

  out.adSvgAnywhere = document.querySelectorAll('path[d^="M9.492 2.004"]').length;
  out.adWordNodes = [...document.querySelectorAll('span, div')].filter((el) => {
    const t = (el.textContent || '').trim();
    return (t === '广告' || t === '品牌广告') && el.children.length === 0;
  }).length;

  const json = JSON.stringify(out, null, 1);
  console.log(json);
  try {
    copy(json);
    console.log('%c[已复制到剪贴板]', 'color:#0a0');
  } catch (e) {
    /* 剪贴板不可用时直接看控制台 */
  }
  return out;
})();
