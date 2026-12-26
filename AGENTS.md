# AGENTS.md

## 项目概况

learnGO 是一个自包含的静态网页：「Learn and play Go (Adv)」，面向已懂规则、想练 3–9 步算路的围棋学习者。`original.html` 是初级版页面（永不编辑）；**高级版**（8 个手筋课 + 12 道多步死活题 + 对局 + 复盘）按 `PLAN.md` 的九个任务逐步建造。Task 1 已完成：页面已拆进 `src/`，`index.html` 是构建产物（由 `tools/build.js` 从 `src/` 拼出，绝不手改）。Task 2–9 未做。

技术栈：纯 JavaScript（ES5 风格，只用 `var` 和 `function`）、SVG，无任何库；所有 `src/js/*.js` 最终被拼进同一个函数生成单文件 `index.html`。测试用 Node 22+ 自带的 `node --test`，无需安装任何依赖。开发流程：只编辑 `src/`，用 `node tools/build.js` 重新拼出 `index.html`。

## 目录结构

| 路径 | 作用 |
|---|---|
| `PLAN.md` | 建造计划（九个任务、每个任务的步骤和数据格式），开工前必读 |
| `original.html` | 现在的初级版页面。**永不编辑**，是拆分（Task 1）的原料和引擎对局的基准 |
| `stub/40-problems.js` | 占位题集（1 道倒扑题），Task 2 交付真题集前用它 |
| `tests/` | Task 1–8 的验收测试，已提供且**不可编辑**；对应任务完成前会失败 |
| `tests/load.js` | 测试加载器，把纯函数文件放进裸 vm 里跑（防止碰 document/window） |
| `tools/check.js` | lint `src/js`：禁用 API、顶层重名、失效引用、构建新鲜度（`check.test.js` 是其测试） |
| `tools/verify-problems.js` | 用规则引擎把每道课/题的每个分支摆一遍，验证题集数据（`verify.test.js` 是其测试） |
| `tools/split.js`、`tools/build.js` | 拆分/拼合页面（Task 1 已创建；split 只能跑一次，src/ 存在时拒绝） |
| `src/` | 页面源码（Task 1 已创建：page-top/bottom.html + js/ 下 7 个文件；后续任务的目标文件清单见 PLAN.md §4） |
| `index.html` | 构建产物，`tools/build.js` 的输出；与 `original.html` 目前逐字节相同，改 `src/` 后必须重建 |
| `.gitattributes` | `* -text`，防止 Windows 改行尾符破坏逐字节比对 |

## 运行与测试

需要 Node 22+，无需安装依赖。

```
node --test                     # 所有测试（tests/ 和 tools/ 都会自动收集）
node tools/check.js             # lint src/js + 构建新鲜度（src/ 不存在时优雅跳过）
node tools/verify-problems.js   # 验证题集数据（每次改 40-problems.js 后必跑）
node tools/build.js             # 编辑 src/ 后重建 index.html
node tools/split.js             # 从 original.html 拆出 src/（只跑一次，已完成，勿再运行）
```

按 PLAN.md 给本地模型的提示词：读 PLAN.md 第 2、3、4 节和当次任务；只做当次任务；不改 `tests/`；同一测试失败三次就停下给用户看输出。

## 项目约定

- 一次只做 PLAN.md 里的一个任务，按顺序做（Task 2、7 可并行于本地任务）；做完按任务要求 git commit
- 改 `src/` 后必须跑 `node tools/build.js` 和 `node tools/check.js`；**绝不手改 `index.html` / `original.html`**
- 改 `40-problems.js` 后必须跑 `node tools/verify-problems.js`，用引擎证明每一分支，不能靠肉眼
- `src/js` 所有文件拼成一个函数：顶层名字必须全局唯一；禁用 `import/require/alert/confirm/prompt/innerHTML/fetch/window.open`（`tools/check.js` 会拦）
- `10`、`20`、`45`、`55`、`65` 开头的文件是纯函数：不得碰 `document` / `window`
- 保持原有外观：沿用现有 CSS 变量和类名，不加新颜色；`<title>` 和 `<h1>` 一字不改
- 界面文案用平实句子，不用感叹号；中文说明用简体并标 `lang="zh-Hans"`
- 每次 `localStorage` 读写都包 `try/catch`，数据损坏就当没存过，页面必须能无存储运行
- 用户/存档文本一律 `textContent`，绝不用 `innerHTML`
- 400px 宽无横向滚动；按钮至少 44px 高
- 共享约定：棋子 `1`=黑、`2`=白、`0`=空；引擎内的点用数字 `p`，数据/存档/SGF 里用两字母（先列后行，左上角 `"aa"`，`""` 表示 pass）
- 同一测试失败三次 → 停下，把输出给用户看，不硬试

### 规则 → 拦截它的检查（每条规则都有对应验证，失守时优先把规则升级成检查）

| 规则 | 由谁强制 |
|---|---|
| 不手改 `index.html`，改完要 build | `tools/check.js` 重建后逐字节比对；`tests/build.test.js` 证明拆分+拼合精确 |
| 顶层名字唯一 | `tools/check.js` 报重名及先声明它的文件 |
| 禁用 alert/confirm/prompt/window.open/下载 | `tools/check.js` 禁用 API 扫描，报错给出替代方案 |
| 禁 `innerHTML` | `tools/check.js` 拒绝 `src/js` 里出现 `.innerHTML`；与 `original.html` 逐字节相同的旧行（如 30-board.js 画 SVG）降级为 note，新用仍报错，重写该文件时清除 |
| 禁 import/export/require/fetch/XMLHttpRequest | `tools/check.js` 禁用 API 扫描 |
| 纯文件不碰 document/window | `tools/check.js` 纯度扫描；`tests/load.js` 用裸 vm 二次兜底 |
| 删/改函数后不留失效引用 | `tools/check.js` 拒绝调用没有任何文件声明的名字 |
| 题集数据必须用引擎证明 | `node tools/verify-problems.js` 在规则引擎上重放每个分支 |
| 行尾符不可变 | `.gitattributes` + `tests/build.test.js` 逐字节比对 |

## 需求清单

来自 PLAN.md 的九个任务（当前 4 个 commit 只完成了计划和工具，Task 1–9 全部未做）：

- [x] 计划与测试骨架（PLAN.md、original.html、tests/、stub 题集）
- [x] 仓库 lint 与验证工具（tools/check.js + verify-problems.js，各带测试，/correct 产出）
- [x] Task 1：写 tools/split.js 和 tools/build.js，把 original.html 拆成 src/ 再逐字节拼回（arena 三候选竞技，c1 为 base + c3 的目录过滤嫁接；tests/build.test.js 通过）
- [ ] Task 2（Claude）：写 8 课 + 12 题的真题集替换 stub，写求解器证明每题唯一正解，创建 tests/problems.test.js
- [ ] Task 3：写 src/js/45-player.js（题目的步进逻辑，纯函数；tests/player.test.js）
- [ ] Task 4：写 src/js/50-problems-ui.js 课程/题目界面，更新 70-route.js 和 page-top.html，进度存 go-adv-progress
- [ ] Task 5：写 src/js/55-setup.js（对局状态、超级劫、让子、存档），改 20-bot.js 的 search（tests/setup.test.js、bot.test.js）
- [ ] Task 6：重写 src/js/60-game.js 对局界面（新控件、悔棋、认输、落子确认、存档恢复）
- [ ] Task 7（Claude）：强化电脑对手（RAVE、应劫、提子意识），写 tools/match.js，对局胜率 ≥65/100 才接受
- [ ] Task 8：写 src/js/65-review.js 和 68-review-ui.js（胜率图、三大失误、计算机提示、SGF 导出；tests/review.test.js）
- [ ] Task 9（Claude）：合并真题集和新引擎，浏览器全流程验证，发布到同一链接，推送 commits
- [x] Task 1：写 tools/split.js 和 tools/build.js，把 original.html 拆成 src/ 再逐字节拼回（tests/build.test.js 目前失败）
