# odysseus-DocuTranslate 术语表管理功能迭代

> **Workspace:** d:\lzg\document\byteCode\GSB0825\docutranslate

---

**User**

你是资深全栈工程师。请在本仓库 DocuTranslate（本地文件翻译工具，Vue3 前端 + FastAPI 后端）上完成一次 Feature 迭代，不要改登录/鉴权相关能力（本项目本身也不依赖 Google 登录）。

【背景】
项目已有术语表（Glossary）能力：可从 CSV 导入、在设置中启用、翻译时传入 glossary_dict；前端主要在 `frontend/src/composables/useGlossary.js` 与 `frontend/src/components/modals/GlossaryModal.vue`。当前术语表弹窗基本是只读展示，缺少在 UI 内管理与导出的闭环。

【目标功能】（在已有术语表能力上平滑扩展，不重做翻译主流程）
1. 术语表弹窗支持：新增条目、编辑译文、删除条目、按源术语关键词过滤。
2. 支持一键导出当前术语表为 CSV（表头固定为 `src,dst`，UTF-8 带 BOM，便于 Excel 打开）。
3. 术语数据仍只保存在浏览器前端状态（与现有导入行为一致即可）；本次不要求新增后端持久化接口。
4. 相关文案需同步到现有 i18n（至少 `zh` / `en`；若项目已有 `vi` 也一并补齐），不要写死仅中文。
5. 若修改了 `frontend/` 源码，完成后需按仓库惯例把前端构建产物同步到 `docutranslate/static`，保证 Docker/内置静态资源可用。

【实现要求】
- 禁止新增任何第三方 npm / Python 依赖；只能使用仓库现有依赖与浏览器原生 API（如 Blob、URL.createObjectURL、localStorage 等）。已有的 papaparse、jschardet 等可以继续用。
- 源术语在写入前必须 trim；同一源术语按「trim 后小写」判重，重复时以新译文覆盖旧译文；目标译文 trim 后为空则禁止写入，并给用户明确提示。
- 尽量把状态与业务操作放在 composable，弹窗组件专注展示与交互，避免把解析/导出逻辑堆在 `.vue` 模板脚本里。

【验收方式】（评审者不需要配置 AI Key，也不需要完成真实翻译）
1. 启动 Web UI 后打开术语表相关入口。
2. 手动新增至少 2 条术语，编辑其中 1 条，删除 1 条，并用关键词过滤确认结果正确。
3. 导出 CSV，用文本编辑器确认表头为 `src,dst` 且文件带 BOM；再重新导入该 CSV，术语能正确恢复。
4. 故意提交空译文、以及大小写不同的重复源术语，确认校验与覆盖规则生效。

完成后请直接给出代码改动。另外请在最终回复末尾用 Markdown 输出两块内容（不要省略）：
1）「修改文件清单」：逐条列出相对路径；
2）「本地验证步骤」：用有序列表写清从启动到完成上述验收的操作步骤（不少于 4 步）。

**Assistant**

我先了解仓库结构和现有术语表相关代码，然后制定实现计划。

我已经了解了整体结构。再确认几个细节：tailwind 配色、en/vi 语言文件上下文、以及前端构建环境。


环境与代码结构已清楚。现在开始实现。先更新任务状态，然后扩展 composable。


现在扩展 [useGlossary.js](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/composables/useGlossary.js)，把条目增删改、过滤、CSV 导出等业务逻辑收敛到 composable：


composable 完成。接下来重写弹窗组件，并给 Heroicon 补充编辑图标（复用已安装的 @heroicons/vue，不引入新依赖）：


现在重写 [GlossaryModal.vue](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/components/modals/GlossaryModal.vue)，组件只负责展示与交互：


弹窗完成。现在更新 [App.vue](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/App.vue) 注入新的状态与方法：


现在补齐三种语言的 i18n 文案，在 `glossaryEmpty` 后插入新键：


源码改动完成。现在安装前端依赖并构建（构建产物会直接输出到 `docutranslate/static`）：


node 不在 PATH 中，我查找一下系统里的 Node 安装位置：


PowerShell 配置文件报错干扰了输出。改用 cmd 查找 node：


系统 PATH 中没有独立 Node。检查 Trae 自带的 ai-agent bin 目录是否含 node：


Trae 内没有独立 node.exe。再排查 scoop/volta/其他目录：


本地未安装 Node。检查 `.local\bin` 内容以及 Docker 是否可用（可用容器内 Node 构建）：


Docker 可用（v29.6.2）。本机没有 Node，我使用 node 容器进行构建（挂载仓库目录，构建产物会直接写入 `docutranslate/static`）。先拉取镜像并执行 `npm ci && npm run build`：


镜像拉取中，等待构建进度：


镜像拉取因网络中断失败（unexpected EOF）。重试拉取（已下载层会复用）：


镜像就绪。现在在容器内执行依赖安装与构建：


依赖安装完成，vite 构建进行中：


构建成功。现在清理过期的旧 hash 产物，并验证 i18n 已同步到 static：


新产物引用正确。删除 3 个过期旧 hash 文件，并检查 static/i18n 是否已同步新文案：


三语 i18n 均已同步到 static。接下来做一次逻辑冒烟测试：在 node 容器中（已有 node_modules）直接验证 composable 的校验、判重覆盖、编辑改名、删除、过滤、导出 BOM/CSV 以及导入回环：


运行冒烟测试：


26 项通过，唯一失败是测试断言写法问题：`Blob.text()` 在解码时会剥离 BOM，应直接检查字节。修正测试断言后重跑：


27 项冒烟测试全部通过。清理临时测试文件，并确认 `node_modules` 已被 gitignore 覆盖：


临时文件已清理，`node_modules` 也在 gitignore 中。现在尝试启动后端做一次真实 UI 验证。先确认 Python 依赖是否已就绪：


后端依赖未安装，但术语表功能纯前端即可运行。用 Python 内置静态服务器托管 `docutranslate/static`（`/service/*` 请求失败会被 App 静默捕获，不影响 UI 渲染），然后用浏览器实际验证 UI：


服务器已启动。现在打开浏览器访问 Web UI：


页面加载成功（中文 i18n 正常）。展开「术语表」折叠面板并打开术语表弹窗：


点击「查看术语表」打开弹窗：


弹窗已打开，工具栏与空状态正常。点击「新增条目」并填写第一条术语：


表单已出现。先验证校验：只填源术语、留空译文，点保存应提示「译文不能为空」：


空译文校验生效，提示「译文不能为空」。现在填入译文并保存：


第 1 条添加成功（trim 生效，显示「Machine Learning → 机器学习」，计数为 1）。再新增第 2 条：


两条术语已添加，回车提交也正常。现在测试大小写不同的重复源术语覆盖规则：


重复源术语已按小写判重覆盖（旧键 `Machine Learning` 被替换为 `machine learning`，计数仍为 2）。现在编辑 `Neural Network` 的译文：


编辑表单已正确预填。修改译文并保存：


编辑生效。现在测试关键词过滤：在过滤框输入 `neural`：


过滤正确（仅显示 Neural Network 一行，总数仍为 2）。再验证无匹配提示，然后清空过滤：


无匹配提示正确。清空过滤，然后测试删除（先配置确认对话框自动接受）：


两条都恢复显示。设置确认对话框为「接受」，删除 `machine learning` 条目：


删除未生效（确认对话框可能被默认取消）。重新预置对话框接受后再次点击删除：


自动化环境里 `confirm` 默认返回 false。我用页面脚本将 `window.confirm` 置为恒真，再点删除：


删除仍未生效，检查浏览器控制台是否有报错：


找到一个真实 bug：弹窗脚本里直接用了 `t(...)`，但 `defineProps(['t'])` 声明的 prop 在 `<script setup>` 的 JS 中不会自动成为变量（模板中可以），导致保存/删除/导出成功路径抛 `ReferenceError: t is not defined`。修正为 `props.t(...)`：


重新构建前端（依赖已在挂载的 node_modules 中，直接 build）：


构建成功。清理上一版构建遗留的过期 hash 文件：


现在浏览器中刷新页面，重新验证完整流程（重点看删除与提示消息）：


页面已刷新。展开术语表面板并打开弹窗：


弹窗已打开。添加一条术语并确认成功提示出现：


成功提示「已添加术语条目」正常出现（bug 已修复）。现在置 `window.confirm` 为 true 并测试删除：


删除流程验证通过（确认框文案、删除后提示、空状态均正确）。最后验证导出按钮在真实 bundle 中不报错：新增一条后点击「导出 CSV」并检查控制台：


点击「导出 CSV」并检查控制台有无报错：


导出成功提示「已导出 CSV 文件」。最后确认控制台无新增运行时错误，并截图存档：


新 bundle（`index-hH564Pgk.js`）中仅剩静态服务器下 `/service/*` 不可达的预期报错（App.vue 本来就有 try/catch 兜底），`t is not defined` 已消除。截图记录最终效果：


UI 效果完整正常。停止临时静态服务器并做最终诊断检查：


诊断无问题。最后用 git 确认整体改动文件清单：


所有改动与产物同步均符合预期。更新任务状态并总结：


功能已完成并通过验证。下面是本次迭代的说明。

## 实现概览

**业务逻辑收敛在 composable**（[useGlossary.js](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/composables/useGlossary.js)）：
- 新增 `writeGlossaryEntry/upsertGlossaryEntry/updateGlossaryEntry/deleteGlossaryEntry`：源术语与译文写入前一律 `trim`；源术语或译文 trim 后为空返回错误码（`glossarySrcRequired`/`glossaryDstRequired`）拒绝写入；按「trim 后小写」判重，重复时丢弃旧键、以新译文覆盖（返回 `overwritten` 标志）。
- 新增 `glossaryKeyword` 过滤状态与 `glossaryEntries`/`filteredGlossaryEntries` 两个 computed（列表按源术语排序，过滤不区分大小写）。
- 新增 `exportGlossaryCsv`：复用已有 papaparse `unparse`，固定列 `['src','dst']`，Blob 前拼 `\uFEFF`（UTF-8 BOM，Excel 可直接打开），用原生 `URL.createObjectURL` + 临时 `<a>` 触发下载。
- CSV 导入改为走同一套 `upsertGlossaryEntry`，导入数据同样满足 trim/判重覆盖规则；未引入任何新依赖。

**弹窗组件**（[GlossaryModal.vue](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/components/modals/GlossaryModal.vue)）只负责展示与交互：工具栏含关键词过滤框、新增条目、导出 CSV；新增/编辑共用内联表单（回车可提交）；每行有编辑/删除按钮（删除有 i18n 确认框）；表单校验错误、新增/更新/覆盖/删除/导出反馈均有时效提示；空表与过滤无结果分别提示。[Heroicon.vue](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/components/ui/Heroicon.vue) 仅从已安装的 `@heroicons/vue` 补充注册了 `PencilSquareIcon`、`MagnifyingGlassIcon`。[App.vue](file:///d:/lzg/document/byteCode/GSB0825/docutranslate/frontend/src/App.vue) 新增 6 个 provide。三语 i18n（zh/en/vi）各补 22 个文案键，且已随构建同步到 `docutranslate/static/i18n/`。

**验证情况**：node 容器内 27 项逻辑冒烟测试全部通过（trim、空值拒绝、大小写判重覆盖、改名/合并编辑、删除、过滤、BOM 字节 `EF BB BF`、表头 `src,dst`、含逗号字段引号转义、导出→清空→重新导入回环）；浏览器端实测了新增（含空译文校验提示）、编辑、删除（确认框文案正确）、关键词过滤（命中/无结果）、重复覆盖、导出无报错。实测中发现并修复了一个真实 bug：脚本中误用模板作用域的 `t`（`defineProps` 不会向 `<script setup>` JS 注入变量），已改为 `props.t(...)`。

---

## 修改文件清单

1. `frontend/src/composables/useGlossary.js` — 新增条目增删改、关键词过滤、CSV 导出（BOM + 固定表头）、统一 trim/校验/小写判重覆盖逻辑，导入复用该逻辑
2. `frontend/src/components/modals/GlossaryModal.vue` — 弹窗改造：过滤框、新增/编辑表单、行内编辑/删除、校验与操作反馈、条目计数
3. `frontend/src/components/ui/Heroicon.vue` — 补充注册 `PencilSquareIcon`、`MagnifyingGlassIcon`（来自已有依赖 @heroicons/vue）
4. `frontend/src/App.vue` — provide 新增的 6 个状态/方法（glossaryKeyword、filteredGlossaryEntries、upsert/update/delete/export）
5. `frontend/public/i18n/zh.json` — 新增 22 个中文文案键
6. `frontend/public/i18n/en.json` — 新增 22 个英文文案键
7. `frontend/public/i18n/vi.json` — 新增 22 个越南语文案键
8. `docutranslate/static/index.html` — 构建产物（引用新 hash 资源）
9. `docutranslate/static/i18n/zh.json`、`docutranslate/static/i18n/en.json`、`docutranslate/static/i18n/vi.json` — 构建同步的三语文案
10. `docutranslate/static/assets/index-hH564Pgk.js`、`docutranslate/static/assets/index-legacy-yIW1DUIL.js`、`docutranslate/static/assets/index-DpmdMdkN.css` — 新构建产物（`polyfills-legacy-Cw9ri4tN.js` 内容未变）
11. 删除过期产物：`docutranslate/static/assets/index-CJA_TY-Q.css`、`docutranslate/static/assets/index-GHde85Ej.js`、`docutranslate/static/assets/index-legacy-MrCC5Av-.js`

---

## 本地验证步骤

1. 启动服务：在仓库根目录运行 `pip install -e .`（或使用已有环境）后执行 `docutranslate web`（或 `python -m docutranslate`），浏览器打开终端提示的地址（无需配置 AI Key，术语表功能不依赖翻译链路）。
2. 在左侧设置面板展开「术语表」折叠项，点击「查看术语表」打开弹窗；点击「新增条目」，分别新增至少 2 条术语（如 `Machine Learning/机器学习`、`Neural Network/神经网络`），确认输入首尾空格会被 trim、底部计数与「查看术语表 (N)」同步更新。
3. 点击某一行的「编辑」修改其译文并保存；再点另一行「删除」，在确认框中点确定，确认条目被移除并出现删除提示。
4. 在顶部过滤框输入源术语关键词（如 `neural`），确认仅匹配行显示、计数仍为总数；输入不存在的关键词确认出现「没有匹配的术语条目」，清空后恢复全部。
5. 校验与判重：新增时译文留空点保存，确认出现「译文不能为空」且条目不增加；再新增一条仅大小写不同的源术语（如已有 `Machine Learning` 再录 `machine learning`），确认提示已覆盖旧译文、总数不变且旧键被替换。
6. 点击「导出 CSV」下载 `glossary.csv`，用文本编辑器打开确认首行为 `src,dst`、文件首字节为 BOM（`EF BB BF`，可用十六进制查看器确认）；随后在设置页用文件选择框重新导入该 CSV，重新打开弹窗确认术语完整恢复。

---

