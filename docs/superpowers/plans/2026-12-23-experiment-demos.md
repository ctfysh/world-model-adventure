# 实验卡样板三页实施计划（s6 / s14 / s17）

依据：`docs/superpowers/specs/2026-12-23-experiment-demos-design.md`。

目标：把 s6 过马路、s14 记忆、s17 平方误差改成三张随机实验卡，每页只留一个概念和一条“实验目的 → 随机试验 → 读数 → 判定 → 结论”的闭环，并在 1920×1080 下无溢出。

约束：只改 s6/s14/s17 三页及其样式、脚本、notes、讲稿、README、测试；工作区里其他页（s2/s7/s10/s19/s20）的未提交改动保留，不进入本次提交。文案禁破折号（`——`/`—`/`–`）、禁“不是…而是…”、禁 Unicode 下标、禁装饰 emoji。

## 任务 1 · s6 过马路随机路况实验

文件：`index.html`（#s6）、`assets/adventure.css`（#s6 段）、`assets/adventure-extra.css`（#s6 动画/补充）、`assets/adventure.js`（`initGap`）。

HTML 结构：
- 左栏 `.gap-copy` 压成三短块：看现在（车距、车速是状态）→ 试动作（走 / 等是动作）→ 看后果（推到 5 秒后看车在哪）；一句结论“先在脑子里试，不用真的冒险”。
- 右栏 `.demo` 内依次：
  1. `.gap-purpose`：`实验目的：在随机路况里练一练，把后果先算出来，猜得更有把握。`
  2. SVG `#road-svg`（viewBox 980×390）：随机车、小悟、车距标注、`#gap-ghost` 虚影车（默认不可见）。
  3. `.gap-cond`：路况读数 `#gap-cond-text`（车距 X 米 · 车速 Y km/h）、提示开关 `#gap-hint`（默认未勾选）、`#gap-new`（换一个路况）。
  4. `.gap-read` 三个读数：`#gap-t`（车到时间 ? 秒）、`#gap-walk`（5.0 秒）、`#gap-margin`（余量 ? 秒）。
  5. `.gap-guess`：先猜按钮 `[data-gap-guess="walk"]`（走得过去）、`[data-gap-guess="wait"]`（等一等）；主按钮 `#gap-run`（在脑子里推一遍）。
  6. `#gap-verdict`：未跑时写判定标准“余量 = 车到时间 − 5.0 秒；至少 +1.0 秒才走”；跑后写判定和猜对/猜错。
  7. `#gap-record`：`记录：已试 0 次 · 猜对 0 次 · 可走 0 次 · 该等 0 次`，加 `#gap-clear` 清空。

JS 接口（`initGap` 重写）：
- 随机路况：`d = randInt(15, 80)`，`v = randInt(15, 60)`，`t = 3.6 * d / v`，`margin = t - 5`，`safe = t >= 6`（余量至少 1.0 秒）。
- `newRound()` 重置猜测、读数 `?`、禁用主按钮前的旧结果，显示默认判定标准；不自动勾选提示。
- 提示开关 `#gap-hint` 只切 `#road-svg.hint-on`，CSS 默认 `#gap-ghost{opacity:0}`，打开才显示虚影车。
- 未选猜测点推演：提示“先选一个猜测，再点推演”，不记分。
- 推演：更新 `#gap-t`（`X.X 秒`）、`#gap-margin`（带正负号 `X.X 秒`）、判定文案（可走 / 太紧等一等 / 来不及等一等）和猜对猜错；累计 tried / correct / safe / wait，写入 `#gap-record` 文本和 `data-*` 属性；锁定猜测与推演按钮，等 `#gap-new`。
- `#gap-clear` 清零并换新路况。

测试：`F27` 初始提示关闭且虚影透明；`F28` 固定随机数下路况范围和余量判定；`F29` 不猜不能推演；`F30` 猜对记分；`F31` 换路况/清空。截图目检。

## 任务 2 · s14 记忆随机抽题实验

文件：`index.html`（#s14 整段重写）、`assets/adventure2.css`（#s14 段）、`assets/adventure-extra.css`（旧 `mem-lab` 样式替换为新实验）、`assets/adventure.js`（删除 `initMemLab`，新增 `initMemTest`）。

HTML 结构：
- 左栏 `.mem-copy`：
  - lead：`记住过去，有两种办法。`
  - 两张方法卡：摘要本（每步压进固定大小的本子，每步 1 格；省算力，细节容易压糊）、大桌子（最近 N 步摊在桌上，用注意力回头查，每步 N 格；看得清，窗口越大越贵）。
  - 年份条：`1997 LSTM`、`2017 Transformer`、`2021 S4`、`2023 Mamba` 四个标签加一句“两派轮流坐庄”。
  - 恢复力一行：`走偏后能自己回来，也是本领：计划采样（2015）· Professor Forcing · 恢复盆地。`
  - 结论：`要旧细节就开大窗口；要省算力就带摘要本。`
- 右栏 `.demo`（`data-label="随机实验：连考 12 题"`）：
  1. `.mem-purpose`：`实验目的：在随机出题里比一比，窗口开大一点，答对率能提高多少，要多花多少计算。`
  2. `.mem-ctrl`：滑块 `#mem-n`（min=2 max=6 step=1 value=4）、`#mem-n-val`（N = 4）、主按钮 `#mem-run`（连考 12 题）。
  3. `.mem-stage`：`#mem-q`（随机题面）、`#mem-blocks`（6 块带编号色块）、两张对照卡 `#mem-book-card`（摘要本看到什么）和 `#mem-table-card`（大桌子看到什么）。
  4. `.mem-trials`（题目小标签 `#mem-trials`，12 个可点击按钮；每个按钮带 `data-q`、`data-sum`、`data-att` 和 ✓/✗ 标记）。
  5. `.mem-results`：摘要本 `#mem-sum-score`（答对 X/12 · 1 格/步）、大桌子 `#mem-att-score`（答对 Y/12 · N 格/步）。
  6. `#mem-verdict`：判定与结论，回到实验目的。

JS 接口（`initMemTest`）：
- 6 种颜色固定：红 `#d95422`、黄 `#f6c744`、蓝 `#1f7c91`、绿 `#4d8a61`、紫 `#6c59ae`、粉 `#dd7a89`。
- 连考 12 题：每题 `colors = 6 次 randColor()`，`q = randInt(1, 6)`；摘要本答对条件 `q === 6`，大桌子答对条件 `q >= 7 - N`。
- 渲染：题面“第 q 块是什么颜色？”，默认显示第 1 题（对应色块和对照卡）；对照卡写清摘要本“只记最新一块：第 6 块是紫色”和结果；大桌子写清“桌上第 3 到 6 块；第 2 块被挤下桌，答不出”。点击任意题号切到该题，色块、题面、对照卡全部同步。
- 改 N：清空这次成绩，回到初始提示，需重新连考；重考会重新随机 12 题。
- 结果：显示两种办法答对题数、百分比、成本；判定“答对多、成本低为好”，并写出“N = X 时，大桌子成本是摘要本的 X 倍”。`#mem-verdict` 带 `data-sum` / `data-att`，测试可读。
- 测试断言：摘要本答对数 = 12 题里 q=6 的题数；大桌子答对数 = q 落在最近 N 块的题数；摘要本成本恒 1、大桌子成本 = N；改 N 清空；重考重新随机。保留 F23-F26 编号，s14 用 `F27` 起或放新段 `I`，避免冲突。

## 任务 3 · s17 小球分筐平方误差实验

文件：`index.html`（#s17 整段重写）、`assets/adventure2.css`（#s17 段）、`assets/adventure-extra.css`（旧 `jepa-score` 样式替换）、`assets/adventure.js`（`initJepa` 重写）。

HTML 结构：
- 左栏 `.demo`（`data-label="随机实验：小球去哪边？"`）：
  1. `.jepa-purpose`：`实验目的：检验平方误差会不会挑中一个球永远不会去的位置，弄清 JEPA 为什么改猜描述。`
  2. `.jepa-q`：`问题：小球每次滚进左筐或右筐，各一半概率。抛 20 次，三种猜法谁的误差小、谁真的猜中过？`
  3. SVG `#jepa-scene-svg`（viewBox 900×264）：左上“左筐 −1 米”，右上“右筐 +1 米”，中间竖隔板“0 米（隔板）”，紫色标注“取平均猜 0 米”，小球 `#jepa-ball` 停在起点或最后一次落点，两筐次数 `#jepa-left-count` / `#jepa-right-count`。
  4. `.jepa-actions`：`#jepa-toss`（抛 20 次，抛后改“再抛 20 次”）、20 个结果点 `#jepa-dots`。
  5. 三张猜法卡 `.jepa-guess`（data-guess: left / mean / right）：标题“押左筐 −1 米”“取平均 0 米”“押右筐 +1 米”，读数 `#jepa-left-err` / `#jepa-mean-err` / `#jepa-right-err`（? → 1.00 米² 等）和 `#jepa-left-hit` / `#jepa-mean-hit` / `#jepa-right-hit`（? → 次数）。
  6. `#jepa-verdict`：未抛时写判定标准“误差越小越好；猜中 0 次的位置，现实里没出现”；抛后写判定和回到目的的结论；带 `data-left-err`、`data-mean-err`、`data-right-err`、`data-left-hit`、`data-mean-hit`、`data-right-hit`。
- 右栏 `.jepa-right`：lead“LeCun 2022 年提出 JEPA：别猜每个像素，改猜一段紧凑的描述（嵌入向量）。”；两张短卡（叶子问题、幽灵问题）；一句 JEPA 结论。SV2P 只留 notes/讲稿。

JS 接口（`initJepa`）：
- 每次抛 20 次：每球 `left = Math.random() < 0.5`。
- 三种猜法：押左（−1）猜对 0、猜错 4；押右（+1）同理；取平均（0）每次误差 `(0-(-1))^2 = 1` 或 `(0-1)^2 = 1`，总误差 20，平均 1.00，猜中恒 0。
- 平均误差 = 总误差 / 20，保留两位；押左误差 = 4 × 右次数 / 20；押右误差 = 4 × 左次数 / 20；押左猜中 = 左次数；押右猜中 = 右次数；左+右猜中 = 20，押左+押右误差 = 4.00。
- 更新场景：最后一球落点、两筐次数、20 个点（左青右橙）；三张卡读数；把平均误差最小的卡加 `.best`（如并列都加）。
- 判定文案：若取平均严格最小，写“取平均误差最低（1.00 米²），可球 20 次一次也没停在 0 米；押左、押右误差更高，却真的猜中过。平方误差挑出的‘最保险答案’现实里不存在，所以 JEPA 改在描述空间里预测。”若极端分布下押左/右更低，如实写这一轮某筐更低，并保留“取平均 1.00 米²、猜中 0 次，0 米从没出现”的结论。
- 测试断言：抛 20 次后 `mean-err === '1.00 米²'`、`mean-hit === '0 次'`；left/right 猜中合计 20；left/right 误差合计 4.00；dots 20 个且左右数与猜中一致；再抛会更新。

## 任务 4 · 文案同步与清理

- 三页 `.notes` 更新为实验说明（目的、操作、读数、判定、结论）。
- `讲稿.md` 第 6、14、17 页讲解词与互动提示按新实验重写。
- `README.md` 29 页一览表改 s6/s14/s17 互动说明；“示意数值说明”更新/补充随机实验期望值（s6 过马路 5 秒与余量 1 秒安全线；s14 摘要本 1/6 与 N/6；s17 押错 4、取平均 1）。
- 检查三页与新增文案无 `——`/`—`/`–`、无“不是…而是…”、无 Unicode 下标、无装饰 emoji。

## 任务 5 · 测试、目检与提交

- 在 `/private/var/folders/hp/k5vrv0tn5rqdtldt9fxprncm0000gn/T/opencode/test_deck.js` 追加 s6/s14/s17 实验断言（编号接着 F26 往后：F27…），保持原断言除三页旧断言外不动（原测试没有三页专门断言）。
- 运行 `node --check assets/adventure.js` 与 `node test_deck.js`，要求全 PASS、0 FAIL、0 page errors、29 页无溢出。
- 用 Playwright 截 s6/s14/s17 初始态与交互后态（1920×1080），逐张目检排版、文字截断、溢出；有问题回修。
- 提交只含三页样板改动（index.html、adventure.js、adventure.css、adventure2.css、adventure-extra.css 中对应部分、讲稿.md、README.md、docs 设计/计划）；工作区里 s2/s7/s10/s19/s20 的未提交改动保留但不进提交。
