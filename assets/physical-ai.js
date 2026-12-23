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
  /* ---------- s25 从模拟到现实：随机回合考试（initSandbox） ---------- */
  function initSandbox() {
    const examBtn = $('#pb-exam');
    if (!examBtn) return;
    const track = $('#pb-track');
    const realEl = $('#pb-real-score'), fill = $('#pb-real-fill');
    const gapMsg = $('#pb-gap-msg');
    const randBtn = $('#pb-rand'), dataBtn = $('#pb-data');
    const guessHigh = $('#pb-guess-high'), guessLow = $('#pb-guess-low');
    const roundChip = $('#pb-round-chip'), hint = $('#pb-hint');
    const readReal = $('#pb-read-real'), readAvg = $('#pb-read-avg');
    const readGap = $('#pb-read-gap'), readN = $('#pb-read-n');
    const SIM = 95, DATA_BONUS = 18, WARN_GAP = 30, HIGH = 80;
    const TROUBLES = [
      { id: 'pb-t-wind', name: '风很大', pen: 18 },
      { id: 'pb-t-slip', name: '地面打滑', pen: 20 },
      { id: 'pb-t-light', name: '灯光乱', pen: 12 },
      { id: 'pb-t-noise', name: '噪声大', pen: 14 }
    ];
    const state = { rand: false, data: false, guess: null, records: [] };

    /* realOf(pen)：按当前补救算真实分 */
    function realOf(pen) {
      let p = pen;
      if (state.rand) p = p * 0.5;
      return Math.round(clamp(SIM - p + (state.data ? DATA_BONUS : 0), 3, SIM));
    }

    /* 抽一组麻烦：k 随机 1 到 4，部分洗牌从 4 样里挑 k 样 */
    function drawTroubles() {
      const k = 1 + Math.floor(Math.random() * 4);
      const pool = TROUBLES.slice();
      for (let i = 0; i < k; i++) {
        const j = i + Math.floor(Math.random() * (pool.length - i));
        const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      return pool.slice(0, k);
    }

    /* render()：把状态同步成画面与读数 */
    function render() {
      const rec = state.records.length ? state.records[state.records.length - 1] : null;
      const real = rec ? rec.real : null;
      TROUBLES.forEach(function (t) {
        const el = document.getElementById(t.id);
        if (el) el.classList.toggle('on', !!(rec && rec.drawn.indexOf(t) >= 0));
      });
      if (track) {
        const drawn = rec ? rec.drawn : [];
        const W = { 'w-wind': drawn.indexOf(TROUBLES[0]) >= 0, 'w-slip': drawn.indexOf(TROUBLES[1]) >= 0, 'w-light': drawn.indexOf(TROUBLES[2]) >= 0, 'w-noise': drawn.indexOf(TROUBLES[3]) >= 0, 'w-rand': state.rand, 'w-data': state.data };
        Object.keys(W).forEach(function (c) { track.classList.toggle(c, W[c]); });
        track.classList.remove('c-steady', 'c-wobble', 'c-fail');
        if (real !== null) track.classList.add(real >= 80 ? 'c-steady' : (real >= 50 ? 'c-wobble' : 'c-fail'));
      }
      setText(realEl, real === null ? '？' : String(real));
      if (fill) fill.style.width = (real === null ? 0 : real) + '%';
      setText(roundChip, rec ? '本轮：' + rec.drawn.map(function (t) { return t.name; }).join(' · ') : '麻烦：还没抽');
      const n = state.records.length;
      setText(readReal, rec ? rec.real + ' 分' : '还没考');
      setText(readN, n + ' 轮');
      if (n) {
        const avg = Math.round(state.records.reduce(function (s, r) { return s + r.real; }, 0) / n);
        setText(readAvg, avg + ' 分');
        setText(readGap, (SIM - avg) + ' 分');
      } else {
        setText(readAvg, '还没考');
        setText(readGap, '还没考');
      }
      if (!rec) {
        setFeedback(gapMsg, 'info', state.guess ? '<span>猜好了，按「去现实考一次」验证。</span>' : '<span>先猜现实里能得几分，再按「去现实考一次」。</span>');
      } else {
        const gap = SIM - rec.real;
        let html = '';
        if (state.guess === 'high') html += rec.real >= HIGH ? '<span>你猜对了，现实还撑得住。</span>' : '<span>你猜错了，现实掉得比你想的多。</span>';
        else if (state.guess === 'low') html += rec.real >= HIGH ? '<span>你猜错了，现实没那么差。</span>' : '<span>你猜对了，现实真的会掉。</span>';
        if (gap >= WARN_GAP) html += '<span>sim-to-real gap 出现：模拟里满分，现实里翻车。</span>';
        else if (gap > 0) html += '<span>现实比模拟低一点，还能应付。</span>';
        else html += '<span>模拟和现实对上了。</span>';
        setFeedback(gapMsg, gap >= WARN_GAP ? 'warn' : (gap > 0 ? 'info' : 'good'), html);
      }
      const parts = [];
      if (state.rand) parts.push('模拟变乱：训练变慢');
      if (state.data) parts.push('已采真实数据：贵、不能重来');
      setText(hint, parts.length ? parts.join('；') + '。' : '变乱把麻烦减半；真实数据加分但贵。');
      if (randBtn) randBtn.classList.toggle('active', state.rand);
      if (dataBtn) dataBtn.classList.toggle('active', state.data);
      if (guessHigh) guessHigh.classList.toggle('active', state.guess === 'high');
      if (guessLow) guessLow.classList.toggle('active', state.guess === 'low');
    }

    /* 补救回写当前这一轮的分，之后的新轮按新补救算 */
    function recomputeLast() {
      if (state.records.length) {
        const r = state.records[state.records.length - 1];
        r.real = realOf(r.pen);
      }
    }

    on(examBtn, 'click', function () {
      const drawn = drawTroubles();
      const pen = drawn.reduce(function (s, t) { return s + t.pen; }, 0);
      state.records.push({ drawn: drawn, pen: pen, real: realOf(pen) });
      render();
    });
    on(randBtn, 'click', function () { state.rand = !state.rand; recomputeLast(); render(); });
    on(dataBtn, 'click', function () { state.data = !state.data; recomputeLast(); render(); });
    on(guessHigh, 'click', function () { state.guess = 'high'; render(); });
    on(guessLow, 'click', function () { state.guess = 'low'; render(); });
    render();
  }
  initSandbox();
})();