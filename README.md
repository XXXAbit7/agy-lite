<div align="center">
  <img src="./assets/logo.svg" alt="Agy Lite Logo" width="76" height="76" />
  <h1>Agy Lite 看板 / Agy Lite Dashboard</h1>
  <p>
    <strong>面向 Antigravity 2.0 的轻量级实时监控、纯本地汉化与对话状态高亮侧栏插件</strong><br />
    <em>A lightweight telemetry, pure-local localization &amp; sidebar highlight plugin for Antigravity 2.0</em>
  </p>
  <p>
    <img src="https://img.shields.io/badge/version-v0.2.3-38BDF8?style=flat-square" alt="Version v0.2.3" />
    <img src="https://img.shields.io/badge/host-Antigravity%202.0-0F172A?style=flat-square" alt="Antigravity 2.0" />
    <img src="https://img.shields.io/badge/node-%3E%3D22.5-34D399?style=flat-square" alt="Node.js >= 22.5" />
    <img src="https://img.shields.io/badge/npm%20deps-0-22C55E?style=flat-square" alt="Zero npm Dependencies" />
    <img src="https://img.shields.io/badge/network-100%25%20Local-6366F1?style=flat-square" alt="100% Local" />
    <img src="https://img.shields.io/badge/license-MIT-F59E0B?style=flat-square" alt="MIT License" />
  </p>
  <p>
    <a href="#-一句话让-antigravity-自动检查并安装">一句话自动安装</a> ·
    <a href="#核心亮点--highlights">核心亮点</a> ·
    <a href="#整体界面预览--overall-preview">界面预览</a> ·
    <a href="#中文详细指南">中文指南</a> ·
    <a href="#english-detailed-guide">English Guide</a> ·
    <a href="#4-环境要求安装升级与卸载windows">安装与升级</a> ·
    <a href="#5-架构安全与隐私保障">隐私保障</a> ·
    <a href="#changelog--版本更新">Changelog</a>
  </p>
</div>

---

## ⚡ 一句话让 Antigravity 自动检查并安装

直接点击右上角复制，发给 Antigravity 即可自动完成环境检查与安装：

```text
请帮我检查环境并安装 GitHub 插件 https://github.com/XXXAbit7/agy-lite （适用于 Windows + Antigravity 2.0）。
注意：不要直接用内置插件命令跳过安装脚本，否则会漏掉本地调试端口配置，导致无法汉化和读取全模型额度。请严格按以下顺序操作：

1. 环境预检：
   - 确认当前系统为 Windows；若不是 Windows，立即停止并告知我此插件目前仅支持 Windows。
   - 执行 `node -v` 检查 Node.js 版本（必须 >= 22.5.0，插件依赖内置 node:sqlite，零第三方依赖）。若未安装或版本低于 22.5.0，先暂停安装，用大白话告诉我原因，并询问我是否同意由你执行 `winget install --id OpenJS.NodeJS.LTS -e`（或升级）后再继续。
2. 获取源码：
   - 在临时目录 `$env:TEMP\agy-lite-install` 中获取仓库（若该目录已存在请先清理）。
   - 优先用 `git clone --depth 1 https://github.com/XXXAbit7/agy-lite.git`；如果本机未安装 Git，自动改用 PowerShell 的 `Invoke-WebRequest` 下载 `https://github.com/XXXAbit7/agy-lite/archive/refs/heads/main.zip` 并解压使用。
3. 说明并执行安装：
   - 执行安装脚本前，先用一句话向我说明它只做两件事：将插件安装到 `~/.gemini/config/plugins/agy-lite`，并为 Antigravity 快捷方式添加本机调试参数 `--remote-debugging-port=0`（原快捷方式会自动备份，100% 本地无联网，随时可一键还原）。
   - 随后在源码目录中以无交互方式运行：
     `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1`
4. 核验与清理：
   - 检查 `~/.gemini/config/plugins/agy-lite/plugin.json` 和快捷方式备份 `~/.gemini/antigravity/plugin_data/agy-lite/shortcut-backup.json` 是否生成；如有报错，直接分析原因并帮我处理。
   - 安装成功后，删除临时目录 `$env:TEMP\agy-lite-install`。
5. 完成后明确提醒我：
   - 必须**彻底退出 Antigravity（包括右下角托盘和后台进程）**，再从桌面或开始菜单快捷方式重新打开；
   - 打开右侧 Agy Lite 看板，确认左上角状态圆点变为绿色即安装成功（若日后想卸载，让我直接找你运行插件目录下的 `scripts\uninstall.ps1` 即可完整还原）。
```

---

## 核心亮点 / Highlights

- **零侵入、零依赖**：基于 Antigravity 官方 Sidecar 规范与本地只读 CDP 桥接，**不修改 `app.asar`、不解包 `/main.js`**；全原生 Node.js（内置 `node:sqlite` 与自研 loopback WebSocket 客户端），**0 第三方 npm 依赖**，无需 `npm install`。
- **纯本地字典无损汉化**：内置 **582 条精确 UI 词条 + 82 条动态正则规则**，**零外部网络请求**；自动跳过聊天正文、代码块、输入框与文件路径，一键开关即时无损还原英文原文。
- **左侧进行中对话流光高亮**：在左侧对话列表中，当前静态会话以**蓝色光效**标示，运行中会话以 **Google 四色向右流动渐变与呼吸光晕**标示（支持多会话并行与子智能体父会话识别，自动忽略已终止会话）。
- **三大核心实时监控看板**：
  1. **⚡ 动态任务进度**：合并解析 `update_steps`、`task.md` 与工具阶段，Google 四色流光 24 格进度条 + 任务卡住超时红色告警。
  2. **💰 会话遥测与金额**：上下文窗口占用与 `/compact` 预警、Prompt Cache 单步/累计命中率与热缓存冷却倒计时、掉缓存告警、吐字速率（`tok/s`）、单步/本会话/今日/近 7 日费用估算（支持 `¥` / `$` 秒切）。
  3. **🤖 全部模型额度**：默认每 30 秒自动刷新全部模型池的 **5 小时额度**与**周额度**，精确显示重置倒计时与低额度标红预警。
- **深浅主题自适应 & 全局常驻**：无缝同步 Antigravity 2.0 宿主的深色/浅色配色变量，并在默认首页补回「看板侧栏」快捷入口。

---

## 整体界面预览 / Overall Preview

自动同步 Antigravity 2.0 宿主的深色与浅色主题（Automatically adapts to Antigravity 2.0 Dark & Light themes）：

<table>
  <tr>
    <th align="center">深色主题 / Dark Theme</th>
    <th align="center">浅色主题 / Light Theme</th>
  </tr>
  <tr>
    <td align="center"><img src="./docs/screenshots/overview-dark.png" alt="Agy Lite v0.2.3 Dark Theme Overview" width="360" /></td>
    <td align="center"><img src="./docs/screenshots/overview-light.png" alt="Agy Lite v0.2.3 Light Theme Overview" width="360" /></td>
  </tr>
</table>

---

# 中文详细指南

## 1. 顶栏控制区与设置抽屉

<p align="center">
  <img src="./docs/screenshots/settings.png" alt="Agy Lite v0.2.3 顶栏控制区与设置抽屉" width="430" />
</p>

### 顶栏图标与按钮说明

| 元素 / 图标 | 名称 | 状态与作用说明 |
| :--- | :--- | :--- |
| 🟢 / 🟠 圆点 | **CDP 连接状态灯** | **绿色带光晕**：已连接本地调试端口，纯本地界面汉化、左侧对话高亮与全模型额度实时生效。<br>**橙色**：尚未连接调试端口（此时本地任务进度与会话遥测仍正常工作；悬停可查看诊断原因）。 |
| `Agy Lite v0.2.3` | **插件标识与版本** | 显示插件名称与当前加载的版本号。 |
| `界面:中` / `界面:原` | **全界面字典汉化开关** | 点击一键开启/关闭纯本地内置字典界面汉化（高亮为开启）。零外部请求，自动避开聊天正文、代码块、输入框与文件路径，关闭后无损还原英文原文。 |
| `¥` / `$` | **币种切换按钮** | 一键在人民币（`CNY`）与美元（`USD`）之间切换所有金额卡片的显示币种。 |
| `刷新` | **立即刷新额度** | 手动触发一次全模型 5 小时与周额度拉取，并重置自动刷新倒计时。 |
| `设置` | **设置抽屉开关** | 展开或收起「监控与阈值设置」面板（展开时按钮呈蓝色激活态）。 |

### 设置抽屉参数详解

点击顶栏 `设置` 按钮即可展开配置抽屉，右上角同步显示 `CDP 已连接` / `CDP 未连接` 状态。所有参数均以原子写入方式持久化至 `~/.gemini/antigravity/plugin_data/agy-lite/settings.json`：

| 设置项 | 默认值 | 可调范围 | 作用说明 |
| :--- | :---: | :---: | :--- |
| **额度自动刷新间隔（秒）** | `30` | `15 – 300` | 定时轮询全模型 5 小时与周额度的刷新周期。 |
| **上下文预警阈值（%）** | `75` | `30 – 98` | 会话上下文占用达到或超过该比例时，卡片高亮黄色边框并弹出建议执行 `/compact` 的提醒横幅。 |
| **低额度高亮阈值（%）** | `15` | `1 – 80` | 任意模型池的 5 小时或周额度低于等于该值时，标红卡片外框并点亮 `偏低` 与 `低额度提醒` 徽章。 |
| **任务卡住超时提醒（分）** | `5` | `1 – 60` | 任务处于运行态但超过该分钟数无新进展时，进度条切为红色并弹出停滞告警，提示检查审批或超时。 |
| **缓存冷却基线（分）** | `5` | `1 – 60` | Prompt Cache 热度冷却倒计时总时长基准（用于估算热缓存剩余有效窗口）。 |
| **美元兑人民币汇率** | `7.25` | `1 – 20` | 币种切换为 `¥` 时，将官方美元单价估算结果换算为人民币的汇率。 |
| **全局常驻侧栏（含默认首页）** | `开启` | 开关 | 启用后在默认首页标题栏补回「看板侧栏」入口，并在切换对话时自动保持侧栏展开（手动关闭后会尊重用户操作）。 |
| **左侧进行中对话高亮** | `开启` | 开关 | 在左侧对话列表区分当前静态对话（蓝色高亮）与运行中对话（Google 四色流光渐变与呼吸光晕）。 |

---

## 2. 三大核心功能模块详解

### 模块一：⚡ 动态任务进度

<p align="center">
  <img src="./docs/screenshots/module-progress.png" alt="动态任务进度模块" width="430" />
</p>

实时合并解析对话记录中的 `update_steps`、`task.md` 以及最近活跃工具调用：

- **阶段状态徽章**：根据 Agent 当前动作自动切换：
  - `空闲待命`（灰）：当前会话无活跃运行任务
  - `思考推演`（蓝）：正在规划方案或深度推理
  - `检索查阅`（蓝）：正在执行读文件、搜索等只读查询
  - `工具执行`（蓝）：正在运行命令、编辑代码或调用工具
  - `生成回复`（蓝）：正在输出最终回复
  - **停滞告警**（红）：运行超时无进展时整张卡片标红，并提示已停滞时长
- **当前焦点栏**：单行展示最近一次 `update_focus` 摘要或活跃工具任务说明（悬停可查看完整内容）。
- **24 格分段进度条**：
  - 任务执行中：**Google 四色向右流动波浪动画**（蓝 `#4285F4` → 红 `#EA4335` → 黄 `#FBBC05` → 绿 `#34A853`）；
  - 静态 / 完成态：Google 四色静态渐变条；
  - 停滞告警态：**纯红色警示条**。
- **步骤清单状态图标**：`✓` 已完成（绿 + 删除线）、`◉` 进行中（蓝）、`○` 待执行（浅灰）、`✕` 失败（红）。

---

### 模块二：💰 会话遥测与金额

<p align="center">
  <img src="./docs/screenshots/module-session.png" alt="会话遥测与金额模块" width="430" />
</p>

直接只读解析本地会话 `transcript.jsonl` 与 SQLite 摘要，实时监控上下文、缓存、速度与成本：

- **右上角模型徽章**：自动识别当前查看会话所使用的模型名称（如 `Gemini 4 Neon`）。
- **会话切换下拉框**：列出近期本地会话并支持随时切换；标题前带 `●` 圆点表示该会话正在运行中。
- **上下文窗口进度条**：显示 `当前 Token / 模型上限 (占比%)`，采用**左绿 → 黄 → 红**渐变条；达到「上下文预警阈值」后自动亮起黄框并提示执行 `/compact`。
- **缓存命中（单步 / 累计）与缓存热度冷却倒计时**：
  - 同时统计最近一步与整段会话的 Prompt Cache 命中率；
  - 冷却条采用**左红 → 黄 → 右绿**倒计时，实时区分 `热缓存`、`即将冷却`（≤60s）、`即将失效`（≤20s）与 `已冷却`；
  - 若热缓存窗口内相邻步骤命中率断崖式下跌，自动弹出红色**掉缓存告警**横幅（显示跌幅与间隔秒数）。
- **四项核心 KPI 卡片**：
  1. **生成速度**：近 8 步滚动平均吐字速率（`tok/s`）与最近一步速率。
  2. **步骤耗时 / TTFT**：最近一步响应耗时，下方统计本会话「用户轮次 / 规划步数」。
  3. **本会话金额**：内置 Gemini（4 / 3.x / 2.5）、Claude（Opus / Sonnet / Haiku / Fable）与 GPT（5 / 4.1 / 4o / o3 / o4-mini）标准公开 API 单价，分别核算未缓存输入、缓存读取与输出费用；跨多日会话自动区分「本会话累计（含今日）」与「单步」费用。
  4. **今日全部 / 近 7 日**：汇总本地全部会话今日与近 7 日估算总费用。

---

### 模块三：🤖 全部模型额度

<p align="center">
  <img src="./docs/screenshots/module-quotas.png" alt="全部模型额度模块" width="430" />
</p>

通过本地只读桥接实时同步全部模型池的配额状态（默认每 30 秒自动刷新）：

- **标题栏告警与倒计时**：任意模型池触发低额度阈值时，标题旁自动点亮红色 `低额度提醒` 徽章并标红整张卡片外框；右上角显示下次自动刷新的秒级倒计时。
- **模型池分组卡片**：按共享配额池（如 `Gemini Models`、`Claude and GPT Models`）展示池内包含的具体模型名称。
- **双窗口进度条与重置倒计时**：
  - 同屏展示 **5 小时额度**与**周额度**的剩余百分比；
  - 24 格光谱进度条采用**左红 → 橙 → 黄 → 右绿**渐变，剩余越充足越偏绿、越低越偏红；
  - 右侧自动换算人类可读重置时间（如 `3小时 24分后重置`、`4天 5小时后重置`、`已满额`）。
- **低额度高亮**：低于等于设定阈值（默认 `15%`）的模型池卡片自动高亮红框并附加 `偏低` 标签。

---

## 3. 宿主界面增强：左侧对话高亮 & 纯本地汉化

<p align="center">
  <img src="./docs/screenshots/sidebar-highlight.png" alt="左侧对话列表状态高亮效果" width="530" />
</p>

- **左侧对话列表三态高亮**（可在设置中一键开关）：
  - **当前打开 + 运行中**：饱和度更高的 **Google 四色向右流动渐变背景 + 流光渐变边框 + 左侧呼吸色条**，与右侧看板的动态任务进度条视觉统一。
  - **后台运行中**：柔和的 **Google 四色流光渐变与微光边框**，同时运行多个对话或子智能体时，一眼定位仍在干活的会话（自动忽略已手动终止的会话）。
  - **当前静态对话**：清爽的**蓝色边框与左侧蓝光指示条**，快速锚定当前焦点。
- **纯本地无损界面汉化**：
  - 全部翻译规则内置在 `lib/dom-i18n.js`（**582 条精确词条 + 82 条正则模板**），支持属性（`placeholder`、`aria-label`、`title`）与动态节点监听。
  - 严格隔离 `[data-testid="user-message-content"]`、`[data-testid="planner-response-text"]`、`pre`、`code`、`textarea`、输入控件与文件路径，绝不污染对话内容与代码。
  - 关闭 `界面:中` 开关后立即从内存快照逐节点无损还原原始英文文本。

---

## 4. 环境要求、安装、升级与卸载（Windows）

### 环境要求

- Windows + **Antigravity 2.0** 桌面端
- **Node.js >= 22.5**（使用内置 `node:sqlite` 与原生模块，零第三方依赖，无需 `npm install`）

### 安装步骤

```powershell
# 1. 克隆仓库
git clone https://github.com/XXXAbit7/agy-lite.git
cd agy-lite

# 2. 安装到 ~/.gemini/config/plugins/agy-lite
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# 3. 完全退出 Antigravity 并从桌面 / 开始菜单快捷方式重新启动
```

> 说明：`install.ps1` 会为桌面、开始菜单与任务栏的 Antigravity 快捷方式自动附加 `--remote-debugging-port=0`（原始参数自动备份至 `~/.gemini/antigravity/plugin_data/agy-lite/shortcut-backup.json`，不会写入任何代理参数）。如不希望修改快捷方式，可追加 `-SkipShortcuts`。

### 升级到最新版本

升级过程会完整保留你的 `settings.json` 与快捷方式备份：

```powershell
cd agy-lite
git pull
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1
# 重启 Antigravity 即可加载新版本
```

### 卸载步骤

一键清理插件目录、运行数据，并自动还原已备份的 Windows 快捷方式：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.gemini\config\plugins\agy-lite\scripts\uninstall.ps1"
```

---

## 5. 架构安全与隐私保障

- **零外部网络请求**：所有汉化词典、计费模型与 UI 资源均纯本地内置；Sidecar 运行配置显式设置 `NODE_USE_ENV_PROXY=0`，不触碰系统代理，零埋点、零遥测上报。
- **不破坏宿主安装包**：绝不修改 `app.asar` 或解包 `/main.js`，Antigravity 宿主自动更新后无需重新打补丁。
- **严格回环隔离**：Sidecar HTTP 服务与 CDP 调试桥接严格限制在 `127.0.0.1` 本机回环地址，不会监听局域网或公网端口。
- **只读数据访问**：会话遥测仅以只读方式解析 `~/.gemini/antigravity/` 下的本地 `transcript.jsonl` 与 SQLite 数据库；唯一写入路径为插件私有配置目录 `~/.gemini/antigravity/plugin_data/agy-lite/`。

---

## 6. 常见问题（FAQ）

<details>
<summary><strong>Q1：顶栏圆点是橙色（CDP 未连接），看不到全模型额度与界面汉化？</strong></summary>

1. 请确认已**完全退出** Antigravity（包括系统托盘后台进程），然后通过**桌面或开始菜单快捷方式**重新启动。
2. 如果安装时使用了 `-SkipShortcuts`，或者你是从其他自定义快捷方式启动的，请重新运行不带 `-SkipShortcuts` 的 `install.ps1`，或手动给快捷方式目标参数加上 `--remote-debugging-port=0`。
3. 即使未连接 CDP，**动态任务进度**与**会话遥测与金额**模块依然可完全离线正常工作。
</details>

<details>
<summary><strong>Q2：开启「界面:中」后，会误翻译 AI 回复内容、代码块或文件路径吗？</strong></summary>

不会。`lib/dom-i18n.js` 仅匹配内置 UI 字典，并在 DOM 遍历阶段显式跳过用户消息、AI 回复区、代码块（`pre`/`code`）、可编辑区域及文件路径/URL；点击顶栏 `界面:中` 关闭后立即无损还原英文原文。
</details>

<details>
<summary><strong>Q3：费用金额是如何计算的？和官方账单完全一致吗？</strong></summary>

金额卡片按内置的主流模型标准公开 API 单价（分别计算未缓存输入、缓存命中读取与输出 Token）并结合你设定的汇率（默认 `7.25`）进行估算，便于直观对比单步成本与缓存节省效果，不代表最终结算账单。
</details>

<details>
<summary><strong>Q4：为什么之前版本有的「思考:双语」按钮不见了？</strong></summary>

从 `v0.2.3` 起移除了依赖外部在线翻译接口的思考过程双语翻译功能（已删除 `lib/translator.mjs`），以实现**100% 纯本地运行、零外网请求、更低延迟与零隐私外泄风险**，并自动清理历史残留配置键与 DOM 节点。
</details>

---

# English Detailed Guide

## 1. Top Control Bar & Settings Drawer

<p align="center">
  <img src="./docs/screenshots/settings.png" alt="Agy Lite v0.2.3 Topbar Controls and Settings Drawer" width="430" />
</p>

### Topbar Icons & Controls

| Icon / Control | Name | Function & States |
| :--- | :--- | :--- |
| 🟢 / 🟠 Dot | **CDP Connection Indicator** | **Green (glowing)**: Connected to Antigravity's local loopback debug port; local UI dictionary, sidebar highlight, and all-model quota polling are active.<br>**Amber**: Not connected (local task progress and session telemetry still work; hover for diagnostic details). |
| `Agy Lite v0.2.3` | **Brand & Version** | Displays the plugin name and active version. |
| `界面:中` / `界面:原` | **Pure-Local UI Localization** | One-click toggle for non-destructive built-in dictionary Chinese localization (zero external network calls; highlighted when active). Automatically skips chat text, code blocks, inputs, and file paths. |
| `¥` / `$` | **Currency Toggle** | Instantly switches all cost displays between `CNY (¥)` and `USD ($)`. |
| `刷新` | **Refresh Quotas** | Triggers an immediate refresh of all-model 5-hour & weekly quotas and resets the countdown timer. |
| `设置` | **Settings Drawer Toggle** | Expands or collapses the "Monitoring & Threshold Settings" drawer. |

### Settings Drawer Parameters

All settings are atomically persisted to `~/.gemini/antigravity/plugin_data/agy-lite/settings.json`:

| Setting | Default | Range | Description |
| :--- | :---: | :---: | :--- |
| **Quota Auto-Refresh Interval (s)** | `30` | `15 – 300` | Polling interval for all-model 5-hour and weekly quotas. |
| **Context Warning Threshold (%)** | `75` | `30 – 98` | Highlights the session card in amber and recommends `/compact` when context usage reaches this percentage. |
| **Low-Quota Highlight Threshold (%)** | `15` | `1 – 80` | Highlights model pool cards in red with `偏低` / `低额度提醒` badges when 5h or weekly remaining quota drops at or below this value. |
| **Stuck-Task Alert Timeout (min)** | `5` | `1 – 60` | Turns the progress bar red and shows a stuck-task banner if a running conversation produces no progress past this threshold. |
| **Cache Cooldown Baseline (min)** | `5` | `1 – 60` | TTL window used for the prompt-cache warmth cooldown bar. |
| **USD to CNY Exchange Rate** | `7.25` | `1 – 20` | Conversion rate applied when displaying estimated costs in `¥`. |
| **Global Persistent Sidebar** | `On` | Checkbox | Adds a quick-open sidebar button on the home screen and keeps the side pane open across conversation navigation. |
| **Left Sidebar Active/Running Highlight** | `On` | Checkbox | Visually distinguishes the active idle conversation (blue accent) and running conversations (Google 4-color flowing gradient & breathing glow) in the left sidebar. |

---

## 2. Core Modules & Host Enhancements

### Module 1: ⚡ Live Task Progress

<p align="center">
  <img src="./docs/screenshots/module-progress.png" alt="Live Task Progress Module" width="430" />
</p>

- **Phase Badge**: Tracks live agent phases (`空闲待命` Idle, `思考推演` Thinking, `检索查阅` Searching, `工具执行` Tool Execution, `生成回复` Composing) and switches to a red alert state on stuck timeout.
- **Active Focus Slot**: Displays the latest `update_focus` summary or active tool description (hover for full text).
- **24-Segment Progress Bar**: Animated flowing **Google 4-color gradient** (`#4285F4` → `#EA4335` → `#FBBC05` → `#34A853`) while running, static 4-color gradient when idle/complete, and solid red on stuck-task alert.
- **Task Checklist Icons**: `✓` Completed (`done`), `◉` In progress (`in_progress`), `○` Pending (`pending`), `✕` Failed (`failed`).

### Module 2: 💰 Session Telemetry & Cost

<p align="center">
  <img src="./docs/screenshots/module-session.png" alt="Session Telemetry and Cost Module" width="430" />
</p>

- **Model Badge & Session Selector**: Auto-detects the session model (e.g., `Gemini 4 Neon`) and lists recent local conversations (with a leading `●` dot for actively running sessions).
- **Context Window Bar**: Displays `used / limit (%)` with a green-to-red segmented bar and a `/compact` warning banner above your configured threshold.
- **Prompt Cache Hit Rate & Cooldown Bar**: Tracks both last-step and cumulative hit rates with a live cooldown bar (`Hot` → `Cooling` ≤60s → `Expiring` ≤20s → `Cold`), plus a red **Cache Drop Alert** banner if hit rate plunges mid-window.
- **4 KPI Cards**: Rolling 8-step throughput (`tok/s`), latest step latency + turns/steps count, session/last-step cost estimation (Gemini, Claude & GPT standard public API pricing), and aggregated Today / 7-Day estimated spend.

### Module 3: 🤖 All-Model Quotas

<p align="center">
  <img src="./docs/screenshots/module-quotas.png" alt="All-Model Quotas Module" width="430" />
</p>

- **Header Alert & Live Countdown**: Lights up a red `低额度提醒` (Low-Quota Alert) badge when any pool falls below the threshold, alongside a live countdown to the next auto-refresh.
- **Per-Pool Dual-Window Bars**: Displays shared quota pools (e.g., `Gemini Models`, `Claude and GPT Models`) with both **5-hour** and **weekly** remaining percentages, red-to-green 24-segment bars, and human-readable reset timers.

### Host Enhancements: Left Sidebar Highlight & Pure-Local Localization

<p align="center">
  <img src="./docs/screenshots/sidebar-highlight.png" alt="Left Sidebar Active and Running Highlight" width="530" />
</p>

- **Left Sidebar 3-State Visual Highlight**: Clearly separates **Active + Running** (vivid Google 4-color flowing gradient & border), **Background Running** (subtle Google 4-color flow, including subagent parent resolution while ignoring killed conversations), and **Active Idle** (crisp blue accent).
- **100% Local Dictionary Localization**: Powered by **582 exact UI entries + 82 regex patterns** in `lib/dom-i18n.js` with zero external requests and instant lossless rollback.

---

## 3. Requirements, Install, Update & Uninstall (Windows)

### Requirements

- Windows + **Antigravity 2.0** Desktop App
- **Node.js >= 22.5** (uses built-in `node:sqlite`; zero external npm packages required)

### Install

```powershell
# 1. Clone the repository
git clone https://github.com/XXXAbit7/agy-lite.git
cd agy-lite

# 2. Install into ~/.gemini/config/plugins/agy-lite
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# 3. Fully quit Antigravity and relaunch from your Desktop / Start Menu shortcut
```

> Pass `-SkipShortcuts` if you do not want the installer to append `--remote-debugging-port=0` to Windows shortcuts.

### Update

```powershell
cd agy-lite
git pull
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1
```

### Uninstall

Removes plugin files, runtime data, and restores backed-up Windows shortcuts:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.gemini\config\plugins\agy-lite\scripts\uninstall.ps1"
```

---

## Changelog / 版本更新

- **v0.2.3**
  - Upgraded to **100% pure-local UI dictionary** (582 exact entries + 82 regex rules) and removed online thought-translation (`lib/translator.mjs`) for zero external network calls.
  - Unified running visual language across the dashboard and left sidebar with **Google 4-color flowing gradient & wave breathing animations**.
  - Hardened running-conversation detection to ignore killed/terminated sessions and safely strip legacy config keys.
- **v0.2.0**
  - Added **Left Sidebar Active & Running Conversation Highlight** with toggle in settings and subagent parent tracking.
- **v0.1.0**
  - Initial release: zero-dependency Antigravity 2.0 sidecar dashboard (Live Task Progress, Session Telemetry & Cost, All-Model 30s Quotas, local UI localization, global persistent sidebar, Windows install/uninstall scripts).

---

## Project Structure / 目录结构

```text
agy-lite/
├── plugin.json               # Plugin manifest / 插件清单
├── assets/logo.svg           # Plugin icon / 插件图标
├── docs/screenshots/         # 4x HD README screenshots / 高清文档截图
├── sidecars/panel/           # Sidecar entrypoint & sidecar.json / Sidecar 入口与配置
├── lib/
│   ├── cdp-bridge.mjs        # Loopback CDP & zero-dep RFC 6455 WebSocket bridge
│   ├── dom-i18n.js           # Pure-local UI dictionary, sidebar highlight & quota reader
│   ├── progress.mjs          # update_steps / task.md parser & stuck-task detector
│   ├── session-telemetry.mjs # Local transcript.jsonl & node:sqlite telemetry reader
│   ├── pricing.mjs           # Standard API pricing & CNY/USD formatter
│   └── settings.mjs          # Atomic settings persistence & clamping
├── ui/panel.html             # Side-pane dashboard UI / 侧栏看板页面
├── scripts/                  # Windows install & uninstall scripts / 安装与卸载脚本
└── tests/core.test.mjs       # Unit tests / 单元测试
```

## Local Preview & Tests / 本地预览与测试

```powershell
# Run unit tests / 运行单元测试
node --test tests\core.test.mjs

# Start standalone local preview (loopback 127.0.0.1 only) / 启动本地预览
node sidecars\panel\main.mjs --dev 18999
```

## License

[MIT](./LICENSE)
