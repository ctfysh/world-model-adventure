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
      1: '画外藏着水面和浪花：照片里没有，脑子里有。',
      2: '下一秒：入水、水花、裁判举牌。世界模型会把这几秒自动想完。',
      3: '如果没有水？同样的腾空就是灾难。换个假设再想一遍，就是反事实。'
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

  /* ---------- Task 3：模拟到现实沙盒 ---------- */
  function initSandbox() {
    const wind = $('#pb-wind');
    if (!wind) return;
    const realEl = $('#pb-real-score'), fill = $('#pb-real-fill');
    const gapMsg = $('#pb-gap-msg'), cost = $('#pb-cost');
    const randBtn = $('#pb-rand'), dataBtn = $('#pb-data');
    const track = $('#pb-track');
    const state = { rand: false, data: false };
    const IDS = { 'pb-slip': 20, 'pb-light': 12, 'pb-noise': 14 };

    /* syncScene(real)：把分数与开关同步成车道场景类 */
    function syncScene(real) {
      if (!track) return;
      const W = { 'w-wind': wind.checked, 'w-slip': $('#pb-slip').checked, 'w-light': $('#pb-light').checked, 'w-noise': $('#pb-noise').checked, 'w-rand': state.rand, 'w-data': state.data };
      Object.keys(W).forEach(function (c) { track.classList.toggle(c, W[c]); });
      track.classList.remove('c-steady', 'c-wobble', 'c-fail');
      track.classList.add(real >= 80 ? 'c-steady' : (real >= 50 ? 'c-wobble' : 'c-fail'));
    }

    function recalc() {
      let penalty = wind.checked ? 18 : 0;
      Object.keys(IDS).forEach(function (id) { penalty += ($('#' + id).checked) ? IDS[id] : 0; });
      if (state.rand) penalty = penalty * 0.5;
      const real = Math.round(clamp(95 - penalty + (state.data ? 18 : 0), 3, 95));
      setText(realEl, String(real));
      if (fill) fill.style.width = real + '%';
      const gap = 95 - real;
      if (gap >= 30) setFeedback(gapMsg, 'warn', 'sim-to-real gap 出现：模拟里满分，现实里翻车。');
      else if (gap > 0) setFeedback(gapMsg, 'info', '现实比模拟低一点，还能应付。');
      else setFeedback(gapMsg, 'good', '模拟和现实对上了。');
      const parts = [];
      if (state.rand) parts.push('把模拟变乱：模拟变难、训练变慢');
      if (state.data) parts.push('多采真实数据：真实数据贵、不能重来');
      setFeedback(cost, 'info', parts.length ? parts.join('；') + '。' : '还没用补救。先打开麻烦，看看现实分会掉到几分。');
      syncScene(real);
    }

    [wind, $('#pb-slip'), $('#pb-light'), $('#pb-noise')].forEach(function (el) { on(el, 'change', recalc); });
    on(randBtn, 'click', function () { state.rand = !state.rand; randBtn.classList.toggle('active', state.rand); recalc(); });
    on(dataBtn, 'click', function () { state.data = !state.data; dataBtn.classList.toggle('active', state.data); recalc(); });
    recalc();
  }
  initSandbox();
})();