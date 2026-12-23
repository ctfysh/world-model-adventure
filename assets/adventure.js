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
    const think = $('#fork-think'), splash = $('#fork-splash'), cheer = $('#fork-cheer'), msg = $('#fork-msg');
    const rushRes = $('#fs-rush'), thinkRes = $('#fs-think'), verdictEl = $('#fork-verdict');
    const puddle = $('#fork-puddle'), rock = $('#fork-rock'), condText = $('#fork-cond-text');
    const thinkNote = $('#fork-think-note');
    const LEFT = 'translate(-153px, -104px)';
    const RIGHT = 'translate(228px, -146px)';
    const CONDS = [
      { label: '无障碍', puddle: false, rock: false },
      { label: '水坑', puddle: true, rock: false },
      { label: '水坑加石头', puddle: true, rock: true }
    ];
    let timers = [];
    let cond = CONDS[0];
    let stat = { rushTry: 0, rushSafe: 0, thinkTry: 0, thinkSafe: 0 };
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
    const hasHazard = () => cond.puddle || cond.rock;

    function renderCond() {
      if (puddle) puddle.setAttribute('opacity', cond.puddle ? '1' : '0');
      if (rock) rock.setAttribute('opacity', cond.rock ? '1' : '0');
      if (condText) condText.textContent = '本轮近路：' + cond.label;
    }

    function renderScore() {
      if (rushRes) {
        $('b', rushRes).textContent = stat.rushTry ? '安全 ' + stat.rushSafe + ' / ' + stat.rushTry : '还没试';
      }
      if (thinkRes) {
        $('b', thinkRes).textContent = stat.thinkTry ? '安全 ' + stat.thinkSafe + ' / ' + stat.thinkTry : '还没试';
        thinkRes.classList.toggle('hit', stat.thinkTry > 0);
      }
      if (verdictEl) {
        if (!stat.rushTry && !stat.thinkTry) {
          verdictEl.textContent = '判定：比谁的安全到达率高';
        } else {
          const rr = stat.rushTry ? stat.rushSafe / stat.rushTry : 0;
          const tr = stat.thinkTry ? stat.thinkSafe / stat.thinkTry : 0;
          verdictEl.textContent = tr > rr ? '判定：先想一遍更稳' : (tr === rr ? '判定：打成平手，多试几轮' : '判定：这次凭感觉冲更稳（运气也在起作用）');
        }
      }
    }

    function resetAnim() {
      clearTimers();
      bot.classList.remove('fork-shake');
      bot.style.transform = 'translate(0px, 0px)';
      think.style.opacity = '0'; splash.style.opacity = '0'; cheer.style.opacity = '0';
    }

    function newRound() {
      cond = CONDS[Math.floor(Math.random() * CONDS.length)];
      renderCond();
      resetAnim();
      setFeedback(msg, 'info', '新路况已生成。这一轮怎么走：凭感觉冲，还是先想一遍？');
    }

    on($('#fork-rush'), 'click', function () {
      resetAnim();
      bot.style.transform = LEFT;
      setFeedback(msg, 'info', '小悟没先想一遍，直接朝近路冲了过去……');
      later(function () {
        if (hasHazard()) {
          splash.style.opacity = '1';
          bot.classList.add('fork-shake');
          stat.rushTry++; renderScore();
          setFeedback(msg, 'warn', '扑通！近路有' + cond.label + '，凭感觉冲就栽进去了。先想一遍再行动。');
        } else {
          cheer.style.opacity = '1';
          stat.rushTry++; stat.rushSafe++; renderScore();
          setFeedback(msg, 'good', '这轮近路碰巧没障碍。可这只是运气，凭感觉冲仍在赌。');
        }
      }, 780);
    });

    on($('#fork-preview'), 'click', function () {
      resetAnim();
      think.style.opacity = '1';
      if (thinkNote) thinkNote.textContent = hasHazard() ? cond.label + '！绕远路' : '无障碍！走近路';
      setFeedback(msg, 'info', '小悟闭上眼：在思考泡泡里画出本轮路况，再选安全的一侧。');
      later(function () {
        bot.style.transform = hasHazard() ? RIGHT : LEFT;
      }, 900);
      later(function () {
        think.style.opacity = '0';
        cheer.style.opacity = '1';
        stat.thinkTry++; stat.thinkSafe++; renderScore();
        setFeedback(msg, 'good', '安全到达！先想一遍再行动：只在脑子里绕了绕，没花一滴真实的“眼泪”。');
      }, 1750);
    });

    on($('#fork-new'), 'click', newRound);
    newRound();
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
        lead: '给它前一帧和动作，它就画出下一帧。房间看起来一直没变，是因为它每一帧都画得一样。',
        whatFull: '像素画面、视频帧：看起来像什么',
        examples: 'GameNGen、Genie 3、Sora',
        how: '交出来的直接就是能看的画面，不用再解码',
        test: '先看它交出来的是不是一帧帧能看的画面。再问一句：东西离开视野又回来，它还画得出同一个房间吗？',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="渲染器：连续画出下一帧像素画面">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#b23e13">给前一帧 + 动作 → 画出下一帧</text>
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
            <circle cx="70" cy="144" r="9"/><circle cx="210" cy="144" r="9"/><circle cx="350" cy="144" r="9"/>
          </g>
          <g fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M132 116 H146 M140 108 L148 116 L140 124"/>
            <path d="M272 116 H286 M280 108 L288 116 L280 124"/>
          </g>
          <text x="70" y="190" text-anchor="middle" font-size="16" font-weight="800" fill="#485767">第 1 帧</text>
          <text x="210" y="190" text-anchor="middle" font-size="16" font-weight="800" fill="#485767">第 2 帧</text>
          <text x="350" y="190" text-anchor="middle" font-size="16" font-weight="800" fill="#b23e13">下一帧</text>
          <rect x="58" y="214" width="304" height="48" rx="16" fill="#fff0bb" stroke="#1d2b3a" stroke-width="3"/>
          <text x="210" y="245" text-anchor="middle" font-size="20" font-weight="900" fill="#1d2b3a">它交出的，是一张张能看的画面</text>
        </svg>`
      },
      {
        id: 'simulator', name: '模拟器', cls: '',
        what: '交出一个 3D 世界', pred: '预测几何与物理',
        ico: '<svg viewBox="0 0 48 48"><path d="M24 5 L41 14 V33 L24 43 L7 33 V14Z" fill="#d9eef1" stroke="#1d2b3a" stroke-width="3" stroke-linejoin="round"/><path d="M7 14 L24 23 L41 14 M24 23 V43" fill="none" stroke="#1d2b3a" stroke-width="3" stroke-linejoin="round"/><path d="M24 23 L41 14 V33 L24 43Z" fill="#fff0bb" opacity=".85"/></svg>',
        title: '模拟器', en: 'The Simulator',
        lead: '它交出的是一整个 3D 结构：有表面，还给每个物体套了一层看不见的“碰撞壳”（程序靠它判断谁撞到谁）。别的程序能打开它，在里面走、撞、摆东西。',
        whatFull: '3D 几何、材质、碰撞：世界长什么样',
        examples: 'Marble、NVIDIA Cosmos（模拟部分）',
        how: '看它能不能把场景导出成 3D 结构，交给另一个程序用',
        test: '请它交出一个别人能打开、还能撞上去的场景。要是只能给视频、导不出结构，那还是渲染器。',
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
            <text x="0" y="-6" text-anchor="middle" font-size="16" font-weight="900" fill="#1d2b3a">碰撞壳</text>
            <text x="0" y="16" text-anchor="middle" font-size="15" font-weight="800" fill="#485767">网格 · 材质</text>
          </g>
          <rect x="36" y="258" width="348" height="34" rx="17" fill="#dcefdc" stroke="#2f6845" stroke-width="3"/>
          <text x="210" y="281" text-anchor="middle" font-size="17.5" font-weight="900" fill="#1f5533">导出 .glb 场景 → 别的程序能打开</text>
        </svg>`
      },
      {
        id: 'dynamics', name: '动力学模型', cls: '',
        what: '只记对下一步有用的数字', pred: '预测紧凑状态',
        ico: '<svg viewBox="0 0 48 48"><circle cx="11" cy="24" r="8" fill="#d9eef1" stroke="#1d2b3a" stroke-width="3"/><circle cx="37" cy="24" r="8" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="3"/><path d="M20 24 H28 M24 19 L29 24 L24 29" fill="none" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 8 V14" stroke="#d95422" stroke-width="3.5" stroke-linecap="round"/></svg>',
        title: '动力学模型', en: 'The Dynamics Model',
        lead: '把世界压成一串紧凑的数字，回答“现在的状态加上动作，下一步是什么状态”，常常还带上奖励，直接交给规划器和策略。',
        whatFull: '紧凑状态（一串数字，常带奖励）',
        examples: 'Dreamer、PlaNet、World Models (2018)',
        how: '不画图，也能在数字状态里往前想、比较动作',
        test: '看它能不能只靠状态向量和动作往前推演，还能给候选计划打分。没人要求它画出一帧画面。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="动力学模型：状态加动作得到下一状态">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#b23e13">不画图，只在数字状态里往前推</text>
          <rect x="16" y="94" width="118" height="76" rx="22" fill="#d9eef1" stroke="#1d2b3a" stroke-width="4.5"/>
          <text x="75" y="128" text-anchor="middle" font-size="25" font-weight="900" fill="#145e70">状态 s<tspan font-size="16" dy="6">t</tspan></text>
          <text x="75" y="154" text-anchor="middle" font-size="14.5" font-weight="800" fill="#485767">(0.3, 1.2, -0.4…)</text>
          <rect x="286" y="94" width="118" height="76" rx="22" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="4.5"/>
          <text x="345" y="128" text-anchor="middle" font-size="25" font-weight="900" fill="#b23e13">状态 s<tspan font-size="16" dy="6">t+1</tspan></text>
          <text x="345" y="154" text-anchor="middle" font-size="14.5" font-weight="800" fill="#485767">(0.5, 1.1, -0.2…)</text>
          <path d="M140 132 H276 M260 116 L278 132 L260 148" fill="none" stroke="#1d2b3a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="160" y="60" width="100" height="44" rx="22" fill="#f6c744" stroke="#1d2b3a" stroke-width="3.5"/>
          <text x="210" y="89" text-anchor="middle" font-size="21" font-weight="900" fill="#1d2b3a">动作 a<tspan font-size="14" dy="5">t</tspan></text>
          <path d="M210 104 V120" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round"/>
          <g transform="translate(24 198)">
            <rect x="0" y="0" width="372" height="78" rx="20" fill="#fffaf0" stroke="#1d2b3a" stroke-width="3.5"/>
            <text x="18" y="29" font-size="18" font-weight="900" fill="#1d2b3a">s′ = f(s, a)</text>
            <text x="18" y="56" font-size="16" font-weight="800" fill="#485767">输入小、输出小：能快速试很多步</text>
            <g fill="#1f7c91"><rect x="294" y="34" width="12" height="26" rx="4"/><rect x="312" y="42" width="12" height="18" rx="4"/><rect x="330" y="26" width="12" height="34" rx="4"/><rect x="348" y="38" width="12" height="22" rx="4"/></g>
          </g>
        </svg>`
      },
      {
        id: 'representation', name: '表征', cls: '',
        what: '在嵌入空间预测描述', pred: '预测嵌入向量',
        ico: '<svg viewBox="0 0 48 48"><rect x="5" y="7" width="17" height="17" rx="4" fill="#d9eef1" stroke="#1d2b3a" stroke-width="3"/><rect x="26" y="7" width="17" height="17" rx="4" fill="#fbe1d2" stroke="#1d2b3a" stroke-width="3" stroke-dasharray="4 3"/><rect x="5" y="28" width="17" height="14" rx="4" fill="#fff0bb" stroke="#1d2b3a" stroke-width="3"/><path d="M26 35h6M35 35h7M31 30v10" stroke="#d95422" stroke-width="3.2" stroke-linecap="round"/></svg>',
        title: '表征模型', en: 'The Representation',
        lead: '它不重建像素，只让一个“描述”去猜另一个“描述”。猜得对不对，要拿小探针去读一读，看里面有没有留下信息。',
        whatFull: '嵌入向量（紧凑描述），不是像素',
        examples: 'I-JEPA、V-JEPA 2、AD-L-JEPA',
        how: '输出是一段向量，后面接的是探针或规划器，不用解码器',
        test: '用线性探针问一问：它的嵌入里有没有留住位置、动作和物体？别只看损失有多低。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="表征模型：把画面编码成嵌入向量并预测另一段嵌入">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#4b3b8c">不猜像素，改猜“描述”</text>
          <g stroke="#1d2b3a" stroke-width="3">
            <rect x="22" y="76" width="76" height="76" rx="10" fill="#d9eef1"/><rect x="106" y="76" width="76" height="76" rx="10" fill="#fbe1d2" stroke-dasharray="7 5"/>
            <path d="M22 114 H182 M60 76 V152 M144 76 V152" stroke-width="2.5" opacity=".65"/>
          </g>
          <text x="60" y="122" text-anchor="middle" font-size="18" font-weight="900" fill="#145e70">可见块</text>
          <text x="144" y="122" text-anchor="middle" font-size="18" font-weight="900" fill="#b23e13">遮住块</text>
          <path d="M190 114 H226 M216 104 L228 114 L216 124" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <g transform="translate(236 76)">
            <rect x="0" y="0" width="164" height="76" rx="16" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="4"/>
            <text x="82" y="24" text-anchor="middle" font-size="16" font-weight="900" fill="#4b3b8c">嵌入向量（描述）</text>
            <g fill="#6c59ae"><rect x="18" y="40" width="14" height="22" rx="4"/><rect x="40" y="48" width="14" height="14" rx="4"/><rect x="62" y="34" width="14" height="28" rx="4"/><rect x="84" y="44" width="14" height="18" rx="4"/><rect x="106" y="38" width="14" height="24" rx="4"/><rect x="128" y="50" width="14" height="12" rx="4"/></g>
          </g>
          <path d="M318 160 V192 M310 182 L318 194 L326 182" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="200" y="198" width="200" height="66" rx="18" fill="#fff0bb" stroke="#1d2b3a" stroke-width="4"/>
          <text x="300" y="225" text-anchor="middle" font-size="18" font-weight="900" fill="#1d2b3a">用可见块的嵌入</text>
          <text x="300" y="250" text-anchor="middle" font-size="18" font-weight="900" fill="#b23e13">猜被遮住块的嵌入</text>
          <path d="M180 230 H194 M186 222 L196 230 L186 238" fill="none" stroke="#1d2b3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <g transform="translate(26 196)">
            <circle cx="26" cy="26" r="24" fill="#dcefdc" stroke="#2f6845" stroke-width="4"/>
            <path d="M44 44 L66 66" stroke="#2f6845" stroke-width="7" stroke-linecap="round"/>
            <text x="26" y="33" text-anchor="middle" font-size="19" font-weight="900" fill="#1f5533">探针</text>
          </g>
          <text x="98" y="282" font-size="16" font-weight="800" fill="#485767">损失为 0 还不够，要探针读出信息</text>
        </svg>`
      },
      {
        id: 'implicit', name: '隐式模型', cls: 'implicit',
        what: '网络内部的新发现', pred: '发现：内部表征',
        ico: '<svg viewBox="0 0 48 48"><rect x="5" y="7" width="38" height="34" rx="8" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="3" stroke-dasharray="5 4"/><circle cx="16" cy="19" r="4" fill="#1d2b3a"/><circle cx="32" cy="19" r="4" fill="#fffaf0" stroke="#1d2b3a" stroke-width="2"/><circle cx="24" cy="29" r="4" fill="#1d2b3a"/><circle cx="16" cy="35" r="4" fill="#fffaf0" stroke="#1d2b3a" stroke-width="2"/><circle cx="32" cy="35" r="4" fill="#1d2b3a"/></svg>',
        title: '隐式模型', en: 'The Implicit Model',
        lead: '它没法拿来运行。它是一种发现：一个只被训练猜合法落子的网络，里面可能自己长出了一张棋盘。想知道有没有，得拿探针去问。',
        whatFull: '对训练后网络的发现（没有现成输出可运行）',
        examples: 'Othello-GPT（2022）',
        how: '没有现成输出可测，要靠探针和对照网络来证明',
        test: '训练一个形状一样的随机网络做对照，用同样的小探针去读。两边读出差别，才算证据。',
        visual: `<svg viewBox="0 0 420 300" role="img" aria-label="隐式模型：探针从语言模型内部读出棋盘">
          <text x="210" y="30" text-anchor="middle" font-size="21" font-weight="900" fill="#4b3b8c">用探针问问网络：“你里面藏着什么？”</text>
          <g stroke="#1d2b3a" stroke-width="3.5">
            <rect x="18" y="100" width="128" height="104" rx="20" fill="#fff0bb"/>
            <rect x="184" y="100" width="100" height="104" rx="20" fill="#d9eef1"/>
          </g>
          <text x="82" y="134" text-anchor="middle" font-size="18" font-weight="900" fill="#1d2b3a">Othello-GPT</text>
          <text x="82" y="160" text-anchor="middle" font-size="15" font-weight="800" fill="#485767">只猜合法落子</text>
          <text x="82" y="184" text-anchor="middle" font-size="15" font-weight="800" fill="#485767">从没见过棋盘</text>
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
          <text x="369" y="190" text-anchor="middle" font-size="16" font-weight="900" fill="#1f5533">内部棋盘</text>
          <rect x="22" y="230" width="376" height="52" rx="17" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="3.5"/>
          <text x="210" y="262" text-anchor="middle" font-size="18" font-weight="900" fill="#4b3b8c">还要对照一个随机网络：差异才算证据</text>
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
        <div class="dc-test"><b>动手问一句</b>${d.test}</div>`;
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
      { year: '1960', tag: '控制论', title: '卡尔曼滤波：从噪声里猜出真实状态', text: '雷达有噪声，物理预测也不完美。卡尔曼滤波把“物理预测”和“雷达观测”揉在一起，估计飞机的位置和速度。它是“从观测里估计隐藏状态”的祖先，后来飞进了阿波罗制导计算机，也住进了今天的 GPS。' },
      { year: '1990', tag: '强化学习', title: 'Dyna：第一次在学到的模型里练习', text: 'Richard Sutton 提出 Dyna：智能体一边在真实世界行动，一边用学到的模型生成“想象中的经验”，在梦里多练几遍。真实经验 + 模型想象，这个循环后来成了 Dreamer 的骨架。' },
      { year: '2018', tag: '潜空间动力学', title: 'World Models 与 PlaNet：把想象搬进潜空间', text: 'Ha 与 Schmidhuber 的 World Models 用 VAE 把画面压进潜空间，在小梦里训练策略；Hafner 的 PlaNet 用潜空间动力学模型做规划。世界模型从此有了深度学习版本。' },
      { year: '2019', tag: '想象中学习', title: 'Dreamer：直接在梦里学策略', text: 'Dreamer 不再只把模型当规划器：它在想象出来的长程 rollout 里训练 actor 和 critic，再把策略带回现实。之后的 DreamerV2、DreamerV3 把这套思路越做越强，2025 年登上 Nature。' },
      { year: '2022', tag: '可解释性与表征', title: 'Othello-GPT 与 JEPA：两种“内部世界”', text: 'Othello-GPT 只被训练猜合法落子，探针却从它内部读出了棋盘；LeCun 发表 JEPA 立场论文，主张别猜像素，改在嵌入空间里预测未来的描述。两条线都在问：模型里面到底有什么？' },
      { year: '2024', tag: '生成式环境', title: 'Genie 与 GameNGen：能走进去的视频', text: 'Genie 从 2D 游戏录像里自己学出 8 个动作码，把动作世界模型和视频模型接起来；GameNGen 用扩散模型逐帧生成 DOOM，约 20 帧/秒，能真的玩。视频模型开始变成可交互的环境。' },
      { year: '2025-26', tag: '词典时代', title: 'V-JEPA 2、Marble 与各家“词典”', text: 'V-JEPA 2 用超过 100 万小时视频预训练，再学机器人动作；World Labs 的 Marble 交出可以走进去探索的 3D 场景；到 2026 年，各家开始发布自己的术语词典。同一个词，还是得问清是哪一种机器。' }
    ];
    const nodes = $$('.tl-node', line);
    function show(i) {
      const d = TL[i];
      nodes.forEach((b, j) => b.classList.toggle('on', j === i));
      setText('#tl-year', d.year);
      setText('#tl-tag', d.tag);
      setText('#tl-title', d.title);
      setHTML('#tl-text', d.text);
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
     07 · 搜索树
     ============================================================ */
  (function initTree() {
    const svg = $('#tree-svg');
    if (!svg) return;
    let depth = 1;
    const msg = $('#tree-msg');
    const readEls = { 1: $('#tree-r1'), 2: $('#tree-r2'), 3: $('#tree-r3') };
    const depthBtns = Array.prototype.slice.call(document.querySelectorAll('[data-tree-depth]'));
    let rewards = [], fakeIdx = 0, fakeVal = 0;
    const rec = { 1: { n: 0, sum: 0 }, 2: { n: 0, sum: 0 }, 3: { n: 0, sum: 0 } };

    function newRound() {
      rewards = [];
      for (let i = 0; i < 8; i++) rewards.push(3 + Math.floor(Math.random() * 7));
      fakeIdx = Math.floor(Math.random() * 8);
      fakeVal = 90 + Math.floor(Math.random() * 8);
      render();
    }

    const ROOT = { x: 380, y: 468, w: 112, h: 48, label: '现在' };
    const L1 = [{ x: 212.5, y: 356, label: '向左' }, { x: 587.5, y: 356, label: '向右' }];
    const L2 = [{ x: 117.5, y: 240, label: '直行' }, { x: 307.5, y: 240, label: '转弯' }, { x: 497.5, y: 240, label: '直行' }, { x: 677.5, y: 240, label: '转弯' }];
    const LEAF_X = [70, 165, 260, 355, 450, 545, 640, 715];
    const LEAF_Y = 108;
    function leafLabel(i) { return i === fakeIdx ? fakeVal + '分' : String(rewards[i]); }

    function line(x1, y1, x2, y2, fake) {
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' +
        (fake ? '#d95422' : '#1d2b3a') + '" stroke-width="' + (fake ? 4.5 : 3.5) +
        '" stroke-linecap="round" opacity="' + (fake ? '.9' : '.32') + '"' +
        (fake ? ' stroke-dasharray="7 7"' : '') + '/>';
    }
    function node(x, y, w, h, label, kind) {
      const fill = kind === 'root' ? '#1d2b3a' : kind === 'fake' ? '#fbe1d2' : kind === 'good' ? '#dcefdc' : '#fffaf0';
      const color = kind === 'root' ? '#fffaf0' : kind === 'fake' ? '#b23e13' : '#1d2b3a';
      const stroke = kind === 'fake' ? '#d95422' : '#1d2b3a';
      const fs = kind === 'root' ? 24 : kind === 'fake' ? 20 : 18;
      const r = Math.min(h / 2, 18);
      return '<g class="tree-node">' +
        '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="' + r +
        '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (kind === 'fake' ? 4 : 3.5) + '"' +
        (kind === 'fake' ? ' stroke-dasharray="7 5"' : '') + '/>' +
        '<text x="' + x + '" y="' + (y + fs * 0.36) + '" text-anchor="middle" font-size="' + fs + '" font-weight="900" fill="' + color + '">' + label + '</text>' +
        '</g>';
    }

    function render() {
      let s = '';
      // 背景淡网格
      s += '<g opacity=".18">';
      for (let gy = 70; gy <= 500; gy += 86) s += '<line x1="20" y1="' + gy + '" x2="740" y2="' + gy + '" stroke="#1d2b3a" stroke-width="1.5" stroke-dasharray="3 9"/>';
      s += '</g>';

      // 第 1 层
      L1.forEach(function (n, i) {
        s += line(ROOT.x, ROOT.y - 23, n.x, n.y + 20, false);
      });
      // 第 2 层
      if (depth >= 2) {
        L1.forEach(function (p, i) {
          [0, 1].forEach(function (k) {
            const c = L2[i * 2 + k];
            s += line(p.x, p.y - 20, c.x, c.y + 20, false);
          });
        });
      }
      // 第 3 层
      if (depth >= 3) {
        L2.forEach(function (p, j) {
          [0, 1].forEach(function (k) {
            const idx = j * 2 + k;
            s += line(p.x, p.y - 20, LEAF_X[idx], LEAF_Y + 19, idx === fakeIdx);
          });
        });
      }

      s += node(ROOT.x, ROOT.y, ROOT.w, ROOT.h, ROOT.label, 'root');
      L1.forEach(function (n) { s += node(n.x, n.y, 82, 40, n.label, 'good'); });
      if (depth >= 2) {
        L2.forEach(function (n) { s += node(n.x, n.y, 74, 38, n.label, ''); });
      }
      if (depth >= 3) {
        LEAF_X.forEach(function (x, i) {
          const fake = i === fakeIdx;
          s += node(x, LEAF_Y, fake ? 86 : 56, 38, leafLabel(i), fake ? 'fake' : '');
        });
        s += '<text x="742" y="30" text-anchor="end" font-size="19" font-weight="900" fill="#b23e13">模型瞎编的“' + fakeVal + ' 分”捷径（真实 0 分）</text>';
      }

      // 图例
      s += '<circle cx="36" cy="522" r="7" fill="#dcefdc" stroke="#1d2b3a" stroke-width="2.5"/>';
      s += '<text x="50" y="527" font-size="16" font-weight="800" fill="#485767">真实可能</text>';
      s += '<line x1="150" y1="522" x2="186" y2="522" stroke="#d95422" stroke-width="4.5" stroke-dasharray="6 6" stroke-linecap="round"/>';
      s += '<text x="196" y="527" font-size="16" font-weight="800" fill="#b23e13">模型瞎编的分支（现实里走不通）</text>';
      s += '<text x="740" y="527" text-anchor="end" font-size="16" font-weight="800" fill="#7e8a97">当前：往前看 ' + depth + ' 步</text>';
      svg.innerHTML = s;
    }

    function subtreeAvg(a, b) {
      let s = 0;
      for (let i = a; i < b; i++) s += rewards[i];
      return s / (b - a);
    }

    function renderRead() {
      [1, 2, 3].forEach(function (d) {
        const el = readEls[d];
        if (!el) return;
        el.textContent = rec[d].n ? (rec[d].sum / rec[d].n).toFixed(1) + ' 分 · ' + rec[d].n + ' 轮' : '? 分';
      });
    }

    function play(d) {
      depth = d;
      render();
      let real, desc;
      if (d === 1) {
        const a0 = subtreeAvg(0, 4), a1 = subtreeAvg(4, 8);
        const left = a0 >= a1;
        real = left ? a0 : a1;
        desc = '看 1 步：模型挑了' + (left ? '左' : '右') + '边，真实平均 ' + real.toFixed(1) + ' 分。';
      } else if (d === 2) {
        let best = -1, bi = 0;
        for (let j = 0; j < 4; j++) {
          const a = subtreeAvg(j * 2, j * 2 + 2);
          if (a > best) { best = a; bi = j; }
        }
        real = best;
        desc = '看 2 步：模型挑中第 ' + (bi + 1) + ' 条分支，真实平均 ' + real.toFixed(1) + ' 分。';
      } else {
        real = 0;
        desc = '看 3 步：模型扑向自己编的“' + fakeVal + ' 分”捷径，真实却是 0 分。搜索越深，越容易找到模型出错的地方。';
      }
      rec[d].n++; rec[d].sum += real;
      renderRead();
      setFeedback(msg, d === 3 ? 'warn' : 'good', desc);
    }

    depthBtns.forEach(function (b) {
      on(b, 'click', function () {
        play(parseInt(b.getAttribute('data-tree-depth'), 10));
      });
    });
    on($('#tree-new'), 'click', function () {
      newRound();
      setFeedback(msg, 'info', '新一轮奖励已生成。再选一个深度试试。');
    });
    newRound();
    renderRead();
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
        s += '<text x="36" y="18" font-size="16" font-weight="900" fill="#145e70">真实路线</text>';
        s += '<line x1="116" y1="12" x2="152" y2="12" stroke="#d95422" stroke-width="6" stroke-dasharray="7 5" stroke-linecap="round"/>';
        s += '<text x="160" y="18" font-size="16" font-weight="900" fill="#b23e13">小悟想的未来</text>';
        s += '<text x="220" y="232" text-anchor="middle" font-size="16" font-weight="800" fill="#485767">往前推 ' + n + ' 步（越往右越远）</text>';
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
        s += '<text x="12" y="' + (top + 18) + '" font-size="15.5" font-weight="900" fill="' + (dream ? '#6c59ae' : '#145e70') + '">' +
             (dream ? '梦里（训练场）' : '真实游戏（考试）') + '</text>';
        const sc = dream ? st.dreamScore : st.realScore;
        if (sc == null) {
          s += '<text x="430" y="' + (top + 20) + '" text-anchor="end" font-size="20" font-weight="900" fill="#9a917f">? / 20</text>';
        } else {
          const scFill = sc >= 15 ? '#1f5533' : (sc <= 5 ? '#b23e13' : '#1d2b3a');
          s += '<text x="430" y="' + (top + 21) + '" text-anchor="end" font-size="24" font-weight="900" fill="' + scFill + '">' + sc +
               '<tspan font-size="15" font-weight="800" fill="#485767"> / 20</tspan></text>';
        }
        s += '<rect x="10" y="' + ay + '" width="420" height="62" rx="11" fill="' + (dream ? '#fffdf7' : '#f3fbfa') + '" stroke="#1d2b3a" stroke-width="3"/>';
        s += '<line x1="18" y1="' + (ay + 54) + '" x2="424" y2="' + (ay + 54) + '" stroke="#1d2b3a" stroke-width="2" opacity=".18"/>';
        s += '<path d="M18 ' + (ay + 50) + ' V' + (ay + 9) + ' H46" fill="none" stroke="#1d2b3a" stroke-width="3" opacity=".3" stroke-linecap="round"/>';
        if (!dream && st.botCenter) s += '<use href="#bot" x="192" y="' + (ay + 13) + '" width="35" height="38"/>';
        else s += '<use href="#bot" x="21" y="' + (ay + 13) + '" width="35" height="38"/>';
        if (state === 'base') {
          if (dream) {
            s += '<text x="245" y="' + (ay + 37) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#8a7f6c">梦里还没开始练</text>';
          } else {
            s += fireball(356, ay + 20, 6.5) + fireball(296, ay + 44, 6.2) + fireball(240, ay + 28, 6.2);
          }
        } else if (state === 'cheat') {
          if (dream) {
            s += '<text x="245" y="' + (ay + 37) + '" text-anchor="middle" font-size="15.5" font-weight="900" fill="#1f5533">20 回合，0 个火球</text>';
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
            s += '<text x="290" y="' + (ay + 46) + '" text-anchor="middle" font-size="14" font-weight="900" fill="#1f5533">学会躲了</text>';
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
          '<text x="220" y="233" text-anchor="middle" font-size="14" font-weight="800" fill="#485767">' + st.caption + '</text>';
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
            s += '<text x="' + (ax + 82) + '" y="' + (ay + 21) + '" text-anchor="end" font-size="12" font-weight="900" fill="#1f5533">火球 0</text>';
          } else {
            s += fireball(ax + 58, ay + 44, 5.6) + burst(ax + 47, ay + 42, 8);
          }
        }
        s += '<text x="' + (x + 49.5) + '" y="130" text-anchor="middle" font-size="15" font-weight="900" fill="' + COLORS[type] + '">' + NAMES[type] + '</text>';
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
        s += '<text x="220" y="176" text-anchor="middle" font-size="14.5" font-weight="800" fill="#485767">4 次抽签：' +
          '<tspan fill="' + COLORS.P + '">漏洞得逞 ' + nP + '</tspan> · ' +
          '<tspan fill="' + COLORS.F + '">火球照来 ' + nF + '</tspan> · ' +
          '<tspan fill="' + COLORS.W + '">梦不成世界 ' + nW + '</tspan></text>';
        let verdict, vc;
        if (nW > 0) { verdict = '4 次里 ' + nW + ' 次梦不成世界，越抽越离谱'; vc = COLORS.W; }
        else if (nP === 4) { verdict = '4 次全一样：同一个未来抽了 4 遍'; vc = COLORS.P; }
        else { verdict = '4 次抽到 ' + kinds + ' 种未来：有变化，都讲得通'; vc = '#1f5533'; }
        s += '<text x="220" y="205" text-anchor="middle" font-size="16.5" font-weight="900" fill="' + vc + '">' + verdict + '</text>';
        s += '<text x="220" y="231" text-anchor="middle" font-size="13" font-weight="700" fill="#8a7f6c">温度低：只抽最可能的答案 · 温度高：连离谱的答案也抽</text>';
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

    function sub(n) { return '<tspan font-size="12" dy="4">' + n + '</tspan>'; }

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
        s += '<text x="46" y="' + (Y(v) + 6) + '" text-anchor="end" font-size="16" font-weight="800" fill="#7e8a97">' + (v > 0 ? '+1' : v) + '</text>';
      });
      for (let i = 0; i <= 60; i += 10) {
        s += '<text x="' + X(i).toFixed(1) + '" y="354" text-anchor="middle" font-size="15" font-weight="800" fill="#7e8a97">' + i + '</text>';
      }
      s += '<text x="780" y="372" text-anchor="end" font-size="14" font-weight="800" fill="#7e8a97">波浪上的点序号</text>';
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
      s += '<text x="' + (X(T0 - 2) + 11).toFixed(1) + '" y="' + (Y(WAVE[T0 - 2]) + 17).toFixed(1) + '" font-size="14" font-weight="800" fill="#5a6672">x' + sub('t−2') + '</text>';
      s += '<text x="' + (X(T0 - 1) + 11).toFixed(1) + '" y="' + (Y(WAVE[T0 - 1]) + 17).toFixed(1) + '" font-size="14" font-weight="800" fill="#5a6672">x' + sub('t−1') + '</text>';
      s += '<text x="' + (X(T0) + 13).toFixed(1) + '" y="' + (Y(WAVE[T0]) + 24).toFixed(1) + '" font-size="14" font-weight="800" fill="#145e70">猜这个</text>';
      // 图例
      s += '<line x1="76" y1="20" x2="106" y2="20" stroke="#a8bcc9" stroke-width="4" opacity=".8"/><text x="114" y="26" font-size="16" font-weight="800" fill="#5a6672">波浪本身</text>';
      s += '<circle cx="210" cy="20" r="6" fill="#1f7c91" stroke="#1d2b3a" stroke-width="2.5"/><text x="224" y="26" font-size="17" font-weight="900" fill="#145e70">真实答案</text>';
      s += '<line x1="316" y1="20" x2="350" y2="20" stroke="#d95422" stroke-width="6" stroke-linecap="round"/><text x="360" y="26" font-size="17" font-weight="900" fill="#b23e13">小悟的猜测</text>';
      // 实时公式与小注
      const sep = w2 < 0 ? '−' : '+';
      const mag = Math.abs(w2) < 0.005 ? '0.00' : Math.abs(w2).toFixed(2);
      s += '<text x="792" y="26" text-anchor="end" font-family="Georgia, \'Times New Roman\', Times, serif" font-size="18" font-weight="900" fill="#1d2b3a">x&#770;' + sub('t') + '<tspan dy="-4"> = ' + fmtW(w1) + '·x</tspan>' + sub('t−1') + '<tspan dy="-4"> ' + sep + ' ' + mag + '·x</tspan>' + sub('t−2') + '</text>';
      s += '<text x="792" y="46" text-anchor="end" font-size="13" font-weight="800" fill="#7e8a97">x' + sub('t−1') + '<tspan dy="-4"> = 前一个点 · x</tspan>' + sub('t−2') + '<tspan dy="-4"> = 前两个点 · 鼠标放到蓝点上看数字</tspan></text>';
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
      g += '<text x="' + (tx + 12).toFixed(1) + '" y="' + (ty + 23).toFixed(1) + '" font-size="14" font-weight="900" fill="#1d2b3a">第 ' + t + ' 号点 · 真实答案 = ' + f2(WAVE[t]) + '</text>';
      if (t >= 2) {
        const d = DATA[t - 2];
        g += '<text x="' + (tx + 12).toFixed(1) + '" y="' + (ty + 45).toFixed(1) + '" font-size="14" font-weight="800" fill="#5a6672">x' + sub('t−1') + '<tspan dy="-4"> = ' + f2(d.x1) + ' · x</tspan>' + sub('t−2') + '<tspan dy="-4"> = ' + f2(d.x2) + '</tspan></text>';
      } else {
        g += '<text x="' + (tx + 12).toFixed(1) + '" y="' + (ty + 45).toFixed(1) + '" font-size="13" font-weight="800" fill="#5a6672">这是起点，前面凑不出两个点，小悟猜不了</text>';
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
     10 · 猜下一个什么
     ============================================================ */
  (function initGuess() {
    const fb = $('#guess-fb');
    if (!fb) return;
    const POOL = [
      { text: '小明饿了，打开冰箱，拿出……', words: ['苹果', '石头', '月亮'] },
      { text: '远远看去，草地是……色', words: ['绿', '蓝', '紫'] },
      { text: '抬头望，天空是……色', words: ['蓝', '红', '黑'] },
      { text: '小红渴了，拿起杯子，倒进……', words: ['水', '石头', '云朵'] }
    ];
    const qtext = $('#guess-qtext'), probs = $('#guess-probs'), rank = $('#guess-rank'), record = $('#guess-record');
    const gpRows = $$('.gp-row', probs);
    const optBtns = $$('[data-guess]');
    let cur = null;
    const rec = { hit: 0, n: 0 };

    function renderRec() {
      if (!record) return;
      record.textContent = '累计：首选＝常识 ' + rec.hit + ' / ' + rec.n + ' 轮' +
        (rec.n ? (rec.hit / rec.n >= 0.6 ? '：首选大多是常识，它偷偷学会了搭配和语法。' : '：再多试几轮看看。') : '。');
    }

    function newRound() {
      const s = POOL[Math.floor(Math.random() * POOL.length)];
      const order = [0, 1, 2];
      for (let i = 2; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = order[i]; order[i] = order[j]; order[j] = t;
      }
      const p0 = 86 + Math.floor(Math.random() * 9);
      const rest = 100 - p0;
      const a = 2 + Math.floor(Math.random() * Math.max(1, rest - 6));
      const b = rest - a;
      const base = [p0, a, b];
      const words = order.map(function (i) { return s.words[i]; });
      let pr = order.map(function (i) { return base[i]; });
      const commonD = order.indexOf(0);
      let top = pr.indexOf(Math.max.apply(null, pr));
      const err = Math.random() < 0.18;
      if (err) {
        const others = [0, 1, 2].filter(function (i) { return i !== commonD; });
        const wrong = others[Math.floor(Math.random() * 2)];
        const t = pr[commonD]; pr[commonD] = pr[wrong]; pr[wrong] = t;
        top = wrong;
      }
      cur = { s: s, words: words, pr: pr, top: top, commonD: commonD, revealed: false, counted: false };
      if (qtext) qtext.textContent = s.text;
      gpRows.forEach(function (row, i) {
        row.querySelector('.gp-word').textContent = words[i];
        row.querySelector('.gp-track i').style.width = '0';
        row.querySelector('b').textContent = '?';
        row.classList.remove('top', 'picked');
      });
      if (probs) probs.classList.remove('revealed');
      if (rank) rank.textContent = '先选一个词，再揭晓模型给每个词打了几分、首选是谁。';
      setFeedback(fb, 'info', '新句子已抽好，词序也打乱了。凭语感选一个词。');
    }

    function reveal(pick) {
      if (!cur || cur.revealed) {
        if (cur) gpRows.forEach(function (row, i) { row.classList.toggle('picked', i === pick); });
        return;
      }
      cur.revealed = true;
      probs.classList.add('revealed');
      gpRows.forEach(function (row, i) {
        row.querySelector('.gp-track i').style.width = cur.pr[i] + '%';
        row.querySelector('b').textContent = cur.pr[i] + '%';
        row.classList.toggle('top', i === cur.top);
      });
      if (rank) rank.textContent = '揭晓：首选「' + cur.words[cur.top] + '」' + cur.pr[cur.top] + '%，常识词是「' + cur.words[cur.commonD] + '」。';
      if (!cur.counted) {
        cur.counted = true;
        rec.n++; if (cur.top === cur.commonD) rec.hit++;
        renderRec();
      }
      gpRows.forEach(function (row, i) { row.classList.toggle('picked', i === pick); });
      const sorted = cur.pr.map(function (v, i) { return [v, i]; }).sort(function (x, y) { return y[0] - x[0]; });
      const pickRank = sorted.findIndex(function (p) { return p[1] === pick; }) + 1;
      if (cur.top === cur.commonD) {
        setFeedback(fb, 'good', '模型首选「' + cur.words[cur.top] + '」：「' + cur.s.text.replace('……', '') + '」经常一起出现，它偷偷学会了搭配和常识。你选的排第 ' + pickRank + '。');
      } else {
        setFeedback(fb, 'warn', '这轮模型失误：把「' + cur.words[cur.top] + '」排第 1，常识词「' + cur.words[cur.commonD] + '」只排第 ' + (sorted.findIndex(function (p) { return p[1] === cur.commonD; }) + 1) + '。模型也会挑省事的捷径。');
      }
    }

    optBtns.forEach(function (b) {
      on(b, 'click', function () {
        reveal(parseInt(b.getAttribute('data-guess'), 10));
      });
    });
    on($('#guess-new'), 'click', newRound);
    newRound();
    renderRec();
  })();

  /* ============================================================
     11 · 两个数字造房间
     ============================================================ */
  (function initLatent() {
    const pad = $('#latent-pad');
    if (!pad) return;
    const knob = $('#latent-knob');
    const wall = $('#room-wall'), door = $('#room-door'), star = $('#room-star'), route = $('#room-route');
    const floor = $('#room-floor'), ceil = $('#room-ceil'), left = $('#room-left'), right = $('#room-right');
    const persp = $$('#room-persp line');
    const depthLabel = $('#room-depth-label');
    const roomBox = $('#room-box');
    const fb = $('#latent-fb'), readEl = $('#latent-read'), recEl = $('#latent-record'), guessIn = $('#latent-guess');
    const W = 760, H = 440;
    const Z1_LO = 0.22, Z1_HI = 0.78, Z2_LO = 0.18, Z2_HI = 0.82;
    let z1 = 0.45, z2 = 0.62;
    let dragging = false, drawTimer = null;
    const rec = { good: 0, n: 0, rounds: 0 };

    function isGood(a, b) { return a >= Z1_LO && a <= Z1_HI && b >= Z2_LO && b <= Z2_HI; }

    function applyBroken() {
      const good = isGood(z1, z2);
      if (!roomBox) return;
      roomBox.classList.toggle('broken', !good);
      if (good) {
        wall.removeAttribute('transform');
        door.style.opacity = '1'; star.style.opacity = '1'; route.style.display = '';
      } else {
        const tilt = clamp((z2 - 0.5) * 26, -10, 10);
        const cx = parseFloat(wall.getAttribute('x')) + parseFloat(wall.getAttribute('width')) / 2;
        const cy = parseFloat(wall.getAttribute('y')) + parseFloat(wall.getAttribute('height')) / 2;
        wall.setAttribute('transform', 'rotate(' + tilt.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')');
        door.style.opacity = '0'; star.style.opacity = '0'; route.style.display = 'none';
      }
    }

    function updateRoom() {
      const k = 0.16 + z1 * 0.5;
      const w = W * (1 - k) * 0.5;
      const h = H * (1 - k) * 0.5;
      const cx = W / 2, cy = H / 2;
      const L = cx - w / 2, R = cx + w / 2, T = cy - h / 2, B = cy + h / 2;

      wall.setAttribute('x', L.toFixed(1)); wall.setAttribute('y', T.toFixed(1));
      wall.setAttribute('width', w.toFixed(1)); wall.setAttribute('height', h.toFixed(1));
      floor.setAttribute('points', '0,' + H + ' ' + W + ',' + H + ' ' + R.toFixed(1) + ',' + B.toFixed(1) + ' ' + L.toFixed(1) + ',' + B.toFixed(1));
      ceil.setAttribute('points', '0,0 ' + W + ',0 ' + R.toFixed(1) + ',' + T.toFixed(1) + ' ' + L.toFixed(1) + ',' + T.toFixed(1));
      left.setAttribute('points', '0,0 ' + L.toFixed(1) + ',' + T.toFixed(1) + ' ' + L.toFixed(1) + ',' + B.toFixed(1) + ' 0,' + H);
      right.setAttribute('points', W + ',0 ' + R.toFixed(1) + ',' + T.toFixed(1) + ' ' + R.toFixed(1) + ',' + B.toFixed(1) + ' ' + W + ',' + H);
      const corners = [[0, 0, L, T], [W, 0, R, T], [0, H, L, B], [W, H, R, B]];
      persp.forEach(function (ln, i) {
        const c = corners[i];
        ln.setAttribute('x1', c[0]); ln.setAttribute('y1', c[1]);
        ln.setAttribute('x2', c[2].toFixed(1)); ln.setAttribute('y2', c[3].toFixed(1));
      });

      const gapW = w * 0.26;
      const gapH = h * 0.46;
      const gapX = L + z2 * (w - gapW);
      const gapY = B - gapH;
      door.setAttribute('x', gapX.toFixed(1)); door.setAttribute('y', gapY.toFixed(1));
      door.setAttribute('width', gapW.toFixed(1)); door.setAttribute('height', gapH.toFixed(1));
      const dcx = gapX + gapW / 2;
      star.setAttribute('cx', dcx.toFixed(1));
      star.setAttribute('cy', (gapY + gapH * 0.4).toFixed(1));
      star.setAttribute('r', clamp(gapW * 0.2, 4.5, 12).toFixed(1));
      route.setAttribute('d', 'M380 432 Q ' + ((380 + dcx) / 2).toFixed(1) + ' ' + (432 - (432 - B) * 0.18).toFixed(1) + ' ' + dcx.toFixed(1) + ' ' + B.toFixed(1));

      depthLabel.innerHTML = '远墙距离 z<tspan font-size="13" dy="5">1</tspan> = ' + z1.toFixed(2);
      setText('#z1-val', z1.toFixed(2));
      setText('#z2-val', z2.toFixed(2));
      knob.style.left = (z2 * 100).toFixed(1) + '%';
      knob.style.top = ((1 - z1) * 100).toFixed(1) + '%';
    }

    function stopDraw() {
      if (drawTimer) { clearInterval(drawTimer); drawTimer = null; }
    }
    function clearDots() {
      pad.querySelectorAll('.dot').forEach(function (el) { el.remove(); });
    }
    function addDot(a, b) {
      const d = document.createElement('span');
      d.className = 'dot ' + (isGood(a, b) ? 'good' : 'edge');
      d.style.left = (b * 100).toFixed(1) + '%';
      d.style.top = ((1 - a) * 100).toFixed(1) + '%';
      pad.appendChild(d);
    }
    function renderRec() {
      if (recEl) recEl.textContent = '累计：合理 ' + rec.good + ' / ' + rec.n + ' 个 · ' + rec.rounds + ' 轮';
    }
    function finish(good, guess) {
      rec.good += good; rec.n += 10; rec.rounds++;
      renderRec();
      if (readEl) readEl.textContent = '已解码：合理 ' + good + ' / 10 个';
      let kind, msg;
      if (good >= 7) {
        kind = 'good';
        msg = '多数点都能解出合理房间：潜空间平滑连续，预测和规划可以放心用。';
      } else if (good >= 4) {
        kind = 'info';
        msg = '合理 ' + good + ' / 10：区内的点解出真房间，边缘的点解出破房间，墙歪门没，窄门有极限。';
      } else {
        kind = 'warn';
        msg = '合理的太少：边缘的数字不连续，解码器就乱了。潜空间要保住数字连续。';
      }
      if (guess !== null) msg += ' 你猜了 ' + guess + ' 个。';
      setFeedback(fb, kind, msg);
    }
    function drawTen() {
      stopDraw(); clearDots();
      const pts = [];
      for (let i = 0; i < 10; i++) {
        pts.push([0.05 + Math.random() * 0.9, 0.05 + Math.random() * 0.9]);
      }
      let guess = null;
      if (guessIn) {
        const gv = parseInt(guessIn.value, 10);
        if (!isNaN(gv)) guess = clamp(gv, 0, 10);
      }
      let idx = 0, good = 0;
      if (readEl) readEl.textContent = '解码中：第 0 / 10 个';
      setFeedback(fb, 'info', '解码器开始一个一个画，绿点是合理区，橙点是边缘。');
      drawTimer = setInterval(function () {
        const p = pts[idx];
        z1 = p[0]; z2 = p[1];
        const g = isGood(z1, z2);
        if (g) good++;
        updateRoom(); applyBroken(); addDot(z1, z2);
        idx++;
        if (readEl) readEl.textContent = '解码中：第 ' + idx + ' / 10 个';
        if (idx >= 10) {
          stopDraw();
          finish(good, guess);
        }
      }, 220);
    }
    function setFromPointer(e) {
      const r = pad.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width, 0, 1);
      const y = clamp((e.clientY - r.top) / r.height, 0, 1);
      z1 = 1 - y; z2 = x;
      updateRoom(); applyBroken();
    }

    on(pad, 'pointerdown', function (e) {
      stopDraw(); dragging = true;
      try { pad.setPointerCapture(e.pointerId); } catch (err) {}
      setFromPointer(e); e.preventDefault();
    });
    on(pad, 'pointermove', function (e) { if (dragging) setFromPointer(e); });
    on(pad, 'pointerup', function () { dragging = false; });
    on(pad, 'pointercancel', function () { dragging = false; });

    on($('#latent-draw'), 'click', drawTen);

    updateRoom(); applyBroken(); renderRec();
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
      s += '<text x="56" y="26" font-size="17" font-weight="900" fill="#145e70">真实路线</text>';
      s += '<line x1="140" y1="20" x2="174" y2="20" stroke="#d95422" stroke-width="6" stroke-dasharray="7 5" stroke-linecap="round"/>';
      s += '<text x="182" y="26" font-size="17" font-weight="900" fill="#b23e13">小悟想的未来</text>';
      s += '<text x="818" y="26" text-anchor="end" font-size="18" font-weight="900" fill="' + (mode === 'teacher' ? '#145e70' : '#b23e13') + '">' +
           (mode === 'teacher' ? '训练：老师每一步都喂真值' : '实战：从第 2 步起吃自己的输出') + '</text>';
      // 全部真实路线淡影
      s += '<path d="' + full + '" fill="none" stroke="#1f7c91" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".16"/>';
      s += '<path d="' + tr + '" fill="none" stroke="#1f7c91" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>';
      s += '<path d="' + pr + '" fill="none" stroke="#d95422" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="12 8"/>';
      if (mode === 'free' && n >= 3) {
        s += '<line x1="' + pe.x.toFixed(1) + '" y1="' + pe.y.toFixed(1) + '" x2="' + te.x.toFixed(1) + '" y2="' + te.y.toFixed(1) + '" stroke="#b23e13" stroke-width="3.5" stroke-dasharray="4 5"/>';
        const my = (pe.y + te.y) / 2;
        s += '<rect x="' + Math.min(pe.x + 12, 742).toFixed(1) + '" y="' + (my - 18).toFixed(1) + '" width="72" height="32" rx="12" fill="#fbe1d2" stroke="#d95422" stroke-width="2.5"/>';
        s += '<text x="' + Math.min(pe.x + 48, 778).toFixed(1) + '" y="' + (my + 5).toFixed(1) + '" text-anchor="middle" font-size="17" font-weight="900" fill="#b23e13">偏差</text>';
      }
      s += '<circle cx="' + te.x.toFixed(1) + '" cy="' + te.y.toFixed(1) + '" r="8" fill="#1f7c91" stroke="#fffaf0" stroke-width="3"/>';
      s += '<circle cx="' + pe.x.toFixed(1) + '" cy="' + pe.y.toFixed(1) + '" r="8" fill="#d95422" stroke="#fffaf0" stroke-width="3"/>';
      [0, 10, 20, 30].forEach(function (i) {
        const p = truePoint(i);
        s += '<text x="' + p.x.toFixed(1) + '" y="360" text-anchor="middle" font-size="16" font-weight="800" fill="#7e8a97">第 ' + (i === 0 ? 1 : i) + ' 步</text>';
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
    const range = $('#dream-ratio');
    if (!range) return;
    const msg = $('#dream-msg'), readEl = $('#dream-read'), recEl = $('#dream-record');
    const rec = { runs: 0, best: 0, vsum: 0, vn: 0 };
    function daysOf(r) { return 30 - 0.5738 * r + 0.002929 * r * r; }
    function masteryOf(days, v, r) {
      const eff = days + r * 0.6 * v / 100;
      return clamp(Math.round(100 * (0.25 + 0.75 * v / 100) * (1 - Math.exp(-eff / 10))), 0, 100);
    }
    function draw() {
      const r = +range.value;
      const days = daysOf(r);
      const value = 100 - 0.55 * r;
      setText('#dream-ratio-val', r + '%');
      setText('#dream-days-val', n1(days) + ' 天');
      setText('#dream-value-val', Math.round(value) + '%');
      const df = $('#dream-days-fill'), vf = $('#dream-value-fill');
      if (df) df.style.width = clamp(days / 30 * 100, 2, 100).toFixed(1) + '%';
      if (vf) vf.style.width = clamp(value, 2, 100).toFixed(1) + '%';
    }
    function run() {
      const r = +range.value;
      const days = daysOf(r);
      const base = 100 - 0.55 * r;
      const spread = 6 + 0.3 * r;
      let vsum = 0, vmin = 100, vmax = 0, msum = 0, mbest = 0;
      for (let i = 0; i < 10; i++) {
        const u = Math.random();
        const v = clamp(Math.round(base + (u - 0.5) * 2 * spread), 5, 100);
        vsum += v; vmin = Math.min(vmin, v); vmax = Math.max(vmax, v);
        const m = masteryOf(days, v, r);
        msum += m; mbest = Math.max(mbest, m);
      }
      const vavg = Math.round(vsum / 10), mavg = Math.round(msum / 10);
      rec.runs++; rec.vsum += vsum; rec.vn += 10; rec.best = Math.max(rec.best, mbest);
      if (readEl) readEl.textContent = '10 轮：真实度 ' + vmin + '% 到 ' + vmax + '% · 平均真实度 ' + vavg + '% · 平均学会 ' + mavg + '%';
      let kind = '', m;
      if (r <= 30) {
        kind = 'good';
        m = '比例小：平均学会 ' + mavg + '%，很稳，可真实练习还要 ' + n1(days) + ' 天，稳但费时。';
      } else if (r <= 70) {
        m = '比例适中：真实时间只剩 ' + n1(days) + ' 天，学会程度还有 ' + mavg + '%，省时不掉价。';
      } else {
        kind = 'warn';
        m = '比例大：真实时间只剩 ' + n1(days) + ' 天，可梦里打折多、波动大，学会程度掉到 ' + mavg + '%，可能学歪。';
      }
      if (vmin < 35) m += ' 有一轮真实度低到 ' + vmin + '%，想象经验不能全信。';
      setFeedback(msg, kind, m);
      if (recEl) recEl.textContent = '累计：练过 ' + rec.runs + ' 轮 · 平均真实度 ' + Math.round(rec.vsum / rec.vn) + '% · 最好学会 ' + rec.best + '%';
    }
    on($('#dream-run'), 'click', run);
    on(range, 'input', draw);
    draw();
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
    const btn = $('#jepa-draw');
    if (!btn) return;
    const tiles = $('#jepa-tiles'), readEl = $('#jepa-read'), fb = $('#jepa-fb'), recEl = $('#jepa-record');
    const cheatSvg = $('#cloud-cheat-svg'), spreadSvg = $('#cloud-spread-svg');
    const COLORS = ['#d95422', '#e9a13b', '#1f7c91', '#6c59ae'];
    const rec = { runs: 0 };

    function tileSvg(ci, si) {
      const c = COLORS[ci];
      let shape;
      if (si === 0) shape = '<circle cx="20" cy="20" r="11" fill="' + c + '"/>';
      else if (si === 1) shape = '<rect x="9" y="9" width="22" height="22" rx="4" fill="' + c + '"/>';
      else shape = '<path d="M20 8 L31 30 L9 30 Z" fill="' + c + '"/>';
      return '<svg viewBox="0 0 40 40" aria-hidden="true">' + shape + '</svg>';
    }
    function drawCloud(svg, pts) {
      if (!svg) return;
      svg.innerHTML = pts.map(function (p) {
        return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="6" fill="#6c59ae" stroke="#1d2b3a" stroke-width="2"/>';
      }).join('');
    }
    /* 探针：离别的点太近的算“分不清” */
    function probeHits(pts) {
      let n = 0;
      for (let i = 0; i < pts.length; i++) {
        let alone = true;
        for (let j = 0; j < pts.length; j++) {
          if (i === j) continue;
          const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1];
          if (Math.sqrt(dx * dx + dy * dy) < 14) { alone = false; break; }
        }
        if (alone) n++;
      }
      return n;
    }
    function run() {
      const combos = [];
      for (let ci = 0; ci < 4; ci++) for (let si = 0; si < 3; si++) combos.push([ci, si]);
      const picked = [];
      for (let i = 0; i < 6; i++) {
        const idx = Math.floor(Math.random() * combos.length);
        picked.push(combos.splice(idx, 1)[0]);
      }
      if (tiles) tiles.innerHTML = picked.map(function (p) { return '<span class="tile">' + tileSvg(p[0], p[1]) + '</span>'; }).join('');
      const cheatPts = picked.map(function () { return [100, 75]; });
      const spreadPts = picked.map(function (p) {
        return [35 + p[0] * 40 + (Math.random() - 0.5) * 12, 40 + p[1] * 35 + (Math.random() - 0.5) * 12];
      });
      drawCloud(cheatSvg, cheatPts);
      drawCloud(spreadSvg, spreadPts);
      const cheatHits = probeHits(cheatPts), spreadHits = probeHits(spreadPts);
      rec.runs++;
      if (readEl) readEl.textContent = '探针：作弊版分清 ' + cheatHits + ' / 6 张 · 防塌缩版 ' + spreadHits + ' / 6 张';
      setFeedback(fb, 'warn', '<span>作弊版损失是 0，探针却只分清 ' + cheatHits + ' / 6 张；防塌缩版点铺开，探针分清 ' + spreadHits + ' / 6 张。损失 0 不等于学会，必须派探针去问。</span>');
      if (recEl) recEl.textContent = '累计：抽过 ' + rec.runs + ' 轮';
    }
    on(btn, 'click', run);
  })();

  /* ============================================================
     19 · 方向盘测试
     ============================================================ */
  (function initSteer() {
    const car = $('#steer-car');
    if (!car) return;
    const pathEl = $('#steer-path'), bubble = $('#steer-cmd-text'), fork = $('#steer-fork');
    const caption = $('#steer-caption'), msg = $('#steer-msg');
    const dumbEl = $('#steer-dumb'), btns = $$('#steer-btns [data-steer]');
    const newBtn = $('#steer-new'), sceneChip = $('#steer-scene-chip'), sceneExtra = $('#steer-scene-extra');
    const guessYes = $('#steer-guess-yes'), guessNo = $('#steer-guess-no'), recEl = $('#steer-record');
    const P = {
      left: { path: 'M430 392 C410 330 330 280 206 226', car: 'translate(206px, 224px) rotate(-28deg)', cmd: '指令：← 左转', name: '左转' },
      straight: { path: 'M430 392 C430 330 430 280 430 206', car: 'translate(430px, 206px)', cmd: '指令：↑ 直行', name: '直行' },
      right: { path: 'M430 392 C450 330 530 280 654 226', car: 'translate(654px, 224px) rotate(28deg)', cmd: '指令：→ 右转', name: '右转' }
    };
    const SCENES = [
      {
        name: '路口', chip: '场景：路口', caption: '随机场景：路口，三条路都通',
        extra: '<rect x="0" y="186" width="330" height="56" fill="#52606d" stroke="#1d2b3a" stroke-width="4"/><rect x="530" y="186" width="330" height="56" fill="#52606d" stroke="#1d2b3a" stroke-width="4"/><path d="M0 214 H330 M530 214 H860" stroke="#f6c744" stroke-width="5" stroke-dasharray="22 18"/><rect x="36" y="160" width="64" height="13" fill="#fffaf0" stroke="#1d2b3a" stroke-width="3"/><rect x="760" y="160" width="64" height="13" fill="#fffaf0" stroke="#1d2b3a" stroke-width="3"/>'
      },
      {
        name: '停车场', chip: '场景：停车场', caption: '随机场景：停车场，小心锥桶',
        extra: '<path d="M84 330 h190 M84 330 v72 M274 330 v72 M148 330 v72 M212 330 v72" stroke="#fffaf0" stroke-width="5" opacity=".9"/><path d="M596 330 h190 M596 330 v72 M786 330 v72 M660 330 v72 M724 330 v72" stroke="#fffaf0" stroke-width="5" opacity=".9"/><path d="M310 402 l13 -28 l13 28 z" fill="#d95422" stroke="#1d2b3a" stroke-width="3"/><path d="M530 402 l13 -28 l13 28 z" fill="#d95422" stroke="#1d2b3a" stroke-width="3"/>'
      },
      {
        name: '坡道', chip: '场景：坡道', caption: '随机场景：坡道，注意爬坡',
        extra: '<path d="M60 430 L188 316 L316 430 Z" fill="#8a9b6e" stroke="#1d2b3a" stroke-width="4"/><rect x="600" y="176" width="128" height="64" rx="12" fill="#f6c744" stroke="#1d2b3a" stroke-width="4"/><path d="M664 228 L664 194 M650 208 L664 194 L678 208" fill="none" stroke="#1d2b3a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><text x="622" y="232" font-size="17" font-weight="900" fill="#1d2b3a">陡坡</text>'
      }
    ];
    const INIT_PATH = 'M430 392 C430 320 430 270 430 220';
    let active = 'straight', sceneIdx = -1, guess = null, roundDone = false;
    const passEl = $('#steer-pass'), modeEl = $('#steer-score-mode'), verdictEl = $('#steer-verdict'), scoreBox = $('#steer-score');
    let tested = {}, matched = {};
    const rec = { normal: { p: 0, t: 0 }, dumb: { p: 0, t: 0 } };

    function renderScore(dumbArg) {
      const dumb = dumbArg === undefined ? !!dumbEl.checked : dumbArg;
      const keys = Object.keys(P);
      const tried = keys.filter(function (k) { return tested[k]; }).length;
      const passed = keys.filter(function (k) { return matched[k]; }).length;
      if (modeEl) modeEl.textContent = dumb ? '“只会直行”模式' : '正常模式';
      if (passEl) passEl.textContent = String(passed);
      if (verdictEl) {
        if (tried === 0) verdictEl.textContent = '先抽场景，再依次按左 / 直 / 右。';
        else if (tried < 3) verdictEl.textContent = '已试 ' + tried + ' 个指令：通过 ' + passed + ' 个。';
      }
      if (scoreBox) {
        scoreBox.classList.toggle('good', tried === 3 && passed === 3);
        scoreBox.classList.toggle('bad', tried === 3 && passed < 3);
      }
    }
    function renderRecord() {
      if (recEl) recEl.textContent = '累计：正常 ' + rec.normal.p + ' / ' + rec.normal.t + ' 个 · 只会直行 ' + rec.dumb.p + ' / ' + rec.dumb.t + ' 个';
    }
    function resetRound() { tested = {}; matched = {}; roundDone = false; renderScore(); }
    function finishRound() {
      const dumb = !!dumbEl.checked;
      const passed = Object.keys(P).filter(function (k) { return matched[k]; }).length;
      const bucket = dumb ? rec.dumb : rec.normal;
      bucket.p += passed; bucket.t += 3;
      renderRecord();
      let v, m;
      if (dumb) {
        v = '“只会直行”模式：本轮 ' + passed + '/3 通过，左右被无视。';
        m = 'warn';
      } else if (passed === 3) {
        v = '本轮 3/3 通过：动作真接到了轮子上。';
        m = 'good';
      } else {
        v = '本轮 ' + passed + '/3 通过。';
        m = 'warn';
      }
      if (verdictEl) verdictEl.textContent = v;
      let text = v;
      if (guess === 'yes') text += passed === 3 ? '你猜对了：三个指令真能通过。' : '你猜错了：并非三个指令都能通过。';
      else if (guess === 'no') text += passed < 3 ? '你猜对了：确实不全通过。' : '你猜错了：其实三个指令都能通过。';
      else text += '再抽一个场景，继续累计轮数。';
      setFeedback(msg, m, '<span>' + text + '</span>');
      roundDone = true;
    }
    function record() {
      if (roundDone) {
        setFeedback(msg, 'info', '<span>本轮已经测完三个指令了，再抽一个新场景接着测。</span>');
        return;
      }
      tested[active] = true;
      matched[active] = !dumbEl.checked || active === 'straight';
      renderScore();
      if (Object.keys(tested).length === 3) finishRound();
    }
    function drawScene() {
      sceneIdx = Math.floor(Math.random() * SCENES.length);
      const sc = SCENES[sceneIdx];
      if (sceneExtra) sceneExtra.innerHTML = sc.extra;
      if (sceneChip) sceneChip.textContent = sc.chip;
      caption.textContent = sc.caption;
      resetRound();
      setFeedback(msg, 'info', '<span>抽到场景：' + sc.name + '。依次按左转、直行、右转，看几个真能指挥车。</span>');
    }

    function setActiveBtn() {
      btns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-steer') === active); });
    }
    function apply() {
      const dumb = !!dumbEl.checked;
      const d = P[active];
      setActiveBtn();
      if (dumb) {
        const straight = P.straight;
        pathEl.setAttribute('d', straight.path);
        car.style.transform = straight.car;
        fork.style.opacity = '0';
        bubble.textContent = d.cmd + '（被无视）';
        caption.textContent = SCENES.length && sceneIdx >= 0 ? SCENES[sceneIdx].caption + '：三条指令都走同一条直路' : '三条指令都走同一条直路：它收下了按键，却没学会控制';
        if (active === 'straight') {
          setFeedback(msg, 'warn', '<span>“只会直行”开关打开时，按直行当然还是直行。试试按左转或右转，看看指令是不是被无视了。</span>');
        } else {
          setFeedback(msg, 'warn', '<span>指令被无视：你按了「' + d.name + '」，画面却还是直行。同一个未来被展示了三次，这可不是能听指令的世界模拟器。</span>');
        }
        return;
      }
      pathEl.setAttribute('d', d.path);
      car.style.transform = d.car;
      bubble.textContent = d.cmd;
      fork.style.opacity = '1';
      caption.textContent = sceneIdx >= 0 ? SCENES[sceneIdx].caption + '：同一开头，真的分叉了' : '同一开头，真的分叉了：左 / 直 / 右 三条不同的未来';
      if (!roundDone) setFeedback(msg, 'good', '<span>' + d.name + '成功：固定同一个开头，只改指令，未来真的分叉了。</span>');
    }

    btns.forEach(function (b) {
      on(b, 'click', function () {
        active = b.getAttribute('data-steer');
        if (sceneIdx < 0) drawScene();
        apply();
        record();
      });
    });
    on(newBtn, 'click', drawScene);
    on(dumbEl, 'change', function () {
      resetRound();
      apply();
      setFeedback(msg, 'info', '<span>' + (dumbEl.checked ? '打开“只会直行”：指令会被模型忽略，本轮重新记。' : '回到正常模式：本轮重新记，看看三个方向是不是都能通过。') + '</span>');
    });
    on(guessYes, 'click', function () {
      guess = 'yes';
      setFeedback(msg, 'info', '<span>记下你的猜测：三个指令都能通过。抽场景试一把。</span>');
    });
    on(guessNo, 'click', function () {
      guess = 'no';
      setFeedback(msg, 'info', '<span>记下你的猜测：不会全都通过。抽场景试一把。</span>');
    });
    car.style.transform = 'translate(430px, 360px)';
    setActiveBtn();
    renderScore();
    renderRecord();
    setFeedback(msg, 'info', '<span>先猜一猜，再抽场景、按指令，看几个真能指挥车。</span>');
  })();

  /* ============================================================
     20 · 走开再回头
     ============================================================ */
  (function initLook() {
    const roomA = $('#look-room-a'), away = $('#look-away'), roomB = $('#look-room-b');
    if (!roomA) return;
    const msg = $('#look-msg'), seg = $('#look-mem-seg');
    const newBtn = $('#look-new'), chip = $('#look-room-chip'), recEl = $('#look-record');
    const itemsA = $('#look-items-a'), itemsB = $('#look-items-b');
    const capA = $('#look-a-caption'), capB = $('#look-b-caption');
    const guessYes = $('#look-guess-yes'), guessNo = $('#look-guess-no');
    const SLOTS = [250, 400, 550];
    const ITEMS = {
      chair: {
        name: '红椅子',
        svg: function (x) {
          return '<g transform="translate(' + x + ' 168)">' +
            '<ellipse cx="0" cy="92" rx="60" ry="9" fill="rgba(29,43,58,.16)"/>' +
            '<rect x="-42" y="-62" width="84" height="80" rx="24" fill="#d95422" stroke="#1d2b3a" stroke-width="4.5"/>' +
            '<rect x="-36" y="2" width="72" height="42" rx="16" fill="#e8703f" stroke="#1d2b3a" stroke-width="4"/>' +
            '<path d="M-28 44 V82 M28 44 V82" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round"/>' +
            '<text x="0" y="-74" text-anchor="middle" font-size="17" font-weight="900" fill="#b23e13">红椅子</text></g>';
        }
      },
      ball: {
        name: '黄球',
        svg: function (x) {
          return '<g transform="translate(' + x + ' 208)">' +
            '<ellipse cx="0" cy="46" rx="30" ry="6" fill="rgba(29,43,58,.16)"/>' +
            '<circle cx="0" cy="14" r="30" fill="#f6c744" stroke="#1d2b3a" stroke-width="4.5"/>' +
            '<path d="M-30 14 Q0 2 30 14" fill="none" stroke="#1d2b3a" stroke-width="3.5"/>' +
            '<text x="0" y="-26" text-anchor="middle" font-size="17" font-weight="900" fill="#8a6d13">黄球</text></g>';
        }
      },
      box: {
        name: '蓝盒子',
        svg: function (x) {
          return '<g transform="translate(' + x + ' 200)">' +
            '<ellipse cx="0" cy="46" rx="34" ry="6" fill="rgba(29,43,58,.16)"/>' +
            '<rect x="-30" y="-6" width="60" height="46" rx="6" fill="#1f7c91" stroke="#1d2b3a" stroke-width="4.5"/>' +
            '<path d="M-30 10 H30 M0 -6 V40" stroke="#1d2b3a" stroke-width="3.5"/>' +
            '<text x="0" y="-18" text-anchor="middle" font-size="17" font-weight="900" fill="#145e70">蓝盒子</text></g>';
        }
      },
      cushion: {
        name: '星星靠垫',
        svg: function (x) {
          return '<g transform="translate(' + x + ' 206)">' +
            '<ellipse cx="0" cy="36" rx="38" ry="6" fill="rgba(29,43,58,.16)"/>' +
            '<rect x="-34" y="-14" width="68" height="44" rx="14" fill="#e9e3fa" stroke="#1d2b3a" stroke-width="4.5"/>' +
            '<use href="#star" x="-16" y="-6" width="32" height="32"/>' +
            '<text x="0" y="-24" text-anchor="middle" font-size="17" font-weight="900" fill="#4b3b8c">星星靠垫</text></g>';
        }
      }
    };
    const KEYS = Object.keys(ITEMS);
    function stoolSvg(x) {
      return '<g transform="translate(' + x + ' 178)">' +
        '<ellipse cx="0" cy="82" rx="52" ry="8" fill="rgba(29,43,58,.16)"/>' +
        '<rect x="-42" y="-8" width="84" height="36" rx="16" fill="#1f7c91" stroke="#1d2b3a" stroke-width="4.5"/>' +
        '<rect x="-32" y="28" width="14" height="44" rx="7" fill="#1f7c91" stroke="#1d2b3a" stroke-width="3.5"/>' +
        '<rect x="18" y="28" width="14" height="44" rx="7" fill="#1f7c91" stroke="#1d2b3a" stroke-width="3.5"/>' +
        '<path d="M-36 -8 Q0 -44 36 -8" fill="none" stroke="#1d2b3a" stroke-width="5" stroke-linecap="round"/>' +
        '<text x="0" y="-52" text-anchor="middle" font-size="17" font-weight="900" fill="#145e70">变成圆凳</text></g>';
    }
    function goneSvg(x) {
      return '<g transform="translate(' + x + ' 190)">' +
        '<rect x="-34" y="-12" width="68" height="50" rx="10" fill="none" stroke="#8b97a5" stroke-width="4" stroke-dasharray="8 8"/>' +
        '<text x="0" y="20" text-anchor="middle" font-size="17" font-weight="900" fill="#8b97a5">不见了？</text></g>';
    }

    let memory = true;
    let round = null;           /* [{key, x}] */
    let roundDone = false, guessCompared = false, guess = null;
    const rec = { on: { kept: 0, total: 0 }, off: { kept: 0, total: 0 } };

    function show(next) {
      roomA.style.display = next === 'a' ? '' : 'none';
      away.style.display = next === 'away' ? '' : 'none';
      roomB.style.display = next === 'b' ? '' : 'none';
    }
    function renderRecord() {
      if (recEl) recEl.textContent = '累计：有记忆 ' + rec.on.kept + ' / ' + rec.on.total + ' 件 · 只靠画面 ' + rec.off.kept + ' / ' + rec.off.total + ' 件';
    }
    function newRound() {
      const k = 2 + Math.floor(Math.random() * 2);
      const keys = KEYS.slice();
      for (let i = keys.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = keys[i]; keys[i] = keys[j]; keys[j] = t;
      }
      const slots = [0, 1, 2];
      for (let i = slots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = slots[i]; slots[i] = slots[j]; slots[j] = t;
      }
      round = [];
      for (let i = 0; i < k; i++) round.push({ key: keys[i], x: SLOTS[slots[i]] });
      if (itemsA) itemsA.innerHTML = round.map(function (it) { return ITEMS[it.key].svg(it.x); }).join('');
      if (capA) capA.textContent = '记住啦：' + round.map(function (it) { return ITEMS[it.key].name; }).join('、') + '。';
      if (chip) chip.textContent = '房间：放了 ' + k + ' 件';
      roundDone = false; guessCompared = false;
      setFeedback(msg, 'info', '<span>抽到 ' + k + ' 件：' + round.map(function (it) { return ITEMS[it.key].name; }).join('、') + '。按 ① 看一眼 → ② 走开 → ③ 回头。</span>');
    }
    function guessLine(kept, total) {
      if (guess === 'yes') return kept === total ? '你猜对了：还在。' : '你猜错了：不在了。';
      if (guess === 'no') return kept < total ? '你猜对了：不在了。' : '你猜错了：还在。';
      return '';
    }
    on(newBtn, 'click', newRound);
    on($('#look-see'), 'click', function () {
      if (!round) newRound();
      show('a');
      setFeedback(msg, '', '<span>小悟看到了：' + round.map(function (it) { return ITEMS[it.key].name; }).join('、') + '。记住这些细节。</span>');
    });
    on($('#look-away-btn'), 'click', function () {
      if (!round) { setFeedback(msg, '', '<span>先抽一个房间，再按 ① 看一眼。</span>'); return; }
      show('away');
      setFeedback(msg, '', '<span>小悟转过身去看树。房间不在画面里了，物件还留在“脑子”里吗？</span>');
    });
    on($('#look-back'), 'click', function () {
      if (!round) { setFeedback(msg, '', '<span>先抽一个房间，再按 ① 看一眼。</span>'); return; }
      if (roundDone) { setFeedback(msg, 'info', '<span>这一轮已经测过了，再抽一个新房间接着测。</span>'); return; }
      const total = round.length;
      let kept;
      if (memory) {
        kept = total;
        if (itemsB) itemsB.innerHTML = round.map(function (it) { return ITEMS[it.key].svg(it.x); }).join('');
        if (capB) capB.textContent = '回头：还是原来的 ' + total + ' 件，世界没散架。';
        show('a');
      } else {
        kept = 0;
        const changed = [];
        const html = round.map(function (it) {
          if (Math.random() < 0.5) { kept++; return ITEMS[it.key].svg(it.x); }
          changed.push(ITEMS[it.key].name);
          return it.key === 'chair' ? stoolSvg(it.x) : goneSvg(it.x);
        }).join('');
        if (itemsB) itemsB.innerHTML = html;
        if (capB) capB.textContent = changed.length ? '咦？' + changed.join('、') + '变样或不见了。' : '咦？这回碰巧都还在。';
        show('b');
      }
      const bucket = memory ? rec.on : rec.off;
      bucket.kept += kept; bucket.total += total;
      renderRecord();
      let text;
      if (memory) text = '回头：' + total + ' 件全在。有持久记忆，世界没有散架。';
      else text = '回头：' + kept + ' / ' + total + ' 件还在，有的变样或消失。只靠当前画面，它没记住。';
      if (!guessCompared && (guess === 'yes' || guess === 'no')) {
        guessCompared = true;
        text += guessLine(kept, total);
      }
      setFeedback(msg, memory ? 'good' : 'warn', '<span>' + text + '</span>');
      roundDone = true;
    });
    seg.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-lookmem]');
      if (!b) return;
      memory = b.getAttribute('data-lookmem') === 'on';
      $$('button', seg).forEach(function (x) { x.classList.toggle('on', x === b); });
      roundDone = false;
      setFeedback(msg, '', memory ? '已切换为「有持久记忆」：回头时物件应该原样回来。' : '已切换为「只靠当前画面」：回头时物件可能变样或消失。');
    });
    on(guessYes, 'click', function () {
      guess = 'yes';
      setFeedback(msg, 'info', '<span>记下你的猜测：回头时物件还在。抽房间试一把。</span>');
    });
    on(guessNo, 'click', function () {
      guess = 'no';
      setFeedback(msg, 'info', '<span>记下你的猜测：回头时物件不在了。抽房间试一把。</span>');
    });
    show('a');
    renderRecord();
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
        explain: '公式骨架相同，分歧就在 s 里放什么。先问“它输出什么”，就能分清渲染器、模拟器、动力学模型、表征和隐式模型这五种机器。'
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
        note = '只差一点点！回九站地图再逛一圈，把错题背后的实验亲手玩一遍，下次就是金牌。';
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
