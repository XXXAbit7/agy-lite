# Agy Lite 看板 / Agy Lite Dashboard

[中文](#中文简介) | [English](#english-overview)

---

## 中文简介

面向 **Antigravity 2.0** 的轻量级右侧监控侧栏插件：零第三方 npm 运行时依赖，不修改 `app.asar`、不解包 `/main.js`。

### 核心功能

1. **右侧辅助栏监控面板**：基于官方 `SidecarApp`（`SIDECAR_UI_ENTRYPOINT_AUX_PANE`）自动同步宿主深浅色主题。
2. **全部模型 5 小时 & 周额度（30s 自动刷新）**：展示各模型池剩余进度条与重置倒计时，低于阈值（默认 `15%`）高亮预警。
3. **动态任务进度**：实时解析 `update_steps`、`task.md` 与活跃工具调用，支持运行状态脉冲指示、进度条及任务停滞（默认 `5m`）告警。
4. **会话遥测与金额估算**：
   - 上下文窗口占用与超阈值预警（默认 `75%` 提示 `/compact`）
   - 单步与累计 Prompt Cache 命中率、5 分钟缓存冷却倒计时与掉缓存告警
   - 生成速度（`tok/s`）与步骤耗时（TTFT）
   - 本会话 / 今日 / 近 7 日参考金额（`¥` / `$` 一键切换）
5. **界面汉化 + 思考过程流式翻译**：纯 DOM `MutationObserver` 无损汉化（避开聊天正文、代码块与输入框），思考块支持双语 / 纯中文流式翻译，并自动保护代码块、文件路径与 URL。

### 环境要求

- Windows + **Antigravity 2.0** 桌面端
- **Node.js >= 22.5**（使用内置 `node:sqlite` 与原生模块，无需 `npm install`）

### 安装与卸载（Windows）

```powershell
# 1. 克隆仓库
git clone https://github.com/XXXAbit7/agy-lite.git
cd agy-lite

# 2. 安装到 ~/.gemini/config/plugins/agy-lite
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# 3. 完全退出 Antigravity 并从桌面 / 开始菜单快捷方式重新启动
```

> 如不希望脚本自动更新快捷方式参数，可追加 `-SkipShortcuts`。

卸载（清理插件目录、运行数据并还原快捷方式备份）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.gemini\config\plugins\agy-lite\scripts\uninstall.ps1"
```

---

## English Overview

A lightweight side-pane telemetry & localization plugin for **Antigravity 2.0** — zero third-party npm runtime dependencies, without patching `app.asar` or unpacking `/main.js`.

### Key Features

1. **Native Side-Pane Dashboard**: Built on the official `SidecarApp` (`SIDECAR_UI_ENTRYPOINT_AUX_PANE`) with automatic light/dark host theme synchronization.
2. **All-Model 5h & Weekly Quotas (30s Auto-Refresh)**: Displays remaining progress bars and reset countdowns across all model pools, with low-quota alerts (default `15%`).
3. **Live Task Progress**: Tracks `update_steps`, `task.md`, and active tool calls with animated status bars and stuck-task alerts (default `5m`).
4. **Session Telemetry & Cost Estimation**:
   - Context window usage with warning threshold (default `75%`, suggesting `/compact`)
   - Per-step & cumulative Prompt Cache hit rate, 5-minute cooldown countdown, and cache-drop alerts
   - Generation throughput (`tok/s`) and step latency / TTFT
   - Session / Today / 7-Day estimated cost with one-click `¥` / `$` switching
5. **UI Localization & Streaming Thought Translation**: Non-destructive `MutationObserver` Chinese UI localization (skipping chat responses, code blocks, and inputs) plus bilingual/replace streaming translation for thinking blocks with code/path/URL protection.

### Requirements

- Windows + **Antigravity 2.0** Desktop App
- **Node.js >= 22.5** (uses built-in `node:sqlite`; no `npm install` needed)

### Install & Uninstall (Windows)

```powershell
# 1. Clone the repository
git clone https://github.com/XXXAbit7/agy-lite.git
cd agy-lite

# 2. Install into ~/.gemini/config/plugins/agy-lite
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# 3. Fully quit Antigravity and relaunch from your Desktop / Start Menu shortcut
```

> Pass `-SkipShortcuts` if you do not want the installer to update Windows shortcuts.

Uninstall (removes plugin files, runtime data, and restores backed-up shortcuts):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.gemini\config\plugins\agy-lite\scripts\uninstall.ps1"
```

---

## Project Structure / 目录结构

```text
agy-lite/
├── plugin.json               # Plugin manifest / 插件清单
├── assets/logo.svg           # Plugin icon / 插件图标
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
