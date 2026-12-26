/* ============================================================
   小悟的脑内历险记 · 物理 AI 站互动（原生 JS，无外部依赖）
   s23 人也这么读世界：initDiver()
   s25 从模拟到现实：initSandbox()
   本文件在 adventure.js 之后加载。adventure.js 的工具函数封在
   闭包里，这里自带一份最小工具。
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 小工具（与 adventure.js 同构） ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const setText = (sel, text) => { const el = typeof sel === 'string' ? $(sel) : sel; if (el) el.textContent = text; };
  const on = (el, ev, fn, opt) => { if (el) el.addEventListener(ev, fn, opt); };

  function setFeedback(el, kind, html) {
    if (!el) return;
    el.classList.remove('good', 'warn', 'info', 'bad');
    if (kind) el.classList.add(kind);
    if (html !== undefined) el.innerHTML = html;
  }

  /* ---------- Task 2：跳水读照片（场景状态机） ---------- */
  function initDiver() {
    const scene = $('#dive-scene');
    if (!scene) return;
    const MSG = {
      1: '照片里没有水面，我们却自动补上了水面和浪花。',
      2: '入水、水花、裁判举牌，脑子会提前把接下来几秒过一遍。',
      3: '同样的腾空动作落到硬地上，就是灾难；换个假设再想一遍，就是反事实。'
    };
    const lit = {};
    let count = 0;
    const msg = $('#dive-msg'), countEl = $('#dive-count'), callout = $('#dive-callout');

    /* setStep(i)：挂 st1..st_i，累积点亮画面 */
    function setStep(i) {
      ['st1', 'st2', 'st3'].forEach(function (c, idx) { scene.classList.toggle(c, idx < i); });
      const card = $('#dive-card' + i);
      if (card) card.classList.add('lit');
    }

    function pick(i) {
      setStep(i);
      const id = 'dive-hs' + i;
      if (lit[id]) {
        setFeedback(msg, 'info', '这个圆点已经点过啦。' + MSG[i]);
        return;
      }
      lit[id] = true;
      $('#' + id).classList.add('lit');
      count++;
      setFeedback(msg, 'info', MSG[i]);
      setText(countEl, count + ' / 3');
      if (count === 3 && callout) callout.style.display = '';
    }

    [1, 2, 3].forEach(function (i) {
      on($('#dive-hs' + i), 'click', function () { pick(i); });
      on($('#dive-card' + i), 'click', function () { pick(i); });
    });

    /* 重置：回到初始状态，方便再讲一遍 */
    const DEFAULT_MSG = msg ? msg.textContent : '';
    on($('#dive-reset'), 'click', function () {
      scene.classList.remove('st1', 'st2', 'st3');
      [1, 2, 3].forEach(function (i) {
        delete lit['dive-hs' + i];
        const hs = $('#dive-hs' + i); if (hs) hs.classList.remove('lit');
        const card = $('#dive-card' + i); if (card) card.classList.remove('lit');
      });
      count = 0;
      setFeedback(msg, 'info', DEFAULT_MSG);
      setText(countEl, '0 / 3');
      if (callout) callout.style.display = 'none';
    });
  }
  initDiver();

  /* ---------- s25 从模拟到现实：三策略考试（单张成绩单） ---------- */
  /* 每考随机抽 1 到 4 样麻烦，T 为麻烦总和（全偶数，T÷2 恒整数）。
     三行成绩单把 T 代入公式比高低：不做准备直接考 95−T；变乱 90−T÷2；采数据 105−T。
     T<30 采数据最高，T>30 变乱最高，T=30 两者并列，不做准备直接考恒垫底。 */
  function initSandbox() {
    const examBtn = $('#pb-exam');
    if (!examBtn) return;
    const roundChip = $('#pb-round-chip'), strip = $('#pb-strip');
    const ROW = {
      none: { row: $('#pb-row-none'), form: $('#pb-form-none'), fill: $('#pb-fill-none'), num: $('#pb-num-none'), badge: $('#pb-badge-none') },
      rand: { row: $('#pb-row-rand'), form: $('#pb-form-rand'), fill: $('#pb-fill-rand'), num: $('#pb-num-rand'), badge: $('#pb-badge-rand') },
      data: { row: $('#pb-row-data'), form: $('#pb-form-data'), fill: $('#pb-fill-data'), num: $('#pb-num-data'), badge: $('#pb-badge-data') }
    };
    const SIM = 95, FULL = 105;
    const TROUBLES = [
      { id: 'pb-t-wind', name: '风很大', pen: 18 },
      { id: 'pb-t-slip', name: '地面打滑', pen: 20 },
      { id: 'pb-t-light', name: '灯光乱', pen: 12 },
      { id: 'pb-t-noise', name: '噪声大', pen: 14 }
    ];
    const state = { drawn: [], T: null };

    /* scoresOf(T)：三策略真实分，公式就写在每行成绩单上 */
    function scoresOf(T) {
      return { none: SIM - T, rand: 90 - T / 2, data: 105 - T };
    }

    /* FORM：开考前是通用式，考完把 T 代进去 */
    const FORM = {
      none: { base: '95 − T = ？', sub: function (T) { return '95 − ' + T + ' = ' + (SIM - T); } },
      rand: { base: '90 − T÷2 = ？', sub: function (T) { return '90 − ' + T + '÷2 = ' + (90 - T / 2); } },
      data: { base: '105 − T = ？', sub: function (T) { return '105 − ' + T + ' = ' + (105 - T); } }
    };

    /* drawTroubles：k 随机 1 到 4，部分洗牌从 4 样里挑 k 样 */
    function drawTroubles() {
      const k = 1 + Math.floor(Math.random() * 4);
      const pool = TROUBLES.slice();
      for (let i = 0; i < k; i++) {
        const j = i + Math.floor(Math.random() * (pool.length - i));
        const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      return pool.slice(0, k);
    }

    /* render()：把本轮状态同步成麻烦片、代入式、横条与徽章 */
    function render() {
      const rec = state.T === null ? null : { drawn: state.drawn, T: state.T };
      TROUBLES.forEach(function (t) {
        const el = document.getElementById(t.id);
        if (el) el.classList.toggle('on', !!(rec && rec.drawn.indexOf(t) >= 0));
      });
      if (strip) {
        const drawn = rec ? rec.drawn : [];
        const W = {
          'w-wind': drawn.indexOf(TROUBLES[0]) >= 0,
          'w-slip': drawn.indexOf(TROUBLES[1]) >= 0,
          'w-light': drawn.indexOf(TROUBLES[2]) >= 0,
          'w-noise': drawn.indexOf(TROUBLES[3]) >= 0
        };
        Object.keys(W).forEach(function (c) { strip.classList.toggle(c, W[c]); });
        strip.classList.remove('c-wobble', 'c-fail');
        if (rec) {
          const noFix = SIM - rec.T;
          if (noFix < 80) strip.classList.add(noFix >= 50 ? 'c-wobble' : 'c-fail');
        }
      }
      const sc = rec ? scoresOf(rec.T) : null;
      const keys = ['none', 'rand', 'data'];
      const mx = sc ? Math.max(sc.none, sc.rand, sc.data) : 0;
      const tied = sc ? keys.filter(function (key) { return sc[key] === mx; }) : [];
      keys.forEach(function (key) {
        const r = ROW[key];
        if (!r.row) return;
        const win = tied.indexOf(key) >= 0;
        r.row.classList.toggle('win', win);
        if (!sc) {
          setText(r.form, FORM[key].base);
          if (r.fill) r.fill.style.width = '0%';
          setText(r.num, '？');
          if (r.badge) r.badge.style.display = 'none';
          return;
        }
        setText(r.form, FORM[key].sub(rec.T));
        if (r.fill) r.fill.style.width = clamp(sc[key], 0, FULL) / FULL * 100 + '%';
        setText(r.num, String(sc[key]));
        if (r.badge) {
          if (win) {
            r.badge.textContent = tied.length > 1 ? '并列最高' : '最高';
            r.badge.style.display = '';
          } else {
            r.badge.style.display = 'none';
          }
        }
      });
      setText(roundChip, rec ? '本轮麻烦总和 T = ' + rec.T : '麻烦总和 T = ？');
    }

    on(examBtn, 'click', function () {
      state.drawn = drawTroubles();
      state.T = state.drawn.reduce(function (s, t) { return s + t.pen; }, 0);
      render();
    });
    render();
  }
  initSandbox();
})();