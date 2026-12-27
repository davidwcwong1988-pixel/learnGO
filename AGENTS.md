# AGENTS.md

## 项目概况

learnGO 是一个自包含的静态网页：「Learn and play Go (Adv)」，面向已懂规则、想练 3–9 步算路的围棋学习者。`original.html` 是初级版页面（永不编辑）；**高级版**（8 个手筋课 + 12 道多步死活题 + 对局 + 复盘）按 `PLAN.md` 的九个任务逐步建造。当前进度：九个任务都已完成并合入 `main`，页面已更新到原 artifact 链接（2026-12-27，`main` 的 `dfcfcec`，`npm test` 176 项全过）。**下一步：处理 `REVIEW.md` 第二轮的六条审查意见（第 5–10 条，验收：`npm run review`，71 项全过）**。修好后推送，由 Claude 核对并更新页面。目前 `npm test`：185 项，176 过 / 9 败，9 项都来自这轮审查，是预期行为。

技术栈：纯 JavaScript（ES5 风格，只用 `var` 和 `function`）、SVG，无任何库；所有 `src/js/*.js` 最终被拼进同一个函数生成单文件 `index.html`。测试用 Node 22+ 自带的 `node --test`；唯一依赖 `playwright-core`（devDependency，只给浏览器测试用，装一次 `npm install` 即可；页面本身不用任何包）。开发流程：只编辑 `src/`，用 `node tools/build.js` 重新拼出 `index.html`。

## 目录结构

| 路径 | 作用 |
|---|---|
| `PLAN.md` | 建造计划（九个任务、每个任务的步骤和数据格式），开工前必读 |
| `original.html` | 现在的初级版页面。**永不编辑**，是拆分（Task 1）的原料和引擎对局的基准 |
| `package.json` | npm 脚本：`npm test`（全部）、`npm run taskN`（单任务验收，N=1–9）、`npm run check:tests`（测试工具自检）、`npm run build` |
| `ready/` | Claude 完成的文件：`40-problems.js`（8 课 + 12 题）和 `20-bot.js`（电脑对手）。`npm run ready` 把它们拷进 `src/js`。**不可编辑** |
| `REVIEW.md` | 第二轮审查意见（第 5–10 条，未修）。源码里对应位置有以 `REVIEW` 加编号开头的注释，修好一条删一条。第一轮四条已修好 |
| `PROMPTS.md` | PLAN.md 各任务给本地模型的提示词 |
| `src/js/` | 页面源码，现有 9 个文件：`10-rules`（棋盘/提子引擎）、`20-bot`（电脑对手，来自 `ready/`，勿改）、`30-board`（画盘）、`40-problems`（题集数据，来自 `ready/`，勿改）、`45-player`（题目步进器，纯函数）、`50-problems-ui`（课程/题目界面）、`55-setup`（对局状态、超级劫、让子、存档，纯函数）、`60-game`（对局界面）、`70-route`。Task 8 需新建 `65-review.js` 和 `68-review-ui.js` |
| `tests/` | Task 1–9 的验收测试，已提供且**不可编辑**；对应任务完成前会失败。`tests/load.js` 把纯函数文件放进裸 vm 里跑；`tests/helpers/`（`solver.js`、`prove.js`）是 Task 2 要用的求解器工具；`tests/browser/` 是 Playwright 浏览器测试（需 Edge/Chrome + `npm install`）；`tests/match.js` 是 Task 7 的对局胜率跑分器 |
| `tools/check.js` | lint `src/js`：禁用 API、顶层重名、失效引用、构建新鲜度（`check.test.js` 是其测试） |
| `tools/verify-problems.js` | 用规则引擎把每道课/题的每个分支摆一遍，验证题集数据（`verify.test.js` 是其测试） |
| `tools/split.js`、`tools/build.js` | 拆分/拼合页面（Task 1 已创建；split 只能跑一次，src/ 存在时拒绝） |
| `index.html` | 构建产物，`tools/build.js` 的输出；改 `src/` 后必须重建，绝不手改 |
| `arena/` | 历史 arena 竞技遗留的候选目录（t2c1–t3c3），已被 `.gitignore` 忽略且 `npm test` 不收集，可无视 |
| `.gitattributes` | `* -text`，防止 Windows 改行尾符破坏逐字节比对 |

## 运行与测试

需要 Node 22+。浏览器测试另需先跑一次 `npm install`（装 playwright-core），并用电脑自带的 Edge 或 Chrome。

```
npm install              # 只装一次，给浏览器测试用
npm test                 # 所有测试（npm 脚本只收集 tests/ 和 tools/，不会碰 arena/）
npm run task1..task9     # 单任务验收；任务完成的标志是对应命令通过
npm run check:tests      # 测试工具（solver/prove）自检，现在就该通过
node --test              # 同 npm test
node tools/check.js      # lint src/js + 构建新鲜度
node tools/verify-problems.js   # 验证题集数据（每次改题集后必跑）
node tools/build.js      # 编辑 src/ 后重建 index.html
node tools/split.js      # 拆分页面（只跑一次，已完成，勿再运行）
```

按 PLAN.md 给本地模型的提示词：读 PLAN.md 第 2、3、4 节和当次任务；只做当次任务；不改 `tests/`；任务完成当且仅当 `npm run taskN` 通过；同一测试失败三次就停下给用户看输出。

## 项目约定

- 一次只做 PLAN.md 里的一个任务，按顺序做（Task 2 任意时候可做；Task 2、7 已完成；Task 8 不用再等；Task 9 最后）；做完按任务要求 git commit
- 改 `src/` 后必须跑 `node tools/build.js` 和 `node tools/check.js`；**绝不手改 `index.html` / `original.html`**
- 改题集数据（`src/js/40-problems.js`）后必须跑 `node tools/verify-problems.js` 和 `npm run task2`，用求解器证明每一分支，不能靠肉眼
- `tests/` 不可编辑；测试失败时改实现，不改测试
- `src/js` 所有文件拼成一个函数：顶层名字必须全局唯一；禁用 `import/require/alert/confirm/prompt/innerHTML/fetch/window.open`（`tools/check.js` 会拦）
- `10`、`20`、`45`、`55`、`65` 开头的文件是纯函数：不得碰 `document` / `window`
- 保持原有外观：沿用现有 CSS 变量和类名，不加新颜色；`<title>` 和 `<h1>` 一字不改
- 界面文案用平实句子，不用感叹号；页面上的中文用繁體并标 `lang="zh-Hant"`（`tests/chinese.test.js` 会查；征子不可转成「徵子」）
- 每次 `localStorage` 读写都包 `try/catch`，数据损坏就当没存过，页面必须能无存储运行
- 用户/存档文本一律 `textContent`，绝不用 `innerHTML`
- 360–1200px 各宽度无横向滚动；按钮至少 44px 高；正文文字对比度 ≥4.5:1（`tests/browser/quality.test.js` 会查，目前 learn 页 `lBack/lUndo/lShow/lNext` 只有 39px 且质量测试 6 项失败，Task 8/9 收尾时必须修）
- 共享约定：棋子 `1`=黑、`2`=白、`0`=空；引擎内的点用数字 `p`，数据/存档/SGF 里用两字母（先列后行，左上角 `"aa"`，`""` 表示 pass）
- 同一测试失败三次 → 停下，把输出给用户看，不硬试
- 不要在 `arena/` 里跑测试或当工作目录（历史遗留，已被忽略）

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
| 题集数据必须用求解器证明 | `npm run task2`（`tests/problems.test.js` + `problem-set.test.js` 用 `tests/helpers/` 求解器）；`node tools/verify-problems.js` 在规则引擎上重放每个分支 |
| 行尾符不可变 | `.gitattributes` + `tests/build.test.js` 逐字节比对 |
| 400px 无横滚、按钮 ≥44px、对比度 ≥4.5:1 | `tests/browser/quality.test.js`（Task 9 收尾时修） |

## 需求清单

来自 PLAN.md 的九个任务（当前状态以 `npm test` 实测为准，2026-12-27 核对）：

- [x] 计划与测试骨架（PLAN.md、original.html、tests/）
- [x] 仓库 lint 与验证工具（tools/check.js + verify-problems.js，各带测试）
- [x] Task 1：拆分/拼合页面（tools/split.js + tools/build.js，tests/build.test.js 通过）
- [x] Task 2：8 课 + 12 题的真题集（Claude 完成，`npm run task2` 28 项全过）
- [x] Task 3：`src/js/45-player.js` 题目步进逻辑（tests/player.test.js 通过）
- [x] Task 4：`src/js/50-problems-ui.js` 课程/题目界面，更新 `70-route.js` 和 `page-top.html`，进度存 `go-adv-progress`（tests/browser/problems.test.js 全过）
- [x] Task 5：`src/js/55-setup.js` 对局状态、超级劫、让子、存档，并按要求改 `20-bot.js` 的 `search`（tests/setup.test.js、tests/bot.test.js 通过）
- [x] Task 6：重写 `src/js/60-game.js` 对局界面，新控件、悔棋、认输、落子确认、存档恢复（tests/browser/game.test.js 全过）
- [x] Task 7：强化电脑对手（Claude 完成，对原版引擎 65 胜 0 负）
- [x] 审查意见四条（`REVIEW.md`，2026-12-27 修复完成，`npm run review` 64 项全过：pass 结束劫、题目做完后忽略点击、Show answer 后可 Take back 回起点、电脑认输改用 `endByResign`）
- [x] Task 8：写 `src/js/65-review.js` 和 `68-review-ui.js`（胜率图、三大失误、top-moves 提示、SGF 导出/复制，`npm run task8` 23 项全过）
- [x] Task 9：最终检查与发布（`npm run task9` 176 项全过、浏览器全流程截图核对完成，修复了 disabled PASS 按钮的文字对比度，commits 已推送到 origin/docs/agents-update）
- [ ] 第二轮审查意见六条（`REVIEW.md` 第 5–10 条，验收 `npm run review`）
- [x] Task 8：写 src/js/65-review.js 和 68-review-ui.js（2026-12-27 实测 npm run task8 23 项全过、npm test 176 项全过）
- [x] 第二轮审查意见六条（REVIEW.md 第 5–10 条：菜单 click 不关复盘、top-moves 只在玩家回合搜索、复盘标记随悬停保留、复盘面板移入棋盘下方、手机棋盘排最前、rrec hidden 与终局禁用 Resign——npm run review 71 项全过，npm test 185 项全过，已推送 docs/agents-update）
