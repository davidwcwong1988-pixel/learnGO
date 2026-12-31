# AGENTS.md

## 项目概况

learnGO 是一个自包含的静态网页：「Learn and play Go (Adv)」，面向已懂规则、想练 3–9 步算路的围棋学习者：17 课（每课一个手筋或官子技巧）、25 道多步题、对局（9/13/19 路）、复盘、打开别处的 SGF 棋谱；全页可在英文和繁體中文之间切换。**已全部完成并在 `main` 上使用，目前没有待办任务。** 新工作从 `main` 开新分支，做完由 Claude 核对并更新页面。

技术栈：纯 JavaScript（ES5 风格，只用 `var` 和 `function`）、SVG，无任何库；所有 `src/js/*.js` 最终被拼进同一个函数生成单文件 `index.html`。测试用 Node 22+ 自带的 `node --test`；唯一依赖 `playwright-core`（devDependency，只给浏览器测试用，装一次 `npm install` 即可；页面本身不用任何包）。开发流程：只编辑 `src/`，用 `node tools/build.js` 重新拼出 `index.html`。

## 目录结构

| 路径 | 作用 |
|---|---|
| `src/page-top.html`、`src/page-bottom.html` | 页面的样式、标记和收尾 |
| `src/js/10-rules.js` | 棋盘与提子引擎（纯函数） |
| `src/js/20-bot.js` | 电脑对手（纯函数）。为了速度特意重写了一份提子规则（`few`/`put`），不要和 `10-rules` 合并；改动后必跑 `npm run match` |
| `src/js/30-board.js` | 画盘、鼠标和键盘 |
| `src/js/25-lang.js` | 语言切换：`setText` / `setLabel` / `setLang` |
| `src/js/40-problems.js` | 17 课 + 25 题的数据（英文和繁體中文），每个分支都经求解器证明 |
| `src/js/45-player.js`、`50-problems-ui.js` | 题目步进器（纯函数）与课程/题目界面（选题菜单、做错的题会再出现） |
| `src/js/55-setup.js` | 对局状态、超级劫、让子、数子、胜负结果、存档（纯函数） |
| `src/js/60-game.js` | 对局界面 |
| `src/js/65-review.js`、`68-review-ui.js` | 复盘计算、写出和读入 SGF、复盘存档（纯函数）与复盘界面 |
| `src/js/70-route.js` | 三个标签页的切换和启动 |
| `index.html` | 构建产物；改 `src/` 后必须重建，绝不手改 |
| `original.html` | 初级版页面。**永不编辑**，是构建测试和引擎对局的基准 |
| `tests/` | 验收测试。`load.js` 把纯函数文件放进裸 vm 里跑；`helpers/` 是求解器；`browser/` 是 Playwright 浏览器测试；`match.js` 是引擎胜率跑分 |
| `tools/build.js`、`check.js`、`verify-problems.js` | 拼合页面、lint、在规则引擎上重放每道题的每个分支 |
| `tools/split.js` | 当初拆分 `original.html` 用的，只剩 `tests/build.test.js` 在用；`src/` 存在时拒绝运行 |
| `docs/archive/` | 已完成的计划、提示词和审查意见，**不必读**；只有题目数据格式的说明（`PLAN.md` 的 Task 2）偶尔有用 |
| `.github/workflows/test.yml` | 每次 push 在 Ubuntu 和 Windows 上自动跑 `npm run check` 和 `npm test` |
| `.gitattributes` | `* -text`，防止 Windows 改行尾符破坏逐字节比对 |

## 运行与测试

需要 Node 22+。浏览器测试另需先跑一次 `npm install`（装 playwright-core），并用电脑自带的 Edge 或 Chrome。

```
npm install          # 只装一次，给浏览器测试用
npm run build        # 编辑 src/ 后重建 index.html
npm run check        # lint src/js、构建新鲜度、验证题集数据
npm test             # 所有测试，几分钟
npm run problems     # 用求解器证明题集
npm run match        # 引擎对原版的胜率（改 20-bot.js 后跑）
```

## 项目约定

- 一次只做一件事：先写会失败的测试，再改实现，全部通过后再 commit
- 改 `src/` 后必须跑 `npm run build` 和 `npm run check`；**绝不手改 `index.html` / `original.html`**
- 改题集数据（`src/js/40-problems.js`）后必须跑 `npm run check` 和 `npm run problems`，用求解器证明每一分支，不能靠肉眼
- 已有的测试不可编辑；测试失败时改实现，不改测试。新行为可以加新测试
- `src/js` 所有文件拼成一个函数：顶层名字必须全局唯一；禁用 `import/require/alert/confirm/prompt/innerHTML/fetch/window.open`（`tools/check.js` 会拦）
- `10`、`20`、`45`、`55`、`65` 开头的文件是纯函数：不得碰 `document` / `window`
- 保持原有外观：沿用现有 CSS 变量和类名，不加新颜色；`<title>` 和英文 `<h1>` 一字不改
- 界面文案用平实句子，不用感叹号；页面上的中文用繁體并标 `lang="zh-Hant"`（`tests/chinese.test.js` 会查；征子不可转成「徵子」）
- 每句界面文字都要有英文和繁體中文两份：脚本里用 `setText(el,英文,中文)` / `setLabel(...)`，不直接写 `textContent`；标记里英文写在元素中，中文写在 `data-zh`（读屏标签用 `data-zh-label`）；题目数据里 `t/body/say` 对应 `tz/bodyz/sayz`。切换语言只换文字，不重画、不重来
- 每次 `localStorage` 读写都包 `try/catch`，数据损坏就当没存过，页面必须能无存储运行
- 用户/存档文本一律 `textContent`，绝不用 `innerHTML`
- 360–1200px 各宽度无横向滚动；按钮至少 44px 高；正文文字对比度 ≥4.5:1（`tests/browser/quality.test.js` 会查）
- 共享约定：棋子 `1`=黑、`2`=白、`0`=空；引擎内的点用数字 `p`，数据/存档/SGF 里用两字母（先列后行，左上角 `"aa"`，`""` 表示 pass）
- 能算出来的就不要另存一份：轮到谁用 `computersTurn()` / `playersTurn()`，最后一手用 `lastPoint()`，正在看的复盘位置只在 `review.view`，关闭复盘只由 `startGame()` 和 `doUndo()` 调 `rStop()`
- 对局的一切变化都经过 `nextTurn()`，由它存档；胜负只写在 `state.result`（`"B+R"`、`"W+3.5"`；打开的棋谱还可能是 `"B+T"`、`"W+F"`、`"0"` 或空），和对局一起存。换一盘棋一律走 `startGame(state)`
- 对杀题（`kind:"race"`）要写 `mine`（黑方自己那块棋的一子）；错着的 `end` 分 `dies` 和 `seki`，求解器会查
- `localStorage` 的键：`go-adv-lang`（语言）、`go-adv-progress`（课程/题目进度，`puzzlesMissed` / `lessonsMissed` 是做错待重做的）、`go-adv-game`（对局和结果）、`go-adv-review`（复盘，逐个局面保存；只在 Play 打开时计算）
- 同一测试失败三次 → 停下，把输出给用户看，不硬试

### 规则 → 拦截它的检查（每条规则都有对应验证，失守时优先把规则升级成检查）

| 规则 | 由谁强制 |
|---|---|
| 不手改 `index.html`，改完要 build | `tools/check.js` 重建后逐字节比对；`tests/build.test.js` 证明拆分+拼合精确 |
| 顶层名字唯一 | `tools/check.js` 报重名及先声明它的文件 |
| 禁用 alert/confirm/prompt/window.open/下载 | `tools/check.js` 禁用 API 扫描，报错给出替代方案 |
| 禁 `innerHTML` | `tools/check.js` 拒绝 `src/js` 里出现 `.innerHTML`；与 `original.html` 逐字节相同的旧行降级为 note，新用仍报错 |
| 禁 import/export/require/fetch/XMLHttpRequest | `tools/check.js` 禁用 API 扫描 |
| 纯文件不碰 document/window | `tools/check.js` 纯度扫描；`tests/load.js` 用裸 vm 二次兜底 |
| 删/改函数后不留失效引用 | `tools/check.js` 拒绝调用没有任何文件声明的名字 |
| 页面里按 id 查找的元素都必须存在 | `tests/source.test.js` |
| 题集数据必须用求解器证明 | `npm run problems`（`tests/problems.test.js` + `problem-set.test.js` 用 `tests/helpers/` 求解器）；`npm run check` 在规则引擎上重放每个分支 |
| 中文模式下不漏英文 | `tests/browser/language.test.js` 走遍每课、每题、对局、复盘和棋谱的每种提示 |
| 行尾符不可变 | `.gitattributes` + `tests/build.test.js` 逐字节比对 |
| 400px 无横滚、按钮 ≥44px、对比度 ≥4.5:1 | `tests/browser/quality.test.js` |
| 刷新后对局、结果、悔棋、新局和复盘都还在 | `tests/setup.test.js`、`tests/browser/game.test.js`、`tests/browser/review.test.js` |
