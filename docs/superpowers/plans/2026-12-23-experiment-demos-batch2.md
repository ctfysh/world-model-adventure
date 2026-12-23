# 第二批实验卡改造实施计划（九页改卡 + 六页瘦身 + 全片同步）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 s2/s7/s10/s11/s15/s18/s19/s20/s25 九页改成统一尺子的随机实验卡，s8/s12/s13/s16/s21/s24 六页只做概念区瘦身，全片可见文字约减半，notes/讲稿/README 同步，回归测试补断言。

**Architecture:** 沿用 s6/s14/s17 样板：每页一个概念区（标题 + 两三短块 + 一句结论）+ 一张实验卡。实验卡固定顺序：实验目的（第一行，"为了……"）→ 问题 → 变量/随机与重复 → 先猜/操作 → 读数（带单位）→ 判定标准 → 结论回目的。JS 逻辑集中在 `assets/adventure.js`（s25 在 `physical-ai.js`），样式新增可复用类放 `assets/adventure-extra.css`。

**Tech Stack:** 纯 HTML/CSS/JS，零依赖离线，自绘 SVG，1920×1080 固定画布。测试用 Playwright（`/private/var/folders/.../opencode/test_deck.js`）。

**Spec:** `docs/superpowers/specs/2026-12-23-experiment-demos-design.md`（第二批小节）

## Global Constraints

- 全中文童趣、大字号；正文在 `.slide` 内，内容区约 753px 高，禁止溢出。
- humanizer：禁 `——`/`—`/`–`、禁「不是…而是…」、禁装饰加粗/emoji、不新增「预演」字样（CSS 存量注释豁免）。
- 下标禁 Unicode 字符，统一 SVG `tspan font-size+dy` 真下标。
- 每页只保留一个概念和一张实验卡；可见文字比原版少一半左右。
- 提交范围只含本轮改动；工作区混有 s2/s10/s19/s20 旧记分条改动，整合进新实验卡，不单独提交。
- 推送用 SSH：`git push git@github.com:ctfysh/world-model-adventure.git main:main`。

## Review Focus

- 随机实验必须真随机：每页 `Math.random` 驱动的样本要能在测试里用固定序列覆盖并复现读数。
- 读数必须带单位且至少三项，判定标准要写成可核对的阈值（答对率、平均分、命中率）。
- 概念区瘦身后不得溢出 753px；改卡页要重新截图目检。
- 整合旧记分条块（fork-score/guess-probs/steer-score/look-score）时，旧的 JS 钩子不能残留报错。
- notes/讲稿/README 与新版页面文字一致，不留下已删除的旧描述。

## File Structure

- `index.html`：29 页主体。九页改卡、六页瘦身、各页 `.notes` 同步。
- `assets/adventure.js`：s2–s24 互动逻辑。新增/重写 `initFork`、`initTree`、`initGuess`、`initLatent`、`initDream`、`initJepa`/`initPipe`、`initSteer`、`initLook`。
- `assets/physical-ai.js`：s25 `initSandbox` 改随机回合考试。
- `assets/adventure-extra.css`：新增可复用实验卡类（`.exp-purpose`、`.exp-read`、`.exp-record` 等）与九页专属样式；整合旧记分条块。
- `讲稿.md`、`README.md`：随瘦身同步。
- `/private/var/folders/hp/k5vrv0tn5rqdtldt9fxprncm0000gn/T/opencode/test_deck.js`：F58 起补断言。

## 可复用实验卡类（Task 0 先建）

在 `adventure-extra.css` 增加跨页共享类，命名统一，避免每页重造：

- `.exp-purpose`：实验目的行。黄底、`<b>实验目的</b>` 黑色圆角徽章 + 一句"为了……"。样式对齐 `#s14 .mem-purpose`。
- `.exp-read`：读数行容器（grid），内含 `.er-item`（`<span>名称</span><b>数值+单位</b>`）。
- `.exp-record`：累计记录行（`已试 N 轮 · …` + 清空按钮）。
- 判定复用现有 `.feedback.info`。

---

### Task 1: 可复用实验卡 CSS 基座

**Files:** Modify `assets/adventure-extra.css`

- [ ] 新增 `.exp-purpose` / `.exp-read` / `.er-item` / `.exp-record` 共享类，视觉对齐 s14 样板。
- [ ] 截图确认不破坏现有页。
- [ ] Commit: `feat: 实验卡可复用样式基座`

### Task 2: s2 岔路口随机路况实验

**Files:** Modify `index.html`（s2 区块）、`assets/adventure.js`（`initFork`）、`assets/adventure-extra.css`

- [ ] 概念区压成两短块 + 一句结论。
- [ ] 实验卡：每轮随机生成近路路况（无障碍/水坑/水坑+石头），远路总安全；选"冲"或"先想"；冲=盲走遇障扑通，先想=画出路况再走安全侧。读数：累计 N 轮，冲/先想各安全到达次数（轮、次）。判定：先想到达率高于冲。
- [ ] 整合旧 fork-score 块，移除残留 JS 钩子。
- [ ] Playwright：固定随机序列，断言记分与路况一致。
- [ ] Commit: `feat: s2 岔路口随机路况实验卡`

### Task 3: s7 搜索树随机奖励实验

**Files:** Modify `index.html`（s7）、`assets/adventure.js`（`initTree`）

- [ ] 概念区：三件套流程图保留，三张小卡压成一句。
- [ ] 实验卡：每轮随机生成分支真实奖励（3–9 分）+ 模型高估误差（0–3 分）；选深度 1/2/3，模型挑估计分最高路。读数：多轮各深度挑中路的真实分平均（分）。判定：模型有误差时深不一定好，"99 分假捷径"是编的。
- [ ] Playwright：断言深度读数与随机奖励一致。
- [ ] Commit: `feat: s7 搜索树随机奖励实验卡`

### Task 4: s10 猜词随机句实验

**Files:** Modify `index.html`（s10）、`assets/adventure.js`（`initGuess`）

- [ ] 概念区：三张 target 卡压成一句，账本精简。
- [ ] 实验卡：每轮随机抽一句上下文（候选池 4–5 句）+ 三候选词；学生选一词；揭晓模型概率并标首选（整合 guess-probs）；累计"首选=常识"次数。判定：首选大多是常识词。
- [ ] Playwright：断言首选标注与概率。
- [ ] Commit: `feat: s10 猜词随机句实验卡`

### Task 5: s11 潜空间随机抽样实验

**Files:** Modify `index.html`（s11）、`assets/adventure.js`（`initLatent`）

- [ ] 概念区：lead + squeeze-eq + 三步压成两短块 + 一句结论。
- [ ] 实验卡：点"随机抽 10 个点"，复用 room 渲染逐个解码；边缘点解码成破房间。读数：合理 X/10（个）。判定：多数合理=平滑可用；边缘破房间多=窄门有极限。
- [ ] Playwright：断言抽样读数。
- [ ] Commit: `feat: s11 潜空间随机抽样实验卡`

### Task 6: s15 梦里练习随机汇率实验

**Files:** Modify `index.html`（s15）、`assets/adventure.js`（`initDream`）

- [ ] 概念区：lead 压缩，循环图保留，时间线压成一行。
- [ ] 实验卡：每轮随机抽"梦境真实度"（搬越多平均汇率越低波动越大）；滑块定比例（0–92%），点"练 10 轮"。读数：真实练习时间（天）、学会程度（%）。判定：比例小稳但费时，比例大省时但学歪。
- [ ] Playwright：断言多轮读数。
- [ ] Commit: `feat: s15 梦里练习随机汇率实验卡`

### Task 7: s18 JEPA 塌缩侦探实验（判断项，已确认）

**Files:** Modify `index.html`（s18）、`assets/adventure.js`（`initJepa`/`initPipe`）

- [ ] 概念区：JEPA 猜描述不猜像素 + 代价是塌缩，压成短块；家族卡压成一行摘要，移除流水线 stepper，细节进 notes。
- [ ] 实验卡：每轮随机抽一批图（随机颜色/形状）；作弊编码器全压一点（损失 0）vs 防塌缩编码器（点铺开）；探针读嵌入猜图。读数：探针命中率（作弊约 0%，防塌缩高）+ 点云可视化。判定：损失 0 不等于学会，要派探针问。
- [ ] Playwright：断言探针命中率对比。
- [ ] Commit: `feat: s18 JEPA 塌缩侦探实验卡`

### Task 8: s19 方向盘随机场景实验

**Files:** Modify `index.html`（s19）、`assets/adventure.js`（`initSteer`）

- [ ] 概念区压缩。
- [ ] 实验卡：每轮随机生成场景/起点（路口/停车场/坡道）；依次按左/直/右看响应；"只会直行"开关作对照。读数：累计多轮，正常 vs 只会直行通过率（整合 steer-score）。判定：正常 3/3=动作真接到轮子。
- [ ] Playwright：断言通过率对比。
- [ ] Commit: `feat: s19 方向盘随机场景实验卡`

### Task 9: s20 走开回头随机房间实验

**Files:** Modify `index.html`（s20）、`assets/adventure.js`（`initLook`）

- [ ] 概念区：三张 g-card 压成一句，callout 进 notes。
- [ ] 实验卡：每轮随机生成房间物件（红椅子/黄球/蓝盒子/星星靠垫选两三样，位置随机）；看一眼→走开→回头；有记忆 vs 只靠当前画面两模式。读数：累计多轮两模式记忆一致率（整合 look-score）。判定：有记忆回头物件还在。
- [ ] Playwright：断言一致率。
- [ ] Commit: `feat: s20 走开回头随机房间实验卡`

### Task 10: s25 模拟到现实随机麻烦实验

**Files:** Modify `index.html`（s25）、`assets/physical-ai.js`（`initSandbox`）

- [ ] 概念区压缩。
- [ ] 实验卡：每轮随机抽现实麻烦组合（风/滑/光/噪随机开几样）；模拟分固定 95；点"去现实考一次"算真实分；补救"把模拟变乱"（麻烦减半）和"多采真实数据"。读数：累计真实分平均 + sim-to-real 差距（分）。判定：只在模拟练会翻车，变乱能补差距。
- [ ] Playwright：断言真实分与差距。
- [ ] Commit: `feat: s25 模拟到现实随机麻烦实验卡`

### Task 11: 六页瘦身（s8/s12/s13/s16/s21/s24）

**Files:** Modify `index.html`（对应区块 + `.notes`）

- [ ] 每页概念区压到"标题 + 两三短块 + 一句结论"，保留现有互动，细节移进 notes。
- [ ] 逐页截图确认无溢出。
- [ ] Commit: `refactor: s8/s12/s13/s16/s21/s24 概念区瘦身`

### Task 12: 全片同步（notes/讲稿/README）

**Files:** Modify `index.html`（各 `.notes`）、`讲稿.md`、`README.md`

- [ ] 九页 `.notes` 重写为新版实验说明；讲稿与 README 一览表同步示意数值。
- [ ] 检查无破折号、无"不是…而是"、无 Unicode 下标、无装饰 emoji。
- [ ] Commit: `docs: 同步 notes/讲稿/README 到第二批实验卡`

### Task 13: 回归测试与总验收

**Files:** Modify `/private/var/folders/hp/k5vrv0tn5rqdtldt9fxprncm0000gn/T/opencode/test_deck.js`

- [ ] F58 起每改卡页一条随机实验断言（固定随机序列覆盖 `Math.random`）。
- [ ] 跑全量测试，当前基线 175 断言全过 + 新断言。
- [ ] 29 页溢出检查 + 逐页截图目检。
- [ ] Commit: `test: 第二批实验卡回归断言`
