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

  /* ---------- s25 从模拟到现实：三策略考试（演示，无猜题无下注） ---------- */
  /* 每考随机抽 1 到 4 样麻烦，T 为麻烦总和（全偶数，T÷2 恒整数）。
     三策略公式写在效果卡上：不补 95−T；变乱 90−T÷2；采数据 105−T。
     T<30 采数据最高，T>30 变乱最高，不补恒垫底。 */
  function initSandbox() {
    const examBtn = $('#pb-exam');
    if (!examBtn) return;
    const track = $('#pb-track');
    const realEl = $('#pb-real-score'), fill = $('#pb-real-fill');
    const roundChip = $('#pb-round-chip'), msg = $('#pb-msg');
    const BAR = {
      none: { rect: $('#pb-bar-none'), num: $('#pb-num-none'), badge: $('#pb-badge-none') },
      rand: { rect: $('#pb-bar-rand'), num: $('#pb-num-rand'), badge: $('#pb-badge-rand') },
      data: { rect: $('#pb-bar-data'), num: $('#pb-num-data'), badge: $('#pb-badge-data') }
    };
    const SIM = 95, SCALE = 1.3, BASE = 150;
    const TROUBLES = [
      { id: 'pb-t-wind', name: '风很大', pen: 18 },
      { id: 'pb-t-slip', name: '地面打滑', pen: 20 },
      { id: 'pb-t-light', name: '灯光乱', pen: 12 },
      { id: 'pb-t-noise', name: '噪声大', pen: 14 }
    ];
    const state = { rounds: 0, drawn: [], T: null };

    /* scoresOf(T)：三策略真实分，公式都在效果卡上写着 */
    function scoresOf(T) {
      return { none: SIM - T, rand: 90 - T / 2, data: 105 - T };
    }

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

    /* render()：把本轮状态同步成画面、柱子与文字 */
    function render() {
      const rec = state.T === null ? null : { drawn: state.drawn, T: state.T };
      TROUBLES.forEach(function (t) {
        const el = document.getElementById(t.id);
        if (el) el.classList.toggle('on', !!(rec && rec.drawn.indexOf(t) >= 0));
      });
      if (track) {
        const drawn = rec ? rec.drawn : [];
        const W = {
          'w-wind': drawn.indexOf(TROUBLES[0]) >= 0,
          'w-slip': drawn.indexOf(TROUBLES[1]) >= 0,
          'w-light': drawn.indexOf(TROUBLES[2]) >= 0,
          'w-noise': drawn.indexOf(TROUBLES[3]) >= 0
        };
        Object.keys(W).forEach(function (c) { track.classList.toggle(c, W[c]); });
        track.classList.remove('c-steady', 'c-wobble', 'c-fail');
        if (rec) {
          const noFix = SIM - rec.T;
          track.classList.add(noFix >= 80 ? 'c-steady' : (noFix >= 50 ? 'c-wobble' : 'c-fail'));
        }
      }
      const sc = rec ? scoresOf(rec.T) : null;
      ['none', 'rand', 'data'].forEach(function (key) {
        const b = BAR[key];
        if (!b || !b.rect) return;
        if (!sc) {
          b.rect.setAttribute('height', '0');
          b.rect.setAttribute('y', String(BASE));
          if (b.num) b.num.textContent = '？';
          if (b.badge) b.badge.style.display = 'none';
          return;
        }
        const v = sc[key];
        const h = Math.max(0, v * SCALE);
        b.rect.setAttribute('height', String(h));
        b.rect.setAttribute('y', String(BASE - h));
        if (b.num) {
          b.num.textContent = String(v);
          b.num.setAttribute('y', String(BASE - h - 8));
        }
        if (b.badge) b.badge.style.display = 'none';
      });
      if (sc) {
        const keys = ['none', 'rand', 'data'];
        const mx = Math.max(sc.none, sc.rand, sc.data);
        const tied = keys.filter(function (key) { return sc[key] === mx; });
        tied.forEach(function (key) {
          const b = BAR[key];
          if (b && b.badge) {
            b.badge.textContent = tied.length > 1 ? '并列最高' : '最高';
            b.badge.style.display = '';
          }
        });
      }
      setText(realEl, rec ? String(SIM - rec.T) : '？');
      if (fill) fill.style.width = (rec ? Math.max(0, SIM - rec.T) : 0) + '%';
      setText(roundChip, rec ? '本轮麻烦总和 T = ' + rec.T : '麻烦总和 T = ？');
      if (msg) {
        if (!rec) {
          msg.textContent = '按「下一场考试」：抽一轮麻烦，看三策略里谁赢。';
        } else {
          const names = rec.drawn.map(function (t) { return t.name; }).join('、');
          let win;
          if (rec.T < 30) win = '麻烦小，多采真实数据最高';
          else if (rec.T > 30) win = '麻烦大，把模拟变乱最高';
          else win = '麻烦正好 30，变乱和采数据打平';
          msg.textContent = '第 ' + state.rounds + ' 场：抽到' + names + '，T = ' + rec.T +
            '。不补 ' + sc.none + ' 分，变乱 ' + sc.rand + ' 分，采数据 ' + sc.data + ' 分。' + win + '。';
        }
      }
    }

    on(examBtn, 'click', function () {
      state.drawn = drawTroubles();
      state.T = state.drawn.reduce(function (s, t) { return s + t.pen; }, 0);
      state.rounds += 1;
      render();
    });
    render();
  }
  initSandbox();
})();