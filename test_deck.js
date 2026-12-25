/* test_deck.js — 小悟的脑内历险记 deck 回归测试
 * 用法: node test_deck.js
 * 基线目标: 全 PASS、0 page errors、29 页无溢出
 */
const PW = '/Users/tiger/.vscode/extensions/vscjava.migrate-java-to-azure-1.24.0-darwin-x64/node_modules/playwright';
const { chromium } = require(PW);
const EXE = '/Users/tiger/Library/Caches/ms-playwright/chromium-1200/chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const URL = 'file:///Users/tiger/Desktop/OpenSource/world-model-adventure/index.html';

let pass = 0, fail = 0;
const fails = [];
function ok(name, cond, extra) {
  if (cond) pass++;
  else { fail++; fails.push(name + (extra !== undefined ? ' :: ' + extra : '')); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  const txt = sel => page.locator('.deck ' + sel).textContent().then(t => (t || '').trim());
  async function clickSel(sel) {
    await page.evaluate(s => {
      const el = document.querySelector('.deck ' + s);
      if (!el) throw new Error('not found: ' + s);
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }, sel);
    await page.waitForTimeout(100);
  }
  async function goto(n) {
    await page.goto(URL + '#/' + n);
    await page.waitForTimeout(280);
  }

  async function setRange(sel, val) {
    await page.evaluate(([s, v]) => {
      const el = document.querySelector('.deck ' + s);
      if (!el) throw new Error('not found: ' + s);
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, [sel, val]);
    await page.waitForTimeout(80);
  }
  async function gotoPinned(n, pin) {
    await page.goto(URL + '?pin=' + pin.join(',') + '#/' + n);
    await page.waitForTimeout(320);
  }
  async function resetPin(vals) {
    await page.evaluate(list => { window.__PIN = list.slice(); }, vals);
  }
  await page.addInitScript(() => {
    window.__PIN = [];
    const q = new URLSearchParams(location.search);
    const pin = q.get('pin');
    if (pin) window.__PIN = pin.split(',').map(Number);
    const real = Math.random.bind(Math);
    Math.random = function () {
      if (window.__PIN.length) return window.__PIN.shift();
      return real();
    };
  });

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  /* ===== A. 加载与结构 ===== */
  ok('A1 无页面错误', errors.length === 0, errors.join(' | '));
  const nSlides = await page.locator('.deck section.slide').count();
  ok('A2 共 29 页', nSlides === 29, 'got ' + nSlides);
  const titles = await page.$$eval('.deck section.slide', els => els.map(e => e.getAttribute('data-title') || ''));
  ok('A3 每页都有 data-title', titles.every(t => t.length > 3));
  const nNotes = await page.locator('.deck section.slide .notes').count();
  ok('A4 每页都有 notes', nNotes === 29, 'got ' + nNotes);
  ok('A5 初始 s1 激活', await page.locator('.deck #s1.is-active').count() === 1);

  // 每页内容非空
  for (let i = 1; i <= 29; i++) {
    const len = await page.evaluate(idx => {
      const s = document.querySelector('.deck #s' + idx);
      return s ? s.innerHTML.length : 0;
    }, i);
    ok('A6.' + i + ' s' + i + ' 内容非空', len > 400, 'len=' + len);
  }

  // 页码脚标抽查
  await goto(9);
  ok('A7 s9 脚标 09/29', (await txt('#s9 .pg')).replace(/\s+/g, ' ') === '09 / 29', await txt('#s9 .pg'));
  await goto(29);
  ok('A8 s29 脚标 29/29', (await txt('#s29 .pg')).replace(/\s+/g, ' ') === '29 / 29', await txt('#s29 .pg'));

  /* ===== B. 导航 ===== */
  await goto(9);
  ok('B1 hash 深链 #/9 → s9 激活', await page.locator('.deck #s9.is-active').count() === 1);
  await page.keyboard.press('Home'); await page.waitForTimeout(300);
  ok('B2 Home → s1', await page.locator('.deck #s1.is-active').count() === 1);
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  ok('B3 右×8 → s9', await page.locator('.deck #s9.is-active').count() === 1);
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(300);
  ok('B4 左 → s8', await page.locator('.deck #s8.is-active').count() === 1);
  await page.keyboard.press('End'); await page.waitForTimeout(300);
  ok('B5 End → s29', await page.locator('.deck #s29.is-active').count() === 1);
  // data-go 跳转
  await goto(3);
  await clickSel('[data-go="9"]');
  await page.waitForTimeout(300);
  ok('B6 data-go=9 跳转', await page.locator('.deck #s9.is-active').count() === 1);

  /* ===== C. s9 猜-查-调训练器（本次修正重点） ===== */
  await goto(9);
  ok('C1 初始 epoch=0', (await txt('#learn-epoch')) === '0');
  ok('C2 初始 w1=0.00', (await txt('#learn-w1')) === '0.00');
  ok('C3 初始 w2=0.00', (await txt('#learn-w2')) === '0.00');
  ok('C4 初始 loss=1.00', (await txt('#learn-loss')) === '1.00', await txt('#learn-loss'));

  const svgInfo = await page.evaluate(() => {
    const svg = document.querySelector('.deck #learn-svg');
    const t = svg.textContent;
    return {
      paths: svg.querySelectorAll('path').length,
      circles: svg.querySelectorAll('circle').length,
      legendWave: t.includes('波浪本身'),
      legendReal: t.includes('真实答案'),
      legendGuess: t.includes('小悟的猜测'),
      noteX: t.includes('前一个点') && t.includes('前两个点'),
      guessLabel: t.includes('猜这个'),
      xLabel: t.includes('波浪上的点序号')
    };
  });
  ok('C5 SVG 含波浪线与预测线', svgInfo.paths >= 2, 'paths=' + svgInfo.paths);
  ok('C6 SVG 真实答案点齐全', svgInfo.circles >= 64, 'circles=' + svgInfo.circles);
  ok('C7 图例：波浪本身', svgInfo.legendWave);
  ok('C8 图例：真实答案', svgInfo.legendReal);
  ok('C9 图例：小悟的猜测', svgInfo.legendGuess);
  ok('C10 小注 x1/x2 含义', svgInfo.noteX);
  ok('C11 静态标注「猜这个」', svgInfo.guessLabel);
  ok('C12 x 轴标注改为波浪点序号', svgInfo.xLabel);

  await clickSel('#learn-one');
  ok('C13 学 1 轮 → epoch=1', (await txt('#learn-epoch')) === '1');
  const l1 = parseFloat(await txt('#learn-loss'));
  ok('C14 学 1 轮后损失下降', l1 < 1.0 && l1 > 0, 'loss=' + await txt('#learn-loss'));

  for (let i = 0; i < 12; i++) await clickSel('#learn-ten');
  ok('C15 epoch 封顶 120', (await txt('#learn-epoch')) === '120', await txt('#learn-epoch'));
  const w1 = parseFloat(await txt('#learn-w1'));
  const w2 = parseFloat(await txt('#learn-w2'));
  ok('C16 w1 收敛 ≈1.65', Math.abs(w1 - 1.651) < 0.02, 'w1=' + w1);
  ok('C17 w2 收敛 ≈-1.00', Math.abs(w2 + 1.0) < 0.02, 'w2=' + w2);
  ok('C18 loss ≈0', (await txt('#learn-loss')) === '≈0', await txt('#learn-loss'));
  const msg = await txt('#learn-msg');
  ok('C19 feedback 报 1.65/−1.00', msg.includes('1.65') && msg.includes('−1.00'), msg);
  const fml = await page.evaluate(() => document.querySelector('.deck #learn-svg').textContent);
  ok('C20 SVG 公式显示 1.65', fml.includes('1.65'), fml.slice(0, 80));
  ok('C21 SVG 公式含 x1/x2 小注', fml.includes('前一个点') && fml.includes('前两个点'));

  await clickSel('#learn-reset');
  ok('C22 重置 → epoch=0', (await txt('#learn-epoch')) === '0');
  ok('C23 重置 → loss=1.00', (await txt('#learn-loss')) === '1.00');
  ok('C24 重置 → feedback 回到初始', (await txt('#learn-msg')).includes('什么都不会'));

  // C25 公式改为时间索引记法 x̂_t = w1·x_{t−1} + w2·x_{t−2}
  const fml2 = await page.evaluate(() => document.querySelector('.deck #learn-svg').textContent);
  ok('C25 公式用时间索引记法', fml2.includes('x\u0302') && fml2.includes('t−1') && fml2.includes('t−2'), fml2.slice(0, 60));

  // C26/C27 悬停显示浮标数字，移开消失
  await page.locator('.deck #learn-svg').scrollIntoViewIfNeeded();
  const box = await page.locator('.deck #learn-svg').boundingBox();
  const vx = 66 + 60 * 704 / 60, vy = 190 - 1.4005 * Math.sin(36.5) * (132 / 1.75);
  await page.mouse.move(box.x + vx * box.width / 820, box.y + vy * box.height / 380);
  await page.waitForTimeout(150);
  const tip = await page.evaluate(() => {
    const g = document.querySelector('.deck #learn-svg .learn-tip');
    return g ? g.textContent : '';
  });
  ok('C26 悬停浮标显示第 60 号点数字', tip.includes('第 60 号点') && tip.includes('真实答案') && tip.includes('t−1'), tip.slice(0, 60));
  await page.evaluate(() => document.querySelector('.deck #learn-svg').dispatchEvent(new MouseEvent('mouseleave')));
  await page.waitForTimeout(100);
  ok('C27 移开鼠标浮标消失', (await page.evaluate(() => document.querySelectorAll('.deck #learn-svg .learn-tip').length)) === 0);

  /* ===== D. 测验 s27 ===== */
  await goto(27);
  ok('D1 题数显示 1/7', (await txt('#quiz-body .quiz-count')).includes('第 1 / 7 题'), await txt('#quiz-body .quiz-count'));
  const nOpts = await page.locator('.deck #quiz-body .quiz-opt').count();
  ok('D2 第一题 4 个选项', nOpts === 4, 'got ' + nOpts);
  ok('D3 脚标写 7 题', (await txt('#s27 .footbar')).includes('做完 7 题'), await txt('#s27 .footbar'));
  // 答对第一题（正确答案 B = index 1）
  await clickSel('#quiz-body .quiz-opt[data-opt="1"]');
  ok('D4 答对给出 good 反馈', (await page.locator('.deck #quiz-fb.good').count()) === 1);
  ok('D5 答对显示解释', (await txt('#quiz-fb')).includes('答对了'));
  await clickSel('#quiz-next');
  ok('D6 进入第 2 题', (await txt('#quiz-body .quiz-count')).includes('第 2 / 7 题'));
  // 第 2 题故意答错（正确答案 C = index 2，选 A = index 0）
  await clickSel('#quiz-body .quiz-opt[data-opt="0"]');
  ok('D7 答错给出 warn 反馈', (await page.locator('.deck #quiz-fb.warn').count()) === 1);
  ok('D8 答错告知正确答案', (await txt('#quiz-fb')).includes('正确答案是 C'));
  await clickSel('#quiz-next');
  // 一路答完剩余题（正确答案序列 B C B C B C B；Q3-Q6 = B C B C）
  const rest = [1, 2, 1, 2];
  for (const a of rest) {
    await clickSel('#quiz-body .quiz-opt[data-opt="' + a + '"]');
    await clickSel('#quiz-next');
  }
  ok('D9 第 7 题', (await txt('#quiz-body .quiz-count')).includes('第 7 / 7 题'));
  await clickSel('#quiz-body .quiz-opt[data-opt="1"]');
  await clickSel('#quiz-next');
  ok('D10 结算 6/7（错一题）', (await txt('#quiz-body .score')).includes('6 / 7'), await txt('#quiz-body .score'));
  ok('D11 结算给银牌', (await txt('#quiz-body .rank')).includes('银牌'), await txt('#quiz-body .rank'));
  await clickSel('#quiz-retry');
  ok('D12 再玩一次回到第 1 题', (await txt('#quiz-body .quiz-count')).includes('第 1 / 7 题'));

  /* ===== E. 封面二维码 ===== */
  await goto(1);
  ok('E1 二维码初始隐藏', await page.evaluate(() => document.querySelector('#qr-zoom').hidden));
  await page.evaluate(() => document.querySelector('#cover-qr svg').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await page.waitForTimeout(150);
  ok('E2 点二维码放大', await page.evaluate(() => !document.querySelector('#qr-zoom').hidden));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  ok('E3 Esc 关闭', await page.evaluate(() => document.querySelector('#qr-zoom').hidden));
  await page.evaluate(() => document.querySelector('#cover-qr svg').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('#qr-zoom').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await page.waitForTimeout(150);
  ok('E4 再点关闭', await page.evaluate(() => document.querySelector('#qr-zoom').hidden));

  /* ===== F. 其他互动冒烟 ===== */
  await goto(4);
  const nTabs = await page.locator('.deck #def-tabs [data-def]').count();
  ok('F2 s4 五个定义卡', nTabs === 5, 'got ' + nTabs);
  const tabs2 = await page.$$eval('.deck #def-tabs [data-def]', els => els.map(e => e.getAttribute('data-def')));
  await clickSel('#def-tabs [data-def="' + tabs2[3] + '"]');
  ok('F3 s4 点定义卡更新详情', (await txt('#def-detail')).length > 20);

  await goto(5);
  const tlNodes = await page.locator('.deck #tl-line .tl-node').count();
  ok('F4 s5 时间线 7 个节点', tlNodes === 7, 'got ' + tlNodes);
  ok('F5 s5 初始显示 1960', (await txt('#tl-year')) === '1960', await txt('#tl-year'));
  await clickSel('#tl-line .tl-node[data-tl="6"]');
  ok('F6 s5 点最后节点 → 2025-26', (await txt('#tl-year')) === '2025-26', await txt('#tl-year'));

  /* ===== F2. s8 三个陷阱 + s16 火球温度（同一套 20 回合躲火球游戏） ===== */
  await goto(8);
  ok('F10 s8 初始 t2 提示', (await txt('#t2-msg')).includes('在梦里练一练'), await txt('#t2-msg'));
  let g = await txt('#t2-game');
  ok('F11 s8 初始游戏舞台有梦里和真实两栏', g.includes('梦里（训练场）') && g.includes('真实游戏（考试）') && g.includes('? / 20'));
  await clickSel('#t2-train');
  g = await txt('#t2-game');
  ok('F12 s8 梦里练完：梦里 20 分、真实 2 分', g.includes('20 回合，0 个火球') && (await txt('#t2-msg')).includes('真实游戏，火球照样喷了 20 个'), await txt('#t2-msg'));
  ok('F13 s8 练完记分：真实 2 / 20', g.includes('2 / 20') && g.includes('20 / 20'), g.slice(0, 120));
  await clickSel('#t2-hard');
  g = await txt('#t2-game');
  ok('F14 s8 调难：梦里 9 个火球、真实 17 分', g.includes('9 个') && g.includes('17 / 20') && (await txt('#t2-msg')).includes('真实游戏从 2 分升到 17 分'), await txt('#t2-msg'));
  await clickSel('#t2-reset');
  ok('F15 s8 重来回到初始', (await txt('#t2-msg')).includes('在梦里练一练'));

  ok('F16 s8 温度默认 50：2 漏洞得逞 2 火球照来', (await txt('#t3-msg')).includes('漏洞得逞 2 次、火球照来 2 次'), await txt('#t3-msg'));
  let t3 = await txt('#t3-stage');
  ok('F17 s8 温度默认 4 张卡都在', t3.includes('4 次抽签：漏洞得逞 2 · 火球照来 2 · 梦不成世界 0') && t3.includes('火球 0'), t3.slice(0, 160));
  await setRange('#t3-temp', 10);
  t3 = await txt('#t3-stage');
  ok('F18 s8 温度 10：4 次全一样', (await txt('#t3-val')) === '10°' && t3.includes('漏洞得逞 4') && t3.includes('4 次全一样') && (await txt('#t3-msg')).includes('温度太低'), await txt('#t3-msg'));
  await setRange('#t3-temp', 95);
  t3 = await txt('#t3-stage');
  ok('F19 s8 温度 95：4 次梦不成世界', t3.includes('梦不成世界 4') && t3.includes('4 次里 4 次梦不成世界') && (await txt('#t3-msg')).includes('温度太高'), await txt('#t3-msg'));

  await goto(16);
  ok('F20 s16 默认 50：梦里 11 现实 17', (await txt('#fire-dream-val')) === '11' && (await txt('#fire-real-val')) === '17');
  await setRange('#fire-slider', 0);
  ok('F21 s16 温度 0：梦里 20 现实 2，提示火球策略', (await txt('#fire-dream-val')) === '20' && (await txt('#fire-real-val')) === '2' && (await txt('#fire-msg')).includes('火球策略'), await txt('#fire-msg'));
  await setRange('#fire-slider', 100);
  ok('F22 s16 温度 100：梦里 2 现实 3，两边都学不到', (await txt('#fire-dream-val')) === '2' && (await txt('#fire-real-val')) === '3' && (await txt('#fire-msg')).includes('两边都学不到东西'), await txt('#fire-msg'));

  /* ===== F4. s6 路口随机路况实验 ===== */
  await goto(6);
  const setRand = seq => page.evaluate(list => {
    if (!window.__origRandom) window.__origRandom = Math.random;
    let i = 0;
    Math.random = () => (i < list.length ? list[i++] : 0.5);
  }, seq);
  const restoreRand = () => page.evaluate(() => { if (window.__origRandom) Math.random = window.__origRandom; });
  ok('F27 s6 初始：提示未勾选、虚影透明、有车距车速', !(await page.locator('.deck #gap-hint').isChecked()) && parseFloat(await page.locator('.deck #gap-ghost').evaluate(e => getComputedStyle(e).opacity)) < 0.05 && /车距 \d+ 米 · 车速 \d+ km\/h/.test(await txt('#gap-cond-text')), await txt('#gap-cond-text'));
  ok('F28 s6 初始读数是问号、记录为 0', (await txt('#gap-t')) === '? 秒' && (await txt('#gap-margin')) === '? 秒' && (await txt('#gap-record')).includes('已试 0 次'));
  await clickSel('#gap-run');
  ok('F29 s6 没猜就推演：提示先选猜测，不记分', (await txt('#gap-verdict')).includes('先选一个猜测') && (await txt('#gap-record')).includes('已试 0 次'), await txt('#gap-verdict'));
  await setRand([0.99, 0]);
  await clickSel('#gap-new');
  ok('F30 s6 固定随机得 80 米 15 km/h', (await txt('#gap-cond-text')).includes('车距 80 米') && (await txt('#gap-cond-text')).includes('车速 15 km/h') && (await page.locator('.deck #road-svg').getAttribute('data-d')) === '80');
  await page.check('.deck #gap-hint');
  await page.waitForTimeout(80);
  ok('F31 s6 勾看虚影车后虚影可见', parseFloat(await page.locator('.deck #gap-ghost').evaluate(e => getComputedStyle(e).opacity)) > 0.5);
  await clickSel('[data-gap-guess="walk"]');
  await clickSel('#gap-run');
  ok('F32 s6 80 米 15 km/h：19.2 秒、余量 +14.2 秒、可走、猜对', (await txt('#gap-t')) === '19.2 秒' && (await txt('#gap-margin')) === '+14.2 秒' && (await txt('#gap-verdict')).includes('可以走') && (await txt('#gap-verdict')).includes('猜对了') && (await page.locator('.deck #gap-verdict').getAttribute('data-safe')) === '1' && (await page.locator('.deck #gap-verdict').getAttribute('data-correct')) === '1', await txt('#gap-verdict'));
  ok('F33 s6 推演后锁定猜测与推演', (await page.locator('.deck #gap-run').isDisabled()) && (await page.locator('.deck [data-gap-guess="wait"]').isDisabled()));
  ok('F34 s6 记录累计 1 次：猜对 1、可走 1、该等 0', (await page.locator('.deck #gap-record').getAttribute('data-tried')) === '1' && (await page.locator('.deck #gap-record').getAttribute('data-correct')) === '1' && (await page.locator('.deck #gap-record').getAttribute('data-safe')) === '1' && (await page.locator('.deck #gap-record').getAttribute('data-wait')) === '0');
  await setRand([0, 0.999]);
  await clickSel('#gap-new');
  ok('F35 s6 换路况 15 米 60 km/h：提示自动关、虚影透明', (await txt('#gap-cond-text')).includes('车距 15 米') && (await txt('#gap-cond-text')).includes('车速 60 km/h') && !(await page.locator('.deck #gap-hint').isChecked()) && parseFloat(await page.locator('.deck #gap-ghost').evaluate(e => getComputedStyle(e).opacity)) < 0.05);
  await clickSel('[data-gap-guess="wait"]');
  await clickSel('#gap-run');
  ok('F36 s6 15 米 60 km/h：0.9 秒、余量 −4.1 秒、该等、猜对', (await txt('#gap-t')) === '0.9 秒' && (await txt('#gap-margin')) === '-4.1 秒' && (await txt('#gap-verdict')).includes('等一等') && (await txt('#gap-verdict')).includes('快 4.1 秒') && (await txt('#gap-verdict')).includes('猜对了'), await txt('#gap-verdict'));
  ok('F37 s6 记录累计 2 次：猜对 2、可走 1、该等 1', (await page.locator('.deck #gap-record').getAttribute('data-correct')) === '2' && (await page.locator('.deck #gap-record').getAttribute('data-wait')) === '1');
  await setRand([0.227273, 0.108696]);
  await clickSel('#gap-new');
  await clickSel('[data-gap-guess="walk"]');
  await clickSel('#gap-run');
  ok('F38 s6 余量不足 1 秒也判等：约 5.4 秒、+0.4 秒、猜错', (await txt('#gap-t')) === '5.4 秒' && (await txt('#gap-margin')) === '+0.4 秒' && (await txt('#gap-verdict')).includes('等一等') && (await txt('#gap-verdict')).includes('安全线') && (await txt('#gap-verdict')).includes('猜错了') && (await page.locator('.deck #gap-verdict').getAttribute('data-safe')) === '0' && (await page.locator('.deck #gap-verdict').getAttribute('data-correct')) === '0', await txt('#gap-verdict'));
  await restoreRand();
  let s6ok = true;
  for (let i = 0; i < 12; i++) {
    await clickSel('#gap-new');
    const c = await txt('#gap-cond-text');
    const m = c.match(/车距 (\d+) 米 · 车速 (\d+) km\/h/);
    if (!m || +m[1] < 15 || +m[1] > 80 || +m[2] < 15 || +m[2] > 60) s6ok = false;
  }
  ok('F39 s6 换路况 12 次范围都在 15..80 米、15..60 km/h', s6ok);
  await clickSel('#gap-clear');
  ok('F40 s6 清空记录归零并换路况', (await page.locator('.deck #gap-record').getAttribute('data-tried')) === '0' && (await page.locator('.deck #gap-record').getAttribute('data-correct')) === '0' && (await txt('#gap-t')) === '? 秒' && !(await page.locator('.deck #gap-run').isDisabled()));

  /* ===== F5. s14 记忆随机抽题实验 ===== */
  await goto(14);
  ok('F41 s14 初始 12 题待考、成绩为问号', (await page.locator('.deck .mem-trial').count()) === 12 && (await page.locator('.deck .mem-trial[disabled]').count()) === 12 && (await txt('#mem-sum-score')).includes('? / 12') && (await txt('#mem-att-score')).includes('? / 12'));
  await setRange('#mem-n', 4);
  await setRand(Array(80).fill(0.5));
  await clickSel('#mem-run');
  let trials14 = await page.$$eval('.deck .mem-trial', els => els.map(e => ({ q: +e.dataset.q, s: e.dataset.sum, a: e.dataset.att })));
  ok('F42 s14 固定随机 0.5：N=4 每题都抽第 4 块，摘要本 0、大桌子 12', trials14.length === 12 && trials14.every(t => t.q === 4) && trials14.every(t => t.s === '0' && t.a === '1') && (await page.locator('.deck #mem-verdict').getAttribute('data-sum')) === '0' && (await page.locator('.deck #mem-verdict').getAttribute('data-att')) === '12' && (await txt('#mem-att-score')).includes('12 / 12'), await txt('#mem-att-score'));
  ok('F43 s14 核验结果文案带 N 与成本', (await txt('#mem-verdict')).includes('N = 4') && (await txt('#mem-verdict')).includes('12/12') && (await txt('#mem-sum-score')).includes('1 格/步') && (await txt('#mem-att-score')).includes('4 格/步'), await txt('#mem-verdict'));
  await clickSel('.mem-trial[data-i="3"]');
  ok('F44 s14 点第 4 题：题面、色块、对照卡同步', (await txt('#mem-q')).includes('第 4 块') && (await txt('#mem-q-flag')).includes('第 4 题') && (await page.locator('.deck .mem-block.ask').count()) === 1 && (await txt('#mem-blocks .mem-block.ask .mb-tile')) === '4' && (await page.locator('.deck .mem-block.pushed').count()) === 2 && (await page.locator('.deck .mem-block').count()) === 6 && (await txt('#mem-book-judge')).includes('答不出') && (await txt('#mem-table-judge')).includes('答对'), await txt('#mem-book-judge') + ' | ' + await txt('#mem-table-judge'));
  await setRange('#mem-n', 6);
  ok('F45 s14 改 N 清空成绩，需重新考', (await txt('#mem-sum-score')).includes('? / 12') && (await page.locator('.deck .mem-trial[disabled]').count()) === 12 && (await page.locator('.deck #mem-verdict').getAttribute('data-sum')) === null && (await txt('#mem-q')).includes('随机抽 1 块'));
  await setRand(Array(80).fill(0.5));
  await clickSel('#mem-run');
  ok('F46 s14 N=6 固定抽第 4 块：大桌子 12/12、摘要本 0/12、成本 6 格', (await page.locator('.deck #mem-verdict').getAttribute('data-att')) === '12' && (await page.locator('.deck #mem-verdict').getAttribute('data-sum')) === '0' && (await txt('#mem-att-score')).includes('6 格/步'));
  await setRange('#mem-n', 24);
  // N 滑块上限 6：改成滑块外值时不测试；改回 4 后测随机
  await setRange('#mem-n', 4);
  await restoreRand();
  await clickSel('#mem-run');
  trials14 = await page.$$eval('.deck .mem-trial', els => els.map(e => ({ q: +e.dataset.q, s: e.dataset.sum, a: e.dataset.att })));
  const sumCnt = trials14.filter(t => t.s === '1').length;
  const attCnt = trials14.filter(t => t.a === '1').length;
  ok('F47 s14 随机 12 题：q 全在 1..6，摘要本只对 q=6，大桌子只对 q>=3', trials14.every(t => t.q >= 1 && t.q <= 6) && trials14.every(t => (t.s === '1') === (t.q === 6) && (t.a === '1') === (t.q >= 3)) && sumCnt === trials14.filter(t => t.q === 6).length && attCnt === trials14.filter(t => t.q >= 3).length && Number(await page.locator('.deck #mem-verdict').getAttribute('data-sum')) === sumCnt && Number(await page.locator('.deck #mem-verdict').getAttribute('data-att')) === attCnt, JSON.stringify(trials14));
  ok('F48 s14 每题 6 块积木 6 种颜色齐全', await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.deck #mem-blocks .mb-tile')];
    return tiles.length === 6 && new Set(tiles.map(t => t.style.background)).size === 6;
  }));

  /* ===== F6. s17 小球分筐平方误差实验 ===== */
  await goto(17);
  ok('F49 s17 初始问号与 20 个空位', (await txt('#jepa-left-err')) === '? 米²' && (await txt('#jepa-right-hit')) === '? 次' && (await page.locator('.deck #jepa-dots i').count()) === 20);
  await setRand(Array(20).fill(0.1));
  await clickSel('#jepa-toss');
  ok('F50 s17 全进左筐：押左 0.00/20 中，取平均 1.00/0 中，押右 4.00/0 中', (await txt('#jepa-left-err')) === '0.00 米²' && (await txt('#jepa-left-hit')) === '20 次' && (await txt('#jepa-mean-err')) === '1.00 米²' && (await txt('#jepa-mean-hit')) === '0 次' && (await txt('#jepa-right-err')) === '4.00 米²' && (await txt('#jepa-right-hit')) === '0 次' && (await txt('#jepa-left-count')) === '20 次' && (await txt('#jepa-right-count')) === '0 次', [await txt('#jepa-left-err'), await txt('#jepa-right-err')].join(' '));
  ok('F51 s17 全进左筐：最低误差卡是押左，结论如实写', (await page.locator('.deck .jepa-guess.best').getAttribute('data-guess')) === 'left' && (await page.locator('.deck #jepa-verdict').getAttribute('data-lowest')) === 'left' && (await txt('#jepa-verdict')).includes('押左筐') && (await txt('#jepa-verdict')).includes('猜中 0 次') && (await txt('#jepa-verdict')).includes('0 米一次也没出现'), await txt('#jepa-verdict'));
  await setRand([0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9]);
  await clickSel('#jepa-toss');
  ok('F52 s17 左右各半：取平均误差最低 1.00，押左押右各 2.00，中 10/10', (await txt('#jepa-left-err')) === '2.00 米²' && (await txt('#jepa-right-err')) === '2.00 米²' && (await txt('#jepa-mean-err')) === '1.00 米²' && (await txt('#jepa-left-hit')) === '10 次' && (await txt('#jepa-right-hit')) === '10 次' && (await txt('#jepa-mean-hit')) === '0 次' && (await page.locator('.deck .jepa-guess.best').getAttribute('data-guess')) === 'mean' && (await txt('#jepa-verdict')).includes('取平均误差最低') && (await txt('#jepa-verdict')).includes('一次也没停在 0 米'), await txt('#jepa-verdict'));
  await setRand(Array.from({ length: 20 }, (_, i) => (i % 10 === 0 ? 0.9 : 0.1)));
  await clickSel('#jepa-toss');
  ok('F53 s17 18 左 2 右：押左 0.40 最低，押右 3.60，误差和 4.00', (await txt('#jepa-left-err')) === '0.40 米²' && (await txt('#jepa-right-err')) === '3.60 米²' && (await txt('#jepa-left-hit')) === '18 次' && (await txt('#jepa-right-hit')) === '2 次' && (await page.locator('.deck .jepa-guess.best').getAttribute('data-guess')) === 'left' && (await page.locator('.deck #jepa-verdict').getAttribute('data-lowest')) === 'left' && (await txt('#jepa-verdict')).includes('押左筐') && (await txt('#jepa-verdict')).includes('0.40 米²'), await txt('#jepa-verdict'));
  ok('F54 s17 20 个结果点：左 18 右 2', (await page.locator('.deck #jepa-dots i.left').count()) === 18 && (await page.locator('.deck #jepa-dots i.right').count()) === 2);
  await setRand(Array(20).fill(0.9));
  await clickSel('#jepa-toss');
  ok('F55 s17 全进右筐：押右 0.00 最低，押左 4.00，猜中 0/20', (await txt('#jepa-right-err')) === '0.00 米²' && (await txt('#jepa-right-hit')) === '20 次' && (await txt('#jepa-left-err')) === '4.00 米²' && (await page.locator('.deck .jepa-guess.best').getAttribute('data-guess')) === 'right' && (await txt('#jepa-mean-hit')) === '0 次');
  await restoreRand();
  let s17ok = true;
  for (let i = 0; i < 6; i++) {
    await clickSel('#jepa-toss');
    const le = parseFloat(await txt('#jepa-left-err')), re = parseFloat(await txt('#jepa-right-err'));
    const lh = parseInt(await txt('#jepa-left-hit'), 10), rh = parseInt(await txt('#jepa-right-hit'), 10);
    if (le + re !== 4 && Math.abs(le + re - 4) > 0.011) s17ok = false;
    if (lh + rh !== 20) s17ok = false;
    if ((await txt('#jepa-mean-err')) !== '1.00 米²' || (await txt('#jepa-mean-hit')) !== '0 次') s17ok = false;
  }
  ok('F56 s17 随机 6 轮：押左+押右误差恒 4、猜中合计 20、取平均恒 1.00 且 0 中', s17ok);
  ok('F57 s17 再抛后按钮改字、20 点都着色', (await txt('#jepa-toss')) === '再抛 20 次' && (await page.locator('.deck #jepa-dots i.left, .deck #jepa-dots i.right').count()) === 20);
  /* ===== I. 第三批结构检查（叙事连贯：物理 AI 第 10 站 + 十站导航） ===== */
  {
    const cover = await page.locator('.deck #s1').textContent();
    ok('I1 s1 封面说十站', cover.includes('闯过十站'), cover && cover.slice(0, 80));
    const mapStrip = page.locator('.deck #s3 .map-strip');
    ok('I2 s3 地图条含第 10 站物理 AI 虚线格', (await mapStrip.count()) === 1 && (await mapStrip.getAttribute('data-go')) === '23' && (await mapStrip.textContent()).includes('物理 AI'), await mapStrip.textContent());
    const stripNo = await page.locator('.deck #s3 .map-strip .strip-no').textContent();
    const stripName = await page.locator('.deck #s3 .map-strip .strip-name').textContent();
    ok('I3 虚线格编号 10 名称第 10 站 · 物理 AI', stripNo.trim() === '10' && stripName.trim() === '第 10 站 · 物理 AI', stripNo.trim() + ' / ' + stripName.trim());
    const cardCount = await page.locator('.deck #s3 .map-card').count();
    ok('I4 s3 地图九张站点卡加一条第 10 站虚线条', cardCount === 9 && (await mapStrip.count()) === 1, cardCount + '/' + (await mapStrip.count()));
    const gos = await page.locator('.deck [data-go]').evaluateAll(els => els.map(e => +e.getAttribute('data-go')));
    const expected = [2, 3, 4, 6, 9, 11, 13, 15, 17, 19, 21, 23, 27, 29];
    ok('I5 全片恰好 14 个 data-go、各一次、无 5', gos.length === 14 && expected.every(v => gos.filter(x => x === v).length === 1) && !gos.includes(5), JSON.stringify(gos));
    const tag23 = await page.locator('.deck #s23 .station-tag').textContent();
    const tag24 = await page.locator('.deck #s24 .station-tag').textContent();
    const tag25 = await page.locator('.deck #s25 .station-tag').textContent();
    ok('I6 s23/s24/s25 站点标签都是第 10 站 · 物理 AI', tag23.trim() === '第 10 站 · 物理 AI' && tag24.trim() === '第 10 站 · 物理 AI 总览' && tag25.trim() === '第 10 站 · 物理 AI', tag23.trim() + ' / ' + tag24.trim() + ' / ' + tag25.trim());
    const quizRule = await page.locator('.deck #s27 .quiz-rule').textContent();
    ok('I7 s27 规则行仍是 7 题圆点记进度', quizRule.includes('共 7 题') && quizRule.includes('圆点记进度'), quizRule);
    const lead16 = await page.locator('.deck #s16 .lead').textContent();
    ok('I8 s16 导语回指第 2 站火球漏洞', lead16.includes('第 2 站') && lead16.includes('火球漏洞'), lead16.slice(0, 60));
  }

  /* ===== N. 第三批行为测试（九个重设计页） ===== */

  /* s2 脑内岔路：先看脑内图 vs 闭眼乱走 */
  {
    await gotoPinned(2, [0, 0, 0, 0.9, 0.9, 0.9]);
    const labs = (await page.locator('.deck #fb-lab-0, .deck #fb-lab-1, .deck #fb-lab-2').allTextContents()).map(s => s.trim());
    const condOp = await page.locator('.deck #fork-cond-0').evaluate(e => getComputedStyle(e).opacity);
    ok('N2a s2 载入：脑内图全水坑加石头、实景盖着迷雾', labs.join(',') === '水坑加石头,水坑加石头,水坑加石头' && condOp === '0', labs.join(',') + ' / ' + condOp);
    ok('N2b s2 初始判定行与消息', (await txt('#fork-verdict')) === '判定：比谁的安全到达率高' && (await txt('#fork-msg')).includes('三条路都盖着迷雾'), await txt('#fork-msg'));
    ok('N2c s2 记分初始还没试', (await txt('#fs-think')).includes('还没试') && (await txt('#fs-blind')).includes('还没试'), await txt('#fs-think'));
    await resetPin([0.0]);
    await clickSel('#fork-think-btn');
    await page.waitForTimeout(950);
    ok('N2d s2 先看脑内图走 1 号路安全、记分安全 1/1', (await txt('#fork-msg')).includes('安全到达') && (await txt('#fs-think')).includes('安全 1 / 1') && (await txt('#fork-verdict')) === '判定：先看脑内图更稳', await txt('#fork-msg'));
    await resetPin([0.5, 0.9, 0.9, 0.9, 0.9, 0.9]);
    await clickSel('#fork-blind-btn');
    await page.waitForTimeout(950);
    ok('N2e s2 闭眼乱走挑 3 号路遇障碍、模型猜错更新', (await txt('#fork-msg')).includes('哎呀') && (await txt('#fork-msg')).includes('3 号路是水坑加石头') && (await txt('#fork-msg')).includes('脑内图猜错了') && (await txt('#fs-blind')).includes('安全 0 / 1'), await txt('#fork-msg'));
  }

  /* s7 闭眼院子：想一步/想两步 同轮双结算（无下注） */
  {
    await goto(7);
    ok('N7a s7 载入：判定行与初始记分', (await txt('#yard-msg')).includes('先选一种走法') && (await txt('#yard-record')) === '记分：想一步干鞋 0/0 · 想两步干鞋 0/0', await txt('#yard-record'));
    ok('N7b s7 走按钮初始禁用、模式按钮可用', await page.locator('.deck #yard-run').isDisabled() && await page.locator('.deck #yard-mode1').isEnabled());
    // 轮1 pins：actual=[lane0(0,0), lane1(1,0), lane2(0,0)]；brain 保留 lane1 水坑(0.7>0.5)；tie-break 想一步 0.9→3 号路、想两步 0.1→1 号路，都干鞋
    await resetPin([0.5, 0.5, 0.2, 0.5, 0.5, 0.5, 0.7, 0.9, 0.1]);
    await clickSel('#yard-new');
    await clickSel('#yard-mode1');
    ok('N7c s7 选想一步后提示按「让机器人走」', (await txt('#yard-msg')).includes('选了「想一步」') && (await txt('#yard-msg')).includes('让机器人走'), await txt('#yard-msg'));
    await clickSel('#yard-run');
    ok('N7d s7 机器人在三条路里挑', (await txt('#yard-msg')).includes('机器人走向 3 号路'), await txt('#yard-msg'));
    await page.waitForTimeout(1900);
    ok('N7e s7 轮1：想一步干鞋 1/1、对照条双干鞋', (await txt('#yard-msg')).includes('干鞋！3 号路') && (await txt('#yard-msg')).includes('脑内地图也把这条路画成全无障碍') && (await txt('#yard-record')) === '记分：想一步干鞋 1/1 · 想两步干鞋 1/1' && (await txt('#yv-1-main')) === '挑了 3 号路 · 干鞋 ✓' && (await txt('#yv-2-main')) === '挑了 1 号路 · 干鞋 ✓' && (await txt('#yv-take')).includes('两种走法都干鞋'), await txt('#yard-msg') + ' | ' + await txt('#yard-record') + ' | ' + await txt('#yv-take'));
    // 轮2 pins：actual=[lane0(0,1), 0, 0]；brain 把 lane0 第二段画成无障碍(0.1<0.5)；tie-break 想一步 0.9→3 号路干、想两步 0.1→1 号路踩水坑
    await resetPin([0.5, 0.2, 0.5, 0.5, 0.5, 0.5, 0.1, 0.9, 0.1]);
    await clickSel('#yard-new');
    await clickSel('#yard-mode2');
    await clickSel('#yard-run');
    await page.waitForTimeout(1900);
    ok('N7f s7 轮2：想两步踩水坑、脑图画成无障碍、对照条标模型出错', (await txt('#yard-msg')).includes('扑通！1 号路第 2 段是真水坑') && (await txt('#yard-msg')).includes('脑内地图把这段画成了无障碍') && (await txt('#yard-record')) === '记分：想一步干鞋 2/2 · 想两步干鞋 1/2' && (await txt('#yv-1-main')) === '挑了 3 号路 · 干鞋 ✓' && (await txt('#yv-2-main')) === '挑了 1 号路 · 扑通 ✗' && (await txt('#yv-2-why')) === '脑图画错段 · 模型出错' && (await txt('#yv-take')).includes('栽得更深'), await txt('#yard-msg') + ' | ' + await txt('#yard-record') + ' | ' + await txt('#yv-2-why') + ' | ' + await txt('#yv-take'));
  }

  /* s10 语料库：换目标重算 */
  {
    await goto(10);
    const rows = page.locator('.deck #corpus-rows .ledger-row');
    ok('N10a s10 猜词目标：3 行亮、总数 5、首选走60%、题目框同步', (await page.locator('.deck #corpus-rows .ledger-row.lit').count()) === 3 && (await txt('#corpus-note')).includes('一共数了 5 次') && (await txt('#corpus-top')).includes('首选走60%') && (await txt('#corpus-q-main')) === '看到「小悟」，后面最可能接哪个词？', await txt('#corpus-top') + ' | ' + await txt('#corpus-note') + ' | ' + await txt('#corpus-q-main'));
    await clickSel('[data-target="pos"]');
    ok('N10b s10 猜词性：7 行全亮、总数 10、首选动词50%、题目框同步', (await page.locator('.deck #corpus-rows .ledger-row.lit').count()) === 7 && (await txt('#corpus-note')).includes('一共数了 10 次') && (await txt('#corpus-top')).includes('首选动词50%') && (await txt('#corpus-q-main')) === '看到左边的词，后面那个词是什么词性？', await txt('#corpus-q-main'));
    await clickSel('[data-target="dir"]');
    ok('N10c s10 猜方向：3 行亮、总数 4、首选前75%、题目框同步', (await page.locator('.deck #corpus-rows .ledger-row.lit').count()) === 3 && (await txt('#corpus-note')).includes('一共数了 4 次') && (await txt('#corpus-top')).includes('首选前75%') && (await txt('#corpus-q-main')) === '看到动作词（走 / 跑），后面跟哪个方向？', await txt('#corpus-top') + ' | ' + await txt('#corpus-q-main'));
  }

  /* s11 房间卡片：随机两间房、吸滑块 */
  {
    await goto(11);
    ok('N11a s11 主房间初始值', (await txt('#rc-now')) === '门 3.0 · 高 4.0', await txt('#rc-now'));
    await resetPin([0.9, 0.1, 0.5, 0.9]);
    await clickSel('#rc-new');
    ok('N11b s11 随机两间房数值正确', (await txt('#rc-a-door')) === '5' && (await txt('#rc-a-wall')) === '1' && (await txt('#rc-b-door')) === '3' && (await txt('#rc-b-wall')) === '5', [await txt('#rc-a-door'), await txt('#rc-a-wall'), await txt('#rc-b-door'), await txt('#rc-b-wall')].join('/'));
    await clickSel('#rc-snap-a');
    ok('N11c s11 吸到 A 房后主房间变门 5.0 高 1.0', (await txt('#rc-now')) === '门 5.0 · 高 1.0', await txt('#rc-now'));
  }

  /* s12 像素预算：对照条 + 右侧两问一标准 */
  {
    await goto(12);
    ok('N12a s12 默认 4 格：87%/还不能/对照条完整', (await txt('#bud-score')) === '87%' && (await txt('#bud-safe')) === '还不能' && (await txt('#budget-val')) === '4 格' && (await txt('#bud-vs')).includes('停在 4 格：87% 像样 · 刹不住') && (await txt('#bud-vs')).includes('拉到 6 格：96%（+9 点）· 能刹车'), await txt('#bud-score') + '/' + await txt('#bud-safe') + '/' + await txt('#bud-vs'));
    await setRange('#budget', 6);
    ok('N12b s12 拉到 6 格：96%/可以/六槽全亮', (await txt('#bud-score')) === '96%' && (await txt('#bud-safe')) === '可以' && (await page.locator('.deck .slide.is-active #budget-slots .slot.on').count()) === 6, await txt('#bud-score') + '/' + await txt('#bud-safe'));
    await setRange('#budget', 4);
    ok('N12c s12 右侧两问一标准、旧三原则不上页面', (await txt('.cost-right')).includes('预算只看大小') && (await txt('.cost-right')).includes('重画分只问画，不问人') && (await txt('.cost-right')).includes('留住下一步用得着的东西') && !(await txt('.cost-right')).includes('相邻的点要平滑'), await txt('.cost-right'));
    ok('N12d s12 柱状图六根骑车人末位高亮、小表问画不问人', (await page.locator('.deck .slide.is-active .bud-bars .bb').count()) === 6 && (await page.locator('.deck .slide.is-active .bud-bars .bb.key em').first().textContent()) === '骑车人' && (await txt('.bud-tbl')).includes('画得像不像原图？') && (await txt('.bud-tbl')).includes('路上有没有他？'), 'bars/tbl');
  }

  /* s15 做梦练习：猜能不能 8 天内练完 */
  {
    await goto(15);
    ok('N15a s15 初始判定与消息', (await txt('#s15 .bk-verdict')).includes('p 小稳但慢') && (await txt('#bk-msg')).includes('先拖滑块估平均每轮'), await txt('#bk-msg'));
    await clickSel('#bk-yes');
    await resetPin([0.9, 0.9, 0.9, 0.9, 0.9, 0.9]);
    await clickSel('#bk-run');
    ok('N15b s15 p=50 全真课 6 天练完、猜对', (await page.waitForFunction(() => document.querySelector('.deck #bk-status') && document.querySelector('.deck #bk-status').textContent.trim() === '练完', null, { timeout: 4000 }).then(() => true).catch(() => false)) && (await txt('#bk-days')) === '6.0' && (await txt('#bk-msg')).includes('猜对了') && (await txt('#bk-msg')).includes('真课 6 堂'), await txt('#bk-msg'));
    ok('N15c s15 记分累计对 1 练 1', (await txt('#bk-score')) === '对 1 / 练 1 次', await txt('#bk-score'));
    await setRange('#bk-p', 100);
    ok('N15d s15 拖到 100 显示 100%', (await txt('#bk-p-val')) === '100%', await txt('#bk-p-val'));
    await clickSel('#bk-yes');
    await resetPin([0.9, 0.1, 0.9, 0.9, 0.9, 0.1, 0.9, 0.9, 0.9, 0.1, 0.9, 0.9, 0.9, 0.1, 0.9, 0.9, 0.9, 0.1, 0.9, 0.9]);
    await clickSel('#bk-run');
    ok('N15e s15 p=100 十轮梦课学歪 5 堂没练完、猜错', (await page.waitForFunction(() => document.querySelector('.deck #bk-status') && document.querySelector('.deck #bk-status').textContent.trim() === '没练完', null, { timeout: 6000 }).then(() => true).catch(() => false)) && (await txt('#bk-days')) === '2.0' && (await txt('#bk-msg')).includes('猜错了') && (await txt('#bk-msg')).includes('学歪 5 堂') && (await txt('#bk-msg')).includes('0.20 分/轮'), await txt('#bk-msg'));
    ok('N15f s15 记分累计对 1 练 2', (await txt('#bk-score')) === '对 1 / 练 2 次', await txt('#bk-score'));
  }

  /* s18 对比学习：派探针去问 */
  {
    await goto(18);
    ok('N18a s18 初始未问', (await txt('#pr-n-c')).includes('? / 2') && (await txt('#pr-n-s')).includes('? / 2'), await txt('#pr-n-c') + ' / ' + await txt('#pr-n-s'));
    ok('N18a2 s18 两句探针问颜色问形状', (await page.locator('.deck #s18 .pq').count()) === 2 && (await txt('#s18 .pq-list')).includes('颜色记没记住') && (await txt('#s18 .pq-list')).includes('形状记没记住'), await txt('#s18 .pq-list'));
    await clickSel('#pr-ask');
    ok('N18b s18 问完：作弊版 0/2、防塌缩 2/2', (await txt('#pr-n-c')) === '0 / 2 题' && (await txt('#pr-n-s')) === '2 / 2 题', await txt('#pr-n-c') + ' / ' + await txt('#pr-n-s'));
    ok('N18c s18 条形到位且无反馈/判定残留', (await page.locator('.deck #pr-bar-c').evaluate(e => e.style.width)) === '0%' && (await page.locator('.deck #pr-bar-s').evaluate(e => e.style.width)) === '100%' && (await page.locator('.deck #s18 #pr-fb, .deck #s18 .pr-verdict').count()) === 0, 'bars ok, fb/verdict removed');
    ok('N18d s18 点云连线两条且带题号', (await page.locator('.deck #pr-spread-links line').count()) === 2 && (await page.locator('.deck #pr-spread-links text').count()) === 3, await page.locator('.deck #pr-spread-links').innerHTML());
  }

  /* s19 轨迹分叉：左直右 + 只会直行开关 */
  {
    await goto(19);
    await resetPin([0.0]);
    await clickSel('#steer-new');
    ok('N19a s19 抽到场景后提示依次按指令', (await txt('#steer-msg')).includes('依次按左、直、右'), await txt('#steer-msg'));
    await clickSel('[data-steer="left"]');
    ok('N19b s19 左转：车头左上、没撞、1/3', (await txt('#steer-heading')) === '左上' && (await txt('#steer-wall')) === '没撞' && (await txt('#steer-count')) === '1 / 3 条', await txt('#steer-heading') + '/' + await txt('#steer-wall'));
    await clickSel('[data-steer="left"]');
    ok('N19c s19 同一指令重复被拒', (await txt('#steer-msg')).includes('已经画过了'), await txt('#steer-msg'));
    await clickSel('[data-steer="straight"]');
    ok('N19d s19 直行：正上、2/3', (await txt('#steer-heading')) === '正上' && (await txt('#steer-count')) === '2 / 3 条');
    await clickSel('[data-steer="right"]');
    ok('N19e s19 右转：右上、3/3、未来真分叉', (await txt('#steer-heading')) === '右上' && (await txt('#steer-count')) === '3 / 3 条' && (await txt('#steer-msg')).includes('未来真的按指令分叉'), await txt('#steer-msg'));
    await page.locator('.deck #steer-dumb').check({ force: true });
    ok('N19f s19 切到只会直行后提示重按', (await txt('#steer-msg')).includes('只会直行'), await txt('#steer-msg'));
  }

  /* s20 走开再回头：客观世界不随注意力消失 */
  {
    await goto(20);
    ok('N20a s20 初始未开始', (await txt('#look-room-chip')) === '回合：还没开始' && (await txt('#look-msg')).includes('走开再回头'), await txt('#look-msg'));
    await resetPin([0.0, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9]);
    await clickSel('#look-new');
    ok('N20b s20 第一轮：摆好红椅子黄球、回合 1', (await txt('#look-a-caption')) === '摆好了：红椅子、黄球。' && (await txt('#look-room-chip')) === '回合 1：摆了 2 件', await txt('#look-a-caption') + ' | ' + await txt('#look-room-chip'));
    ok('N20c s20 第一轮：两件全在、碰巧没落盲区', (await page.waitForFunction(() => document.querySelector('.deck #look-msg') && document.querySelector('.deck #look-msg').textContent.includes('没散架'), null, { timeout: 4000 }).then(() => true).catch(() => false)) && (await txt('#look-msg')).includes('碰巧都没落进盲区') && (await txt('#look-bar-a-num')) === '2 / 2' && (await txt('#look-bar-b-num')) === '2 / 2', await txt('#look-msg'));
    await resetPin([0.0, 0.9, 0.9, 0.9, 0.0, 0.0, 0.9, 0.9, 0.9, 0.9]);
    await clickSel('#look-new');
    ok('N20d s20 第二轮：红椅子落盲区、B 房变糊、记分累计', (await page.waitForFunction(() => document.querySelector('.deck #look-msg') && document.querySelector('.deck #look-msg').textContent.includes('落进盲区'), null, { timeout: 4000 }).then(() => true).catch(() => false)) && (await txt('#look-msg')).includes('回头变糊了') && (await txt('#look-bar-a-num')) === '4 / 4' && (await txt('#look-bar-b-num')) === '3 / 4', await txt('#look-msg'));
  }

  /* s25 物理 AI 沙盘：三策略成绩单 */
  {
    await goto(25);
    ok('N25a s25 初始未考', (await txt('#pb-round-chip')) === '麻烦总和 T = ？' && (await txt('#pb-num-none')) === '？' && (await txt('#pb-form-data')) === '105 − T = ？' && (await txt('#pb-row-none')).includes('不做准备直接考'), await txt('#pb-round-chip'));
    await resetPin([0.0, 0.9]);
    await clickSel('#pb-exam');
    ok('N25b s25 第一场：噪声大 T=14、采数据最高、现实侧噪声亮', (await txt('#pb-round-chip')) === '本轮麻烦总和 T = 14' && (await txt('#pb-num-none')) === '81' && (await txt('#pb-num-rand')) === '83' && (await txt('#pb-num-data')) === '91' && (await txt('#pb-form-data')) === '105 − 14 = 91' && (await page.locator('.deck #pb-badge-data').evaluate(e => getComputedStyle(e).display !== 'none')) && (await txt('#pb-badge-data')) === '最高' && (await page.locator('.deck #pb-row-data').evaluate(e => e.classList.contains('win'))) && (await page.locator('.deck #pb-strip').evaluate(e => e.classList.contains('w-noise') && !e.classList.contains('w-wind') && !e.classList.contains('c-wobble') && !e.classList.contains('c-fail'))), await txt('#pb-round-chip'));
    await resetPin([0.3, 0.0, 0.0]);
    await clickSel('#pb-exam');
    ok('N25c s25 第二场：风大加打滑 T=38、变乱最高、现实侧风滑亮且车晃', (await txt('#pb-round-chip')) === '本轮麻烦总和 T = 38' && (await txt('#pb-num-none')) === '57' && (await txt('#pb-num-rand')) === '71' && (await txt('#pb-num-data')) === '67' && (await txt('#pb-form-rand')) === '90 − 38÷2 = 71' && (await txt('#pb-badge-rand')) === '最高' && (await page.locator('.deck #pb-row-rand').evaluate(e => e.classList.contains('win'))) && (await page.locator('.deck #pb-strip').evaluate(e => e.classList.contains('w-wind') && e.classList.contains('w-slip') && !e.classList.contains('w-noise') && e.classList.contains('c-wobble'))), await txt('#pb-round-chip'));
    await resetPin([0.3, 0.0, 0.4]);
    await clickSel('#pb-exam');
    ok('N25d s25 第三场：风加乱光 T=30、变乱采数据并列', (await txt('#pb-round-chip')) === '本轮麻烦总和 T = 30' && (await txt('#pb-num-rand')) === '75' && (await txt('#pb-num-data')) === '75' && (await txt('#pb-badge-rand')) === '并列最高' && (await txt('#pb-badge-data')) === '并列最高' && (await page.locator('.deck .pb-row.win').count()) === 2, await txt('#pb-round-chip'));
  }

  /* ===== G. 全 29 页溢出扫描 ===== */
  for (let i = 1; i <= 29; i++) {
    await goto(i);
    const bad = await page.evaluate(idx => {
      const slide = document.querySelector('.deck #s' + idx);
      if (!slide) return ['missing'];
      const sr = slide.getBoundingClientRect();
      const out = [];
      slide.querySelectorAll('*').forEach(el => {
        if (!el.offsetParent && el !== slide) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (r.right > sr.right + 2 || r.bottom > sr.bottom + 2 || r.left < sr.left - 2 || r.top < sr.top - 2) {
          out.push(el.tagName + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''));
        }
      });
      return out.slice(0, 4);
    }, i);
    ok('G.' + i + ' s' + i + ' 无溢出', bad.length === 0, bad.join(', '));
  }

  ok('H1 全程无页面错误', errors.length === 0, errors.join(' | '));

  console.log('PASS ' + pass + '  FAIL ' + fail);
  if (fails.length) { console.log('---'); fails.forEach(f => console.log('FAIL: ' + f)); }
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('RUNNER ERROR:', e); process.exit(2); });