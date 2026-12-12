// Host-side pure-DOM full UI localization, streaming thinking translation,
// global sidebar persistence, and read-only quota reader.
// Injected cleanly via CDP; never modifies /main.js or app.asar.
(() => {
  const HOST_VERSION = '0.4.0';
  if (globalThis.__agyLiteHost?.version === HOST_VERSION && globalThis.__agyLiteHost.active) {
    return;
  }
  try { globalThis.__agyLiteHost?.dispose?.(); } catch {}

  let disposed = false;
  let config = {
    uiTranslate: true,
    thinkingTranslate: true,
    thinkingMode: 'bilingual',
    keepSidebarGlobal: true,
    highlightActiveConversation: true
  };

  // Comprehensive Antigravity 2.0 UI dictionary (case-insensitive fallback included)
  const RAW_DICT = {
    // Top bar & Window controls
    'Application Menu': '应用菜单',
    'Minimize': '最小化',
    'Maximize': '最大化',
    'Maximize Pane': '最大化面板',
    'Restore': '还原',
    'Close': '关闭',
    'Go Back': '后退',
    'Go Forward': '前进',
    'Back': '返回',
    'Forward': '前进',
    'New Tab': '新建标签页',
    'Breadcrumb': '路径导航',
    'Toggle Sidebar': '切换左侧边栏',
    'Toggle Side Panel': '切换右侧面板',
    'Toggle Overview Panel': '切换概览面板',
    'Customize Sidebar': '自定义侧边栏',
    'Sidebar': '侧边栏',
    'Sidecar View': '扩展侧栏视图',

    // Left Sidebar & Conversations
    'New Conversation': '新建对话',
    'New Conversation in Project': '在项目中新建对话',
    'New Chat': '新建对话',
    'Conversations': '对话列表',
    'Conversation Log': '对话日志',
    'Conversation turns': '对话轮次目录',
    'Edits the conversation title': '编辑对话标题',
    'Search': '搜索',
    'Search Conversations': '搜索对话',
    'Search conversations...': '搜索对话...',
    'Projects': '项目',
    'All Projects': '全部项目',
    'Create New Project': '新建项目',
    'New Project': '新建项目',
    'Add Project': '添加项目',
    'Open Project': '打开项目',
    'Project options': '项目选项',
    'Project Settings': '项目设置',
    'Outside of project': '项目外对话',
    'Recent': '最近',
    'Pinned': '已置顶',
    'Archived': '已归档',
    'Archived Conversations': '已归档对话',
    'Show archived': '显示已归档',
    'Hide archived': '隐藏已归档',
    'No conversations yet': '暂无对话',
    'No results found': '未找到匹配结果',
    'Load older messages': '加载更早的消息',
    'Scroll to Bottom': '滚动到底部',
    'You said': '你说',
    'Agent said': '智能体回复',
    'Agent working': '智能体执行中',
    'Working': '执行中',
    'Working...': '执行中...',
    'Ran command': '已运行命令',
    'Running command': '正在运行命令',
    'Read file': '已读取文件',
    'Edited file': '已编辑文件',
    'Wrote file': '已写入文件',
    'Created file': '已创建文件',
    'Deleted file': '已删除文件',
    'Searched web': '已搜索网络',
    'Show output': '展开输出',
    'Hide output': '收起输出',
    'Show details': '展开详情',
    'Hide details': '收起详情',
    'View diff': '查看差异',
    'Scheduled Tasks': '定时任务',
    'Automations': '自动化任务',
    'New Schedule': '新建定时任务',
    'Create Automation': '创建自动化任务',
    'No scheduled tasks': '暂无定时任务',
    'Next run': '下次运行',
    'Last run': '上次运行',
    'Pause': '暂停',
    'Resume': '恢复',
    'Run Now': '立即运行',
    'History': '历史记录',

    // Skills, Customizations & Marketplace
    'Skills & Customizations': '技能与定制',
    'Customizations': '定制中心',
    'Plugins': '插件',
    'Plugin': '插件',
    'Skills': '技能',
    'Skill': '技能',
    'Rules': '规则',
    'Rule': '规则',
    'Agents': '智能体',
    'Subagents': '子智能体',
    'MCP Servers': 'MCP 服务',
    'MCP': 'MCP 服务',
    'Hooks': '钩子',
    'Workflows': '工作流',
    'Marketplace': '插件市场',
    'Browse Marketplace': '浏览插件市场',
    'Extensions': '扩展插件',
    'Installed': '已安装',
    'Available': '可安装',
    'Built-in': '内置',
    'User': '用户级',
    'Global': '全局',
    'Workspace': '工作区',
    'Project': '项目级',
    'Add Skill': '添加技能',
    'Add Rule': '添加规则',
    'Add MCP Server': '添加 MCP 服务',
    'Create Plugin': '创建插件',
    'Manage Plugins': '管理插件',
    'Configure': '配置',
    'Reload': '重新加载',
    'View Source': '查看源码',
    'Open Folder': '打开文件夹',
    'Open in Editor': '在编辑器中打开',
    'Reveal in File Explorer': '在资源管理器中显示',
    'No items found': '暂无项目',

    // Composer & Input
    'Ask anything...': '输入任何问题...',
    'Ask anything, @ to mention, / for actions': '输入问题，@ 引用上下文，/ 触发命令',
    'Message Antigravity...': '向 Antigravity 发送消息...',
    'Type a message...': '输入消息...',
    'Message input': '消息输入框',
    'Add context': '添加上下文',
    'Attach file': '添加附件',
    'Attach files': '添加附件',
    'Upload image': '上传图片',
    'Mention': '引用',
    'Typeahead menu': '快捷补全菜单',
    'Record voice memo': '录制语音备忘',
    'Start Voice mode': '开启语音模式',
    'Voice mode': '语音模式',
    'Send': '发送',
    'Stop': '停止',
    'Stop Generating': '停止生成',
    'Cancel': '取消',
    'Cancel (Ctrl+D)': '取消 (Ctrl+D)',
    'Queue message': '加入消息队列',

    // Actions & Context Menus
    'Retry': '重试',
    'Regenerate': '重新生成',
    'Copy': '复制',
    'Copy code': '复制代码',
    'Copy Link': '复制链接',
    'Copy Message': '复制消息',
    'Copy Path': '复制路径',
    'Copied': '已复制',
    'Copied!': '已复制！',
    'Edit': '编辑',
    'Edit Message': '编辑消息',
    'Delete': '删除',
    'Delete Conversation': '删除对话',
    'Rename': '重命名',
    'Archive': '归档',
    'Archive conversation': '归档对话',
    'Unarchive': '取消归档',
    'Pin': '置顶',
    'Unpin': '取消置顶',
    'Fork': '分支会话',
    'Fork Conversation': '分支新会话',
    'Fork in Current Folder': '在当前目录分支',
    'Fork in New Git Worktree': '在新的 Git Worktree 分支',
    'Undo to this point': '回退到此步骤',
    'Good response': '赞（回答有帮助）',
    'Bad response': '踩（回答待改进）',
    'Response actions': '回复操作',
    'More actions': '更多操作',
    'More options': '更多选项',
    'Export': '导出',
    'Import': '导入',
    'Save': '保存',
    'Apply': '应用',
    'Reset': '重置',
    'Clear': '清空',
    'Confirm': '确认',
    'Done': '完成',
    'Continue': '继续',
    'Skip': '跳过',
    'Allow': '允许',
    'Allow Once': '允许本次',
    'Allow for session': '本会话允许',
    'Allow Always': '始终允许',
    'Always Allow': '始终允许',
    'Deny': '拒绝',
    'Reject': '拒绝',
    'Proceed': '继续执行',
    'Approve': '批准',
    'Dismiss': '忽略',
    'Refresh': '刷新',
    'Install': '安装',
    'Uninstall': '卸载',
    'Remove': '移除',
    'Enable': '启用',
    'Disable': '停用',
    'Enabled': '已启用',
    'Disabled': '已停用',
    'Update': '更新',
    'Check for updates': '检查更新',
    'Up to date': '已是最新版本',
    'Download': '下载',
    'Learn more': '了解更多',
    'View details': '查看详情',
    'Show more': '展开更多',
    'Show less': '收起',
    'Expand': '展开',
    'Collapse': '折叠',
    'Expand all': '全部展开',
    'Collapse all': '全部折叠',

    // Models, Reasoning Effort & Permissions Presets
    'Model': '模型',
    'Models': '模型',
    'Model Selection': '模型选择',
    'Select Model': '选择模型',
    'Reasoning effort': '推理强度',
    'Effort': '推理强度',
    'Thinking': '思考中',
    'Thought': '思考过程',
    'Thinking process': '思考过程',
    'Default': '默认',
    'Auto': '自动',
    'Fast': '快速',
    'Balanced': '均衡',
    'Best': '最佳',
    'Recommended': '推荐',
    'Turbo': '极速自动',
    'Review': '审查模式',
    'Strict': '严格模式',
    'Always Proceed': '始终自动执行',
    'Request Review': '执行前请求审查',
    'Proceed in Sandbox': '仅沙盒内自动执行',
    'Ask before running': '运行前询问',

    // Right Auxiliary / Side Panel
    'Overview': '概览',
    'Artifacts': '产物',
    'Files': '文件',
    'Files Changed': '文件变更',
    'Changed Files': '已更改文件',
    'Terminals': '终端',
    'Terminal': '终端',
    'Background Tasks': '后台任务',
    'Browser': '浏览器',
    'Swarm': '多智能体协作',
    'Diff': '差异对比',
    'Changes': '变更',
    'Tasks': '任务',
    'Steps': '步骤',
    'Plan': '计划',
    'Planning': '规划中',
    'No changes': '暂无变更',
    'No running tasks': '暂无运行中任务',
    'No artifacts yet': '暂无产物',
    'No terminals': '暂无终端',
    'Running': '运行中',
    'Completed': '已完成',
    'Failed': '已失败',
    'Pending': '等待中',
    'Skipped': '已跳过',
    'Canceled': '已取消',
    'Waiting for approval': '等待审批',
    'Waiting for input': '等待输入',
    'Idle': '空闲',

    // Settings Pages & Controls
    'Settings': '设置',
    'General': '常规',
    'Appearance': '外观',
    'Permissions': '权限',
    'Agent Permissions': '智能体权限',
    'Sandbox': '沙盒',
    'Account': '账号',
    'Profile': '个人资料',
    'Plan & Billing': '套餐与账单',
    'Billing': '账单',
    'Subscription': '订阅方案',
    'Manage Subscription': '管理订阅',
    'Usage': '用量',
    'Model Usage': '模型用量',
    'View Usage': '查看用量',
    'Quota': '额度',
    '5-hour limit': '5 小时限额',
    'Weekly limit': '周限额',
    'Shortcuts': '快捷键',
    'Keyboard Shortcuts': '键盘快捷键',
    'Notifications': '通知',
    'Sound': '提示音',
    'Notify on completion': '任务完成时通知',
    'Notify when waiting for approval': '等待审批时通知',
    'Help': '帮助',
    'About': '关于',
    'Feedback': '反馈',
    'Report a bug': '报告问题',
    'Sign out': '退出登录',
    'Sign in': '登录',
    'Log out': '退出登录',
    'Log in': '登录',
    'Theme': '主题',
    'Light': '浅色',
    'Dark': '深色',
    'System': '跟随系统',
    'Font Size': '字体大小',
    'Conversation width': '对话宽度',
    'Compact': '紧凑',
    'Comfortable': '舒适',
    'Wide': '宽屏',
    'Full width': '全宽',
    'Global Settings': '全局设置',
    'App Settings': '应用设置',
    'Tool Execution Policy': '工具执行策略',
    'Auto-Execution Policy': '自动执行策略',
    'Terminal Sandbox': '终端沙盒',
    'Sandbox Mode': '沙盒模式',
    'File Access Policy': '文件访问策略',
    'Non-Workspace File Access': '工作区外文件访问',
    'Internet Access': '网络访问',
    'Internet Access Policy': '网络访问策略',
    'Permission Grants': '权限授权',
    'Command Allowlist': '命令白名单',
    'Command Denylist': '命令黑名单',
    'Browser Allowlist': '浏览器域名白名单',
    'Keep computer awake': '保持电脑唤醒',
    'Run in background': '后台运行',
    'Launch at login': '开机自启动',
    'Auto-check for updates': '自动检查更新',
    'Proxy': '网络代理',
    'System Proxy': '系统代理',
    'Use System Proxy': '使用系统代理',
    'Data & Privacy': '数据与隐私',
    'Telemetry': '遥测数据',
    'Clear Cache': '清理缓存',
    'Reset Settings': '重置设置',
    'Danger Zone': '危险操作区',
    'Advanced': '高级',
    'Experimental': '实验性功能',
    'Labs': '实验室',
    'Language': '语言',
    'Memory': '记忆',
    'Context': '上下文',
    'Context Window': '上下文窗口',
    'Integrations': '第三方集成',
    'Connected Accounts': '已关联账号',
    'Connect': '连接',
    'Disconnect': '断开连接',
    'Reconnect': '重新连接',
    'Connected': '已连接',
    'Not connected': '未连接'
  };

  const EXACT_DICT = new Map(Object.entries(RAW_DICT));
  const LOWER_DICT = new Map(Object.entries(RAW_DICT).map(([k, v]) => [k.toLowerCase(), v]));

  const REGEX_DICT = [
    [/^Thought for (\d+(?:\.\d+)?)s$/i, (_, s) => `已思考 ${s} 秒`],
    [/^Thought for (\d+)m\s*(\d+)s$/i, (_, m, s) => `已思考 ${m} 分 ${s} 秒`],
    [/^Thinking for (\d+(?:\.\d+)?)s$/i, (_, s) => `正在思考 ${s} 秒`],
    [/^Worked for (\d+(?:\.\d+)?)s$/i, (_, s) => `执行耗时 ${s} 秒`],
    [/^Worked for (\d+)m$/i, (_, m) => `执行耗时 ${m} 分钟`],
    [/^Worked for (\d+)m\s*(\d+)s$/i, (_, m, s) => `执行耗时 ${m} 分 ${s} 秒`],
    [/^Worked for (\d+)h\s*(\d+)m$/i, (_, h, m) => `执行耗时 ${h} 小时 ${m} 分`],
    [/^Used (\d+) tools?$/i, (_, n) => `调用了 ${n} 个工具`],
    [/^Exit code (\d+)$/i, (_, n) => `退出码 ${n}`],
    [/^Open the (.+?) plugin$/i, (_, name) => `打开 ${name} 插件`],
    [/^Select model,\s*current:\s*(.+?)\.\s*Applies to \/btw and messages sent after this turn$/i, (_, m) => `选择模型（当前：${m}，适用于 /btw 及本轮之后的消息）`],
    [/^Select model,\s*current:\s*(.+)$/i, (_, m) => `选择模型（当前：${m}）`],
    [/^(\d+)s ago$/i, (_, n) => `${n} 秒前`],
    [/^(\d+)m ago$/i, (_, n) => `${n} 分钟前`],
    [/^(\d+)h ago$/i, (_, n) => `${n} 小时前`],
    [/^(\d+)d ago$/i, (_, n) => `${n} 天前`],
    [/^(\d+)w ago$/i, (_, n) => `${n} 周前`],
    [/^(\d+) secs? ago$/i, (_, n) => `${n} 秒前`],
    [/^(\d+) mins? ago$/i, (_, n) => `${n} 分钟前`],
    [/^(\d+) minutes? ago$/i, (_, n) => `${n} 分钟前`],
    [/^(\d+) hours? ago$/i, (_, n) => `${n} 小时前`],
    [/^(\d+) days? ago$/i, (_, n) => `${n} 天前`],
    [/^Just now$/i, () => '刚刚'],
    [/^Yesterday$/i, () => '昨天'],
    [/^Today$/i, () => '今天'],
    [/^(\d+) files? changed$/i, (_, n) => `${n} 个文件已更改`],
    [/^(\d+) steps?$/i, (_, n) => `${n} 个步骤`],
    [/^(\d+) tasks?$/i, (_, n) => `${n} 项任务`],
    [/^Turn (\d+) of (\d+)$/i, (_, a, b) => `第 ${a} / ${b} 轮`],
    [/^Load older messages,\s*showing (\d+) of (\d+)$/i, (_, a, b) => `加载更早消息（当前显示 ${a} / ${b} 条）`],
    [/^Agent permissions preset:\s*([^,]+),\s*Permissions cannot be changed while the agent is running$/i, (_, p) => `智能体权限预设：${LOWER_DICT.get(p.trim().toLowerCase()) || p.trim()}（运行中无法修改权限）`],
    [/^Agent permissions preset:\s*(.+)$/i, (_, p) => `智能体权限预设：${LOWER_DICT.get(p.trim().toLowerCase()) || p.trim()}`],
    [/^(\d+) conversations?$/i, (_, n) => `${n} 条对话`],
    [/^(\d+) plugins?$/i, (_, n) => `${n} 个插件`],
    [/^(\d+) skills?$/i, (_, n) => `${n} 项技能`],
    [/^(\d+) rules?$/i, (_, n) => `${n} 条规则`],
    [/^(\d+) servers?$/i, (_, n) => `${n} 个服务`],
    [/^Show (\d+) more$/i, (_, n) => `展开其余 ${n} 项`],
    [/^Used (\d+)%$/i, (_, n) => `已用 ${n}%`],
    [/^(\d+)% remaining$/i, (_, n) => `剩余 ${n}%`]
  ];

  // Never translate user chat content, assistant markdown, code, terminals, or conversation titles
  const SKIP_TEXT_SELECTOR = [
    'pre', 'code', 'script', 'style', 'noscript', 'textarea', 'input', 'svg',
    '[contenteditable="true"]',
    '[data-testid="user-message-content"]',
    '[data-testid="planner-response-text"]',
    '[data-testid="model-selector-trigger"]',
    '[data-agylite-skip="true"]',
    'a[href^="/c/"]',
    '.xterm', '.monaco-editor', '.cm-editor'
  ].join(',');

  // For attributes (placeholder/aria-label/title), we DO allow input/textarea placeholder & buttons!
  const SKIP_ATTR_SELECTOR = [
    'pre', 'code', 'script', 'style', 'noscript', 'svg',
    '[data-testid="user-message-content"]',
    '[data-testid="planner-response-text"]',
    '[data-testid="model-selector-trigger"]',
    '[data-agylite-skip="true"]',
    '.xterm', '.monaco-editor', '.cm-editor'
  ].join(',');

  const originalTextNodes = new Map(); // TextNode -> { orig, translated }
  const originalAttrs = new Map(); // Element -> Map(attr, orig)
  const autoUiCache = new Map(); // English UI phrase -> Chinese
  const autoUiInflight = new Map(); // English UI phrase -> Set<TextNode>

  const AUTO_UI_CONTAINER_SELECTOR = [
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[role="menu"]',
    '[role="listbox"]',
    '[role="tooltip"]',
    '[data-radix-popper-content-wrapper]',
    '[data-testid="overview-panel-host"]',
    'nav',
    'header'
  ].join(',');

  const NON_TRANSLATABLE_TOKEN_RE = /^(?:(?:Ctrl|Cmd|Alt|Shift|Meta|Tab|Esc|Enter)(?:\+[A-Za-z0-9]+)*|https?:\/\/\S+|[A-Za-z]:\\.+|\/[\w./-]+|[\w.-]+\.(?:js|mjs|cjs|ts|tsx|jsx|json|md|html|css|py|ps1|sh|png|jpg|svg|db|log)|(?:Gemini|Claude|GPT|Orchestrator|OpenAI|Anthropic|Google|MCP|SSH|WSL|Git|GitHub|Colab|Blender|Antigravity)(?:\s+[\w.+-]+){0,4}|[a-z0-9]+(?:[_-][a-z0-9]+)+)$/i;

  function isAutoUiEligible(el) {
    if (!el || !el.closest) return false;
    if (el.closest('[data-quotable]') || el.closest('a[href^="/c/"]')) return false;
    if (el.closest(AUTO_UI_CONTAINER_SELECTOR)) return true;
    const p = location.pathname || '';
    if (p === '/' || p === '' || p.startsWith('/settings') || p.startsWith('/customizations') || p.startsWith('/automations') || p.startsWith('/schedules') || p.startsWith('/plugins')) {
      return true;
    }
    return false;
  }

  function shouldAutoTranslateUiPhrase(trimmed) {
    if (!trimmed || trimmed.length < 4 || trimmed.length > 360) return false;
    if (/[\u4e00-\u9fff]/.test(trimmed)) return false;
    if (NON_TRANSLATABLE_TOKEN_RE.test(trimmed)) return false;
    // Require at least 2 alphabetic words or a clear sentence
    const words = trimmed.match(/[A-Za-z]{2,}/g) || [];
    if (words.length < 2) return false;
    // Avoid translating all-caps identifiers/acronyms
    if (/^[A-Z0-9 _-]+$/.test(trimmed)) return false;
    return true;
  }

  function applyTextReplacement(node, orig, translated) {
    if (!node || !node.isConnected) return;
    const leading = orig.match(/^\s*/)?.[0] || '';
    const trailing = orig.match(/\s*$/)?.[0] || '';
    const next = `${leading}${translated}${trailing}`;
    originalTextNodes.set(node, { orig, translated: next });
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  function resolveCurrentOriginalText(node) {
    const rec = originalTextNodes.get(node);
    const cur = node.nodeValue;
    if (!rec) return cur;
    // If React reused this TextNode and wrote a brand-new value, adopt the new value as orig
    if (cur !== rec.translated && cur !== rec.orig) {
      originalTextNodes.delete(node);
      return cur;
    }
    return rec.orig;
  }

  function queueAutoUiTranslation(node, orig, trimmed) {
    if (autoUiCache.has(trimmed)) {
      applyTextReplacement(node, orig, autoUiCache.get(trimmed));
      return;
    }
    if (autoUiInflight.has(trimmed)) {
      autoUiInflight.get(trimmed).add({ node, orig });
      return;
    }
    const targets = new Set([{ node, orig }]);
    autoUiInflight.set(trimmed, targets);
    void requestHostTranslation(trimmed).then(res => {
      autoUiInflight.delete(trimmed);
      if (disposed || !config.uiTranslate || !res?.translated || res.skipped) return;
      autoUiCache.set(trimmed, res.translated);
      for (const item of targets) {
        if (item.node.isConnected) {
          applyTextReplacement(item.node, item.orig, res.translated);
        }
      }
    }).catch(() => {
      autoUiInflight.delete(trimmed);
    });
  }

  function lookupTranslation(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed || trimmed.length > 260) return null;
    if (/[\u4e00-\u9fff]/.test(trimmed)) return null;
    if (EXACT_DICT.has(trimmed)) return EXACT_DICT.get(trimmed);
    const lower = trimmed.toLowerCase();
    if (LOWER_DICT.has(lower)) return LOWER_DICT.get(lower);
    for (const [re, fn] of REGEX_DICT) {
      const m = trimmed.match(re);
      if (m) return fn(...m);
    }
    if (autoUiCache.has(trimmed)) return autoUiCache.get(trimmed);
    return null;
  }

  function translateTextNode(node) {
    const el = node.parentElement;
    if (!el || el.closest(SKIP_TEXT_SELECTOR)) return;
    const orig = resolveCurrentOriginalText(node);
    const hit = lookupTranslation(orig);
    if (hit) {
      applyTextReplacement(node, orig, hit);
      return;
    }
    const trimmed = String(orig || '').trim();
    if (isAutoUiEligible(el) && shouldAutoTranslateUiPhrase(trimmed)) {
      queueAutoUiTranslation(node, orig, trimmed);
    }
  }

  function translateElementAttributes(el) {
    if (!el || el.nodeType !== 1 || el.closest(SKIP_ATTR_SELECTOR)) return;
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const val = el.getAttribute?.(attr);
      if (!val) continue;
      let attrMap = originalAttrs.get(el);
      const orig = attrMap?.has(attr) ? attrMap.get(attr) : val;
      const hit = lookupTranslation(orig);
      if (!hit) continue;
      if (!attrMap) {
        attrMap = new Map();
        originalAttrs.set(el, attrMap);
      }
      if (!attrMap.has(attr)) attrMap.set(attr, orig);
      if (val !== hit) el.setAttribute(attr, hit);
    }
  }

  function translateElementTree(root) {
    if (!config.uiTranslate || !root) return;
    if (root.nodeType === 3) {
      translateTextNode(root);
      return;
    }
    if (root.nodeType !== 1) return;

    // 1. Translate attributes on root and ALL descendant elements
    translateElementAttributes(root);
    if (typeof root.querySelectorAll === 'function') {
      for (const el of root.querySelectorAll('[placeholder],[aria-label],[title]')) {
        translateElementAttributes(el);
      }
    }

    // 2. Translate text nodes (while keeping conversation list timestamps translated!)
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      if (!el) continue;
      // Special case: inside a[href^="/c/"], ONLY translate relative timestamps like "12m ago"
      if (el.closest('a[href^="/c/"]')) {
        const raw = resolveCurrentOriginalText(node);
        const trimmed = String(raw || '').trim();
        if (/^(\d+[smhdw] ago|just now|yesterday|today|\d+ (secs?|mins?|minutes?|hours?|days?) ago)$/i.test(trimmed)) {
          const hit = lookupTranslation(trimmed);
          if (hit) {
            applyTextReplacement(node, raw, hit);
          }
        }
        continue;
      }
      translateTextNode(node);
    }
  }

  function restoreAllUiTranslations() {
    for (const [node, rec] of originalTextNodes) {
      try {
        if (node.isConnected && rec?.orig != null && node.nodeValue === rec.translated) {
          node.nodeValue = rec.orig;
        }
      } catch {}
    }
    originalTextNodes.clear();
    for (const [el, attrMap] of originalAttrs) {
      try {
        if (!el.isConnected) continue;
        for (const [attr, orig] of attrMap) {
          if (el.getAttribute(attr) !== orig) el.setAttribute(attr, orig);
        }
      } catch {}
    }
    originalAttrs.clear();
  }

  // ---------------- Thinking Block Streaming Translation ----------------
  let translateReqSeq = 0;
  const pendingTranslates = new Map();
  const blockStates = new WeakMap();

  function requestHostTranslation(text) {
    if (typeof globalThis.__agyLiteTranslateBridge !== 'function') {
      return Promise.reject(new Error('Translate bridge unavailable'));
    }
    const id = `tr_${++translateReqSeq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pendingTranslates.delete(id);
        reject(new Error('Translate bridge timeout'));
      }, 15_000);
      pendingTranslates.set(id, {
        resolve: val => { clearTimeout(timer); resolve(val); },
        reject: err => { clearTimeout(timer); reject(err); }
      });
      globalThis.__agyLiteTranslateBridge(JSON.stringify({ id, text }));
    });
  }

  function resolveTranslateResponse(id, payload) {
    const entry = pendingTranslates.get(id);
    if (!entry) return;
    pendingTranslates.delete(id);
    if (payload?.error) entry.reject(new Error(payload.error));
    else entry.resolve(payload);
  }

  function ensureThinkingStyles() {
    if (document.getElementById('agylite-host-style')) return;
    const style = document.createElement('style');
    style.id = 'agylite-host-style';
    style.textContent = `
      .agylite-thought-box {
        margin: 0 0 8px 0;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid color-mix(in srgb, var(--border, #64748b) 70%, transparent);
        background: color-mix(in srgb, var(--muted, #64748b) 10%, transparent);
        color: var(--foreground, inherit);
        font-size: 12.5px;
        line-height: 1.55;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .agylite-thought-tag {
        display: inline-block;
        font-size: 10.5px;
        font-weight: 600;
        opacity: 0.78;
        margin-bottom: 4px;
      }
      .agylite-thought-orig-hidden {
        display: none !important;
      }
      .agylite-home-aux-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 26px;
        padding: 0 9px;
        border-radius: 7px;
        border: 1px solid color-mix(in srgb, var(--border, #94a3b8) 80%, transparent);
        background: color-mix(in srgb, var(--card, transparent) 85%, transparent);
        color: var(--foreground, inherit);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        -webkit-app-region: no-drag;
      }
      .agylite-home-aux-btn:hover {
        background: color-mix(in srgb, var(--foreground, #fff) 8%, transparent);
      }
      html body a[href^="/c/"].agylite-conv-active,
      html body a[href^="/c/"].agylite-conv-running {
        position: relative !important;
        border-radius: 8px;
        transition: background-color 180ms ease, box-shadow 180ms ease;
      }
      html body a[href^="/c/"].agylite-conv-active::before,
      html body a[href^="/c/"].agylite-conv-running::before {
        content: "";
        position: absolute;
        left: 2px;
        top: 5px;
        bottom: 5px;
        width: 3px;
        border-radius: 999px;
        pointer-events: none;
        z-index: 1;
      }
      html body a[href^="/c/"].agylite-conv-active {
        background-color: color-mix(in srgb, #3b82f6 16%, transparent);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, #3b82f6 42%, transparent);
        font-weight: 600;
      }
      html body a[href^="/c/"].agylite-conv-active::before {
        background: #3b82f6;
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.55);
      }
      html body a[href^="/c/"].agylite-conv-running {
        background-color: color-mix(in srgb, #10b981 15%, transparent);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, #10b981 48%, transparent);
        animation: agyliteRunningBg 2.2s ease-in-out infinite;
      }
      html body a[href^="/c/"].agylite-conv-running::before {
        background: #10b981;
        box-shadow: 0 0 8px rgba(16, 185, 129, 0.65);
        animation: agyliteRunningBar 1.8s ease-in-out infinite;
      }
      html body a[href^="/c/"].agylite-conv-active.agylite-conv-running {
        background-color: color-mix(in srgb, #0ea5e9 18%, transparent);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, #10b981 58%, transparent);
        animation: agyliteActiveRunningBg 2.2s ease-in-out infinite;
      }
      html body a[href^="/c/"].agylite-conv-active.agylite-conv-running::before {
        background: linear-gradient(180deg, #38bdf8 0%, #10b981 100%);
        box-shadow: 0 0 10px rgba(16, 185, 129, 0.72);
        animation: agyliteRunningBar 1.8s ease-in-out infinite;
      }
      @keyframes agyliteRunningBg {
        0%, 100% {
          background-color: color-mix(in srgb, #10b981 12%, transparent);
          box-shadow: inset 0 0 0 1px color-mix(in srgb, #10b981 42%, transparent);
        }
        50% {
          background-color: color-mix(in srgb, #10b981 24%, transparent);
          box-shadow: inset 0 0 0 1px color-mix(in srgb, #10b981 74%, transparent);
        }
      }
      @keyframes agyliteActiveRunningBg {
        0%, 100% {
          background-color: color-mix(in srgb, #3b82f6 18%, transparent);
          box-shadow: inset 0 0 0 1px color-mix(in srgb, #38bdf8 55%, transparent);
        }
        50% {
          background-color: color-mix(in srgb, #10b981 24%, transparent);
          box-shadow: inset 0 0 0 1px color-mix(in srgb, #10b981 76%, transparent);
        }
      }
      @keyframes agyliteRunningBar {
        0%, 100% { opacity: 1; transform: scaleY(1); }
        50% { opacity: 0.5; transform: scaleY(0.84); }
      }
      @media (prefers-reduced-motion: reduce) {
        html body a[href^="/c/"].agylite-conv-running,
        html body a[href^="/c/"].agylite-conv-running::before,
        html body a[href^="/c/"].agylite-conv-active.agylite-conv-running,
        html body a[href^="/c/"].agylite-conv-active.agylite-conv-running::before {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function findThinkingBlocks() {
    const found = new Set();
    const selectors = [
      '[data-testid="thought-content"]',
      '[data-testid="thinking-content"]',
      '[data-testid*="thought-body"]',
      '[data-testid*="thinking-body"]',
      '[data-testid="planner-thought"]'
    ];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (!el.closest('[data-testid="planner-response-text"]') && !el.closest('[data-agylite-skip="true"]')) {
          found.add(el);
        }
      }
    }
    // Also detect expanded thought panels under tool-group-collapsible triggers
    for (const btn of document.querySelectorAll('[data-testid="tool-group-collapsible"], button[aria-expanded="true"]')) {
      const label = (btn.textContent || '').trim();
      if (!/^(Thought|Thinking|已思考|正在思考|思考中|思考过程)/i.test(label)) continue;
      const panel = btn.nextElementSibling || btn.parentElement?.querySelector(':scope > div:not(:first-child)');
      if (panel && panel !== btn && !panel.closest('[data-testid="planner-response-text"]') && !panel.querySelector('[data-testid="planner-response-text"]')) {
        found.add(panel);
      }
    }
    return [...found];
  }

  function extractOriginalThoughtText(block) {
    const clone = block.cloneNode(true);
    for (const box of clone.querySelectorAll('.agylite-thought-box')) box.remove();
    return (clone.innerText || clone.textContent || '').trim();
  }

  function applyThoughtDisplayMode(block, translatedText) {
    ensureThinkingStyles();
    let box = block.querySelector(':scope > .agylite-thought-box');
    if (!box) {
      box = document.createElement('div');
      box.className = 'agylite-thought-box';
      box.setAttribute('data-agylite-skip', 'true');
      block.prepend(box);
    }
    box.textContent = '';
    const tag = document.createElement('div');
    tag.className = 'agylite-thought-tag';
    tag.textContent = config.thinkingMode === 'replace' ? '思考译文' : '思考译文 / 双语';
    const body = document.createElement('div');
    body.textContent = translatedText;
    box.appendChild(tag);
    box.appendChild(body);

    const hideOrig = config.thinkingMode === 'replace';
    for (const child of block.children) {
      if (child === box) continue;
      child.classList.toggle('agylite-thought-orig-hidden', hideOrig);
    }
  }

  function clearAllThoughtTranslations() {
    for (const box of document.querySelectorAll('.agylite-thought-box')) {
      const parent = box.parentElement;
      box.remove();
      if (parent) {
        for (const child of parent.children) {
          child.classList.remove('agylite-thought-orig-hidden');
        }
      }
    }
  }

  function scanThinkingBlocks() {
    if (!config.thinkingTranslate) return;
    for (const block of findThinkingBlocks()) {
      const text = extractOriginalThoughtText(block);
      if (!text || text.length < 16) continue;
      const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
      const latin = (text.match(/[A-Za-z]/g) || []).length;
      if (cjk > 0 && cjk >= latin * 0.6) continue;

      let state = blockStates.get(block);
      if (!state) {
        state = { lastSource: '', lastTranslated: '', timer: null, inflight: false };
        blockStates.set(block, state);
      }
      if (state.lastSource === text && state.lastTranslated) {
        applyThoughtDisplayMode(block, state.lastTranslated);
        continue;
      }
      if (state.timer) clearTimeout(state.timer);
      state.timer = setTimeout(async () => {
        state.timer = null;
        if (disposed || !config.thinkingTranslate || !block.isConnected || state.inflight) return;
        const latest = extractOriginalThoughtText(block);
        if (!latest || latest === state.lastSource) return;
        state.inflight = true;
        try {
          const res = await requestHostTranslation(latest);
          if (!disposed && config.thinkingTranslate && block.isConnected && res?.translated && !res.skipped) {
            state.lastSource = latest;
            state.lastTranslated = res.translated;
            applyThoughtDisplayMode(block, res.translated);
          }
        } catch {} finally {
          state.inflight = false;
        }
      }, 650);
    }
  }

  // ---------------- Read-only React Fiber Helpers (Quota & Global Sidebar) ----------------
  function getReactFiber(el) {
    if (!el) return null;
    const key = Object.keys(el).find(k => k.startsWith('__reactFiber$'));
    return key ? el[key] : null;
  }

  function findProviders(el) {
    const list = [];
    for (let node = getReactFiber(el); node; node = node.return) {
      if (node.tag === 10 && node.memoizedProps?.value !== undefined) {
        list.push(node.memoizedProps.value);
      }
    }
    return list;
  }

  function findPageAnchor() {
    return (
      document.querySelector('a[href="/customizations"]') ||
      document.querySelector('[data-testid="agent-input-box"]') ||
      document.querySelector('[data-testid="settings-button"]') ||
      document.querySelector('#root')?.firstElementChild ||
      document.body?.firstElementChild
    );
  }

  function findStore() {
    const anchor = findPageAnchor();
    for (const val of findProviders(anchor)) {
      if (val?.store?.getState && val?.store?.dispatch) return val.store;
    }
    return null;
  }

  function findCloudCodeService() {
    const anchor = findPageAnchor();
    for (const val of findProviders(anchor)) {
      if (val?.core?.cloudCodeService) return val.core.cloudCodeService;
    }
    return null;
  }

  function findConversationService() {
    const anchor = findPageAnchor();
    for (const val of findProviders(anchor)) {
      if (typeof val?.retrieveUserQuotaSummary === 'function') return val;
    }
    return null;
  }

  function findOverviewController() {
    const anchor = findPageAnchor();
    for (const val of findProviders(anchor)) {
      if (val && typeof val.togglePanel === 'function') return val;
    }
    return null;
  }

  function toPlainJsonSafe(value) {
    const seen = new WeakSet();
    const json = JSON.stringify(value, (_k, v) => {
      if (typeof v === 'bigint') return Number(v);
      if (v && typeof v === 'object') {
        if (seen.has(v)) return undefined;
        seen.add(v);
      }
      return v;
    });
    return json ? JSON.parse(json) : null;
  }

  async function fetchQuotaSummary(force = false) {
    const wantForce = Boolean(force);
    try {
      const convSvc = findConversationService();
      if (typeof convSvc?.retrieveUserQuotaSummary === 'function') {
        const res = await convSvc.retrieveUserQuotaSummary(wantForce ? { forceRefresh: true } : {});
        return toPlainJsonSafe(res?.response || res || null);
      }
    } catch {}
    try {
      const cloud = findCloudCodeService();
      if (typeof cloud?.retrieveUserQuotaSummary === 'function') {
        const res = await cloud.retrieveUserQuotaSummary(wantForce);
        return toPlainJsonSafe(res?.response || res || null);
      }
    } catch {}
    try {
      const store = findStore();
      const queries = store?.getState?.()?.modelQuotaApi?.queries || {};
      const hit = Object.values(queries).find(q => Array.isArray(q?.data?.groups) || Array.isArray(q?.data?.response?.groups));
      if (hit?.data) return toPlainJsonSafe(hit.data.response || hit.data);
    } catch {}
    return null;
  }

  // ---------------- Left Sidebar Active & Running Conversation Highlight ----------------
  let runningConvIds = new Set();

  const SKIP_CONV_HIGHLIGHT_SELECTOR = [
    '[data-testid="user-message-content"]',
    '[data-testid="planner-response-text"]',
    '[data-quotable]',
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[data-agylite-skip="true"]',
    'pre',
    'code'
  ].join(',');

  function extractConvIdFromPath(pathStr) {
    const m = String(pathStr || '').match(/^\/c\/([a-zA-Z0-9_-]+)(?:$|[/?#])/);
    return m ? m[1] : '';
  }

  function hasDomRunningIndicator(link) {
    return Boolean(
      link.querySelector('.animate-spin, [role="progressbar"], [aria-busy="true"], [data-status="running" i], [data-running="true"]')
    );
  }

  function clearConversationHighlights() {
    for (const el of document.querySelectorAll('.agylite-conv-active, .agylite-conv-running')) {
      el.classList.remove('agylite-conv-active', 'agylite-conv-running');
    }
  }

  function syncConversationHighlights() {
    if (!config.highlightActiveConversation) {
      clearConversationHighlights();
      return;
    }
    ensureThinkingStyles();
    const activeConvId = extractConvIdFromPath(location.pathname);
    for (const link of document.querySelectorAll('a[href^="/c/"]')) {
      if (link.closest(SKIP_CONV_HIGHLIGHT_SELECTOR)) {
        link.classList.remove('agylite-conv-active', 'agylite-conv-running');
        continue;
      }
      const convId = extractConvIdFromPath(link.getAttribute('href'));
      const isActive = Boolean(
        (activeConvId && convId === activeConvId) ||
        link.getAttribute('aria-current') === 'page' ||
        link.getAttribute('data-active') === 'true'
      );
      const isRunning = Boolean(
        (convId && runningConvIds.has(convId)) ||
        hasDomRunningIndicator(link)
      );
      link.classList.toggle('agylite-conv-active', isActive);
      link.classList.toggle('agylite-conv-running', isRunning);
    }
  }

  function setRunningConversations(ids = []) {
    const next = new Set(
      Array.isArray(ids) ? ids.map(v => String(v || '').trim()).filter(Boolean) : []
    );
    runningConvIds = next;
    syncConversationHighlights();
    return [...runningConvIds];
  }

  function onPopState() {
    if (!disposed) syncConversationHighlights();
  }
  window.addEventListener('popstate', onPopState);

  // ---------------- Global Persistent Sidebar Helper ----------------
  let lastRouteKey = '';
  let userManuallyClosed = false;

  function isAuxPaneOpen() {
    return Boolean(
      document.querySelector('[data-side-panel-open="true"],[data-aux-pane-open="true"],[data-testid="toggle-aux-sidebar"][aria-expanded="true"]') ||
      document.querySelector('[data-testid="sidecar-iframe-slot"][data-sidecar-id="agy-lite/panel"][data-visible="true"]') ||
      findOverviewController()?.isPanelVisible
    );
  }

  function openAgyLitePane() {
    userManuallyClosed = false;
    try {
      window.postMessage({
        type: 'toggle-aux-pane',
        payload: {
          sidecarId: 'agy-lite/panel',
          viewPath: '/',
          open: true
        }
      }, '*');
    } catch {}
    const nativeBtn = document.querySelector('[data-testid="toggle-aux-sidebar"]');
    if (nativeBtn && nativeBtn.getAttribute('aria-expanded') === 'false') {
      nativeBtn.click();
      return;
    }
    const ov = findOverviewController();
    if (ov && !ov.isPanelVisible && typeof ov.togglePanel === 'function') {
      ov.togglePanel(true);
    }
  }

  function syncHomeAuxButton() {
    const existing = document.getElementById('agylite-home-aux-btn');
    const isHome = location.pathname === '/' || location.pathname === '';
    const hasNativeToggle = Boolean(document.querySelector('[data-testid="toggle-aux-sidebar"]'));

    if (!config.keepSidebarGlobal || !isHome || hasNativeToggle) {
      if (existing) existing.remove();
      return;
    }
    const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
    if (!toolbar) return;
    if (existing && existing.isConnected) return;

    ensureThinkingStyles();
    const btn = document.createElement('button');
    btn.id = 'agylite-home-aux-btn';
    btn.type = 'button';
    btn.className = 'agylite-home-aux-btn';
    btn.setAttribute('data-agylite-skip', 'true');
    btn.textContent = '看板侧栏';
    btn.title = '打开 / 切换 Agy Lite 右侧看板';
    btn.addEventListener('click', () => {
      openAgyLitePane();
    });
    const hostRow = toolbar.lastElementChild?.matches?.('div:not([aria-hidden="true"])')
      ? toolbar.lastElementChild
      : toolbar;
    hostRow.appendChild(btn);
  }

  function syncGlobalSidebarPersistence() {
    syncHomeAuxButton();
    if (!config.keepSidebarGlobal || userManuallyClosed) return;
    const routeKey = `${location.pathname}${location.search}`;
    if (routeKey !== lastRouteKey) {
      lastRouteKey = routeKey;
      setTimeout(() => {
        if (disposed || !config.keepSidebarGlobal || userManuallyClosed) return;
        if (!isAuxPaneOpen()) openAgyLitePane();
      }, 350);
    }
  }

  function onDocumentClick(e) {
    const closeBtn = e.target?.closest?.('[data-testid="toggle-aux-sidebar"],[data-testid="toggle-overview-panel"]');
    if (closeBtn && isAuxPaneOpen()) {
      userManuallyClosed = true;
    } else if (closeBtn && !isAuxPaneOpen()) {
      userManuallyClosed = false;
    }
    if (e.target?.closest?.('a[href^="/c/"]')) {
      requestAnimationFrame(() => {
        if (!disposed) syncConversationHighlights();
      });
      setTimeout(() => {
        if (!disposed) syncConversationHighlights();
      }, 80);
    }
  }
  document.addEventListener('click', onDocumentClick, true);

  // ---------------- Observer & Lifecycle ----------------
  let scanScheduled = false;
  function scheduleScan() {
    if (scanScheduled || disposed) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      if (disposed) return;
      if (config.uiTranslate) translateElementTree(document.body);
      if (config.thinkingTranslate) scanThinkingBlocks();
      syncConversationHighlights();
      syncGlobalSidebarPersistence();
    });
  }

  const observer = new MutationObserver(() => {
    scheduleScan();
  });
  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'aria-label', 'title', 'aria-current', 'data-active']
    });
  }
  const routeTimer = setInterval(() => {
    if (!disposed) {
      syncConversationHighlights();
      syncGlobalSidebarPersistence();
    }
  }, 1500);

  function applyConfig(next = {}) {
    const prevUi = config.uiTranslate;
    const prevThink = config.thinkingTranslate;
    const prevMode = config.thinkingMode;
    config = { ...config, ...(next || {}) };

    if (prevUi && !config.uiTranslate) {
      restoreAllUiTranslations();
    } else if (config.uiTranslate) {
      translateElementTree(document.body);
    }

    if (prevThink && !config.thinkingTranslate) {
      clearAllThoughtTranslations();
    } else if (config.thinkingTranslate && (!prevThink || prevMode !== config.thinkingMode)) {
      scanThinkingBlocks();
    }

    syncConversationHighlights();
    syncGlobalSidebarPersistence();
    return { ...config };
  }

  function dispose() {
    disposed = true;
    try { observer.disconnect(); } catch {}
    clearInterval(routeTimer);
    window.removeEventListener('popstate', onPopState);
    document.removeEventListener('click', onDocumentClick, true);
    restoreAllUiTranslations();
    clearAllThoughtTranslations();
    clearConversationHighlights();
    document.getElementById('agylite-home-aux-btn')?.remove();
    document.getElementById('agylite-host-style')?.remove();
  }

  globalThis.__agyLiteHost = {
    version: HOST_VERSION,
    get active() { return !disposed; },
    applyConfig,
    setRunningConversations,
    fetchQuotaSummary,
    openAgyLitePane,
    resolveTranslateResponse,
    getCurrentRoute: () => ({ pathname: location.pathname, search: location.search }),
    dispose
  };

  scheduleScan();
})();
