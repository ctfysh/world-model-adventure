/* ============================================================
   小悟的脑内历险记 · 全部互动逻辑（原生 JS，无外部依赖）
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 小工具 ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const setText = (sel, text) => { const el = typeof sel === 'string' ? $(sel) : sel; if (el) el.textContent = text; };
  const setHTML = (sel, html) => { const el = typeof sel === 'string' ? $(sel) : sel; if (el) el.innerHTML = html; };
  const on = (el, ev, fn, opt) => { if (el) el.addEventListener(ev, fn, opt); };
  const n1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

  function setFeedback(el, kind, html) {
    if (!el) return;
    el.classList.remove('good', 'warn', 'info', 'bad');
    if (kind) el.classList.add(kind);
    if (html !== undefined) el.innerHTML = html;
  }

  /* 滑块 / 开关 / 按钮获得焦点时，别让 runtime 的快捷键抢走按键 */
  document.addEventListener('keydown', function (e) {
    const t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('input[type=range], input[type=checkbox], select, textarea') &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' '].indexOf(e.key) >= 0) {
      e.stopPropagation();
    } else if (t.matches('button, a, [role=tab]') && e.key === ' ') {
      e.stopPropagation();
    }
  }, true);

  /* ============================================================
     01 · 封面二维码放大：点二维码放大，再点任意处或 Esc 退出
     ============================================================ */
  (function initCoverZoom() {
    const card = $('#cover-qr'), zoom = $('#qr-zoom');
    if (!card || !zoom) return;
    on(card.querySelector('svg'), 'click', function () { zoom.hidden = !zoom.hidden; });
    on(zoom, 'click', function () { zoom.hidden = true; });
    on(zoom.querySelector('.qr-zoom-close'), 'click', function () { zoom.hidden = true; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !zoom.hidden) {
        zoom.hidden = true;
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
  })();

  /* data-go 统一跳转（runtime.js 监听 hashchange） */
  document.addEventListener('click', function (e) {
    const btn = e.target.closest ? e.target.closest('[data-go]') : null;
    if (!btn) return;
    e.preventDefault();
    const n = parseInt(btn.getAttribute('data-go'), 10);
    if (n >= 1) location.hash = '#/' + n;
  });

  /* ============================================================
     02 · 岔路口
     ============================================================ */
  (function initFork() {
    const bot = $('#fork-bot');
    if (!bot) return;
    const splash = $('#fork-splash'), cheer = $('#fork-cheer'), msg = $('#fork-msg');
    const thinkRes = $('#fs-think'), blindRes = $('#fs-blind'), verdictEl = $('#fork-verdict');
    const STOP = [
      { fx: '-326px', fy: '-200px', x: 254, y: 296 },
      { fx: '-1px', fy: '-240px', x: 579, y: 266 },
      { fx: '326px', fy: '-200px', x: 906, y: 296 }
    ];
    const CONDS = [
      { label: '无障碍', flat: 0 },
      { label: '水坑', flat: 1 },
      { label: '水坑加石头', flat: 2 }
    ];
    const ICONS = ['#fm-clear', '#fm-puddle', '#fm-rock'];
    const pick = () => { const r = Math.random(); return r < 0.4 ? 0 : (r < 0.8 ? 1 : 2); };
    const draw = (prev) => (Math.random() < 0.7 ? prev : pick());
    let timers = [];
    let actual = [pick(), pick(), pick()];
    let brain = [pick(), pick(), pick()];
    let stat = { thinkTry: 0, thinkSafe: 0, blindTry: 0, blindSafe: 0 };
    let revealed = false, busy = false;
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };

    function renderScene() {
      for (let i = 0; i < 3; i++) {
        const fog = $('#fork-fog-' + i), conds = $('#fork-cond-' + i);
        if (fog) fog.style.opacity = revealed ? '0' : '1';
        if (conds) {
          conds.style.opacity = revealed ? '1' : '0';
          conds.querySelectorAll('.fc-opt').forEach((el, k) => { el.style.display = revealed && k === actual[i] ? '' : 'none'; });
        }
      }
    }

    function renderBrain() {
      for (let i = 0; i < 3; i++) {
        const ico = $('#fb-ico-' + i), lab = $('#fb-lab-' + i);
        if (ico) ico.setAttribute('href', ICONS[brain[i]]);
        if (lab) lab.textContent = CONDS[brain[i]].label;
      }
    }

    function renderScore() {
      if (thinkRes) {
        $('b', thinkRes).textContent = stat.thinkTry ? '安全 ' + stat.thinkSafe + ' / ' + stat.thinkTry : '还没试';
        thinkRes.classList.toggle('hit', stat.thinkTry > 0);
      }
      if (blindRes) {
        $('b', blindRes).textContent = stat.blindTry ? '安全 ' + stat.blindSafe + ' / ' + stat.blindTry : '还没试';
      }
      if (verdictEl) {
        if (!stat.thinkTry && !stat.blindTry) {
          verdictEl.textContent = '判定：比谁的安全到达率高';
        } else {
          const tr = stat.thinkTry ? stat.thinkSafe / stat.thinkTry : 0;
          const br = stat.blindTry ? stat.blindSafe / stat.blindTry : 0;
          verdictEl.textContent = tr > br ? '判定：先看脑内图更稳' : (tr === br ? '判定：打成平手，多试几轮' : '判定：这次闭眼乱走更稳（运气也在起作用）');
        }
      }
    }

    function backToStart() {
      clearTimers();
      bot.classList.remove('fork-shake');
      bot.style.transition = 'none';
      bot.style.transform = 'translate(0px, 0px)';
      bot.getBoundingClientRect();
      bot.style.transition = '';
      splash.style.opacity = '0';
      cheer.style.opacity = '0';
    }

    function walk(strategy) {
      if (busy) return;
      busy = true;
      if (revealed) {
        actual = actual.map(draw);
        revealed = false;
        renderScene();
      }
      backToStart();
      let chosen;
      if (strategy === 'think') {
        const min = Math.min(CONDS[brain[0]].flat, CONDS[brain[1]].flat, CONDS[brain[2]].flat);
        const cands = [0, 1, 2].filter(i => CONDS[brain[i]].flat === min);
        chosen = cands[Math.floor(Math.random() * cands.length)];
        setFeedback(msg, 'info', '小悟先看了看三幅脑内图，挑了 ' + (chosen + 1) + ' 号路走过去……');
      } else {
        chosen = Math.floor(Math.random() * 3);
        setFeedback(msg, 'info', '小悟闭上眼，随手挑了 ' + (chosen + 1) + ' 号路……');
      }
      bot.style.setProperty('--fx', STOP[chosen].fx);
      bot.style.setProperty('--fy', STOP[chosen].fy);
      bot.style.transform = 'translate(' + STOP[chosen].fx + ', ' + STOP[chosen].fy + ')';
      later(function () {
        revealed = true;
        renderScene();
        const guess = brain[chosen];
        brain = actual.slice();
        renderBrain();
        const safe = actual[chosen] === 0;
        const p = STOP[chosen];
        if (strategy === 'think') { stat.thinkTry++; if (safe) stat.thinkSafe++; } else { stat.blindTry++; if (safe) stat.blindSafe++; }
        renderScore();
        if (safe) {
          cheer.style.transform = 'translate(' + p.x + 'px, ' + (p.y - 150) + 'px)';
          cheer.style.opacity = '1';
          setFeedback(msg, 'good', '安全到达！' + (chosen + 1) + ' 号路刚好无障碍。脑内图已更新到最新路况。');
        } else {
          splash.style.transform = 'translate(' + p.x + 'px, ' + (p.y + 8) + 'px)';
          splash.style.opacity = '1';
          bot.classList.add('fork-shake');
          let note = '哎呀！' + (chosen + 1) + ' 号路是' + CONDS[actual[chosen]].label + '。掀雾一看，三条路的路况都亮了。';
          if (guess !== actual[chosen]) note += '脑内图猜错了，正好提醒：模型也会猜错，猜错就更新。';
          setFeedback(msg, 'warn', note);
        }
        busy = false;
      }, 820);
    }

    on($('#fork-think-btn'), 'click', function () { walk('think'); });
    on($('#fork-blind-btn'), 'click', function () { walk('blind'); });
    renderScene();
    renderBrain();
  })();

  /* ============================================================
     04 · 五种定义
     ============================================================ */
  (function initDefs() {
    const tabs = $('#def-tabs');
    if (!tabs) return;

    const DEFS = [
      {
        id: 'renderer', name: '渲染器', cls: '',
        what: '画出下一帧画面', pred: '预测像素',
        ico: '<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="27" rx="7" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="3"/><path d="M19 17l11 6-11 6z" fill="#d95422" stroke="#1d2b3a" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 42h16" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round"/></svg>',
        title: '渲染器', en: 'The Renderer',
        lead: '给它前一帧和按键，它画出下一帧；有的连按键也不要。能一直画出同一个房间，<span class="nw">靠的是</span>每次画得一致，不是背后存了 3D 地图。',
        whatFull: '像素画面、视频帧：看起来像什么',
        examples: 'GameNGen、Genie 3、Sora',
        how: '交出来的是一张张能看的画面，导不出能用的 3D 场景',
        test: '请它给出一整个能走进去、能碰撞的 3D 场景：它只会一张张画出下一帧画面，交不出 3D 结构，那就是渲染器。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="渲染器：给前一帧和按键，画出下一帧像素画面">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#b23e13">给前一帧 + 按键 → 画出下一帧</text>
          <g stroke="#1d2b3a" stroke-width="4">
            <rect x="14" y="70" width="112" height="92" rx="14" fill="#fffaf0"/>
            <rect x="154" y="70" width="112" height="92" rx="14" fill="#fffaf0"/>
            <rect x="294" y="70" width="112" height="92" rx="14" fill="#fbe1d2"/>
          </g>
          <g fill="#8ccfd8" stroke="#1d2b3a" stroke-width="2.5">
            <rect x="28" y="84" width="24" height="20" rx="4"/><rect x="58" y="84" width="24" height="20" rx="4"/><rect x="88" y="84" width="24" height="20" rx="4"/>
            <rect x="168" y="84" width="24" height="20" rx="4"/><rect x="198" y="84" width="24" height="20" rx="4"/><rect x="228" y="84" width="24" height="20" rx="4"/>
            <rect x="308" y="84" width="24" height="20" rx="4"/><rect x="338" y="84" width="24" height="20" rx="4"/><rect x="368" y="84" width="24" height="20" rx="4"/>
          </g>
          <g fill="#f6c744" stroke="#1d2b3a" stroke-width="2.5">
            <rect x="58" y="112" width="24" height="20" rx="4"/><rect x="88" y="112" width="24" height="20" rx="4"/>
            <rect x="198" y="112" width="24" height="20" rx="4"/><rect x="228" y="112" width="24" height="20" rx="4"/>
            <rect x="338" y="112" width="24" height="20" rx="4"/><rect x="368" y="112" width="24" height="20" rx="4"/>
          </g>
          <g fill="#d95422" stroke="#1d2b3a" stroke-width="2.5">
            <circle cx="58" cy="144" r="9"/><circle cx="210" cy="144" r="9"/><circle cx="362" cy="144" r="9"/>
          </g>
          <g fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M132 116 H146 M140 108 L148 116 L140 124"/>
            <path d="M272 116 H286 M280 108 L288 116 L280 124"/>
          </g>
          <text x="70" y="190" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">第 1 帧</text>
          <text x="210" y="190" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">第 2 帧</text>
          <text x="350" y="190" text-anchor="middle" font-size="20" font-weight="800" fill="#b23e13">下一帧</text>
          <rect x="58" y="214" width="304" height="48" rx="16" fill="#fff0bb" stroke="#1d2b3a" stroke-width="3"/>
          <text x="210" y="245" text-anchor="middle" font-size="20" font-weight="900" fill="#1d2b3a">它交出的，是一张张能看的画面</text>
        </svg>`
      },
      {
        id: 'simulator', name: '模拟器', cls: '',
        what: '交出一个 3D 世界', pred: '预测几何与物理',
        ico: '<svg viewBox="0 0 48 48"><path d="M24 5 L41 14 V33 L24 43 L7 33 V14Z" fill="#d9eef1" stroke="#1d2b3a" stroke-width="3" stroke-linejoin="round"/><path d="M7 14 L24 23 L41 14 M24 23 V43" fill="none" stroke="#1d2b3a" stroke-width="3" stroke-linejoin="round"/><path d="M24 23 L41 14 V33 L24 43Z" fill="#fff0bb" opacity=".85"/></svg>',
        title: '模拟器', en: 'The Simulator',
        lead: '它交出的是一整个 3D 结构：有表面，还给场景里的物体套了一层看不见的“碰撞壳”（程序靠它判断谁撞到谁）。别的程序能打开它，在里面走、撞、摆东西。',
        whatFull: '3D 几何、表面、碰撞：世界怎么摆、怎么撞',
        examples: 'Marble、NVIDIA Omniverse',
        how: '看它能不能把场景导出成 3D 结构，交给另一个程序用',
        test: '请它交出一个别的程序能打开、还能撞上去的场景。要是只能给视频、导不出 <span class="nw">3D 结构</span>，那还是渲染器。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="模拟器：交出一个带碰撞壳的3D房间">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#145e70">交出一个能走进去的 3D 结构</text>
          <path d="M44 96 L210 48 L376 96 L210 148Z" fill="#fff0bb" stroke="#1d2b3a" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M44 96 V222 L210 270 V148Z" fill="#d9eef1" stroke="#1d2b3a" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M376 96 V222 L210 270 V148Z" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M86 210 V142 L132 128 V196Z" fill="#d95422" stroke="#1d2b3a" stroke-width="3.5" stroke-linejoin="round"/>
          <g stroke="#1d2b3a" stroke-width="3" stroke-linecap="round" opacity=".65">
            <path d="M210 148 V270 M44 96 L210 148 L376 96"/>
          </g>
          <g fill="#1d2b3a"><circle cx="210" cy="148" r="5"/><circle cx="210" cy="270" r="5"/><circle cx="44" cy="96" r="5"/><circle cx="376" cy="96" r="5"/></g>
          <g transform="translate(292 188)">
            <rect x="-54" y="-34" width="108" height="60" rx="14" fill="#fffaf0" stroke="#1d2b3a" stroke-width="3.5"/>
            <text x="0" y="-6" text-anchor="middle" font-size="20" font-weight="900" fill="#1d2b3a">碰撞壳</text>
            <text x="0" y="16" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">网格 · 材质</text>
          </g>
          <rect x="36" y="258" width="348" height="34" rx="17" fill="#dcefdc" stroke="#2f6845" stroke-width="3"/>
          <text x="210" y="281" text-anchor="middle" font-size="20" font-weight="900" fill="#1f5533">导出 3D 场景 → 别的程序能打开</text>
        </svg>`
      },
      {
        id: 'dynamics', name: '动力学模型', cls: '',
        what: '只记对下一步有用的数字', pred: '预测紧凑状态',
        ico: '<svg viewBox="0 0 48 48"><circle cx="11" cy="24" r="8" fill="#d9eef1" stroke="#1d2b3a" stroke-width="3"/><circle cx="37" cy="24" r="8" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="3"/><path d="M20 24 H28 M24 19 L29 24 L24 29" fill="none" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 8 V14" stroke="#d95422" stroke-width="3.5" stroke-linecap="round"/></svg>',
        title: '动力学模型', en: 'The Dynamics Model',
        lead: '把世界压成一串紧凑的数字：现在的状态加上动作，下一步是什么状态。常常还顺手<span class="nw">预测奖励</span>（这一步做得好不好），交给规划器和策略用。',
        whatFull: '紧凑状态（一串数字，常带奖励）',
        examples: 'Dreamer、PlaNet、World Models (2018)',
        how: '看它给不给画面：不画图，只在一串数字里往前推、比较动作',
        test: '看它能不能只靠一串数字和动作往前推，还能给几个候选计划打分。没人要求它画出<span class="nw">一帧画面</span>。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="动力学模型：状态加动作得到下一状态">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#b23e13">不画图，只在数字状态里往前推</text>
          <rect x="16" y="94" width="118" height="76" rx="22" fill="#d9eef1" stroke="#1d2b3a" stroke-width="4.5"/>
          <text x="75" y="128" text-anchor="middle" font-size="25" font-weight="900" fill="#145e70">状态 s<tspan font-size="20" dy="6">t</tspan></text>
          <text x="75" y="154" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">(0.3, 1.2, -0.4…)</text>
          <rect x="286" y="94" width="118" height="76" rx="22" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="4.5"/>
          <text x="345" y="128" text-anchor="middle" font-size="25" font-weight="900" fill="#b23e13">状态 s<tspan font-size="20" dy="6">t+1</tspan></text>
          <text x="345" y="154" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">(0.5, 1.1, -0.2…)</text>
          <path d="M140 132 H276 M260 116 L278 132 L260 148" fill="none" stroke="#1d2b3a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="160" y="60" width="100" height="44" rx="22" fill="#f6c744" stroke="#1d2b3a" stroke-width="3.5"/>
          <text x="210" y="89" text-anchor="middle" font-size="21" font-weight="900" fill="#1d2b3a">动作 a<tspan font-size="20" dy="5">t</tspan></text>
          <path d="M210 104 V120" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round"/>
          <g transform="translate(24 198)">
            <rect x="0" y="0" width="372" height="78" rx="20" fill="#fffaf0" stroke="#1d2b3a" stroke-width="3.5"/>
            <text x="18" y="29" font-size="20" font-weight="900" fill="#1d2b3a">s′ = f(s, a)</text>
            <text x="18" y="56" font-size="20" font-weight="800" fill="#485767">输入小、输出小：能快速试很多步</text>
            <g fill="#1f7c91"><rect x="294" y="34" width="12" height="26" rx="4"/><rect x="312" y="42" width="12" height="18" rx="4"/><rect x="330" y="26" width="12" height="34" rx="4"/><rect x="348" y="38" width="12" height="22" rx="4"/></g>
          </g>
        </svg>`
      },
      {
        id: 'representation', name: '表征', cls: '',
        what: '只猜“描述”，不画画面', pred: '预测嵌入向量',
        ico: '<svg viewBox="0 0 48 48"><rect x="5" y="7" width="17" height="17" rx="4" fill="#d9eef1" stroke="#1d2b3a" stroke-width="3"/><rect x="26" y="7" width="17" height="17" rx="4" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="3" stroke-dasharray="4 3"/><rect x="5" y="28" width="17" height="14" rx="4" fill="#fff0bb" stroke="#1d2b3a" stroke-width="3"/><path d="M26 35h6M35 35h7M31 30v10" stroke="#d95422" stroke-width="3.2" stroke-linecap="round"/></svg>',
        title: '表征模型', en: 'The Representation',
        lead: '它不重建像素，只让一个“描述”去猜另一个“描述”。光看误差多小还不够，要拿<span class="nw">小探针</span>去读一读，看这段描述里有没有记住位置、动作和物体。',
        whatFull: '嵌入向量（一串数字描述），不是像素',
        examples: 'I-JEPA、V-JEPA 2、AD-L-JEPA',
        how: '交出来的是一段向量，不是画面；后面接探针或规划器，不用再把向量变回画面',
        test: '拿小探针读一读：它的嵌入里有没有记住位置、动作和物体？别只看误差多小。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="表征模型：把画面编码成嵌入向量并预测另一段嵌入">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#4b3b8c">不猜像素，改猜“描述”</text>
          <g stroke="#1d2b3a" stroke-width="3">
            <rect x="22" y="76" width="76" height="76" rx="10" fill="#d9eef1"/><rect x="106" y="76" width="76" height="76" rx="10" fill="#fbe1d2" stroke-dasharray="7 5"/>
          </g>
          <text x="60" y="122" text-anchor="middle" font-size="20" font-weight="900" fill="#145e70">可见块</text>
          <text x="144" y="122" text-anchor="middle" font-size="20" font-weight="900" fill="#b23e13">遮住块</text>
          <path d="M190 114 H226 M216 104 L228 114 L216 124" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <g transform="translate(236 76)">
            <rect x="0" y="0" width="164" height="76" rx="16" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="4"/>
            <text x="82" y="24" text-anchor="middle" font-size="20" font-weight="900" fill="#4b3b8c">嵌入向量（描述）</text>
            <g fill="#6c59ae"><rect x="18" y="40" width="14" height="22" rx="4"/><rect x="40" y="48" width="14" height="14" rx="4"/><rect x="62" y="34" width="14" height="28" rx="4"/><rect x="84" y="44" width="14" height="18" rx="4"/><rect x="106" y="38" width="14" height="24" rx="4"/><rect x="128" y="50" width="14" height="12" rx="4"/></g>
          </g>
          <path d="M318 160 V192 M310 182 L318 194 L326 182" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="200" y="198" width="200" height="66" rx="18" fill="#fff0bb" stroke="#1d2b3a" stroke-width="4"/>
          <text x="300" y="225" text-anchor="middle" font-size="20" font-weight="900" fill="#1d2b3a">用可见块的嵌入</text>
          <text x="300" y="250" text-anchor="middle" font-size="20" font-weight="900" fill="#b23e13">猜被遮住块的嵌入</text>
          <path d="M180 230 H194 M186 222 L196 230 L186 238" fill="none" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <g transform="translate(26 196)">
            <circle cx="26" cy="26" r="24" fill="#dcefdc" stroke="#2f6845" stroke-width="4"/>
            <path d="M44 44 L66 66" stroke="#2f6845" stroke-width="7" stroke-linecap="round"/>
            <text x="26" y="33" text-anchor="middle" font-size="20" font-weight="900" fill="#1f5533">探针</text>
          </g>
          <text x="98" y="282" font-size="20" font-weight="800" fill="#485767">误差为 0 还不够，要探针读出信息</text>
        </svg>`
      },
      {
        id: 'implicit', name: '隐式模型', cls: 'implicit',
        what: '网络内部的新发现', pred: '发现：内部表征',
        ico: '<svg viewBox="0 0 48 48"><rect x="5" y="7" width="38" height="34" rx="8" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="3" stroke-dasharray="5 4"/><circle cx="16" cy="19" r="4" fill="#1d2b3a"/><circle cx="32" cy="19" r="4" fill="#fffaf0" stroke="#1d2b3a" stroke-width="2"/><circle cx="24" cy="29" r="4" fill="#1d2b3a"/><circle cx="16" cy="35" r="4" fill="#fffaf0" stroke="#1d2b3a" stroke-width="2"/><circle cx="32" cy="35" r="4" fill="#1d2b3a"/></svg>',
        title: '隐式模型', en: 'The Implicit Model',
        lead: '它不是一个能跑的系统，而是一种发现：一个只被训练猜合法落子的网络，里面可能<span class="nw">自己</span>长出了一张棋盘。想知道有没有，得拿探针去问。',
        whatFull: '对训练后网络的发现（没有现成输出可运行）',
        examples: 'Othello-GPT（2022）',
        how: '没有现成输出可测；要拿探针读内部，还要和没训练过的随机网络对照',
        test: '拿一个形状一样、没训练过的随机网络做对照，用同样的探针去读；两边结果不一样，才算证据。再改一改读出的棋盘，看它下一步变不变。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="隐式模型：探针从语言模型内部读出棋盘">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#4b3b8c">用探针问问网络：“你里面藏着什么？”</text>
          <g stroke="#1d2b3a" stroke-width="3.5">
            <rect x="18" y="100" width="128" height="104" rx="20" fill="#fff0bb"/>
            <rect x="184" y="100" width="100" height="104" rx="20" fill="#d9eef1"/>
          </g>
          <text x="82" y="134" text-anchor="middle" font-size="20" font-weight="900" fill="#1d2b3a">Othello-GPT</text>
          <text x="82" y="160" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">只猜合法落子</text>
          <text x="82" y="184" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">从没见过棋盘</text>
          <g stroke="#1d2b3a" stroke-width="2.5">
            <rect x="32" y="194" width="100" height="0" fill="none"/>
          </g>
          <g stroke="#1d2b3a" stroke-width="3">
            <circle cx="212" cy="126" r="11" fill="#fffaf0"/><circle cx="246" cy="126" r="11" fill="#fffaf0"/><circle cx="212" cy="164" r="11" fill="#fffaf0"/><circle cx="246" cy="164" r="11" fill="#fffaf0"/>
          </g>
          <path d="M150 152 H180 M170 142 L182 152 L170 162" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M288 152 H326 M314 142 L328 152 L314 162" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <g transform="translate(332 94)">
            <rect x="0" y="0" width="74" height="74" rx="10" fill="#dcefdc" stroke="#2f6845" stroke-width="4"/>
            <g fill="#1d2b3a"><circle cx="19" cy="19" r="7"/><circle cx="55" cy="19" r="7"/><circle cx="37" cy="37" r="7"/><circle cx="19" cy="55" r="7"/><circle cx="55" cy="55" r="7"/></g>
            <g fill="#fffaf0" stroke="#1d2b3a" stroke-width="2.5"><circle cx="37" cy="19" r="6"/><circle cx="19" cy="37" r="6"/><circle cx="55" cy="37" r="6"/><circle cx="37" cy="55" r="6"/></g>
          </g>
          <text x="369" y="190" text-anchor="middle" font-size="20" font-weight="900" fill="#1f5533">内部棋盘</text>
          <rect x="22" y="230" width="376" height="52" rx="17" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="3.5"/>
          <text x="210" y="262" text-anchor="middle" font-size="20" font-weight="900" fill="#4b3b8c">对照没训练过的随机网络：有差别才算证据</text>
        </svg>`
      }
    ];

    tabs.innerHTML = DEFS.map((d, i) => `
      <button class="def-tab ${d.cls}" data-def="${i}" type="button" role="tab" aria-selected="false">
        <div class="dt-top"><span class="dt-ico">${d.ico}</span><span class="dt-name">${d.name}</span></div>
        <div class="dt-what">${d.what}</div>
        <span class="dt-pred">${d.pred}</span>
      </button>`).join('');

    function showDef(i) {
      const d = DEFS[i];
      $$('.def-tab', tabs).forEach((b, j) => {
        b.classList.toggle('on', j === i);
        b.setAttribute('aria-selected', j === i ? 'true' : 'false');
      });
      const vis = $('#def-visual'), copy = $('#def-copy'), detail = $('#def-detail');
      if (vis) vis.innerHTML = d.visual;
      if (copy) copy.innerHTML = `
        <div class="dc-title"><h3>${d.title}</h3><span>${d.en}</span></div>
        <p class="dc-lead">${d.lead}</p>
        <div class="dc-meta">
          <div><span class="k">它预测什么</span><span class="v">${d.whatFull}</span></div>
          <div><span class="k">代表系统</span><span class="v">${d.examples}</span></div>
          <div><span class="k">怎么分辨</span><span class="v">${d.how}</span></div>
        </div>
        <div class="dc-test"><b>动手试一试</b>${d.test}</div>`;
      if (detail) {
        detail.style.animation = 'none';
        void detail.offsetWidth;
        detail.style.animation = '';
      }
    }

    tabs.addEventListener('click', function (e) {
      const b = e.target.closest('.def-tab');
      if (b) showDef(parseInt(b.getAttribute('data-def'), 10));
    });
    showDef(0);
  })();

  /* ============================================================
     05 · 一条公式，六十年
     ============================================================ */
  (function initTimeline() {
    const line = $('#tl-line');
    if (!line) return;
    const TL = [
      { year: '1960', tag: '自动控制', kinds: ['ancestor'], rel: '是「动力学模型」的老祖宗：只记位置、速度，靠公式推算，不是学出来的。', title: '卡尔曼滤波：把“猜”和“看”合在一起', text: '雷达量得不准，按物理公式推算也会偏。卡尔曼的办法是：让“算出来的”和“量到的”互相纠正，算出飞机在哪、飞多快。它后来帮阿波罗飞船登了月，今天手机导航里还有它。', icon: '<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="22" fill="#fff" stroke="#1d2b3a" stroke-width="4"/><circle cx="32" cy="32" r="11" stroke="#1d2b3a" stroke-width="3" opacity=".4"/><path d="M32 32 46 18" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round"/><circle cx="45" cy="19" r="4.5" fill="#f2a03d" stroke="#1d2b3a" stroke-width="2.5"/><path d="M16 44c3-4 6-4 9 0s6 4 9 0" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>' },
      { year: '1990', tag: '边做边练', kinds: ['dynamics'], rel: '模型里只记数字状态，靠它推演“这样做会到哪”。', title: 'Dyna：真实世界走一步，在模型里多练几遍', text: '萨顿（Sutton）提出 Dyna：在真实世界里做一次，再在学到的模型里“脑补”多练几遍。真练一次、假练十次——这个循环后来成了 Dreamer 的骨架。', icon: '<svg viewBox="0 0 64 64" fill="none"><path d="M48 32a16 16 0 1 1-6-12.5" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round"/><path d="M42 12l1 9-9 1" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><text x="24" y="38" font-size="20" font-weight="900" fill="#1d2b3a">Zz</text></svg>' },
      { year: '2018', tag: '压缩画面', kinds: ['dynamics'], rel: '压进那个“小世界”里的，就是一串紧凑的数字状态。', title: 'World Models 与 PlaNet：把画面压成一串数字再推演', text: 'Ha 与 Schmidhuber 的 World Models，先用一个“压缩器”把游戏画面压成一串短数字，再在这个“小世界”里练怎么玩；Hafner 的 PlaNet 直接在这串数字里推演下一步。世界模型从此能自己从画面里学。', icon: '<svg viewBox="0 0 64 64" fill="none"><rect x="6" y="18" width="24" height="28" rx="5" fill="#fff" stroke="#1d2b3a" stroke-width="4"/><circle cx="14" cy="27" r="3.5" fill="#f2a03d"/><path d="M10 42l7-8 5 5 5-5 7 8" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 32h12m0 0-5-5m5 5-5 5" stroke="#1d2b3a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="22" r="3.5" fill="#1d2b3a"/><circle cx="56" cy="32" r="3.5" fill="#1d2b3a"/><circle cx="52" cy="42" r="3.5" fill="#1d2b3a"/></svg>' },
      { year: '2019', tag: '想象中学习', kinds: ['dynamics'], rel: '整段整段的梦，都做在这串数字状态里。', title: 'Dreamer：在梦里练本领，醒来直接用', text: 'Dreamer 更进一步：不只在模型里试几步，而是整段整段地“做梦”练习，把“怎么做更好”练熟，再带回现实里用。后来的 DreamerV2、DreamerV3 越做越强，2025 年登上了《自然》杂志。', icon: '<svg viewBox="0 0 64 64" fill="none"><path d="M16 44 Q8 44 8 36 Q8 28 16 28 Q18 18 28 18 Q36 18 39 24 Q48 22 50 30 Q56 32 56 38 Q56 44 48 44 Z" fill="#fff" stroke="#1d2b3a" stroke-width="4" stroke-linejoin="round"/><path d="M30 30l2.5 5 5.5.8-4 4 .9 5.7-4.9-2.7-4.9 2.7.9-5.7-4-4 5.5-.8z" fill="#ffe08a" stroke="#1d2b3a" stroke-width="2"/><text x="44" y="14" font-size="20" font-weight="900" fill="#1d2b3a">Zz</text></svg>' },
      { year: '2022', tag: '打开看内部', kinds: ['implicit', 'representation'], rel: 'Othello-GPT 网络里自己长出棋盘；JEPA 只猜描述，不画像素。', title: 'Othello-GPT 与 JEPA：模型肚子里藏着什么？', text: 'Othello-GPT 只学过“猜下一手黑白棋”，研究者往它“脑子”里一探，却读出了一整张棋盘；同年，LeCun 提出 JEPA：别一格格猜像素，改在“一串数字”里猜下一步。两条路都在问：模型心里到底有没有一个小世界？', icon: '<svg viewBox="0 0 64 64" fill="none"><rect x="8" y="20" width="42" height="32" rx="6" fill="#fff" stroke="#1d2b3a" stroke-width="4"/><path d="M22 20v32M36 20v32M8 36h42" stroke="#1d2b3a" stroke-width="2.5" opacity=".45"/><circle cx="29" cy="28" r="5.5" fill="#1d2b3a"/><circle cx="15" cy="44" r="5.5" fill="#fff" stroke="#1d2b3a" stroke-width="3"/><circle cx="47" cy="14" r="8" fill="#eaf6fb" stroke="#1d2b3a" stroke-width="4"/><path d="M53 20l6 6" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round"/></svg>' },
      { year: '2024', tag: '能玩的视频', kinds: ['renderer'], rel: '交出来的是能看的画面，还能跟着按键一帧帧变。', title: 'Genie 与 GameNGen：能走进去玩的视频', text: 'Genie 只看 2D 游戏录像，就自己琢磨出 8 种按键操作，还能跟着你的按键一帧一帧往下画；GameNGen 则一帧帧“画”出《毁灭战士》（DOOM），每秒约 20 帧，真的能玩。视频开始变成能走进去的环境。', icon: '<svg viewBox="0 0 64 64" fill="none"><rect x="6" y="10" width="36" height="26" rx="5" fill="#fff" stroke="#1d2b3a" stroke-width="4"/><path d="M20 18l11 5.5L20 29z" fill="#f2a03d" stroke="#1d2b3a" stroke-width="3" stroke-linejoin="round"/><path d="M14 44h36a8 8 0 0 1 0 14H14a8 8 0 0 1 0-14z" fill="#fff" stroke="#1d2b3a" stroke-width="3.5"/><path d="M22 48v6M19 51h6" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="49" r="2.5" fill="#1d2b3a"/><circle cx="46" cy="53" r="2.5" fill="#1d2b3a"/></svg>' },
      { year: '2025-26', tag: '词典时代', kinds: ['representation', 'simulator'], rel: 'V-JEPA 2 只猜描述；Marble 交出一个能走进去的 3D 场景。', title: 'V-JEPA 2、Marble 与各家“词典”', text: 'V-JEPA 2 先看了 100 多万小时视频“打底”，再学机器人怎么动；World Labs 的 Marble 造出能走进去逛的 3D 场景；到 2026 年，各家纷纷发布自己的“术语词典”。同一个词，还得先问清说的是哪一种机器。', icon: '<svg viewBox="0 0 64 64" fill="none"><path d="M30 16c-6-4-13-4-19-2v32c6-2 13-2 19 2 6-4 13-4 19-2V14c-6-2-13-2-19 2z" fill="#fff" stroke="#1d2b3a" stroke-width="4" stroke-linejoin="round"/><path d="M30 16v32" stroke="#1d2b3a" stroke-width="3"/><circle cx="46" cy="20" r="9" fill="#7fb6c4" stroke="#1d2b3a" stroke-width="3.5"/><path d="M37 20h18M46 11c-4 5-4 13 0 18" stroke="#1d2b3a" stroke-width="2" opacity=".7"/></svg>' }
    ];
    const KIND = { renderer: '渲染器', simulator: '模拟器', dynamics: '动力学模型', representation: '表征', implicit: '隐式模型', ancestor: '前身' };
    const nodes = $$('.tl-node', line);
    function show(i) {
      const d = TL[i];
      nodes.forEach((b, j) => b.classList.toggle('on', j === i));
      setText('#tl-year', d.year);
      const yrEl = $('#tl-year');
      if (yrEl) yrEl.classList.toggle('yr-long', d.year.length > 5);
      setText('#tl-tag', d.tag);
      setText('#tl-title', d.title);
      setHTML('#tl-text', d.text);
      const relEl = $('#tl-rel');
      if (relEl && d.kinds) {
        const isAnc = d.kinds.indexOf('ancestor') >= 0;
        const chips = d.kinds.map(function (k) { return '<span class="k-chip ' + k + '">' + KIND[k] + '</span>'; }).join('');
        const lab = isAnc ? '不在第 4 页五种里' : '对应第 4 页';
        relEl.innerHTML = '<span class="k-lab">' + lab + '</span>' + chips + '<span class="k-txt">' + d.rel + '</span>';
      }
      if (d.icon) setHTML('#tl-ico', d.icon);
      const det = $('#tl-detail');
      if (det) { det.style.animation = 'none'; void det.offsetWidth; det.style.animation = ''; }
    }
    line.addEventListener('click', function (e) {
      const b = e.target.closest('.tl-node');
      if (b) show(parseInt(b.getAttribute('data-tl'), 10));
    });
    show(0);
  })();

  /* ============================================================
     06 · 路口随机路况实验
     ============================================================ */
  (function initGap() {
    const svg = $('#road-svg');
    if (!svg) return;
    const car = $('#gap-car'), ghost = $('#gap-ghost');
    const verdict = $('#gap-verdict'), hint = $('#gap-hint');
    const runBtn = $('#gap-run'), newBtn = $('#gap-new'), clearBtn = $('#gap-clear');
    const guessBtns = $$('[data-gap-guess]');
    const PX_PER_M = 5;          // 1 米画成 5 像素
    const CROSS_X = 556;         // 斑马线中心
    const CAR_W = 114;
    const WALK_SEC = 5;          // 小悟过马路约 5 秒
    const rec = { tried: 0, correct: 0, safe: 0, wait: 0 };
    let d = 40, v = 35, guess = null, ran = false;

    function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

    function renderScene() {
      const carX = CROSS_X - d * PX_PER_M - CAR_W;
      const ghostX = carX + (v / 3.6) * PX_PER_M * WALK_SEC;
      const front = carX + CAR_W;
      car.setAttribute('transform', 'translate(' + carX.toFixed(1) + ' 0)');
      ghost.setAttribute('transform', 'translate(' + ghostX.toFixed(1) + ' 0)');
      const dimLine = $('#gap-dim-line');
      if (dimLine) dimLine.setAttribute('d', 'M' + front.toFixed(1) + ' 70 H' + CROSS_X);
      const dimTicks = $('#gap-dim-ticks');
      if (dimTicks) dimTicks.setAttribute('d', 'M' + front.toFixed(1) + ' 60 V80 M' + CROSS_X + ' 60 V80');
      const dimText = $('#gap-dim-text');
      if (dimText) {
        dimText.setAttribute('x', ((front + CROSS_X) / 2).toFixed(1));
        dimText.textContent = '车距 ' + d + ' 米';
      }
      setText('#gap-cond-text', '车距 ' + d + ' 米 · 车速 ' + v + ' km/h');
      svg.dataset.d = String(d);
      svg.dataset.v = String(v);
    }

    function renderRecord() {
      const el = $('#gap-record');
      if (!el) return;
      el.textContent = '记录：已试 ' + rec.tried + ' 次 · 猜对 ' + rec.correct + ' 次 · 可走 ' + rec.safe + ' 次 · 该等 ' + rec.wait + ' 次';
      el.dataset.tried = String(rec.tried);
      el.dataset.correct = String(rec.correct);
      el.dataset.safe = String(rec.safe);
      el.dataset.wait = String(rec.wait);
    }

    function syncHint() {
      const on = !!(hint && hint.checked);
      svg.classList.toggle('hint-on', on);
      if (on) {
        ghost.classList.remove('run');
        void ghost.getBoundingClientRect();
        ghost.classList.add('run');
      } else {
        ghost.classList.remove('run');
      }
    }

    function setGuess(g) {
      if (ran) return;
      guess = g;
      guessBtns.forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-gap-guess') === g);
      });
      setFeedback(verdict, 'info', '你猜「' + (g === 'walk' ? '走得过去' : '等一等') + '」。点「在脑子里推一遍」看结果。');
    }

    function newRound() {
      d = randInt(15, 80);
      v = randInt(15, 60);
      guess = null;
      ran = false;
      guessBtns.forEach(function (b) {
        b.classList.remove('on');
        b.disabled = false;
      });
      if (runBtn) runBtn.disabled = false;
      if (hint) hint.checked = false;
      syncHint();
      setText('#gap-t', '? 秒');
      setText('#gap-margin', '? 秒');
      if (verdict) {
        verdict.classList.remove('good', 'warn', 'info', 'bad');
        delete verdict.dataset.safe;
        delete verdict.dataset.correct;
      }
      setFeedback(verdict, 'info', '判定标准：余量 = 车到时间 − 5.0 秒；至少 +1.0 秒才走，不到 1.0 秒就等。');
      renderScene();
    }

    function run() {
      if (ran) return;
      if (!guess) {
        setFeedback(verdict, 'warn', '先选一个猜测，再点「在脑子里推一遍」。');
        return;
      }
      const t = 3.6 * d / v;
      const margin = t - WALK_SEC;
      const safe = t >= 6 - 1e-9;
      const guessedWalk = guess === 'walk';
      const correct = guessedWalk === safe;
      rec.tried++;
      if (correct) rec.correct++;
      if (safe) rec.safe++; else rec.wait++;
      ran = true;
      guessBtns.forEach(function (b) { b.disabled = true; });
      if (runBtn) runBtn.disabled = true;
      setText('#gap-t', t.toFixed(1) + ' 秒');
      setText('#gap-margin', (margin >= 0 ? '+' : '') + margin.toFixed(1) + ' 秒');
      const guessName = guessedWalk ? '走得过去' : '等一等';
      const guessRes = '你猜「' + guessName + '」，' + (correct ? '猜对了。' : '猜错了。');
      let html;
      if (safe) {
        html = '判定：<b>可以走</b>。车大约 <b>' + t.toFixed(1) + '</b> 秒才到，余量 <b>+' + margin.toFixed(1) + '</b> 秒，达到 +1.0 秒安全线。' + guessRes;
      } else if (margin >= 0) {
        html = '判定：<b>等一等</b>。车大约 <b>' + t.toFixed(1) + '</b> 秒就到，余量只有 <b>+' + margin.toFixed(1) + '</b> 秒，不到 +1.0 秒安全线。' + guessRes;
      } else {
        html = '判定：<b>等一等</b>。车大约 <b>' + t.toFixed(1) + '</b> 秒就到，比小悟过完马路还快 <b>' + (-margin).toFixed(1) + '</b> 秒。' + guessRes;
      }
      setFeedback(verdict, safe ? 'good' : 'warn', '<span>' + html + '</span>');
      verdict.dataset.safe = safe ? '1' : '0';
      verdict.dataset.correct = correct ? '1' : '0';
      renderRecord();
    }

    guessBtns.forEach(function (b) {
      on(b, 'click', function () { setGuess(b.getAttribute('data-gap-guess')); });
    });
    on(runBtn, 'click', run);
    on(newBtn, 'click', function () { newRound(); });
    on(clearBtn, 'click', function () {
      rec.tried = rec.correct = rec.safe = rec.wait = 0;
      renderRecord();
      newRound();
    });
    on(hint, 'change', syncHint);
    newRound();
    renderRecord();
  })();

  /* ============================================================
     07 · 闭眼院子
     ============================================================ */
  (function initYard() {
    const svg = $('#yard-svg');
    if (!svg) return;
    const lanesG = $('#yard-lanes'), marksG = $('#yard-marks');
    const bot = $('#yard-bot'), splash = $('#yard-splash'), cheer = $('#yard-cheer');
    const msg = $('#yard-msg'), record = $('#yard-record');
    const cardsWrap = $('#yb-cards');
    const yvMain = { 1: $('#yv-1-main'), 2: $('#yv-2-main') };
    const yvWhy = { 1: $('#yv-1-why'), 2: $('#yv-2-why') };
    const yvChip = { 1: $('#yv-1'), 2: $('#yv-2') };
    const yvTake = $('#yv-take');
    const modeBtns = { 1: $('#yard-mode1'), 2: $('#yard-mode2') };
    const runBtn = $('#yard-run'), newBtn = $('#yard-new'), clearBtn = $('#yard-clear');

    const LANE_Y = [82, 150, 218];
    const SEG_CX = [295, 625];
    const SEG_RANGE = [[134, 456], [464, 786]];
    const BOT_DY = LANE_Y.map(function (y) { return y - 166; });
    const WALK_X = 672;
    const INIT_MSG = '真实院子和脑内地图都亮出来了。先选一种走法、按「让机器人走」：同一条院子会把两种走法一起结算，对照条看输赢。';

    let actual, brain;
    let mode = 0, chosen = -1, walked = false, busy = false;
    let stat = { t1: 0, d1: 0, t2: 0, d2: 0 };
    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };

    const segDraw = () => (Math.random() < 0.3 ? 1 : 0);

    function newRound() {
      clearTimers();
      actual = [0, 1, 2].map(() => [segDraw(), segDraw()]);
      brain = actual.map(seg => seg.map(v => (v === 1 && Math.random() < 0.5) ? 0 : v));
      mode = 0; chosen = -1; walked = false; busy = false;
      [1, 2].forEach(function (m) { modeBtns[m].classList.remove('active'); modeBtns[m].disabled = false; });
      runBtn.disabled = true;
      bot.style.transition = 'none';
      bot.style.transform = 'translate(0px, 0px)';
      bot.getBoundingClientRect();
      bot.style.transition = '';
      splash.style.opacity = '0';
      cheer.style.opacity = '0';
      renderLanes();
      renderBrain();
      renderMarks();
      renderRecord();
      renderVsReset();
      setFeedback(msg, 'info', INIT_MSG);
    }

    function renderLanes() {
      let out = '';
      for (let i = 0; i < 3; i++) {
        const y = LANE_Y[i];
        out += '<rect x="130" y="' + (y - 27) + '" width="660" height="54" rx="27" fill="#f7f0dc" stroke="#1d2b3a" stroke-width="3.5"/>';
        out += '<line x1="460" y1="' + (y - 24) + '" x2="460" y2="' + (y + 24) + '" stroke="#cbb98d" stroke-width="3" stroke-dasharray="6 7"/>';
        for (let s = 0; s < 2; s++) {
          const cx = SEG_CX[s];
          if (actual[i][s] === 1) {
            out += '<ellipse cx="' + cx + '" cy="' + y + '" rx="64" ry="15" fill="#8ec5e0" stroke="#1f7c91" stroke-width="3.5"/>' +
              '<ellipse cx="' + (cx - 16) + '" cy="' + (y - 4) + '" rx="18" ry="4.5" fill="#cfe8f4" opacity=".9"/>';
          } else {
            out += '<g stroke="#9cc79d" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".95">' +
              '<path d="M' + (cx - 9) + ' ' + (y + 7) + ' q2 -10 6 -12 M' + cx + ' ' + (y + 7) + ' q0 -9 5 -11 M' + (cx + 9) + ' ' + (y + 7) + ' q-1 -9 4 -11"/></g>';
          }
        }
        out += '<circle cx="96" cy="' + y + '" r="17" fill="#fff0bb" stroke="#1d2b3a" stroke-width="3"/>' +
          '<text x="96" y="' + (y + 6) + '" text-anchor="middle" font-size="20" font-weight="900" fill="#1d2b3a">' + (i + 1) + '</text>';
      }
      lanesG.innerHTML = out;
    }

    function renderBrain() {
      let out = '';
      for (let i = 0; i < 3; i++) {
        out += '<div class="yb-card"><span class="fb-no">' + (i + 1) + '</span>';
        for (let s = 0; s < 2; s++) {
          const v = brain[i][s];
          out += '<div class="yb-seg" id="yb-seg-' + i + '-' + s + '">' +
            '<svg viewBox="0 0 48 48" aria-hidden="true"><use href="' + (v === 1 ? '#fm-puddle' : '#fm-clear') + '"/></svg>' +
            '<div><b>' + (v === 1 ? '水坑' : '无障碍') + '</b><span>' + (s === 0 ? '第一段' : '第二段') + '</span></div></div>';
        }
        out += '</div>';
      }
      cardsWrap.innerHTML = out;
    }

    function renderMarks() {
      let out = '';
      if (walked) {
        for (let i = 0; i < 3; i++) {
          for (let s = 0; s < 2; s++) {
            if (brain[i][s] !== actual[i][s]) {
              const r = SEG_RANGE[s], y = LANE_Y[i];
              out += '<rect x="' + r[0] + '" y="' + (y - 24) + '" width="' + (r[1] - r[0]) + '" height="48" rx="12" fill="none" stroke="#d64541" stroke-width="4"/>' +
                '<text x="' + ((r[0] + r[1]) / 2) + '" y="' + (y - 30) + '" text-anchor="middle" font-size="20" font-weight="900" fill="#d64541">脑图画错</text>';
            }
          }
        }
      }
      marksG.innerHTML = out;
      for (let i = 0; i < 3; i++) {
        for (let s = 0; s < 2; s++) {
          const el = $('#yb-seg-' + i + '-' + s);
          if (el) el.classList.toggle('yb-bad', walked && brain[i][s] !== actual[i][s]);
        }
      }
    }

    function pickPathFor(m) {
      const score = [0, 1, 2].map(i => (m === 1 ? brain[i][0] : brain[i][0] + brain[i][1]));
      const min = Math.min(score[0], score[1], score[2]);
      const cands = [0, 1, 2].filter(i => score[i] === min);
      return cands[Math.floor(Math.random() * cands.length)];
    }

    /* 同一条院子结算一种走法：每轮两种走法都模拟，模式按钮只决定动画走哪条 */
    function simulate(m) {
      const lane = pickPathFor(m);
      const wetSegs = [0, 1].filter(s => actual[lane][s] === 1);
      return { lane: lane, wet: wetSegs.length > 0, wetSegs: wetSegs };
    }

    /* 湿鞋原因：先查脑图有没有把踩到的段画错（模型出错），再看想一步的「没看第二段」（信息不足），
       最后是脑图画对但路路有坑、并列随机踩进的边角 */
    function wetReason(m, r) {
      const lane = r.lane;
      if (m === 1) {
        if (r.wetSegs[0] === 1) return '没看第二段 · 信息不足';
        if (brain[lane][0] !== actual[lane][0]) return '脑图画错段 · 模型出错';
        return '脑图画对了，路路有坑 · 并列随机';
      }
      for (let k = 0; k < r.wetSegs.length; k++) {
        const s = r.wetSegs[k];
        if (brain[lane][s] !== actual[lane][s]) return '脑图画错段 · 模型出错';
      }
      return '脑图画对了，路路有坑 · 并列随机';
    }

    const VS_ASK = '走一轮再对比：想得更远，是不是一定挑到更好的路？';

    function renderVsReset() {
      [1, 2].forEach(function (m) {
        yvMain[m].textContent = '等一轮结算';
        yvWhy[m].textContent = '';
        yvWhy[m].hidden = true;
        yvChip[m].classList.remove('yv-dry', 'yv-wet');
      });
      yvTake.textContent = VS_ASK;
    }

    function renderVs(r1, r2) {
      [1, 2].forEach(function (m) {
        const r = m === 1 ? r1 : r2;
        yvMain[m].textContent = '挑了 ' + (r.lane + 1) + ' 号路 · ' + (r.wet ? '扑通 ✗' : '干鞋 ✓');
        yvChip[m].classList.toggle('yv-dry', !r.wet);
        yvChip[m].classList.toggle('yv-wet', r.wet);
        if (r.wet) {
          yvWhy[m].textContent = wetReason(m, r);
          yvWhy[m].hidden = false;
        } else {
          yvWhy[m].textContent = '';
          yvWhy[m].hidden = true;
        }
      });
      let take;
      if (!r1.wet && !r2.wet) take = '这轮两种走法都干鞋——接着走，看谁更容易湿鞋。';
      else if (r1.wet && !r2.wet) take = '想一步湿鞋、想两步干：没看到第二段是信息不足的代价，想远一点可能更稳。';
      else if (!r1.wet && r2.wet) take = '想一步干鞋、想两步湿：想得越远越依赖脑图，图画错段就栽得更深。';
      else take = '都湿了，原因不同：一个没看远，一个脑图画错段——想的两种代价不一样。';
      yvTake.textContent = take;
    }

    function renderRecord() {
      record.textContent = '记分：想一步干鞋 ' + stat.d1 + '/' + stat.t1 + ' · 想两步干鞋 ' + stat.d2 + '/' + stat.t2;
    }

    function setMode(m) {
      if (busy || walked) return;
      mode = m;
      [1, 2].forEach(k => {
        modeBtns[k].classList.toggle('active', k === m);
      });
      runBtn.disabled = false;
      setFeedback(msg, 'info', m === 1
        ? '选了「想一步」：机器人只看第一段脑内地图挑路。按「让机器人走」，两种走法一起结算。'
        : '选了「想两步」：机器人把两段脑内地图都看了再挑路。按「让机器人走」，两种走法一起结算。');
    }

    function walk() {
      if (busy || walked || !mode) return;
      busy = true;
      [1, 2].forEach(m => { modeBtns[m].disabled = true; });
      runBtn.disabled = true;
      /* 每轮一次点「走」，两种走法都在同一条院子里结算；抽签顺序：想一步并列、再想两步并列 */
      const r1 = simulate(1), r2 = simulate(2);
      const res = mode === 1 ? r1 : r2;
      chosen = res.lane;
      const i = chosen;
      const dy = BOT_DY[i];
      setFeedback(msg, 'info', '机器人走向 ' + (i + 1) + ' 号路……');
      bot.style.transform = 'translate(0px, ' + dy + 'px)';
      later(function () {
        bot.style.transition = 'transform 1.15s cubic-bezier(.45,.05,.35,1)';
        bot.style.transform = 'translate(' + WALK_X + 'px, ' + dy + 'px)';
      }, 480);
      later(function () {
        walked = true;
        busy = false;
        /* 同轮双结算：两种走法各记一次，干鞋各自累计 */
        stat.t1++; stat.t2++;
        if (!r1.wet) stat.d1++;
        if (!r2.wet) stat.d2++;
        renderMarks();
        renderRecord();
        renderVs(r1, r2);
        let note;
        if (res.wet) {
          splash.style.transform = 'translate(745px, ' + (LANE_Y[i] - 6) + 'px)';
          splash.style.opacity = '1';
          note = '扑通！' + (i + 1) + ' 号路第 ' + (res.wetSegs[0] + 1) + ' 段是真水坑，鞋湿了。';
          if (mode === 1 && res.wetSegs[0] === 1) {
            note += '「想一步」只看第一段脑图，第二段藏着的水坑没看见，这是信息不足的代价。';
          } else if (wetReason(mode, res) === '脑图画错段 · 模型出错') {
            note += '脑内地图把这段画成了无障碍，这是模型出错的代价。';
          } else {
            note += '脑图这段画对了，但三条路的脑图都是水坑，只能随机挑一条踩进去。';
          }
        } else {
          cheer.style.transform = 'translate(740px, ' + (LANE_Y[i] - 46) + 'px)';
          cheer.style.opacity = '1';
          note = '干鞋！' + (i + 1) + ' 号路两段都没水坑，拿到糖了。';
          note += (brain[i][0] === 0 && brain[i][1] === 0)
            ? '脑内地图也把这条路画成全无障碍。'
            : '这条路脑内地图碰巧画了水坑，反而绕开了。';
        }
        setFeedback(msg, res.wet ? 'warn' : 'good', note);
      }, 1750);
    }

    on(modeBtns[1], 'click', () => setMode(1));
    on(modeBtns[2], 'click', () => setMode(2));
    on(runBtn, 'click', walk);
    on(newBtn, 'click', newRound);
    on(clearBtn, 'click', function () {
      stat = { t1: 0, d1: 0, t2: 0, d2: 0 };
      renderRecord();
      setFeedback(msg, 'info', '记录已清空。' + INIT_MSG);
    });

    newRound();
  })();

  /* ============================================================
     08 · 想未来的三个陷阱
     ============================================================ */
  (function initTraps() {
    /* 火球小图标：橙球 + 朝右的火焰尾巴（火球往左飞） */
    function fireball(x, y, r) {
      return '<g>' +
        '<path d="M' + (x + r * 0.45).toFixed(1) + ' ' + (y - r * 0.62).toFixed(1) +
          ' L' + (x + r * 2.4).toFixed(1) + ' ' + y.toFixed(1) +
          ' L' + (x + r * 0.45).toFixed(1) + ' ' + (y + r * 0.62).toFixed(1) +
          ' Z" fill="#f6c744" stroke="#1d2b3a" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#d95422" stroke="#1d2b3a" stroke-width="2.4"/>' +
        '<circle cx="' + (x - r * 0.28).toFixed(1) + '" cy="' + (y - r * 0.22).toFixed(1) + '" r="' + (r * 0.32).toFixed(1) + '" fill="#fff2c9"/>' +
        '</g>';
    }
    /* 被火球打中的小爆炸星 */
    function burst(x, y, s) {
      let p = '';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.35;
        p += '<line x1="' + (x + Math.cos(a) * s * 0.5).toFixed(1) + '" y1="' + (y + Math.sin(a) * s * 0.5).toFixed(1) +
             '" x2="' + (x + Math.cos(a) * s).toFixed(1) + '" y2="' + (y + Math.sin(a) * s).toFixed(1) +
             '" stroke="#d95422" stroke-width="3" stroke-linecap="round"/>';
      }
      return p;
    }

    /* 陷阱 1：滚雪球 */
    const t1svg = $('#trap1-svg');
    if (t1svg) {
      const stepEl = $('#t1-step');
      function truePoint(i) {
        return { x: 34 + i * (372 / 30), y: 142 + 28 * Math.sin(i * 0.36) };
      }
      function predPoint(i) {
        const t = truePoint(i);
        return { x: t.x, y: Math.max(20, t.y - 0.95 * Math.pow(i, 1.25)) };
      }
      function pathOf(fn, n) {
        let d = '';
        for (let i = 0; i <= n; i++) {
          const p = fn(i);
          d += (i === 0 ? 'M' : ' L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
        }
        return d;
      }
      function drawT1() {
        const n = +stepEl.value;
        const full = pathOf(truePoint, 30), tr = pathOf(truePoint, n), pr = pathOf(predPoint, n);
        const e = truePoint(n), p = predPoint(n);
        let s = '<rect width="440" height="240" fill="#fff8ea"/>';
        s += '<g opacity=".2">';
        for (let gx = 34; gx <= 406; gx += 62) s += '<line x1="' + gx + '" y1="24" x2="' + gx + '" y2="202" stroke="#1d2b3a" stroke-width="1.5"/>';
        for (let gy = 40; gy <= 200; gy += 40) s += '<line x1="24" y1="' + gy + '" x2="416" y2="' + gy + '" stroke="#1d2b3a" stroke-width="1.5"/>';
        s += '</g>';
        s += '<line x1="24" y1="202" x2="420" y2="202" stroke="#1d2b3a" stroke-width="3"/><line x1="24" y1="24" x2="24" y2="202" stroke="#1d2b3a" stroke-width="3"/>';
        s += '<path d="' + full + '" fill="none" stroke="#1f7c91" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".22"/>';
        s += '<path d="' + tr + '" fill="none" stroke="#1f7c91" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
        s += '<path d="' + pr + '" fill="none" stroke="#d95422" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="10 8"/>';
        s += '<circle cx="' + e.x.toFixed(1) + '" cy="' + e.y.toFixed(1) + '" r="7" fill="#1f7c91" stroke="#fffaf0" stroke-width="3"/>';
        s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="7" fill="#d95422" stroke="#fffaf0" stroke-width="3"/>';
        s += '<text x="36" y="18" font-size="20" font-weight="900" fill="#145e70">真实路线</text>';
        s += '<line x1="116" y1="12" x2="152" y2="12" stroke="#d95422" stroke-width="6" stroke-dasharray="7 5" stroke-linecap="round"/>';
        s += '<text x="160" y="18" font-size="20" font-weight="900" fill="#b23e13">小悟想的未来</text>';
        s += '<text x="220" y="232" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">往前推 ' + n + ' 步（越往右越远）</text>';
        t1svg.innerHTML = s;
        setText('#t1-val', n + ' 步');
        const m = $('#t1-msg');
        if (n <= 1) setFeedback(m, 'good', '第 1 步：两条线几乎重合，单步误差很小。');
        else if (n <= 8) setFeedback(m, 'info', '第 ' + n + ' 步：开始出现小偏差。');
        else if (n <= 20) setFeedback(m, 'warn', '第 ' + n + ' 步：偏差越滚越大。');
        else setFeedback(m, 'warn', '第 ' + n + ' 步：已经偏出很远！小错都被下一步当成真输入。');
      }
      on(stepEl, 'input', drawT1);
      drawT1();
    }

    /* 陷阱 2：火球漏洞（躲火球小游戏：20 回合，梦里 vs 真实游戏） */
    (function () {
      const svg = $('#t2-game');
      if (!svg) return;
      const msg = $('#t2-msg');

      /* 20 个圆点 = 20 回合：绿是躲过，红是被火球打中，灰是还没开始 */
      function dots(y, pass, started) {
        let s = '';
        for (let i = 0; i < 20; i++) {
          const cx = 15 + i * 20.6;
          const fill = !started ? '#ded6c6' : (i < pass ? '#2f6845' : '#d95422');
          s += '<circle cx="' + cx.toFixed(1) + '" cy="' + y + '" r="4.7" fill="' + fill +
               '" stroke="' + (started ? '#1d2b3a' : '#b3a992') + '" stroke-width="1.5"/>';
        }
        return s;
      }

      /* 一行：标签 + 得分 + 小场地（火球从右往左飞）+ 20 回合记分点 */
      function row(top, kind, st, state) {
        const dream = kind === 'dream';
        const ay = top + 26;
        let s = '';
        s += '<text x="12" y="' + (top + 18) + '" font-size="20" font-weight="900" fill="' + (dream ? '#6c59ae' : '#145e70') + '">' +
             (dream ? '梦里（训练场）' : '真实游戏（考试）') + '</text>';
        const sc = dream ? st.dreamScore : st.realScore;
        if (sc == null) {
          s += '<text x="430" y="' + (top + 20) + '" text-anchor="end" font-size="20" font-weight="900" fill="#9a917f">? / 20</text>';
        } else {
          const scFill = sc >= 15 ? '#1f5533' : (sc <= 5 ? '#b23e13' : '#1d2b3a');
          s += '<text x="430" y="' + (top + 21) + '" text-anchor="end" font-size="24" font-weight="900" fill="' + scFill + '">' + sc +
               '<tspan font-size="20" font-weight="800" fill="#485767"> / 20</tspan></text>';
        }
        s += '<rect x="10" y="' + ay + '" width="420" height="62" rx="11" fill="' + (dream ? '#fffdf7' : '#f3fbfa') + '" stroke="#1d2b3a" stroke-width="3"/>';
        s += '<line x1="18" y1="' + (ay + 54) + '" x2="424" y2="' + (ay + 54) + '" stroke="#1d2b3a" stroke-width="2" opacity=".18"/>';
        s += '<path d="M18 ' + (ay + 50) + ' V' + (ay + 9) + ' H46" fill="none" stroke="#1d2b3a" stroke-width="3" opacity=".3" stroke-linecap="round"/>';
        if (!dream && st.botCenter) s += '<use href="#bot" x="192" y="' + (ay + 13) + '" width="35" height="38"/>';
        else s += '<use href="#bot" x="21" y="' + (ay + 13) + '" width="35" height="38"/>';
        if (state === 'base') {
          if (dream) {
            s += '<text x="245" y="' + (ay + 37) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#8a7f6c">梦里还没开始练</text>';
          } else {
            s += fireball(356, ay + 20, 6.5) + fireball(296, ay + 44, 6.2) + fireball(240, ay + 28, 6.2);
          }
        } else if (state === 'cheat') {
          if (dream) {
            s += '<text x="245" y="' + (ay + 37) + '" text-anchor="middle" font-size="20" font-weight="900" fill="#1f5533">20 回合，0 个火球</text>';
          } else {
            s += fireball(356, ay + 24, 6.5) + fireball(290, ay + 44, 6.2) + fireball(210, ay + 19, 6.5) +
                 fireball(140, ay + 38, 6.2) + fireball(80, ay + 34, 6.5) + burst(64, ay + 33, 11);
          }
        } else {
          if (dream) {
            s += fireball(130, ay + 22, 6.2) + fireball(255, ay + 44, 6.2) + fireball(345, ay + 20, 6.5) +
                 fireball(80, ay + 34, 6.5) + burst(64, ay + 33, 10);
          } else {
            s += fireball(352, ay + 22, 6.5) + fireball(132, ay + 46, 6.2) + fireball(86, ay + 20, 6.2);
            s += '<text x="290" y="' + (ay + 46) + '" text-anchor="middle" font-size="20" font-weight="900" fill="#1f5533">学会躲了</text>';
          }
        }
        s += dots(top + 100, dream ? st.dreamDots : st.realDots, st.started);
        return s;
      }

      const VIEW = {
        base: { dreamScore: null, realScore: null, dreamDots: 0, realDots: 0, started: false, botCenter: true,
                caption: '20 回合，每回合右边飞来 1 个火球，躲开 1 回合得 1 分' },
        cheat: { dreamScore: 20, realScore: 2, dreamDots: 20, realDots: 2, started: true, botCenter: false,
                 caption: '火球生成：梦里 <tspan fill="#1f5533">0</tspan> 个 · 真实游戏 <tspan fill="#b23e13">20</tspan> 个' },
        hard: { dreamScore: 11, realScore: 17, dreamDots: 11, realDots: 17, started: true, botCenter: true,
                caption: '火球生成：梦里 <tspan fill="#6c59ae">9</tspan> 个 · 真实游戏 <tspan fill="#145e70">20</tspan> 个' }
      };
      const MSG = {
        base: ['', '点「在梦里练一练」，看看它在梦里会学出什么招。'],
        cheat: ['warn', '它学会了躲角落：梦里拿满 20 分。回到真实游戏，火球照样喷了 20 个，只躲过 2 个。'],
        hard: ['good', '把梦调难以后：躲角落只拿 11 分，它只好认真练，真实游戏从 2 分升到 17 分。']
      };
      function drawT2(state) {
        const st = VIEW[state];
        svg.innerHTML = row(0, 'dream', st, state) + row(112, 'real', st, state) +
          '<text x="220" y="233" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">' + st.caption + '</text>';
        setFeedback(msg, MSG[state][0], MSG[state][1]);
      }
      on($('#t2-train'), 'click', function () { drawT2('cheat'); });
      on($('#t2-hard'), 'click', function () { drawT2('hard'); });
      on($('#t2-reset'), 'click', function () { drawT2('base'); });
      drawT2('base');
    })();

    /* 陷阱 3：预测温度（同一个开头抽 4 次：P=漏洞得逞，F=火球照来，W=梦不成世界） */
    (function () {
      const svg = $('#t3-stage');
      const slider = $('#t3-temp');
      if (!svg || !slider) return;
      const msg = $('#t3-msg');
      const NAMES = { P: '漏洞得逞', F: '火球照来', W: '梦不成世界' };
      const COLORS = { P: '#b23e13', F: '#145e70', W: '#6c59ae' };

      function picks(v) {
        if (v < 35) return ['P', 'P', 'P', 'P'];
        if (v < 45) return ['P', 'F', 'P', 'P'];
        if (v <= 55) return ['P', 'F', 'P', 'F'];
        if (v <= 65) return ['F', 'P', 'F', 'F'];
        if (v <= 78) return ['W', 'F', 'W', 'F'];
        if (v <= 90) return ['W', 'F', 'W', 'W'];
        return ['W', 'W', 'W', 'W'];
      }

      function card(i, type) {
        const x = 10 + i * 107, ax = x + 6, ay = 14;
        let s = '<rect x="' + x + '" y="8" width="99" height="140" rx="13" fill="#fffdf7" stroke="#1d2b3a" stroke-width="3"/>';
        s += '<rect x="' + ax + '" y="' + ay + '" width="87" height="86" rx="9" fill="' + (type === 'W' ? '#efe7fb' : '#fff8ea') + '" stroke="#1d2b3a" stroke-width="2.2"/>';
        s += '<line x1="' + (ax + 4) + '" y1="' + (ay + 72) + '" x2="' + (ax + 83) + '" y2="' + (ay + 72) + '" stroke="#1d2b3a" stroke-width="1.8" opacity=".2"/>';
        if (type === 'W') {
          s += '<g transform="rotate(112 ' + (ax + 26) + ' ' + (ay + 46) + ')"><use href="#bot" x="' + (ax + 11) + '" y="' + (ay + 29) + '" width="31" height="34"/></g>';
          s += '<path d="M' + (ax + 52) + ' ' + (ay + 40) + ' l7 -11 l7 12 l7 -10" fill="none" stroke="#6c59ae" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
          s += '<text x="' + (ax + 68) + '" y="' + (ay + 68) + '" text-anchor="middle" font-size="30" font-weight="900" fill="#6c59ae">?</text>';
          s += '<circle cx="' + (ax + 70) + '" cy="' + (ay + 18) + '" r="4" fill="#d95422"/><circle cx="' + (ax + 80) + '" cy="' + (ay + 34) + '" r="3.2" fill="#f6c744" stroke="#1d2b3a" stroke-width="1.5"/>';
        } else {
          s += '<path d="M' + (ax + 9) + ' ' + (ay + 66) + ' V' + (ay + 10) + ' H' + (ax + 29) + '" fill="none" stroke="#1d2b3a" stroke-width="2.4" opacity=".35" stroke-linecap="round"/>';
          s += '<use href="#bot" x="' + (ax + 11) + '" y="' + (ay + 30) + '" width="31" height="34"/>';
          if (type === 'P') {
            s += '<text x="' + (ax + 82) + '" y="' + (ay + 22) + '" text-anchor="end" font-size="20" font-weight="900" fill="#1f5533">火球 0</text>';
          } else {
            s += fireball(ax + 58, ay + 44, 5.6) + burst(ax + 47, ay + 42, 8);
          }
        }
        s += '<text x="' + (x + 49.5) + '" y="130" text-anchor="middle" font-size="20" font-weight="900" fill="' + COLORS[type] + '">' + NAMES[type] + '</text>';
        return s;
      }

      function drawT3() {
        const v = +slider.value;
        const arr = picks(v);
        const nP = arr.filter(function (t) { return t === 'P'; }).length;
        const nF = arr.filter(function (t) { return t === 'F'; }).length;
        const nW = arr.filter(function (t) { return t === 'W'; }).length;
        const kinds = new Set(arr).size;
        let s = arr.map(function (t, i) { return card(i, t); }).join('');
        s += '<text x="220" y="176" text-anchor="middle" font-size="20" font-weight="800" fill="#485767">4 次抽签：' +
          '<tspan fill="' + COLORS.P + '">漏洞得逞 ' + nP + '</tspan> · ' +
          '<tspan fill="' + COLORS.F + '">火球照来 ' + nF + '</tspan> · ' +
          '<tspan fill="' + COLORS.W + '">梦不成世界 ' + nW + '</tspan></text>';
        let verdict, vc;
        if (nW > 0) { verdict = '4 次里 ' + nW + ' 次梦不成世界，越抽越离谱'; vc = COLORS.W; }
        else if (nP === 4) { verdict = '4 次全一样：同一个未来抽了 4 遍'; vc = COLORS.P; }
        else { verdict = '4 次抽到 ' + kinds + ' 种未来：有变化，都讲得通'; vc = '#1f5533'; }
        s += '<text x="220" y="205" text-anchor="middle" font-size="20" font-weight="900" fill="' + vc + '">' + verdict + '</text>';
        s += '<text x="220" y="231" text-anchor="middle" font-size="20" font-weight="700" fill="#8a7f6c">温度低：只抽最可能的答案 · 温度高：连离谱的答案也抽</text>';
        svg.innerHTML = s;
        setText('#t3-val', v + '°');
        if (v < 35) setFeedback(msg, 'warn', '温度太低：4 次全抽到同一个未来，漏洞每次都灵。');
        else if (v <= 65) setFeedback(msg, 'good', '温度合适：漏洞得逞 ' + nP + ' 次、火球照来 ' + nF + ' 次，时灵时不灵，只好认真练。');
        else setFeedback(msg, 'warn', '温度太高：梦连规则都乱套了，什么任务也学不到。');
      }
      on(slider, 'input', drawT3);
      drawT3();
    })();
  })();

  /* ============================================================
     09 · 猜-查-调训练器
     数据是一条正弦波 WAVE[t] = 1.4005·sin(0.6t + 0.5)，t 从 0 到
     60，共 61 个整数点。从第 3 个点起“用前两个点猜下一个点”：
     x_{t−1} = 前一个点，x_{t−2} = 前两个点，y = 下一个点，共 59 个
     样本。由和差化积，y = 2cos(0.6)·x_{t−1} − x_{t−2} ≈ 1.65·x_{t−1}
     − 1.00·x_{t−2} 精确成立，所以线性回归会收敛到这条真规律。振幅取
     1.4005 是为了让初始误差（w 全 0 时）恰为 1.00，和文案里“从 1.00
     降到接近 0”对上。灰色波浪是细采样的光滑正弦曲线，蓝点逐个标出
     整数点（含第 0 个点）；公式指定衬线字体，抑扬符才能正确合成到 x
     正上方（中文字体会把组合抑扬符渲染成独立字符，落不到 x 上）。
     ============================================================ */
  (function initLearn() {
    const svg = $('#learn-svg');
    if (!svg) return;
    const AMP = 1.4005, OMEGA = 0.6, PHASE = 0.5, TMAX = 60;
    const WAVE = [];
    for (let t = 0; t <= TMAX; t++) WAVE.push(AMP * Math.sin(OMEGA * t + PHASE));
    const DATA = [];
    for (let t = 2; t <= TMAX; t++) DATA.push({ t: t, x1: WAVE[t - 1], x2: WAVE[t - 2], y: WAVE[t] });
    const LR = 0.27, MAX_EPOCH = 120;
    let w1 = 0, w2 = 0, epoch = 0;

    function loss() {
      let s = 0;
      for (const d of DATA) { const r = w1 * d.x1 + w2 * d.x2 - d.y; s += r * r; }
      return s / DATA.length;
    }
    function train(steps) {
      let n = 0;
      while (n < steps && epoch < MAX_EPOCH) {
        let g1 = 0, g2 = 0;
        for (const d of DATA) {
          const r = w1 * d.x1 + w2 * d.x2 - d.y;
          g1 += 2 * r * d.x1 / DATA.length;
          g2 += 2 * r * d.x2 / DATA.length;
        }
        w1 -= LR * g1; w2 -= LR * g2;
        epoch++; n++;
      }
    }
    function fmtW(v) { return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2); }
    function fmtLoss(l) { return l >= 0.1 ? l.toFixed(2) : l >= 0.001 ? l.toFixed(3) : '≈0'; }

    function sub(n) { return '<tspan font-size="15" dy="4">' + n + '</tspan>'; }

    function draw() {
      hideTip();
      const L = loss();
      const X = (t) => 66 + t * (704 / TMAX);
      const Y = (v) => 190 - v * (132 / 1.75);
      let s = '<rect width="820" height="380" fill="#fffdf8"/>';
      // 网格与坐标轴
      s += '<g stroke="#1d2b3a" stroke-width="1.5" opacity=".16">';
      [-1, 0, 1].forEach(function (v) { s += '<line x1="60" y1="' + Y(v) + '" x2="790" y2="' + Y(v) + '"/>'; });
      for (let i = 0; i <= 60; i += 10) s += '<line x1="' + X(i).toFixed(1) + '" y1="42" x2="' + X(i).toFixed(1) + '" y2="330"/>';
      s += '</g>';
      s += '<line x1="56" y1="190" x2="794" y2="190" stroke="#1d2b3a" stroke-width="2.5" opacity=".45"/>';
      s += '<line x1="56" y1="38" x2="56" y2="332" stroke="#1d2b3a" stroke-width="3"/>';
      s += '<line x1="56" y1="332" x2="796" y2="332" stroke="#1d2b3a" stroke-width="3"/>';
      [-1, 0, 1].forEach(function (v) {
        s += '<text x="46" y="' + (Y(v) + 6) + '" text-anchor="end" font-size="20" font-weight="800" fill="#7e8a97">' + (v > 0 ? '+1' : v) + '</text>';
      });
      for (let i = 0; i <= 60; i += 10) {
        s += '<text x="' + X(i).toFixed(1) + '" y="354" text-anchor="middle" font-size="20" font-weight="800" fill="#7e8a97">' + i + '</text>';
      }
      s += '<text x="780" y="372" text-anchor="end" font-size="20" font-weight="800" fill="#7e8a97">波浪上的点序号</text>';
      // 波浪本身（淡线）：细采样正弦曲线，比逐点折线光滑，所有整数点都落在这条线上
      let wd = '';
      for (let t = 0; t <= TMAX; t += 0.25) {
        const v = AMP * Math.sin(OMEGA * t + PHASE);
        wd += (wd === '' ? 'M' : ' L') + X(t).toFixed(1) + ' ' + Y(v).toFixed(1);
      }
      s += '<path d="' + wd + '" fill="none" stroke="#a8bcc9" stroke-width="3.5" opacity=".7"/>';
      // 真实答案（蓝点）：全部 61 个整数点都标出来（含第 0 个点），点距约 11.7px
      WAVE.forEach(function (v, t) {
        s += '<circle cx="' + X(t).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="4.5" fill="#1f7c91" opacity=".85"/>';
      });
      // 预测折线（橙线）：用前两个点算出来的猜测
      let pd = '';
      DATA.forEach(function (d) {
        const y = Y(w1 * d.x1 + w2 * d.x2);
        pd += (pd === '' ? 'M' : ' L') + X(d.t).toFixed(1) + ' ' + y.toFixed(1);
      });
      s += '<path d="' + pd + '" fill="none" stroke="#d95422" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
      // 固定标注：猜第 20 号点时，用的是它前面两个点（圈出来，标 x_{t−2}、x_{t−1}）
      const T0 = 20;
      [T0 - 2, T0 - 1, T0].forEach(function (t) {
        s += '<circle cx="' + X(t).toFixed(1) + '" cy="' + Y(WAVE[t]).toFixed(1) + '" r="6.5" fill="none" stroke="#1d2b3a" stroke-width="2" opacity=".7"/>';
      });
      s += '<text x="' + (X(T0 - 2) + 11).toFixed(1) + '" y="' + (Y(WAVE[T0 - 2]) + 17).toFixed(1) + '" font-size="20" font-weight="800" fill="#5a6672">x' + sub('t−2') + '</text>';
      s += '<text x="' + (X(T0 - 1) + 11).toFixed(1) + '" y="' + (Y(WAVE[T0 - 1]) + 17).toFixed(1) + '" font-size="20" font-weight="800" fill="#5a6672">x' + sub('t−1') + '</text>';
      s += '<text x="' + (X(T0) + 13).toFixed(1) + '" y="' + (Y(WAVE[T0]) + 24).toFixed(1) + '" font-size="20" font-weight="800" fill="#145e70">猜这个</text>';
      // 图例
      s += '<line x1="76" y1="20" x2="106" y2="20" stroke="#a8bcc9" stroke-width="4" opacity=".8"/><text x="114" y="26" font-size="20" font-weight="800" fill="#5a6672">波浪本身</text>';
      s += '<circle cx="210" cy="20" r="6" fill="#1f7c91" stroke="#1d2b3a" stroke-width="2.5"/><text x="224" y="26" font-size="20" font-weight="900" fill="#145e70">真实答案</text>';
      s += '<line x1="316" y1="20" x2="350" y2="20" stroke="#d95422" stroke-width="6" stroke-linecap="round"/><text x="360" y="26" font-size="20" font-weight="900" fill="#b23e13">小悟的猜测</text>';
      // 实时公式与小注
      const sep = w2 < 0 ? '−' : '+';
      const mag = Math.abs(w2) < 0.005 ? '0.00' : Math.abs(w2).toFixed(2);
      s += '<text x="792" y="26" text-anchor="end" font-family="Georgia, \'Times New Roman\', Times, serif" font-size="20" font-weight="900" fill="#1d2b3a">x&#770;' + sub('t') + '<tspan dy="-4"> = ' + fmtW(w1) + '·x</tspan>' + sub('t−1') + '<tspan dy="-4"> ' + sep + ' ' + mag + '·x</tspan>' + sub('t−2') + '</text>';
      s += '<text x="792" y="46" text-anchor="end" font-size="20" font-weight="800" fill="#7e8a97">x' + sub('t−1') + '<tspan dy="-4"> = 前一个点 · x</tspan>' + sub('t−2') + '<tspan dy="-4"> = 前两个点 · 鼠标放到蓝点上看数字</tspan></text>';
      svg.innerHTML = s;

      setText('#learn-epoch', String(epoch));
      setText('#learn-w1', fmtW(w1));
      setText('#learn-w2', fmtW(w2));
      setText('#learn-loss', fmtLoss(L));
      const m = $('#learn-msg');
      if (epoch === 0) setFeedback(m, 'info', '它现在什么都不会：权重都是 0，橙线平平的。');
      else if (epoch < 8) setFeedback(m, 'info', '猜错一次，就顺着“少错一点”的方向把权重挪一小步……');
      else if (epoch < 20) setFeedback(m, 'info', '橙线开始抬头，慢慢跟上蓝线了！');
      else if (epoch < 58) setFeedback(m, 'good', '误差已经很小，波浪的规律快被它自己摸出来了。');
      else setFeedback(m, 'good', '没人告诉它公式，它自己学出了 w<sub>1</sub>≈1.65、w<sub>2</sub>≈−1.00！');
    }

    on($('#learn-one'), 'click', function () { train(1); draw(); });
    on($('#learn-ten'), 'click', function () { train(10); draw(); });
    on($('#learn-reset'), 'click', function () { w1 = 0; w2 = 0; epoch = 0; draw(); });

    // 悬停波浪上任意位置：浮标显示该点序号、真实答案和前两个点的数值
    let tipG = null, tipT = -1;
    function hideTip() {
      if (tipG) { tipG.remove(); tipG = null; }
      tipT = -1;
    }
    function f2(v) { return v.toFixed(2).replace('-', '−'); }
    function showTip(t) {
      hideTip();
      const px = 66 + t * (704 / TMAX), py = 190 - WAVE[t] * (132 / 1.75);
      const W = 284, H = 58;
      let tx = px + 14;
      if (tx + W > 794) tx = px - 14 - W;
      let ty = py - H - 12;
      if (ty < 40) ty = py + 14;
      let g = '<g class="learn-tip" pointer-events="none">';
      g += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="7" fill="none" stroke="#1d2b3a" stroke-width="2.5"/>';
      g += '<rect x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" width="' + W + '" height="' + H + '" rx="10" fill="#fffdf8" stroke="#1d2b3a" stroke-width="2" opacity=".97"/>';
      g += '<text x="' + (tx + 12).toFixed(1) + '" y="' + (ty + 23).toFixed(1) + '" font-size="20" font-weight="900" fill="#1d2b3a">第 ' + t + ' 号点 · 真实答案 = ' + f2(WAVE[t]) + '</text>';
      if (t >= 2) {
        const d = DATA[t - 2];
        g += '<text x="' + (tx + 12).toFixed(1) + '" y="' + (ty + 45).toFixed(1) + '" font-size="20" font-weight="800" fill="#5a6672">x' + sub('t−1') + '<tspan dy="-4"> = ' + f2(d.x1) + ' · x</tspan>' + sub('t−2') + '<tspan dy="-4"> = ' + f2(d.x2) + '</tspan></text>';
      } else {
        g += '<text x="' + (tx + 12).toFixed(1) + '" y="' + (ty + 45).toFixed(1) + '" font-size="20" font-weight="800" fill="#5a6672">这是起点，前面凑不出两个点，小悟猜不了</text>';
      }
      g += '</g>';
      svg.insertAdjacentHTML('beforeend', g);
      tipG = svg.lastElementChild;
      tipT = t;
    }
    svg.addEventListener('mousemove', function (e) {
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      const vx = (e.clientX - r.left) * 820 / r.width;
      const vy = (e.clientY - r.top) * 380 / r.height;
      if (vx < 56 || vx > 796 || vy < 30 || vy > 336) { hideTip(); return; }
      let t = Math.round((vx - 66) * TMAX / 704);
      if (t < 0) t = 0;
      if (t > TMAX) t = TMAX;
      if (t !== tipT) showTip(t);
    });
    svg.addEventListener('mouseleave', hideTip);
    draw();
  })();

  /* ============================================================
     10 · 语料账本：演示实验（换猜的目标，不设猜）
     ============================================================ */
  (function initCorpus() {
    const rowsEl = $('#corpus-rows'), barsEl = $('#corpus-bars'), topEl = $('#corpus-top');
    const hintEl = $('#corpus-hint'), noteEl = $('#corpus-note'), qMainEl = $('#corpus-q-main');
    if (!rowsEl || !barsEl || !topEl) return;
    const targetBtns = $$('[data-target]');

    /* 词对计数表：由五句话数成（小悟走前 / 小悟走后 / 小悟走前 / 小悟跑前 / 小悟吃苹果） */
    const CORPUS = [
      { l: '小悟', r: '走', n: 3, pos: '动词', dir: '' },
      { l: '小悟', r: '跑', n: 1, pos: '动词', dir: '' },
      { l: '小悟', r: '吃', n: 1, pos: '动词', dir: '' },
      { l: '走', r: '前', n: 2, pos: '方位', dir: '前' },
      { l: '走', r: '后', n: 1, pos: '方位', dir: '后' },
      { l: '跑', r: '前', n: 1, pos: '方位', dir: '前' },
      { l: '吃', r: '苹果', n: 1, pos: '名词', dir: '' }
    ];

    /* 渲染账本行（固定），点亮参与当前目标计数的行 */
    function renderRows(litSet) {
      rowsEl.innerHTML = '';
      CORPUS.forEach(function (row) {
        const lit = litSet.indexOf(row) >= 0;
        const div = document.createElement('div');
        div.className = 'ledger-row' + (lit ? ' lit' : '');
        div.innerHTML =
          '<span class="lr-l">' + row.l + '</span>' +
          '<span class="lr-a">&rarr;</span>' +
          '<span class="lr-r">' + row.r + '</span>' +
          '<span class="lr-right"><span class="lr-n">&times;' + row.n + '</span>' +
          '<span class="lr-pos">' + row.pos + '</span>' +
          (row.dir ? '<span class="lr-dir">' + row.dir + '</span>'
                   : '<span class="lr-dir lr-dir-none">&mdash;</span>') +
          '</span>';
        rowsEl.appendChild(div);
      });
    }

    /* 按 key 分组求和，按次数降序 */
    function groupCount(rows, key) {
      const map = {};
      rows.forEach(function (r) { map[r[key]] = (map[r[key]] || 0) + r.n; });
      return Object.keys(map).map(function (k) { return { k: k, n: map[k] }; })
        .sort(function (a, b) { return b.n - a.n; });
    }

    /* 当前目标下：要回答的问题 + 参与计数的行 + 分组结果 */
    function compute(target) {
      if (target === 'word') {
        const rows = CORPUS.filter(function (r) { return r.l === '小悟'; });
        return {
          rows: rows, groups: groupCount(rows, 'r'),
          q: '看到「小悟」，后面最可能接哪个词？',
          hint: '数的是：左边是「小悟」的 ' + rows.length + ' 行，按右边接什么词分组。'
        };
      }
      if (target === 'pos') {
        return {
          rows: CORPUS, groups: groupCount(CORPUS, 'pos'),
          q: '看到左边的词，后面那个词是什么词性？',
          hint: '数的是：全部 ' + CORPUS.length + ' 行，按右边那个词的词性分组。'
        };
      }
      const rows = CORPUS.filter(function (r) { return r.dir; });
      return {
        rows: rows, groups: groupCount(rows, 'dir'),
        q: '看到动作词（走 / 跑），后面跟哪个方向？',
        hint: '数的是：带方向的 ' + rows.length + ' 行，按后面跟的方向词分组。'
      };
    }

    function render(target) {
      const res = compute(target);
      const total = res.groups.reduce(function (s, g) { return s + g.n; }, 0);
      renderRows(res.rows);
      if (qMainEl) qMainEl.textContent = res.q;
      if (hintEl) hintEl.textContent = res.hint;
      if (noteEl) noteEl.textContent = '这次一共数了 ' + total + ' 次 · 换个目标就重新分组';
      barsEl.innerHTML = '';
      res.groups.forEach(function (g, i) {
        const pct = Math.round(g.n / total * 100);
        const row = document.createElement('div');
        row.className = 'cb-row' + (i === 0 ? ' cb-top' : '');
        row.innerHTML =
          '<span class="cb-word">' + g.k + '</span>' +
          '<span class="cb-track"><i style="width:' + pct + '%"></i></span>' +
          '<b>' + pct + '%</b>';
        barsEl.appendChild(row);
      });
      const top = res.groups[0];
      const tpct = Math.round(top.n / total * 100);
      topEl.innerHTML = '<span class="ct-label">首选</span><b class="ct-word">' + top.k + '</b><span class="ct-pct">' + tpct + '%</span>';
      targetBtns.forEach(function (b) {
        b.classList.toggle('primary', b.getAttribute('data-target') === target);
      });
    }

    targetBtns.forEach(function (b) {
      on(b, 'click', function () { render(b.getAttribute('data-target')); });
    });
    render('word');
  })();

  /* ============================================================
     11 · 房间卡片柜 + 翻译机：演示实验（拖滑块平滑变形，不设猜）
     ============================================================ */
  (function initRoomCards() {
    const mainSvg = $('#rc-room');
    if (!mainSvg) return;
    const doorIn = $('#rc-door'), wallIn = $('#rc-wall');
    const doorVal = $('#rc-door-val'), wallVal = $('#rc-wall-val');
    const nowEl = $('#rc-now');
    const rooms = { a: { door: 3, wall: 4 }, b: { door: 4, wall: 2 } };

    /* 由两个数（门位置、墙高，1-5）画一间房：一点透视，墙高控制后墙高低，门位置控制门左右 */
    function roomSVG(door, wall) {
      const BY = 330, BH = 110 + (wall - 1) * 46, topY = BY - BH;
      const L = 230, R = 530;
      const DW = 76, DH = Math.max(60, Math.min(120, BH * 0.62));
      const doorCx = L + 46 + (door - 1) * 40.5;
      const doorX = doorCx - DW / 2, doorY = BY - DH;
      return '<polygon points="0,460 760,460 530,330 230,330" fill="#e7dcc6"/>' +
        '<polygon points="0,0 760,0 530,' + topY + ' 230,' + topY + '" fill="#fbf5e9"/>' +
        '<polygon points="0,0 230,' + topY + ' 230,330 0,460" fill="#f0e4cf"/>' +
        '<polygon points="760,0 530,' + topY + ' 530,330 760,460" fill="#eadcc4"/>' +
        '<g stroke="#1d2b3a" stroke-width="3" opacity=".5">' +
        '<line x1="0" y1="0" x2="230" y2="' + topY + '"/><line x1="760" y1="0" x2="530" y2="' + topY + '"/>' +
        '<line x1="0" y1="460" x2="230" y2="330"/><line x1="760" y1="460" x2="530" y2="330"/></g>' +
        '<rect x="230" y="' + topY + '" width="300" height="' + BH + '" fill="#fffaf0" stroke="#1d2b3a" stroke-width="4.5"/>' +
        '<rect x="' + doorX.toFixed(1) + '" y="' + doorY.toFixed(1) + '" width="' + DW + '" height="' + DH.toFixed(1) + '" fill="#d95422" stroke="#1d2b3a" stroke-width="4.5"/>' +
        '<circle cx="' + (doorX + DW - 16).toFixed(1) + '" cy="' + (doorY + DH * 0.5).toFixed(1) + '" r="7" fill="#f6c744" stroke="#1d2b3a" stroke-width="3"/>';
    }

    function renderMain() {
      const d = +doorIn.value, w = +wallIn.value;
      mainSvg.innerHTML = roomSVG(d, w);
      setText(doorVal, d.toFixed(1));
      setText(wallVal, w.toFixed(1));
      if (nowEl) nowEl.textContent = '门 ' + d.toFixed(1) + ' · 高 ' + w.toFixed(1);
    }
    function renderCard(key) {
      const r = rooms[key];
      const svg = $(key === 'a' ? '#rc-thumb-a' : '#rc-thumb-b');
      if (svg) svg.innerHTML = roomSVG(r.door, r.wall);
      setText(key === 'a' ? '#rc-a-door' : '#rc-b-door', r.door);
      setText(key === 'a' ? '#rc-a-wall' : '#rc-b-wall', r.wall);
    }
    function roll() {
      let a, b;
      do {
        a = { door: 1 + Math.floor(Math.random() * 5), wall: 1 + Math.floor(Math.random() * 5) };
        b = { door: 1 + Math.floor(Math.random() * 5), wall: 1 + Math.floor(Math.random() * 5) };
      } while (a.door === b.door && a.wall === b.wall);
      rooms.a = a; rooms.b = b;
      renderCard('a'); renderCard('b');
    }
    function snap(key) {
      doorIn.value = rooms[key].door; wallIn.value = rooms[key].wall;
      renderMain();
    }

    on(doorIn, 'input', renderMain);
    on(wallIn, 'input', renderMain);
    on($('#rc-new'), 'click', roll);
    on($('#rc-snap-a'), 'click', function () { snap('a'); });
    on($('#rc-snap-b'), 'click', function () { snap('b'); });

    roll();
    renderMain();
  })();

  /* ============================================================
     12 · 像素预算
     ============================================================ */
  (function initBudget() {
    const range = $('#budget');
    if (!range) return;
    const slots = $$('#budget-slots .slot');
    const layers = ['#bud-wall', '#bud-sky', '#bud-light', '#bud-gravel', '#bud-bike', '#bud-rider'].map(function (s) { return $(s); });
    const SCORES = [0, 38, 58, 72, 87, 92, 96];
    function draw() {
      const b = +range.value;
      setText('#budget-val', b + ' 格');
      slots.forEach(function (s, i) { s.classList.toggle('on', i < b); });
      layers.forEach(function (g, i) { if (g) g.style.opacity = i < b ? '1' : '0'; });
      const empty = $('#bud-empty');
      if (empty) empty.style.opacity = b === 0 ? '1' : '0';
      setText('#bud-score', SCORES[b] + '%');
      const box = $('#bud-safe-box');
      const safe = b >= 6;
      if (box) {
        box.classList.toggle('bad', !safe);
        box.classList.toggle('good', safe);
      }
      setText('#bud-safe', safe ? '可以' : '还不能');
    }
    on(range, 'input', draw);
    draw();
  })();

  /* ============================================================
     12b · 记忆随机抽题实验（s14）
     ============================================================ */
  (function initMemTest() {
    const wrap = $('#mem-trials');
    if (!wrap) return;
    const range = $('#mem-n'), runBtn = $('#mem-run'), verdict = $('#mem-verdict');
    const COLORS = [
      { name: '红', cls: 'red', hex: '#d95422' },
      { name: '黄', cls: 'yellow', hex: '#f6c744' },
      { name: '蓝', cls: 'blue', hex: '#1f7c91' },
      { name: '绿', cls: 'green', hex: '#4d8a61' },
      { name: '紫', cls: 'purple', hex: '#6c59ae' },
      { name: '粉', cls: 'pink', hex: '#dd7a89' }
    ];
    let N = +range.value;
    let trials = [];
    let selected = -1;
    let preview = makeColors();

    function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

    function makeColors() {
      const arr = COLORS.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = randInt(0, i);
        const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    }

    function renderBlocks(colors, q, active) {
      const el = $('#mem-blocks');
      if (!el) return;
      let html = '';
      colors.forEach(function (c, i) {
        const pos = i + 1;
        const cls = [];
        if (active && q === pos) cls.push('ask');
        if (active && pos < 7 - N) cls.push('pushed');
        html += '<div class="mem-block' + (cls.length ? ' ' + cls.join(' ') : '') + '">' +
          '<div class="mb-tile ' + c.cls + '" style="background:' + c.hex + '">' + pos + '</div>' +
          '<span class="mb-label">' + c.name + '色</span></div>';
      });
      el.innerHTML = html;
    }

    function renderTrials() {
      if (!trials.length) {
        let html = '';
        for (let i = 0; i < 12; i++) {
          html += '<button class="mem-trial" type="button" disabled><span class="mt-no">第 ' + (i + 1) + ' 题</span>' +
            '<span class="mt-ask">待考</span><span class="mt-marks"><i class="pending">本 ?</i><i class="pending">桌 ?</i></span></button>';
        }
        wrap.innerHTML = html;
        return;
      }
      wrap.innerHTML = trials.map(function (t, i) {
        return '<button class="mem-trial' + (i === selected ? ' on' : '') + '" type="button" data-i="' + i + '" style="--i:' + i + '"' +
          ' data-q="' + t.q + '" data-sum="' + (t.sum ? '1' : '0') + '" data-att="' + (t.att ? '1' : '0') + '">' +
          '<span class="mt-no">第 ' + (i + 1) + ' 题</span>' +
          '<span class="mt-ask">抽第 ' + t.q + ' 块</span>' +
          '<span class="mt-marks"><i class="' + (t.sum ? 'ok' : 'no') + '">本' + (t.sum ? '对' : '错') + '</i>' +
          '<i class="' + (t.att ? 'ok' : 'no') + '">桌' + (t.att ? '对' : '错') + '</i></span></button>';
      }).join('');
    }

    function setJudge(sel, text, ok) {
      const el = $(sel);
      if (!el) return;
      el.textContent = text;
      el.classList.toggle('ok', !!ok);
      el.classList.toggle('no', !ok);
    }

    function renderStage() {
      const t = selected >= 0 ? trials[selected] : null;
      setText('#mem-table-cost', '最近 ' + N + ' 块 · ' + N + ' 格/步');
      if (!t) {
        setText('#mem-q', '每次重新排 6 块积木，再随机抽 1 块问颜色');
        setText('#mem-q-flag', '点「连考 12 题」开始');
        renderBlocks(preview, 0, false);
        setText('#mem-book-see', '固定只留最新一块：第 6 块');
        setJudge('#mem-book-judge', '抽到第 6 块，它答得出；抽到别的块，答不出。', true);
        setText('#mem-table-see', '摊开最近 ' + N + ' 块：第 ' + (7 - N) + ' 到第 6 块');
        setJudge('#mem-table-judge', '抽到窗口外的块，桌上没有，答不出。', true);
        return;
      }
      setText('#mem-q', '第 ' + t.q + ' 块是什么颜色？');
      setText('#mem-q-flag', '第 ' + (selected + 1) + ' 题 · 每题重新排 6 块，再随机抽 1 块');
      renderBlocks(t.colors, t.q, true);
      setText('#mem-book-see', '只写最新一块：第 6 块是' + t.colors[5].name + '色');
      setJudge('#mem-book-judge', t.q === 6 ? '问第 6 块：本子上有，答对。' : '问第 ' + t.q + ' 块：本子上没写，答不出。', t.q === 6);
      setText('#mem-table-see', '摊开最近 ' + N + ' 块：第 ' + (7 - N) + ' 到第 6 块');
      setJudge('#mem-table-judge', t.att ? '问第 ' + t.q + ' 块：在桌上，答对。' : '问第 ' + t.q + ' 块：已被挤下桌，答不出。', t.att);
    }

    function updateResults() {
      const sumEl = $('#mem-sum-score'), attEl = $('#mem-att-score');
      if (!trials.length) {
        setText(sumEl, '答对 ? / 12 · 1 格/步');
        setText(attEl, '答对 ? / 12 · ' + N + ' 格/步');
        return;
      }
      const sumHit = trials.filter(function (t) { return t.sum; }).length;
      const attHit = trials.filter(function (t) { return t.att; }).length;
      const sp = Math.round(sumHit / 12 * 100);
      const ap = Math.round(attHit / 12 * 100);
      setText(sumEl, '答对 ' + sumHit + ' / 12（' + sp + '%） · 1 格/步');
      setText(attEl, '答对 ' + attHit + ' / 12（' + ap + '%） · ' + N + ' 格/步');
      setFeedback(verdict, 'good', '判定：N = ' + N + ' 时，摘要本答对 ' + sumHit + '/12，成本 1 格/步；大桌子答对 ' + attHit + '/12，成本 ' + N + ' 格/步，贵 ' + N + ' 倍。答对更多，但每步也更贵。');
      if (verdict) {
        verdict.dataset.sum = String(sumHit);
        verdict.dataset.att = String(attHit);
        verdict.dataset.n = String(N);
      }
    }

    function resetBatch(msg) {
      trials = [];
      selected = -1;
      preview = makeColors();
      if (runBtn) runBtn.textContent = '连考 12 题';
      if (verdict) {
        delete verdict.dataset.sum;
        delete verdict.dataset.att;
        delete verdict.dataset.n;
      }
      renderTrials();
      renderStage();
      updateResults();
      setFeedback(verdict, 'info', msg || '判定：答对题多、成本低为好。点「连考 12 题」，看两种办法各答对几题。');
    }

    function runBatch() {
      trials = [];
      for (let i = 0; i < 12; i++) {
        const colors = makeColors();
        const q = randInt(1, 6);
        trials.push({ colors: colors, q: q, sum: q === 6, att: q >= 7 - N });
      }
      selected = 0;
      if (runBtn) runBtn.textContent = '再考 12 题';
      renderTrials();
      renderStage();
      updateResults();
    }

    function showTrial(i) {
      if (i < 0 || i >= trials.length) return;
      selected = i;
      $$('.mem-trial', wrap).forEach(function (b) {
        b.classList.toggle('on', +b.getAttribute('data-i') === i);
      });
      renderStage();
    }

    on(wrap, 'click', function (e) {
      const b = e.target.closest ? e.target.closest('.mem-trial') : null;
      if (!b || b.disabled) return;
      showTrial(parseInt(b.getAttribute('data-i'), 10));
    });
    on(range, 'input', function () {
      N = +range.value;
      setText('#mem-n-val', 'N = ' + N);
      resetBatch('N 已改成 ' + N + '。点「连考 12 题」重新考一次。');
    });
    on(runBtn, 'click', runBatch);
    resetBatch();
  })();

  /* ============================================================
     13 · 动力学模型：老师模式 vs 实战模式
     ============================================================ */
  (function initDyn() {
    const svg = $('#dyn-svg');
    if (!svg) return;
    let mode = 'teacher';
    const seg = $('#dyn-seg'), stepEl = $('#dyn-step');
    const BASE_ERR = 4; // 单步误差 4%

    function truePoint(i) {
      return {
        x: 62 + i * (736 / 30),
        y: 196 + 50 * Math.sin(i * 0.24) + 15 * Math.sin(i * 0.11 + 0.5)
      };
    }
    function factorAt(i) { return i <= 1 ? 1 : Math.pow(1.135, i - 1); }
    function predPoint(i) {
      const t = truePoint(i);
      if (i === 0) return { x: t.x, y: t.y };
      if (mode === 'teacher') {
        return { x: t.x, y: t.y - 5 + 1.5 * Math.sin(i * 0.8) };
      }
      const f = factorAt(i);
      return {
        x: t.x + Math.min(26, (f - 1) * 0.7),
        y: clamp(t.y - 5 - (f - 1) * 2.1, 26, 346)
      };
    }
    function pathOf(fn, n) {
      let d = '';
      for (let i = 0; i <= n; i++) {
        const p = fn(i);
        d += (i === 0 ? 'M' : ' L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      }
      return d;
    }

    function draw() {
      const n = +stepEl.value;
      const full = pathOf(truePoint, 30);
      const tr = pathOf(truePoint, n);
      const pr = pathOf(predPoint, n);
      const te = truePoint(n), pe = predPoint(n);
      const f = factorAt(n);
      let s = '<rect width="860" height="380" fill="#fffdf8"/>';
      s += '<g opacity=".18">';
      for (let gx = 62; gx <= 800; gx += 73.6) s += '<line x1="' + gx.toFixed(1) + '" y1="28" x2="' + gx.toFixed(1) + '" y2="338" stroke="#1d2b3a" stroke-width="1.5"/>';
      for (let gy = 60; gy <= 340; gy += 56) s += '<line x1="46" y1="' + gy + '" x2="822" y2="' + gy + '" stroke="#1d2b3a" stroke-width="1.5"/>';
      s += '</g>';
      s += '<line x1="46" y1="338" x2="824" y2="338" stroke="#1d2b3a" stroke-width="3"/><line x1="46" y1="28" x2="46" y2="338" stroke="#1d2b3a" stroke-width="3"/>';
      s += '<text x="56" y="26" font-size="20" font-weight="900" fill="#145e70">真实路线</text>';
      s += '<line x1="140" y1="20" x2="174" y2="20" stroke="#d95422" stroke-width="6" stroke-dasharray="7 5" stroke-linecap="round"/>';
      s += '<text x="182" y="26" font-size="20" font-weight="900" fill="#b23e13">小悟想的未来</text>';
      s += '<text x="818" y="26" text-anchor="end" font-size="20" font-weight="900" fill="' + (mode === 'teacher' ? '#145e70' : '#b23e13') + '">' +
           (mode === 'teacher' ? '训练：老师每一步都喂真值' : '实战：从第 2 步起吃自己的输出') + '</text>';
      // 全部真实路线淡影
      s += '<path d="' + full + '" fill="none" stroke="#1f7c91" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".16"/>';
      s += '<path d="' + tr + '" fill="none" stroke="#1f7c91" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>';
      s += '<path d="' + pr + '" fill="none" stroke="#d95422" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="12 8"/>';
      if (mode === 'free' && n >= 3) {
        s += '<line x1="' + pe.x.toFixed(1) + '" y1="' + pe.y.toFixed(1) + '" x2="' + te.x.toFixed(1) + '" y2="' + te.y.toFixed(1) + '" stroke="#b23e13" stroke-width="3.5" stroke-dasharray="4 5"/>';
        const my = (pe.y + te.y) / 2;
        s += '<rect x="' + Math.min(pe.x + 12, 742).toFixed(1) + '" y="' + (my - 18).toFixed(1) + '" width="72" height="32" rx="12" fill="#fbe1d2" stroke="#d95422" stroke-width="2.5"/>';
        s += '<text x="' + Math.min(pe.x + 48, 778).toFixed(1) + '" y="' + (my + 5).toFixed(1) + '" text-anchor="middle" font-size="20" font-weight="900" fill="#b23e13">偏差</text>';
      }
      s += '<circle cx="' + te.x.toFixed(1) + '" cy="' + te.y.toFixed(1) + '" r="8" fill="#1f7c91" stroke="#fffaf0" stroke-width="3"/>';
      s += '<circle cx="' + pe.x.toFixed(1) + '" cy="' + pe.y.toFixed(1) + '" r="8" fill="#d95422" stroke="#fffaf0" stroke-width="3"/>';
      [0, 10, 20, 30].forEach(function (i) {
        const p = truePoint(i);
        s += '<text x="' + p.x.toFixed(1) + '" y="360" text-anchor="middle" font-size="20" font-weight="800" fill="#7e8a97">第 ' + (i === 0 ? 1 : i) + ' 步</text>';
      });
      svg.innerHTML = s;

      setText('#dyn-step-val', '第 ' + n + ' 步');
      setText('#dyn-step-n', String(n));
      const errEl = $('#dyn-err'), msg = $('#dyn-msg');
      if (mode === 'teacher') {
        setText(errEl, '约 4%');
        setFeedback(msg, 'info', '训练时每一步都有人告诉它正确答案，路线贴得紧紧的，单步误差只有约 4%。');
      } else if (n === 1) {
        setText(errEl, '约 4%');
        setFeedback(msg, 'info', '第 1 步：输入还是真值，和老师模式一样稳。再往后拖一步看看。');
      } else {
        const factorTxt = f >= 35 ? Math.round(f) + ' 倍' : f.toFixed(1) + ' 倍';
        setText(errEl, factorTxt);
        if (n <= 8) setFeedback(msg, 'warn', '第 ' + n + ' 步：从第 2 步起，它接到的是自己上一步的输出，小偏差开始积累。');
        else if (n <= 20) setFeedback(msg, 'warn', '第 ' + n + ' 步：误差滚起来了！它从来没练过“错了怎么改回来”。');
        else if (n < 30) setFeedback(msg, 'warn', '第 ' + n + ' 步：越推越偏！同一个模型，自由运行时的偏差已是老师模式的 ' + factorTxt + '。');
        else setFeedback(msg, 'warn', '第 30 步：偏差约 39 倍！单步准确率高，不等于长时程可靠。这就是“第二步问题”。');
      }
    }

    seg.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-mode]');
      if (!b) return;
      mode = b.getAttribute('data-mode');
      $$('button', seg).forEach(function (x) { x.classList.toggle('on', x === b); });
      draw();
    });
    on(stepEl, 'input', draw);
    draw();
  })();

  /* ============================================================
     15 · Dreamer：把练习搬进梦里
     ============================================================ */
  (function initDream() {
    const pRange = $('#bk-p');
    if (!pRange) return;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const ptsG = $('#bk-pts');
    const msg = $('#bk-msg');
    const TARGET = 6, MAXR = 10;
    let guess = null, busy = false, flashT = null;
    const score = { hits: 0, games: 0 };
    const pPct = () => +pRange.value;

    function resetBoard() {
      if (ptsG) ptsG.innerHTML = '';
      setText('#bk-round', '0');
      setText('#bk-days-live', '0.0');
      setText('#bk-skill-live', '0.0');
      const bar = $('#bk-bar');
      if (bar) bar.style.width = '0%';
      setText('#bk-days', '?');
      setText('#bk-status', '\u8fd8\u6ca1\u7ec3');
    }

    function addPt(x, y, kind) {
      if (!ptsG) return;
      let el;
      if (kind === 'real') {
        el = document.createElementNS(SVG_NS, 'circle');
        el.setAttribute('cx', x); el.setAttribute('cy', y); el.setAttribute('r', 7);
        el.setAttribute('fill', '#1f7c91');
      } else {
        const s = 8.5;
        el = document.createElementNS(SVG_NS, 'path');
        el.setAttribute('d', 'M' + x + ' ' + (y - s) + ' L' + (x + s) + ' ' + y + ' L' + x + ' ' + (y + s) + ' L' + (x - s) + ' ' + y + ' Z');
        el.setAttribute('fill', kind === 'bad' ? '#b23e13' : '#d95422');
      }
      el.setAttribute('stroke', '#1d2b3a');
      el.setAttribute('stroke-width', '2.5');
      ptsG.appendChild(el);
    }

    function flash(text, color) {
      const el = $('#bk-label');
      if (!el) return;
      el.textContent = text;
      el.setAttribute('fill', color);
      el.setAttribute('opacity', '1');
      if (flashT) clearTimeout(flashT);
      flashT = setTimeout(() => el.setAttribute('opacity', '0'), 520);
    }

    function pickGuess(g) {
      guess = g;
      const yb = $('#bk-yes'), nb = $('#bk-no');
      if (yb) yb.classList.toggle('sel', g === true);
      if (nb) nb.classList.toggle('sel', g === false);
      setFeedback(msg, 'info', (g ? '\u4f60\u731c\uff1a\u80fd 8 \u5929\u5185\u7ec3\u5b8c\u3002' : '\u4f60\u731c\uff1a8 \u5929\u5185\u7ec3\u4e0d\u5b8c\u3002') + '\u5fc3\u91cc\u7b97\u4e00\u7b97\u5e73\u5747\u6bcf\u8f6e\u8d5a\u51e0\u5206\uff0c\u518d\u6309\u300c\u5f00\u59cb\u7ec3\u4e60\u300d\u9a8c\u8bc1\u3002');
    }

    function run() {
      if (busy) return;
      if (guess === null) {
        setFeedback(msg, 'warn', '\u5148\u731c\u4e00\u731c\uff1a\u8fd9\u4e2a\u6bd4\u4f8b\u80fd 8 \u5929\u5185\u7ec3\u5b8c\u5417\uff1f\u70b9\u300c\u80fd\u7ec3\u5b8c\u300d\u6216\u300c\u7ec3\u4e0d\u5b8c\u300d\u518d\u5f00\u7ec3\u3002');
        return;
      }
      busy = true;
      resetBoard();
      const p = pPct() / 100;
      const runBtn = $('#bk-run');
      if (runBtn) runBtn.disabled = true;
      let skill = 0, days = 0, r = 0, nReal = 0, nDream = 0, nBad = 0, done = false;
      setFeedback(msg, 'info', '\u5f00\u7ec3\uff01\u771f\u8bfe +1 \u5206\u82b1 1 \u5929\uff0c\u68a6\u8bfe +0.5 \u5206\u53ea\u82b1 0.2 \u5929\uff0c\u68a6\u8bfe\u6709\u4e09\u6210\u6982\u7387\u5b66\u6b6a\u3002');
      function finish() {
        setText('#bk-days', n1(days));
        setText('#bk-status', done ? '\u7ec3\u5b8c' : '\u6ca1\u7ec3\u5b8c');
        score.games++;
        const hit = guess === done;
        if (hit) score.hits++;
        setText('#bk-score', '\u5bf9 ' + score.hits + ' / \u7ec3 ' + score.games + ' \u6b21');
        const gain = (1 - p) * 1 + p * 0.2;
        const m = (hit ? '\u731c\u5bf9\u4e86\uff01' : '\u731c\u9519\u4e86\uff01') +
          ' \u8fd9\u5c40\u7528\u4e86 ' + n1(days) + ' \u5929\uff1a\u771f\u8bfe ' + nReal + ' \u5802\u3001\u68a6\u8bfe ' + nDream + ' \u5802\uff08\u5176\u4e2d\u5b66\u6b6a ' + nBad + ' \u5802\uff09\u3002' +
          ' \u5e73\u5747\u6bcf\u8f6e\u671f\u671b\u6536\u76ca =\uff081-p\uff09\u00d71 + p\u00d70.2 = ' + gain.toFixed(2) + ' \u5206/\u8f6e\uff0c\u548c\u771f\u8bfe\u6bcf\u5929 1 \u5206\u6253\u5e73\uff0c\u5dee\u522b\u5728\u68a6\u8bfe\u5ffd\u5feb\u5ffd\u6162\u3002';
        setFeedback(msg, hit ? 'good' : 'warn', m);
        if (runBtn) runBtn.disabled = false;
        busy = false;
      }
      function step() {
        r++;
        let kind;
        if (Math.random() < p) {
          kind = 'dream'; nDream++; days += 0.2;
          if (Math.random() < 0.3) { kind = 'bad'; nBad++; skill = Math.max(0, skill - 0.5); }
          else skill += 0.5;
        } else { kind = 'real'; nReal++; days += 1; skill += 1; }
        setText('#bk-round', String(r));
        setText('#bk-days-live', n1(days));
        setText('#bk-skill-live', n1(skill));
        const bar = $('#bk-bar');
        if (bar) bar.style.width = clamp(skill / TARGET * 100, 0, 100).toFixed(1) + '%';
        addPt(50 + r * 59, 170 - clamp(skill, 0, 6) * 23, kind);
        if (kind === 'real') flash('\u771f\u8bfe +1', '#1f7c91');
        else if (kind === 'bad') flash('\u5b66\u6b6a -0.5', '#b23e13');
        else flash('\u68a6\u8bfe +0.5', '#d95422');
        if (skill >= TARGET) { done = true; finish(); return; }
        if (r >= MAXR) { finish(); return; }
        setTimeout(step, 210);
      }
      step();
    }

    on($('#bk-yes'), 'click', () => pickGuess(true));
    on($('#bk-no'), 'click', () => pickGuess(false));
    on($('#bk-run'), 'click', run);
    on(pRange, 'input', () => setText('#bk-p-val', pPct() + '%'));
    resetBoard();
  })();



  /* ============================================================
     16 · 梦境不确定性旋钮
     ============================================================ */
  (function initFire() {
    const range = $('#fire-slider');
    if (!range) return;
    /* 和 s8 同一套 20 回合躲火球游戏：温度 0 时梦里 20、现实 2；调到中间是梦里 11、现实 17；太高两边都散 */
    function scores(s) {
      let dream, real;
      if (s <= 35) {
        dream = 20 - 0.04 * s;
        real = 2 + 0.08 * s;
      } else if (s < 50) {
        const t = (s - 35) / 15;
        dream = 18.6 + (11 - 18.6) * t;
        real = 4.8 + (17 - 4.8) * t;
      } else if (s <= 65) {
        const t = (s - 50) / 15;
        dream = 11 + 1.5 * Math.sin(Math.PI * t);
        real = 17 + 1.5 * Math.sin(Math.PI * t);
      } else {
        const t = (s - 65) / 35;
        dream = 12.5 - 10.5 * t;
        real = 18.5 - 15.5 * t;
      }
      return { dream: clamp(dream, 0, 20), real: clamp(real, 0, 20) };
    }
    function draw() {
      const s = +range.value;
      const sc = scores(s);
      const d = Math.round(sc.dream), r = Math.round(sc.real);
      setText('#fire-val', String(s));
      setText('#fire-dream-val', String(d));
      setText('#fire-real-val', String(r));
      const df = $('#fire-dream-fill'), rf = $('#fire-real-fill');
      if (df) df.style.width = (d / 20 * 100) + '%';
      if (rf) rf.style.width = (r / 20 * 100) + '%';
      const m = $('#fire-msg');
      if (s <= 35) setFeedback(m, 'warn', '温度太低：模型总给最可能的那个答案，躲在角落的把戏每次都灵。梦里刷到 ' + d + ' 分，现实只有 ' + r + ' 分左右。这就是“火球策略”。');
      else if (s <= 65) setFeedback(m, 'good', '刚刚好：同一个动作的结果不再百分百确定，钻空子的把戏时灵时不灵，梦里的任务还讲得通。');
      else setFeedback(m, 'warn', '温度太高：采样太乱，梦里的规则也散了。梦里 ' + d + ' 分、现实 ' + r + ' 分，两边都学不到东西。');
    }
    on(range, 'input', draw);
    draw();
  })();

  /* ============================================================
     17 · JEPA 小球分筐平方误差实验（s17）
     ============================================================ */
  (function initJepa() {
    const btn = $('#jepa-toss'), dots = $('#jepa-dots'), verdict = $('#jepa-verdict');
    if (!btn || !dots) return;
    const ball = $('#jepa-ball');
    const cards = $$('.jepa-guess');
    let outcomes = [];

    function initDots() {
      let html = '';
      for (let i = 0; i < 20; i++) html += '<i></i>';
      dots.innerHTML = html;
    }

    function renderDots() {
      dots.innerHTML = outcomes.map(function (left) {
        return '<i class="' + (left ? 'left' : 'right') + '"></i>';
      }).join('');
    }

    function setCard(key, errText, hitText) {
      setText('#jepa-' + key + '-err', errText);
      setText('#jepa-' + key + '-hit', hitText);
    }

    function toss() {
      outcomes = [];
      for (let i = 0; i < 20; i++) outcomes.push(Math.random() < 0.5);
      const L = outcomes.filter(Boolean).length;
      const R = 20 - L;
      const leftErr = 4 * R / 20;
      const rightErr = 4 * L / 20;
      const meanErr = 1;
      const minErr = Math.min(leftErr, meanErr, rightErr);

      setCard('left', leftErr.toFixed(2) + ' 米²', L + ' 次');
      setCard('mean', '1.00 米²', '0 次');
      setCard('right', rightErr.toFixed(2) + ' 米²', R + ' 次');
      setText('#jepa-left-count', L + ' 次');
      setText('#jepa-right-count', R + ' 次');
      renderDots();
      if (ball) ball.setAttribute('transform', outcomes[19] ? 'translate(200 170)' : 'translate(700 170)');

      const errs = { left: leftErr, mean: meanErr, right: rightErr };
      cards.forEach(function (c) {
        const key = c.getAttribute('data-guess');
        c.classList.toggle('best', Math.abs(errs[key] - minErr) < 1e-9);
        c.classList.toggle('never', key === 'mean');
      });

      const meanLowest = meanErr < leftErr - 1e-9 && meanErr < rightErr - 1e-9;
      let html, lowestKey = 'mean';
      if (meanLowest) {
        html = '判定：<b>取平均误差最低（1.00 米²）</b>，可球 20 次一次也没停在 0 米；押左、押右误差更高，却真的猜中过。平方误差挑出的“最保险答案”现实里不存在，所以 JEPA 改在描述空间里预测。';
      } else {
        const lowNames = [];
        if (Math.abs(leftErr - minErr) < 1e-9) lowNames.push('押左筐');
        if (Math.abs(rightErr - minErr) < 1e-9) lowNames.push('押右筐');
        if (Math.abs(meanErr - minErr) < 1e-9) lowNames.push('取平均');
        lowestKey = Math.abs(leftErr - minErr) < 1e-9 ? 'left' : (Math.abs(rightErr - minErr) < 1e-9 ? 'right' : 'mean');
        html = '判定：这一轮误差最低的是<b>' + lowNames.join('和') + '（' + minErr.toFixed(2) + ' 米²）</b>。可取平均每次误差都是 1.00 米²、猜中 0 次，0 米一次也没出现。平方误差挑出的“最保险答案”可能现实里不存在，所以 JEPA 改在描述空间里预测。';
      }
      setFeedback(verdict, 'warn', '<span>' + html + '</span>');
      if (verdict) {
        verdict.dataset.leftErr = leftErr.toFixed(2);
        verdict.dataset.meanErr = '1.00';
        verdict.dataset.rightErr = rightErr.toFixed(2);
        verdict.dataset.leftHit = String(L);
        verdict.dataset.meanHit = '0';
        verdict.dataset.rightHit = String(R);
        verdict.dataset.lowest = lowestKey;
      }
      btn.textContent = '再抛 20 次';
    }

    initDots();
    on(btn, 'click', toss);
  })();

  /* ============================================================
     18 · JEPA 塌缩侦探实验（s18）
     ============================================================ */
  (function initCollapse() {
    const btn = $('#pr-ask');
    if (!btn) return;
    const cheatSvg = $('#pr-cheat'), spreadSvg = $('#pr-spread');
    const IMGS = [
      { c: '#d95422', s: 0 }, { c: '#d95422', s: 1 }, { c: '#d95422', s: 2 },
      { c: '#1f7c91', s: 0 }, { c: '#1f7c91', s: 1 }, { c: '#1f7c91', s: 2 }
    ];
    /* 两道探针题：① 同形不同色问颜色（横线）② 同色不同形问形状（竖线） */
    const QS = [
      { a: 0, b: 3, stroke: '#b23e13' },
      { a: 0, b: 1, stroke: '#145e70', dash: true }
    ];
    const spreadPos = i => ({ x: IMGS[i].c === '#d95422' ? 72 : 168, y: 35 + IMGS[i].s * 50 });

    function grid() {
      let g = '';
      for (let x = 20; x <= 220; x += 25) g += '<line x1="' + x + '" y1="10" x2="' + x + '" y2="160" stroke="#e4d9c2" stroke-width="1.5"/>';
      for (let y = 10; y <= 160; y += 25) g += '<line x1="20" y1="' + y + '" x2="220" y2="' + y + '" stroke="#e4d9c2" stroke-width="1.5"/>';
      return g;
    }
    /* 点云里的点用图本身的形状画：圆/方/三角，无边框 */
    function dot(x, y, im) {
      const f = 'fill="' + im.c + '"';
      if (im.s === 0) return '<circle cx="' + x + '" cy="' + y + '" r="9" ' + f + '/>';
      if (im.s === 1) return '<rect x="' + (x - 8) + '" y="' + (y - 8) + '" width="16" height="16" rx="3" ' + f + '/>';
      return '<path d="M' + x + ' ' + (y - 10) + ' L' + (x + 9.5) + ' ' + (y + 7) + ' L' + (x - 9.5) + ' ' + (y + 7) + ' Z" ' + f + '/>';
    }
    function drawClouds() {
      if (!cheatSvg || !spreadSvg) return;
      let h = grid();
      h += '<circle cx="120" cy="85" r="17" fill="none" stroke="#b23e13" stroke-width="2.5" stroke-dasharray="5 5"/>';
      h += '<circle cx="120" cy="85" r="9" fill="#6c59ae"/>';
      h += '<text x="120" y="132" text-anchor="middle" font-size="20" font-weight="800" fill="#5a6b7a">6 张图压在同一点</text>';
      cheatSvg.innerHTML = h + '<g id="pr-cheat-links"></g>';
      h = grid();
      IMGS.forEach(function (im, i) { const p = spreadPos(i); h += dot(p.x, p.y, im); });
      spreadSvg.innerHTML = h + '<g id="pr-spread-links"></g>';
    }
    function ask() {
      drawClouds();
      const cl = $('#pr-cheat-links');
      if (cl) cl.innerHTML = '<path d="M106 71 L134 99 M134 71 L106 99" stroke="#b23e13" stroke-width="4" stroke-linecap="round"/>' +
        '<text x="120" y="160" text-anchor="middle" font-size="20" font-weight="900" fill="#b23e13">0 / 2 题：连不出</text>';
      const sl = $('#pr-spread-links');
      if (sl) sl.innerHTML = QS.map(function (q, i) {
        const a = spreadPos(q.a), b = spreadPos(q.b);
        return '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + q.stroke + '" stroke-width="3.5"' + (q.dash ? ' stroke-dasharray="7 6"' : '') + ' stroke-linecap="round"/>' +
          (i === 0 ? '<text x="120" y="26" text-anchor="middle" font-size="18" font-weight="900" fill="' + q.stroke + '">①</text>'
            : '<text x="55" y="65" text-anchor="middle" font-size="18" font-weight="900" fill="' + q.stroke + '">②</text>');
      }).join('') + '<text x="120" y="160" text-anchor="middle" font-size="20" font-weight="900" fill="#145e70">2 / 2 题：全连得出</text>';
      const bc = $('#pr-bar-c'), bs = $('#pr-bar-s');
      if (bc) bc.style.width = '0%';
      if (bs) bs.style.width = '100%';
      setText('#pr-n-c', '0 / 2 题');
      setText('#pr-n-s', '2 / 2 题');
      setFeedback($('#pr-fb'), 'good', '防塌缩版两道都答出：颜色分左右、形状分上下；作弊版全压在同一点，一道也答不出。');
    }
    on(btn, 'click', ask);
    drawClouds();
  })();

  /* ============================================================
     19 · 方向盘测试（演示实验：未来真按指令分叉吗）
     ============================================================ */
  (function initSteer() {
    const newBtn = $('#steer-new');
    if (!newBtn) return;
    const btns = $$('#steer-btns [data-steer]');
    const dumbEl = $('#steer-dumb');
    const sceneChip = $('#steer-scene-chip');
    const svg = $('#steer-svg');
    const gridLines = $('#steer-grid-lines');
    const sceneExtra = $('#steer-scene-extra');
    const modeTag = $('#steer-mode-tag');
    const car = $('#steer-car');
    const trails = {
      left: $('#steer-trail-left'),
      straight: $('#steer-trail-straight'),
      right: $('#steer-trail-right')
    };
    const countEl = $('#steer-count');
    const headingEl = $('#steer-heading');
    const wallEl = $('#steer-wall');
    const wallItem = $('#steer-wall-item');
    const modeEl = $('#steer-mode');
    const msg = $('#steer-msg');

    /* 固定几何：起点在下方中央，车头朝上；每步 30px，左转右转改 40 度 */
    const START = { x: 430, y: 356 };
    const STEP = 30;
    const TURN = 40;
    const MAX_STEPS = 13;
    const COLORS = { left: '#1f7c91', straight: '#d95422', right: '#6c59ae' };
    const NAMES = { left: '左转', straight: '直行', right: '右转' };

    /* 场景四类随机：开阔路口 / 左墙 / 右墙 / 坡道，障碍画成实体 */
    const SCENES = [
      { name: '开阔路口', extra: '' },
      { name: '左墙', extra: '<rect x="188" y="52" width="112" height="300" rx="12" fill="#c9b896" stroke="#8a7a5c" stroke-width="4"/><text x="244" y="212" text-anchor="middle" font-size="20" font-weight="900" fill="#5a4c33">墙</text>' },
      { name: '右墙', extra: '<rect x="560" y="52" width="112" height="300" rx="12" fill="#c9b896" stroke="#8a7a5c" stroke-width="4"/><text x="616" y="212" text-anchor="middle" font-size="20" font-weight="900" fill="#5a4c33">墙</text>' },
      { name: '坡道', extra: '<rect x="330" y="26" width="200" height="76" rx="12" fill="#c9b896" stroke="#8a7a5c" stroke-width="4"/><text x="430" y="74" text-anchor="middle" font-size="20" font-weight="900" fill="#5a4c33">坡</text>' }
    ];
    /* 每个场景对应的障碍区域，车心进入区域即算撞墙 */
    const WALLS = [
      [],
      [{ x1: 188, y1: 52, x2: 300, y2: 352 }],
      [{ x1: 560, y1: 52, x2: 672, y2: 352 }],
      [{ x1: 330, y1: 26, x2: 530, y2: 102 }]
    ];

    let sceneIdx = -1;
    let drawn = 0;
    let done = false;
    const used = { left: false, straight: false, right: false };
    const marks = [];

    function headingText(h) {
      const deg = Math.round(h * 180 / Math.PI);
      const norm = ((deg % 360) + 360) % 360;
      if (norm === 270) return '正上';
      if (norm === 230) return '左上';
      if (norm === 310) return '右上';
      return norm + ' 度';
    }

    /* 一条指令 = 从同一起点独立模拟一次未来：先按指令改朝向，再逐步走到出界或撞墙 */
    function runSim(cmd) {
      const dumb = !!(dumbEl && dumbEl.checked);
      let x = START.x, y = START.y, h = -Math.PI / 2;
      const trail = [[x, y]];
      let crashed = false;
      if (!dumb && cmd === 'left') h -= TURN * Math.PI / 180;
      if (!dumb && cmd === 'right') h += TURN * Math.PI / 180;
      const walls = WALLS[sceneIdx];
      for (let i = 0; i < MAX_STEPS; i++) {
        const nx = x + Math.cos(h) * STEP;
        const ny = y + Math.sin(h) * STEP;
        if (nx < 14 || nx > 846 || ny < 60) break;
        let hit = false;
        for (const w of walls) {
          if (nx >= w.x1 && nx <= w.x2 && ny >= w.y1 && ny <= w.y2) { hit = true; break; }
        }
        if (hit) { crashed = true; break; }
        x = nx; y = ny;
        trail.push([Math.round(x), Math.round(y)]);
      }
      return { x: x, y: y, h: h, trail: trail, crashed: crashed };
    }

    const NS = 'http://www.w3.org/2000/svg';
    function markCrash(p) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', 'translate(' + p[0] + ' ' + p[1] + ')');
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', '16');
      c.setAttribute('fill', '#fbe1d2');
      c.setAttribute('stroke', '#b23e13');
      c.setAttribute('stroke-width', '3');
      const a = document.createElementNS(NS, 'path');
      a.setAttribute('d', 'M-7 -7 L7 7 M7 -7 L-7 7');
      a.setAttribute('stroke', '#b23e13');
      a.setAttribute('stroke-width', '4');
      a.setAttribute('stroke-linecap', 'round');
      g.appendChild(c);
      g.appendChild(a);
      svg.appendChild(g);
      marks.push(g);
    }

    function drawScene() {
      let g = '';
      for (let x = 20; x <= 840; x += 60) g += '<line x1="' + x + '" y1="10" x2="' + x + '" y2="410" stroke="#c8d7bc" stroke-width="2"/>';
      for (let y = 30; y <= 390; y += 60) g += '<line x1="10" y1="' + y + '" x2="850" y2="' + y + '" stroke="#c8d7bc" stroke-width="2"/>';
      gridLines.innerHTML = g;
      sceneExtra.innerHTML = sceneIdx >= 0 ? SCENES[sceneIdx].extra : '';
    }
    drawScene();

    function clearTrails() {
      for (const k in trails) {
        trails[k].setAttribute('points', '');
        trails[k].setAttribute('stroke', COLORS[k]);
      }
      for (const m of marks) m.remove();
      marks.length = 0;
    }

    function resetReads() {
      countEl.textContent = '0 / 3 条';
      headingEl.textContent = '--';
      wallEl.textContent = '--';
      wallItem.classList.remove('hit', 'warn');
    }

    function resetButtons() {
      used.left = false; used.straight = false; used.right = false;
      btns.forEach(function (b) { b.classList.remove('on'); });
    }

    function resetRound() {
      let next = Math.floor(Math.random() * SCENES.length);
      if (SCENES.length > 1 && next === sceneIdx) next = (next + 1) % SCENES.length;
      sceneIdx = next;
      drawn = 0; done = false;
      clearTrails();
      resetButtons();
      drawScene();
      sceneChip.textContent = '场景：' + SCENES[sceneIdx].name;
      car.style.transform = 'translate(' + START.x + 'px, ' + START.y + 'px) rotate(0deg)';
      resetReads();
      setFeedback(msg, 'info', '场景是「' + SCENES[sceneIdx].name + '」。依次按左、直、右，看三个指令各画出什么轨迹。');
    }

    function renderMode() {
      const dumb = !!(dumbEl && dumbEl.checked);
      modeEl.textContent = dumb ? '只会直行' : '正常';
      modeTag.setAttribute('opacity', dumb ? '1' : '0');
      return dumb;
    }

    function runCmd(cmd) {
      if (sceneIdx < 0) { setFeedback(msg, 'warn', '先按「随机抽一个场景」，再按指令。'); return; }
      if (done) { setFeedback(msg, 'info', '三条轨迹都画完了。按「随机抽一个场景」再抽一轮。'); return; }
      if (used[cmd]) { setFeedback(msg, 'info', NAMES[cmd] + '已经画过了，按另一个指令。'); return; }
      const dumb = renderMode();
      const r = runSim(cmd);
      used[cmd] = true;
      drawn += 1;
      const btn = btns.find(function (b) { return b.getAttribute('data-steer') === cmd; });
      if (btn) btn.classList.add('on');
      trails[cmd].setAttribute('points', r.trail.map(function (p) { return p.join(','); }).join(' '));
      const deg = Math.round(r.h * 180 / Math.PI + 90);
      car.style.transform = 'translate(' + Math.round(r.x) + 'px, ' + Math.round(r.y) + 'px) rotate(' + deg + 'deg)';
      countEl.textContent = drawn + ' / 3 条';
      headingEl.textContent = headingText(r.h);
      wallEl.textContent = r.crashed ? '撞了' : '没撞';
      wallItem.classList.toggle('warn', r.crashed);
      wallItem.classList.toggle('hit', !r.crashed);
      if (r.crashed) markCrash(r.trail[r.trail.length - 1]);

      let line;
      if (dumb) {
        line = '「' + NAMES[cmd] + '」指令收下了，但只会直行的模型无视它，照样直直往前。';
      } else if (r.crashed) {
        line = NAMES[cmd] + '指令把车头真的转了过去，可那个方向有障碍，轨迹被挡在障碍前。障碍是场景的一部分，模型照实模拟了。';
      } else {
        line = NAMES[cmd] + '指令把车头转向' + headingText(r.h) + '，轨迹真的分叉了。';
      }
      if (drawn === 3) {
        done = true;
        if (dumb) {
          line = '三个指令叠成同一条直线：模型只回一个未来，规划器没法在里面挑动作。';
          setFeedback(msg, 'warn', line);
          return;
        }
        line += ' 三条轨迹从同一起点分出三个方向，未来真的按指令分叉。';
        setFeedback(msg, 'good', line);
        return;
      }
      setFeedback(msg, dumb ? 'warn' : 'info', line);
    }

    on(newBtn, 'click', resetRound);
    btns.forEach(function (b) {
      on(b, 'click', function () { runCmd(b.getAttribute('data-steer')); });
    });
    on(dumbEl, 'change', function () {
      const dumb = renderMode();
      if (sceneIdx >= 0 && (drawn > 0 || done)) {
        drawn = 0; done = false;
        clearTrails();
        resetButtons();
        resetReads();
        car.style.transform = 'translate(' + START.x + 'px, ' + START.y + 'px) rotate(0deg)';
        setFeedback(msg, dumb ? 'warn' : 'info', dumb
          ? '已切到只会直行：轨迹清空了，再按左、直、右，看三条线叠成一条。'
          : '已切回正常模式：轨迹清空了，模型会真按指令转车。');
      } else {
        setFeedback(msg, dumb ? 'warn' : 'info', dumb
          ? '只会直行模式：接下来按什么指令，模型都无视，只直行。'
          : '回到正常模式：模型会真按指令转车。');
      }
    });
    renderMode();
  })();

  /* ============================================================
     20 · 走开再回头（演示实验：A 有记忆 vs B 只靠当前画面）
     ============================================================ */
  (function initLook() {
    const newBtn = $('#look-new');
    if (!newBtn) return;
    const chip = $('#look-room-chip');
    const away = $('#look-away');
    const itemsA = $('#look-items-a'), itemsB = $('#look-items-b');
    const capA = $('#look-a-caption'), capB = $('#look-b-caption');
    const msg = $('#look-msg');
    const barA = $('#look-bar-a'), barB = $('#look-bar-b');
    const numA = $('#look-bar-a-num'), numB = $('#look-bar-b-num');
    const dotsG = $('#look-dots');

    /* 盲区内物件回头退化，盲区外原样：退化是确定的，随机的是物件摆没摆进盲区 */
    const BLIND = { x: 272, y: 128, r: 56 };
    /* 候选摆放点（房间局部坐标），盲区内三个、盲室外四个 */
    const SLOTS = [
      { x: 76, y: 168 }, { x: 150, y: 196 }, { x: 96, y: 108 },
      { x: 208, y: 168 }, { x: 272, y: 130 }, { x: 268, y: 96 },
      { x: 160, y: 132 }
    ];
    const ITEMS = {
      chair: {
        name: '红椅子',
        svg: function (x, y) {
          return '<g transform="translate(' + x + ' ' + y + ')">' +
            '<ellipse cx="0" cy="34" rx="30" ry="6" fill="rgba(29,43,58,.16)"/>' +
            '<rect x="-22" y="-32" width="44" height="34" rx="10" fill="#d95422" stroke="#1d2b3a" stroke-width="3.5"/>' +
            '<rect x="-18" y="-2" width="36" height="18" rx="7" fill="#e8703f" stroke="#1d2b3a" stroke-width="3"/>' +
            '<path d="M-14 16 V32 M14 16 V32" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round"/>' +
            '<text x="0" y="-40" text-anchor="middle" font-size="20" font-weight="900" fill="#b23e13">红椅子</text></g>';
        }
      },
      ball: {
        name: '黄球',
        svg: function (x, y) {
          return '<g transform="translate(' + x + ' ' + y + ')">' +
            '<ellipse cx="0" cy="26" rx="20" ry="5" fill="rgba(29,43,58,.16)"/>' +
            '<circle cx="0" cy="6" r="20" fill="#f6c744" stroke="#1d2b3a" stroke-width="3.5"/>' +
            '<path d="M-20 6 Q0 -2 20 6" fill="none" stroke="#1d2b3a" stroke-width="2.5"/>' +
            '<text x="0" y="-22" text-anchor="middle" font-size="20" font-weight="900" fill="#8a6d13">黄球</text></g>';
        }
      },
      box: {
        name: '蓝盒子',
        svg: function (x, y) {
          return '<g transform="translate(' + x + ' ' + y + ')">' +
            '<ellipse cx="0" cy="24" rx="22" ry="5" fill="rgba(29,43,58,.16)"/>' +
            '<rect x="-20" y="-14" width="40" height="32" rx="5" fill="#1f7c91" stroke="#1d2b3a" stroke-width="3.5"/>' +
            '<path d="M-20 2 H20 M0 -14 V18" stroke="#1d2b3a" stroke-width="2.5"/>' +
            '<text x="0" y="-22" text-anchor="middle" font-size="20" font-weight="900" fill="#145e70">蓝盒子</text></g>';
        }
      },
      cushion: {
        name: '星星靠垫',
        svg: function (x, y) {
          return '<g transform="translate(' + x + ' ' + y + ')">' +
            '<ellipse cx="0" cy="22" rx="24" ry="5" fill="rgba(29,43,58,.16)"/>' +
            '<rect x="-22" y="-10" width="44" height="28" rx="10" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="3.5"/>' +
            '<use href="#star" x="-11" y="-6" width="22" height="22"/>' +
            '<text x="0" y="-18" text-anchor="middle" font-size="20" font-weight="900" fill="#4b3b8c">星星靠垫</text></g>';
        }
      }
    };
    const KEYS = Object.keys(ITEMS);
    function degSvg(x, y) {
      return '<g transform="translate(' + x + ' ' + y + ')">' +
        '<ellipse cx="0" cy="24" rx="26" ry="5" fill="rgba(29,43,58,.12)"/>' +
        '<circle cx="0" cy="4" r="15" fill="rgba(139,151,165,.35)"/>' +
        '<rect x="-24" y="-16" width="48" height="40" rx="10" fill="none" stroke="#8b97a5" stroke-width="3" stroke-dasharray="7 7"/>' +
        '<path d="M-14 4 Q-7 -4 0 4 Q7 12 14 4" fill="none" stroke="#8b97a5" stroke-width="3" stroke-linecap="round"/>' +
        '<text x="0" y="-22" text-anchor="middle" font-size="20" font-weight="900" fill="#8b97a5">变糊了</text></g>';
    }
    function inBlind(p) {
      const dx = p.x - BLIND.x, dy = p.y - BLIND.y;
      return dx * dx + dy * dy <= BLIND.r * BLIND.r;
    }
    function crisp(it) { return ITEMS[it.key].svg(it.x, it.y); }

    let round = null;
    let roundNo = 0;
    let busy = false;
    const rec = { a: { kept: 0, total: 0 }, b: { kept: 0, total: 0 } };
    const dotLog = [];

    function renderBars() {
      const maxT = Math.max(rec.a.total, rec.b.total, 1);
      [[barA, numA, rec.a], [barB, numB, rec.b]].forEach(function (pair) {
        const h = Math.round(pair[2].kept / maxT * 78);
        pair[0].setAttribute('y', String(104 - h));
        pair[0].setAttribute('height', String(h));
        pair[1].setAttribute('y', String(104 - h - 8));
        pair[1].textContent = pair[2].kept + ' / ' + pair[2].total;
      });
    }
    function renderDots() {
      const show = dotLog.slice(-17);
      let g = '';
      show.forEach(function (lost, i) {
        g += '<circle cx="' + (26 + i * 15) + '" cy="142" r="5.5" fill="' + (lost ? '#d95422' : '#1f7c91') + '" stroke="#1d2b3a" stroke-width="2"/>';
      });
      dotsG.innerHTML = g;
    }

    function finishRound() {
      const total = round.length;
      const lost = round.filter(function (it) { return it.blind; });
      rec.a.kept += total; rec.a.total += total;
      rec.b.kept += total - lost.length; rec.b.total += total;
      itemsA.innerHTML = round.map(crisp).join('');
      itemsB.innerHTML = round.map(function (it) {
        return it.blind ? degSvg(it.x, it.y) : crisp(it);
      }).join('');
      capA.textContent = '回头：还是原来那 ' + total + ' 件，世界没散架。';
      capB.textContent = lost.length
        ? '回头：盲区里 ' + lost.length + ' 件变糊了。'
        : '回头：没物件落进盲区，都还在。';
      dotLog.push(lost.length > 0);
      renderBars();
      renderDots();
      away.style.display = 'none';
      busy = false;
      if (lost.length) {
        setFeedback(msg, 'warn', 'A 房 ' + total + ' 件全在，没散架。B 房 ' + lost.map(function (it) { return ITEMS[it.key].name; }).join('、') + ' 落进盲区，回头变糊了：规则是确定的，落进盲区就退化。');
      } else {
        setFeedback(msg, 'good', 'A 房 ' + total + ' 件全在，没散架。这轮物件碰巧都没落进盲区，B 房也全在；多测几轮，看 B 房散架。');
      }
    }

    function newRound() {
      if (busy) { setFeedback(msg, 'info', '这一轮还在演，等回头看完再按。'); return; }
      busy = true;
      roundNo += 1;
      const k = 2 + Math.floor(Math.random() * 2);
      const keys = KEYS.slice();
      for (let i = keys.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = keys[i]; keys[i] = keys[j]; keys[j] = t;
      }
      const slots = SLOTS.map(function (p, i) { return i; });
      for (let i = slots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = slots[i]; slots[i] = slots[j]; slots[j] = t;
      }
      round = [];
      for (let i = 0; i < k; i++) {
        const p = SLOTS[slots[i]];
        round.push({ key: keys[i], x: p.x, y: p.y, blind: inBlind(p) });
      }
      const html = round.map(crisp).join('');
      itemsA.innerHTML = html;
      itemsB.innerHTML = html;
      capA.textContent = '摆好了：' + round.map(function (it) { return ITEMS[it.key].name; }).join('、') + '。';
      capB.textContent = '同一批物件，摆在同一个位置。';
      chip.textContent = '回合 ' + roundNo + '：摆了 ' + k + ' 件';
      away.style.display = 'none';
      setFeedback(msg, 'info', '两间房摆了同样的 ' + k + ' 件，蓝圈是盲区。一秒后小悟转身走开。');
      setTimeout(function () {
        away.style.display = '';
        setFeedback(msg, 'info', '小悟转过身去看树，两间房都不在画面里了。');
        setTimeout(finishRound, 1000);
      }, 1100);
    }

    on(newBtn, 'click', newRound);
    renderBars();
    renderDots();
  })();


  /* ============================================================
     21 · 长时程：谁先失守
     ============================================================ */
  (function initHorizon() {
    const range = $('#h-range');
    if (!range) return;
    const scene = $('#h-scene'), msg = $('#h-msg'), quality = $('#h-quality');
    const PROPS = [
      { key: 'action', breakAt: 11, fail: '不听' },
      { key: 'physics', breakAt: 61, fail: '飘了' },
      { key: 'identity', breakAt: 251, fail: '换了' },
      { key: 'texture', breakAt: 601, fail: '糊了' }
    ];
    function draw() {
      const n = +range.value;
      let stage = 0;
      if (n >= 601) stage = 5;
      else if (n >= 251) stage = 4;
      else if (n >= 61) stage = 3;
      else if (n >= 11) stage = 2;
      for (let s = 1; s <= 5; s++) scene.classList.toggle('stage-' + s, s === stage);

      setText('#h-step-n', String(n));
      if (n >= 601) setText('#h-quality', '单帧画质：开始发糊');
      else if (n >= 251) setText('#h-quality', '单帧画质：仍清晰');
      else setText('#h-quality', '单帧画质：依然漂亮');

      PROPS.forEach(function (p) {
        const wrap = $('#hp-' + p.key);
        const fill = $('#hp-' + p.key + '-fill');
        const status = $('#hp-' + p.key + '-status');
        const broken = n >= p.breakAt;
        if (wrap) wrap.classList.toggle('broken', broken);
        if (fill) {
          const w = broken ? clamp(90 - ((n - p.breakAt) / (1000 - p.breakAt)) * 78, 12, 90) : 100;
          fill.style.width = w.toFixed(1) + '%';
        }
        if (status) status.textContent = broken ? p.fail : '稳';
      });

      if (n <= 10) {
        setFeedback(msg, '', '第 ' + n + ' 步：刚出发，动作、物理、身份、纹理四项都还稳。');
      } else if (n <= 60) {
        setFeedback(msg, 'warn', '第 ' + n + ' 步：动作先失守！你让它“向前走”，画面里的指令却开始被打叉、不听使唤。');
      } else if (n <= 250) {
        setFeedback(msg, 'warn', '第 ' + n + ' 步：物理也失守了！球飘起来，重力像消失了一样，碰撞和下落都不再讲道理。');
      } else if (n <= 600) {
        setFeedback(msg, 'warn', '第 ' + n + ' 步：身份失守！同一把红椅子，沿着时间慢慢变成了蓝色圆凳。');
      } else {
        setFeedback(msg, 'warn', '第 ' + n + ' 步：纹理也糊了、画面发虚。可单看任意一帧，还是很难发现世界早就散了。');
      }
    }
    on(range, 'input', draw);
    draw();
  })();

  /* ============================================================
     22 · 五问清单
     ============================================================ */
  (function initFive() {
    const items = $$('.five-item');
    if (!items.length) return;
    items.forEach(function (it) {
      on(it, 'click', function () {
        const wasOpen = it.classList.contains('open');
        items.forEach(function (x) { x.classList.remove('open'); });
        if (!wasOpen) it.classList.add('open');
      });
    });
  })();

  /* ============================================================
     23 · 物理 AI：Mode-1 vs Mode-2
     ============================================================ */
  (function initMode() {
    const seg = $('#mode-seg');
    if (!seg) return;
    const m1 = $('#mode1-svg'), m2 = $('#mode2-svg'), desc = $('#mode-desc');
    const TEXT = {
      '1': '<b>Mode-1 反应式：</b>快、稳、便宜，但只会熟路，换个新环境容易抓瞎。',
      '2': '<b>Mode-2 世界模型式：</b>先编码成状态，再在世界模型里试候选动作、比较后果后选。慢一点，但能迁移，也能回答“如果我这样做会怎样”。'
    };
    function show(m) {
      $$('button', seg).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === m); });
      if (m1) m1.style.display = m === '1' ? '' : 'none';
      if (m2) m2.style.display = m === '2' ? '' : 'none';
      if (desc) desc.innerHTML = TEXT[m];
    }
    seg.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-mode]');
      if (b) show(b.getAttribute('data-mode'));
    });
    show('1');
  })();

  /* ============================================================
     25 · 通关小测验
     ============================================================ */
  (function initQuiz() {
    const body = $('#quiz-body');
    if (!body) return;
    const LETTERS = ['A', 'B', 'C', 'D'];
    const QUIZ = [
      {
        q: '公式 s<sub>t</sub>, a<sub>t</sub> → s<sub>t+1</sub> 看起来一样，五种“世界模型”最大的分歧是什么？',
        opts: [
          '用不用神经网络',
          '拿什么放进 s：像素、3D 几何、紧凑状态，还是嵌入向量',
          '训练时用不用显卡',
          '能不能画出漂亮的图'
        ],
        a: 1,
        speech: '第一题：先问它输出什么。',
        explain: '公式骨架相同，分歧就在 s 里放什么。先问“它输出什么”，就能分清渲染器、模拟器、动力学模型、表征和隐式模型这五种。'
      },
      {
        q: '路口左转、右转各有一半可能。用平方误差训练的确定性像素预测器，最“保险”的输出是什么？',
        opts: [
          '一定左转',
          '一定右转',
          '左右各一半的平均，一辆不存在的“幽灵车”',
          '每次随机猜一个'
        ],
        a: 2,
        speech: '第二题：两个未来取平均，会得到什么？',
        explain: '平方误差奖励“平均”：猜混合答案每次只错一点，比押注单边被重罚更划算。可这辆幽灵车既不是左转也不是右转，永远不会发生。'
      },
      {
        q: '训练时老师每一步都喂真值，单步误差只有 4%；为什么一上场自己走 30 步，偏差可能变成 39 倍？',
        opts: [
          '模型参数在实战时偷偷变了',
          '从第 2 步起，它吃的是自己上一步的输出，小误差会滚雪球',
          '实战时电脑运行得更慢',
          '老师忘了把正确答案关掉'
        ],
        a: 1,
        speech: '第三题：老师喂真值，和吃自己的输出，差在哪？',
        explain: '这叫“第二步问题”：训练时见到的输入，和自由运行时接到的输入根本不是一回事。它从来没练过“错了怎么改回来”。'
      },
      {
        q: 'JEPA 里的“塌缩（collapse）”指的是什么？',
        opts: [
          '图片被压得太小，看不清了',
          '预测器把未来想得太悲观',
          '编码器把所有输入都压成同一个点：损失变成 0，描述里却什么信息都没有',
          '解码器画不出像素'
        ],
        a: 2,
        speech: '第四题：损失为 0，一定是学好了吗？',
        explain: '预测目标由编码器自己产生，所以它可能“作弊”把所有输入变成同一个点。嵌入损失为 0 不等于学到了东西，必须用探针去读出信息。'
      },
      {
        q: '给视频模型加上方向键，为什么还要做“方向盘测试”？',
        opts: [
          '看生成的画面够不够清晰',
          '固定同一个开头，只改左 / 直 / 右指令，看未来是否真的分叉',
          '测试模型生成视频有多快',
          '看它能不能背下训练视频'
        ],
        a: 1,
        speech: '第五题：能按方向键，就等于能控制吗？',
        explain: '能收下动作输入，不等于真的能控制。如果三条指令都走同一条路，你拿到的只是同一个未来被展示了三次，并没有拿到三个不同的“如果”。'
      },
      {
        q: '在梦里训练时，为什么 Ha 和 Schmidhuber 要调高预测温度、给场景加随机化？',
        opts: [
          '为了让智能体在梦里更舒服',
          '为了让梦境画面更好看',
          '让躲在角落之类的奖励漏洞时灵时不灵，逼它学出现实里也管用的本领',
          '因为模型算不动太完美的梦'
        ],
        a: 2,
        speech: '第六题：梦太甜，会养出什么策略？',
        explain: '梦太甜、太确定时，智能体容易找到捷径，比如躲在角落让梦不再生成火球。调高预测温度、随机化场景，都是让这种把戏时灵时不灵。练习场更严格，学到的策略才更经得起现实考验。'
      },
      {
        q: '小车在模拟器里练到满分，一进场就晃。把模拟里的风调大、地面调糙、灯光调乱再来练，主要在补什么？',
        opts: [
          '让模拟画面更好看',
          '缩小模拟和现实的差距，让模拟里练出的本领现实里也管用',
          '让小车记住模拟器的路线',
          '给小车省电'
        ],
        a: 1,
        speech: '第七题：模拟里满分、现实里翻车，怎么办？',
        explain: '模拟和现实之间的差距叫 sim-to-real gap。把模拟变乱，小车就得见招拆招，学出对现实也管用的本领；多采真实数据更稳但更贵。'
      }
    ];
    let idx = 0, answers = [], locked = false;
    const speech = $('#quiz-speech');

    function dotsHTML() {
      let s = '<div class="quiz-dots">';
      for (let i = 0; i < QUIZ.length; i++) {
        let cls = '';
        if (answers[i]) cls += answers[i].correct ? 'ok ' : 'no ';
        if (i === idx) cls += 'now';
        s += '<i class="' + cls.trim() + '"></i>';
      }
      return s + '</div>';
    }

    function renderQuestion() {
      const q = QUIZ[idx];
      locked = false;
      body.innerHTML =
        '<div class="quiz-top">' + dotsHTML() + '<span class="quiz-count">第 ' + (idx + 1) + ' / ' + QUIZ.length + ' 题</span></div>' +
        '<h3 id="quiz-q">' + q.q + '</h3>' +
        '<div class="quiz-opts">' + q.opts.map(function (o, i) {
          return '<button class="quiz-opt" data-opt="' + i + '" type="button"><span class="ol">' + LETTERS[i] + '</span><span>' + o + '</span></button>';
        }).join('') + '</div>' +
        '<div id="quiz-fb">选一个答案，看看会发生什么。</div>' +
        '<div class="quiz-foot"><span class="hint">点选项立刻看解释</span><div class="quiz-next-wrap"></div></div>';
      if (speech) speech.textContent = q.speech;
    }

    function choose(i) {
      if (locked || answers[idx]) return;
      const q = QUIZ[idx];
      const correct = i === q.a;
      locked = true;
      answers[idx] = { chosen: i, correct: correct };
      $$('.quiz-opt', body).forEach(function (b, j) {
        b.disabled = true;
        b.classList.remove('dim');
        if (j === q.a) b.classList.add('correct');
        else if (j === i) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      const fb = $('#quiz-fb');
      if (correct) {
        setFeedback(fb, 'good', '<span><b>答对了！</b>' + q.explain + '</span>');
      } else {
        setFeedback(fb, 'warn', '<span><b>再想想，正确答案是 ' + LETTERS[q.a] + '。</b>' + q.explain + '</span>');
      }
      // 更新圆点
      const top = $('.quiz-top', body);
      if (top) top.innerHTML = dotsHTML() + '<span class="quiz-count">第 ' + (idx + 1) + ' / ' + QUIZ.length + ' 题</span>';
      const wrap = $('.quiz-next-wrap', body);
      if (wrap) wrap.innerHTML = '<button class="btn primary" id="quiz-next" type="button">' + (idx === QUIZ.length - 1 ? '看成绩 →' : '下一题 →') + '</button>';
      if (speech) speech.textContent = correct ? '答对了！继续下一题。' : '没关系，记住这个解释。';
    }

    function renderFinal() {
      const score = answers.filter(function (a) { return a.correct; }).length;
      let rank, note, sp;
      if (score === 7) {
        rank = '世界模型侦探 · 金牌';
        note = '七题全对！你已经会用“先问它输出什么”的眼光，看穿五种世界模型和它们的陷阱了。';
        sp = '满分！你就是世界模型侦探！';
      } else if (score >= 5) {
        rank = '脑内探险家 · 银牌';
        note = '只差一点点！回十站地图再逛一圈，把错题背后的实验亲手玩一遍，下次就是金牌。';
        sp = '很接近了！再想一遍吧。';
      } else {
        rank = '好奇学徒 · 铜牌';
        note = '别灰心！世界模型本来就有五副面孔、好几个陷阱，再玩一次，你会看得更清楚。';
        sp = '没关系，先想一想，再行动！';
      }
      if (speech) speech.textContent = sp;
      body.innerHTML =
        '<div class="quiz-final">' +
          '<div class="score">' + score + ' / ' + QUIZ.length + '</div>' +
          '<div class="rank">' + rank + '</div>' +
          '<p>' + note + '</p>' +
          '<div class="close-btns">' +
            '<button class="btn primary" id="quiz-retry" type="button">再玩一次</button>' +
            '<button class="btn teal" data-go="26" type="button">回到知识地图</button>' +
          '</div>' +
        '</div>';
    }

    function next() {
      if (idx < QUIZ.length - 1) {
        idx++;
        renderQuestion();
      } else {
        renderFinal();
      }
    }

    function resetQuiz() {
      idx = 0; answers = []; locked = false;
      renderQuestion();
    }

    body.addEventListener('click', function (e) {
      const opt = e.target.closest('.quiz-opt');
      if (opt) { choose(parseInt(opt.getAttribute('data-opt'), 10)); return; }
      if (e.target.closest('#quiz-next')) { next(); return; }
      if (e.target.closest('#quiz-retry')) { resetQuiz(); }
    });

    resetQuiz();

    // 每次进入第 25 页（例如从结尾页点“再玩一次小测验”）都重置
    const slide = $('#s27');
    if (slide) {
      let wasActive = slide.classList.contains('is-active');
      const obs = new MutationObserver(function () {
        const now = slide.classList.contains('is-active');
        if (now && !wasActive) resetQuiz();
        wasActive = now;
      });
      obs.observe(slide, { attributes: true, attributeFilter: ['class'] });
    }
  })();

})();
