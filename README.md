# Agy Lite 看板 / Agy Lite Dashboard

[中文详细指南](#中文详细指南) | [English Detailed Guide](#english-detailed-guide)

> 面向 **Antigravity 2.0** 的轻量级右侧监控与汉化侧栏插件：零第三方 npm 运行时依赖，不修改 `app.asar`、不解包 `/main.js`。
>
> A lightweight side-pane telemetry & localization plugin for **Antigravity 2.0** — zero third-party npm runtime dependencies, without patching `app.asar` or unpacking `/main.js`.

---

## 整体界面预览 / Overall Preview

自动同步 Antigravity 2.0 宿主的深色与浅色主题（Automatically adapts to Antigravity 2.0 Dark & Light themes）：

<table>
  <tr>
    <th align="center">深色主题 / Dark Theme</th>
    <th align="center">浅色主题 / Light Theme</th>
  </tr>
  <tr>
    <td align="center"><img src="./docs/screenshots/overview-dark.png" alt="Agy Lite Dark Theme Overview" width="360" /></td>
    <td align="center"><img src="./docs/screenshots/overview-light.png" alt="Agy Lite Light Theme Overview" width="360" /></td>
  </tr>
</table>

---

# 中文详细指南

## 1. 顶栏控制区与每个图标 / 按钮的作用

<p align="center">
  <img src="./docs/screenshots/settings.png" alt="顶栏控制区与设置抽屉" width="430" />
</p>

### 顶栏图标与按钮说明

| 元素 / 图标 | 名称 | 状态与作用说明 |
| :--- | :--- | :--- |
| 🟢 / 🟠 圆点 | **CDP 连接状态灯** | **绿色带光晕**：已成功连接 Antigravity 调试端口，界面汉化、思考过程翻译与全模型额度实时生效。<br>**橙色**：尚未连接调试端口（此时仍可正常查看本地任务进度与会话遥测；鼠标悬停可查看未连接原因）。 |
| `Agy Lite v0.1.0` | **插件标识与版本** | 显示插件名称与当前加载的版本号。 |
| `界面:中` / `界面:原` | **全界面汉化开关** | 点击一键开启/关闭 Antigravity 2.0 界面纯 DOM 无损汉化（高亮为开启）。自动避开聊天正文、代码块、输入框与文件路径，关闭后无损还原英文原文。 |
| `思考:双语` / `思考:纯中` / `思考:关` | **思考过程翻译模式** | 三态循环切换：<br>• **思考:双语**：保留英文思考原文并在上方插入中文流式译文框；<br>• **思考:纯中**：隐藏英文原文，仅显示中文译文；<br>• **思考:关**：关闭思考块翻译。<br>翻译时自动保护代码块、文件路径和 URL 不被破坏。 |
| `¥` / `$` | **币种切换按钮** | 一键在人民币（`CNY`）与美元（`USD`）之间切换所有金额卡片的显示币种。 |
| `刷新` | **立即刷新额度** | 手动触发一次全模型 5 小时与周额度拉取，并重置自动刷新倒计时。 |
| `设置` | **设置抽屉开关** | 展开或收起下方的「监控与阈值设置」面板（展开时按钮呈蓝色激活态）。 |

### 设置抽屉各项参数详解

点击顶栏 `设置` 按钮即可展开配置抽屉，右上角同步显示 `CDP 已连接` / `CDP 未连接` 状态。所有配置均原子持久化至 `~/.gemini/antigravity/plugin_data/agy-lite/settings.json`：

| 设置项 | 默认值 | 可调范围 | 作用说明 |
| :--- | :---: | :---: | :--- |
| **额度自动刷新间隔（秒）** | `30` | `15 – 300` | 定时轮询全模型 5 小时与周额度的周期。 |
| **上下文预警阈值（%）** | `75` | `30 – 98` | 会话上下文占用达到或超过该比例时，卡片高亮黄色边框并弹出建议执行 `/compact` 的提醒横幅。 |
| **低额度高亮阈值（%）** | `15` | `1 – 80` | 任意模型池的 5 小时或周额度低于等于该值时，标红卡片边框并显示 `偏低` 与 `低额度提醒` 徽章。 |
| **任务卡住超时提醒（分）** | `5` | `1 – 60` | 任务处于运行态但长时间无新进展超过该分钟数时，进度条变红并弹出停滞告警，提醒检查审批或超时。 |
| **缓存冷却基线（分）** | `5` | `1 – 60` | Prompt Cache 热度冷却倒计时总时长基准（用于估算热缓存剩余有效窗口）。 |
| **美元兑人民币汇率** | `7.25` | `1 – 20` | 币种切换为 `¥` 时，将标准美元单价估算结果换算为人民币的参考汇率。 |
| **全局常驻侧栏（含默认首页）** | `开启` | 开关 | 启用后在默认首页补回侧栏快捷入口，并尽量在切换对话时保持侧栏展开。 |
| **左侧进行中对话高亮** | `开启` | 开关 | 在左侧对话列表中对当前打开的对话（蓝色高亮）、后台运行中的对话（翠绿脉冲高亮）以及当前打开且运行中的对话（蓝绿渐变脉冲高亮）进行视觉区分。 |

---

## 2. 三大核心功能模块详解

### 模块一：⚡ 动态任务进度

<p align="center">
  <img src="./docs/screenshots/module-progress.png" alt="动态任务进度模块" width="430" />
</p>

实时合并解析对话记录中的 `update_steps`、`task.md` 以及最近活跃工具调用：

- **阶段状态徽章**：根据当前执行状态自动切换显示：
  - `空闲待命`（灰）：当前会话无活跃运行任务
  - `思考推演`（蓝）：正在规划或深度推理
  - `检索查阅`（蓝）：正在执行读文件、代码搜索等只读查询
  - `工具执行`（蓝）：正在运行命令、修改代码或调用工具
  - `生成回复`（蓝）：正在输出最终内容
  - **停滞告警**（红）：运行超时未更新时整张卡片标红，并提示已停滞时长
- **当前焦点栏**：单行展示最近一次 `update_focus` 摘要或活跃工具任务说明（悬停可查看完整文本）。
- **24 格分段进度条**：
  - 任务执行中：呈现 **Google 四色向右流动波浪动画**（蓝 → 红 → 黄 → 绿）；
  - 静态/完成态：呈现四色渐变条；
  - 停滞告警态：切换为**纯红色警示条**。
- **步骤清单状态图标**：
  - `✓`（绿色 + 删除线）：已完成（`done`）
  - `◉`（蓝色）：正在进行（`in_progress`）
  - `○`（浅灰）：等待执行（`pending`）
  - `✕`（红色）：执行失败（`failed`）

---

### 模块二：💰 会话遥测与金额

<p align="center">
  <img src="./docs/screenshots/module-session.png" alt="会话遥测与金额模块" width="430" />
</p>

自动读取本地会话 transcript 与 SQLite 摘要，实时监控上下文消耗、缓存效率、速度与费用：

- **右上角模型徽章**：自动识别当前查看会话使用的模型名称（如 `Gemini 4 Neon`）。
- **会话切换下拉框**：列出近期本地会话并支持随时切换查看；标题前带 `●` 圆点表示该会话正在运行中。
- **上下文窗口进度条**：显示 `当前 Token / 模型上限 (占比%)`，采用**左绿 → 黄 → 红**分段渐变条；超过「上下文预警阈值」后自动亮起黄色边框并提示发送 `/compact`。
- **缓存命中（单步 / 累计）与缓存热度冷却倒计时**：
  - 显示最近一步的 Prompt Cache 命中率与整段会话的累计命中率；
  - 冷却条采用**左红 → 黄 → 右绿**倒计时可视化，实时区分 `热缓存`、`即将冷却`（≤60s）、`即将失效`（≤20s）与 `已冷却`；
  - 若相邻步骤在热缓存窗口内出现命中率断崖式下跌，自动弹出红色**掉缓存告警**横幅（显示跌幅与时间间隔）。
- **四项核心 KPI 卡片**：
  1. **生成速度**：展示近 8 步平均吐字速率（`tok/s`）及最近一步速率。
  2. **步骤耗时 / TTFT**：展示最近一步响应耗时，下方显示本会话累计「用户轮次 / 规划步数」。
  3. **本会话金额**：按官方 API 公开单价分别计算未缓存输入、缓存命中读取与输出费用；跨多日会话会自动区分「本会话累计（含今日）」与「最近一步」费用。
  4. **今日全部 / 近 7 日**：汇总本地全部会话在今日与近 7 日内的总估算费用。

---

### 模块三：🤖 全部模型额度

<p align="center">
  <img src="./docs/screenshots/module-quotas.png" alt="全部模型额度模块" width="430" />
</p>

通过只读桥接实时同步全部模型池的配额状态（每 30 秒自动刷新）：

- **标题栏告警与倒计时**：任意模型池触发低额度阈值时，标题旁自动点亮 `低额度提醒` 红色徽章且卡片外框标红；右上角显示下次自动刷新的秒级倒计时。
- **模型池分组卡片**：按模型池（如 `Gemini Models`、`Claude and GPT Models`）列出池内共享额度的具体模型名称。
- **双窗口进度条与重置时间**：
  - 同时展示 **5 小时额度** 与 **周额度** 的剩余百分比；
  - 24 格进度条采用**左红 → 橙 → 黄 → 右绿**光谱渐变，剩余越多越偏绿、越少越偏红；
  - 右侧自动换算精确重置倒计时（如 `3小时 24分后重置`、`4天 5小时后重置`、`已满额`）。
- **低额度高亮**：低于等于阈值（默认 `15%`）的模型池卡片自动高亮红框并打上 `偏低` 红色标签。

---

## 3. 环境要求与安装卸载（Windows）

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

> 说明：`install.ps1` 会为 Antigravity 快捷方式附加 `--remote-debugging-port=0` 以便启用界面汉化与全模型额度读取（原参数会自动备份）。如不需要修改快捷方式，可传入 `-SkipShortcuts`。

### 卸载步骤

一键清理插件目录、运行数据并还原快捷方式备份：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.gemini\config\plugins\agy-lite\scripts\uninstall.ps1"
```

---

# English Detailed Guide

## 1. Top Control Bar & Icons Reference

<p align="center">
  <img src="./docs/screenshots/settings.png" alt="Topbar Controls and Settings Drawer" width="430" />
</p>

### Topbar Icons & Buttons

| Icon / Control | Name | Function & States |
| :--- | :--- | :--- |
| 🟢 / 🟠 Dot | **CDP Connection Indicator** | **Green (glowing)**: Connected to Antigravity's local debug port; UI localization, thought translation, and all-model quota polling are active.<br>**Amber**: Not connected (local task progress and session telemetry still work; hover for details). |
| `Agy Lite v0.1.0` | **Brand & Version** | Displays the plugin name and installed version. |
| `界面:中` / `界面:原` | **UI Localization Toggle** | One-click toggle for non-destructive DOM Chinese UI localization (highlighted when enabled). Automatically skips chat responses, code blocks, inputs, and file paths. |
| `思考:双语` / `思考:纯中` / `思考:关` | **Thought Translation Mode** | Cycles through 3 modes:<br>• **Bilingual (`双语`)**: Prepends streaming Chinese translation above the original thought;<br>• **Chinese Only (`纯中`)**: Hides original text and shows translated text only;<br>• **Off (`关`)**: Disables thought translation.<br>Automatically masks code blocks, file paths, and URLs before translating. |
| `¥` / `$` | **Currency Toggle** | Switches all cost metrics between `CNY (¥)` and `USD ($)` instantly. |
| `刷新` | **Refresh Quotas** | Triggers an immediate all-model 5h & weekly quota refresh and resets the countdown timer. |
| `设置` | **Settings Drawer Toggle** | Expands or collapses the "Monitoring & Threshold Settings" drawer. |

### Settings Drawer Parameters

All settings are atomically persisted to `~/.gemini/antigravity/plugin_data/agy-lite/settings.json`:

| Setting | Default | Range | Description |
| :--- | :---: | :---: | :--- |
| **Quota Auto-Refresh Interval (s)** | `30` | `15 – 300` | Polling interval for all-model 5-hour and weekly quotas. |
| **Context Warning Threshold (%)** | `75` | `30 – 98` | Highlights the session card in amber and recommends `/compact` when context usage reaches this percentage. |
| **Low-Quota Highlight Threshold (%)** | `15` | `1 – 80` | Highlights model pool cards in red with `偏低` / `低额度提醒` badges when 5h or weekly remaining quota falls at or below this value. |
| **Stuck-Task Alert Timeout (min)** | `5` | `1 – 60` | Turns the progress bar red and shows a stuck-task banner if a running conversation produces no progress beyond this threshold. |
| **Cache Cooldown Baseline (min)** | `5` | `1 – 60` | TTL window used for the prompt-cache warmth cooldown bar. |
| **USD to CNY Exchange Rate** | `7.25` | `1 – 20` | Conversion rate applied when displaying estimated costs in `¥`. |
| **Global Persistent Sidebar** | `On` | Checkbox | Adds a quick-open sidebar button on the default home screen and helps keep the side pane open across routes. |
| **Left Sidebar Active/Running Highlight** | `On` | Checkbox | Highlights the active conversation (blue accent), background running conversations (pulsing emerald), and active-and-running conversations (pulsing blue-emerald gradient) in the left sidebar. |

---

## 2. Core Modules Breakdown

### Module 1: ⚡ Live Task Progress

<p align="center">
  <img src="./docs/screenshots/module-progress.png" alt="Live Task Progress Module" width="430" />
</p>

Combines `update_steps`, `task.md`, and recent tool calls from the active conversation:

- **Phase Badge**: Automatically reflects the agent's current phase (`空闲待命` Idle, `思考推演` Thinking, `检索查阅` Searching, `工具执行` Tool Execution, `生成回复` Composing) and switches to a red alert state on stuck timeout.
- **Active Focus Slot**: Displays the latest `update_focus` message or active tool summary (hover for full text).
- **24-Segment Progress Bar**: Animated flowing 4-color Google gradient while running, static gradient when idle, and solid red on stuck-task alert.
- **Task Checklist Icons**:
  - `✓` (Green + strikethrough): Completed (`done`)
  - `◉` (Blue): In progress (`in_progress`)
  - `○` (Muted): Pending (`pending`)
  - `✕` (Red): Failed (`failed`)

---

### Module 2: 💰 Session Telemetry & Cost

<p align="center">
  <img src="./docs/screenshots/module-session.png" alt="Session Telemetry and Cost Module" width="430" />
</p>

- **Model Badge**: Displays the detected model for the selected session (e.g., `Gemini 4 Neon`).
- **Session Selector**: Lists recent local conversations; a leading `●` dot marks actively running sessions.
- **Context Window Bar**: Shows `used / limit (%)` with a green-to-red segmented bar; displays a `/compact` warning banner above the configured threshold.
- **Prompt Cache Hit Rate & Cooldown Bar**: Tracks both last-step and cumulative hit rates alongside a live cooldown bar (`Hot` → `Cooling` ≤60s → `Expiring` ≤20s → `Cold`), plus a red **Cache Drop Alert** banner if hit rate plunges mid-window.
- **4 KPI Cards**:
  1. **Generation Speed**: Rolling 8-step average `tok/s` + latest step throughput.
  2. **Step Latency / TTFT**: Latest step duration + total user turns / planner steps.
  3. **Session Cost**: Estimated from standard public API pricing (uncached input + cache read + output), with multi-day breakdown and last-step cost.
  4. **Today / 7-Day Total**: Aggregated estimated spend across all local conversations for today and the past 7 days.

---

### Module 3: 🤖 All-Model Quotas

<p align="center">
  <img src="./docs/screenshots/module-quotas.png" alt="All-Model Quotas Module" width="430" />
</p>

- **Header Alert & Refresh Countdown**: Shows a red `低额度提醒` (Low-Quota Alert) badge when any pool dips below the threshold, plus a live countdown to the next auto-refresh.
- **Per-Pool Cards**: Groups shared quota pools (e.g., `Gemini Models`, `Claude and GPT Models`) and lists included models.
- **Dual-Window Bars & Reset Timers**: Displays both **5-hour** and **weekly** remaining percentages with red-to-green segmented bars and human-readable reset countdowns.
- **Low-Quota Highlight**: Automatically outlines low-quota pools in red with a `偏低` (Low) badge.

---

## 3. Requirements, Install & Uninstall (Windows)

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

> Pass `-SkipShortcuts` if you do not want the installer to update Windows shortcuts.

### Uninstall

Removes plugin files, runtime data, and restores backed-up shortcuts:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.gemini\config\plugins\agy-lite\scripts\uninstall.ps1"
```

---

## Project Structure / 目录结构

```text
agy-lite/
├── plugin.json               # Plugin manifest / 插件清单
├── assets/logo.svg           # Plugin icon / 插件图标
├── docs/screenshots/         # 2x HD README screenshots / 高清文档截图
├── sidecars/panel/           # Sidecar entrypoint & sidecar.json / Sidecar 入口与配置
├── lib/                      # Telemetry, progress, pricing, translation, settings & CDP bridge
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
