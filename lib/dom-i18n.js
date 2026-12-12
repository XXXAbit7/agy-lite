// Host-side pure-DOM local dictionary UI localization,
// global sidebar persistence, active/running conversation highlight, and read-only quota reader.
// Injected cleanly via CDP; never modifies /main.js or app.asar, and makes zero external network calls.
(() => {
  const HOST_VERSION = '0.6.1';
  if (globalThis.__agyLiteHost?.version === HOST_VERSION && globalThis.__agyLiteHost.active) {
    return;
  }
  try { globalThis.__agyLiteHost?.dispose?.(); } catch {}

  // Defensive cleanup of any stray legacy thought-translation DOM nodes/attributes
  function cleanupLegacyThoughtDom() {
    try {
      for (const box of document.querySelectorAll('.agylite-thought-box')) {
        box.remove();
      }
      for (const el of document.querySelectorAll('[data-agylite-thought-block], [data-agylite-thought-mode]')) {
        el.removeAttribute('data-agylite-thought-block');
        el.removeAttribute('data-agylite-thought-mode');
      }
      for (const el of document.querySelectorAll('.agylite-thought-orig-hidden')) {
        el.classList.remove('agylite-thought-orig-hidden');
      }
    } catch {}
  }
  cleanupLegacyThoughtDom();

  let disposed = false;
  let config = {
    uiTranslate: true,
    keepSidebarGlobal: true,
    highlightActiveConversation: true
  };

  // Comprehensive built-in Antigravity 2.0 UI dictionary (case-insensitive fallback included)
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

    // Left Sidebar, Projects & Conversations
    'New Conversation': '新建对话',
    'New Conversation in Project': '在项目中新建对话',
    'New Chat': '新建对话',
    'Untitled Conversation': '未命名对话',
    'Conversations': '对话列表',
    'Conversation Log': '对话日志',
    'Conversation turns': '对话轮次目录',
    'Conversation Name': '对话名称',
    'Conversation ID': '对话 ID',
    'Edits the conversation title': '编辑对话标题',
    'Search': '搜索',
    'Search Conversations': '搜索对话',
    'Search conversations...': '搜索对话...',
    'Projects': '项目',
    'All Projects': '全部项目',
    'Create Project': '创建项目',
    'Create New Project': '新建项目',
    'New Project': '新建项目',
    'Add Project': '添加项目',
    'Open Project': '打开项目',
    'Project options': '项目选项',
    'Project Settings': '项目设置',
    'Project Name': '项目名称',
    'CLI Project': 'CLI 项目',
    'No Project': '无项目',
    'Move to Project': '移至项目',
    'Outside of project': '项目外对话',
    'Not in a project': '未归属项目',
    'Not in project': '未归属项目',
    'Does not exist in project': '不在项目中',
    'See all': '查看全部',
    'View all': '查看全部',
    'This computer': '当前电脑',
    'Local Checkout': '本地检出',
    'New Worktree': '新建 Worktree',
    'Worktrees are for Git repositories': 'Worktree 仅适用于 Git 仓库',
    'Worktrees apply to Git repositories': 'Worktree 仅适用于 Git 仓库',
    'Select Environment (Ctrl+.)': '选择环境 (Ctrl+.)',
    'Open new conversation screen for this project': '打开此项目的新建对话页',
    'Open new conversation view for this project': '打开此项目的新建对话页',
    'Open new conversation for this project': '打开此项目的新建对话页',
    'Recent': '最近',
    'Pinned': '已置顶',
    'Archived': '已归档',
    'Archived Conversations': '已归档对话',
    'Show archived': '显示已归档',
    'Hide archived': '隐藏已归档',
    'No conversations yet': '暂无对话',
    'No results found': '未找到匹配结果',
    'Load older messages': '加载更早的消息',
    'Loading older messages...': '正在加载更早的消息...',
    'No more older messages': '没有更早的消息了',
    'No older messages': '没有更早的消息了',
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
    'Other Customizations': '其他定制项',
    'Loading workspace customizations...': '正在加载工作区定制项...',
    'Build With Google plugins': 'Build With Google 官方插件',
    'Browse and enable plugins from the Build With Google catalog.': '浏览并启用 Build With Google 目录中的插件。',
    'Apache-2.0 License': 'Apache-2.0 许可证',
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
    'Show in File Explorer': '在资源管理器中显示',
    'No items found': '暂无项目',

    // Composer, Input & Queueing
    'Ask anything...': '输入任何问题...',
    'Ask anything, @ to mention, / for actions': '输入问题，@ 引用上下文，/ 触发命令',
    'Message Antigravity...': '向 Antigravity 发送消息...',
    'Type a message...': '输入消息...',
    'Message input': '消息输入框',
    'Input Box': '输入框',
    'Queued Messages': '排队消息',
    'Send Immediately': '立即发送',
    'Send Message': '发送消息',
    'Send Message Enter': '发送消息 (Enter)',
    'Send after the current tool call.': '在当前工具调用结束后发送。',
    'Send after current tool call.': '在当前工具调用结束后发送。',
    'Queue until the current turn ends.': '排队至当前轮次结束后发送。',
    'Queue until current turn ends.': '排队至当前轮次结束后发送。',
    'Queue until end of turn.': '排队至当前轮次结束后发送。',
    'Send after agent finishes working': '在智能体完成当前任务后发送',
    'Send after the agent finishes working.': '在智能体完成当前任务后发送。',
    'Configure when follow-up messages are sent.': '配置后续追加消息的发送时机。',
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

    // Actions, Context Menus, Tabs & Split Layout
    'Retry': '重试',
    'Regenerate': '重新生成',
    'Copy': '复制',
    'Copy code': '复制代码',
    'Copy Content': '复制内容',
    'Copy Link': '复制链接',
    'Copy Message': '复制消息',
    'Copy Path': '复制路径',
    'Copied': '已复制',
    'Copied!': '已复制！',
    'Edit': '编辑',
    'Edit Message': '编辑消息',
    'Delete': '删除',
    'Delete Conversation': '删除对话',
    'Are you sure you want to delete this conversation? This action cannot be undone.': '确定要删除此对话吗？此操作无法撤销。',
    'Confirm Undo': '确认撤回',
    'Confirm Revert': '确认还原',
    'Revert file changes': '还原文件更改',
    'Rename': '重命名',
    'Archive': '归档',
    'Archive conversation': '归档对话',
    'Unarchive': '取消归档',
    'Pin': '置顶',
    'Unpin': '取消置顶',
    'Pin This Conversation': '置顶此对话',
    'Pin Entire Project': '置顶整个项目',
    'Mark Unread': '标记为未读',
    'Mark as Unread': '标记为未读',
    'Fork': '分支会话',
    'Fork Conversation': '分支新会话',
    'Fork in Current Folder': '在当前目录分支',
    'Fork in New Git Worktree': '在新的 Git Worktree 分支',
    'Undo to this point': '回退到此步骤',
    'Split': '分屏',
    'Split Right': '向右分屏',
    'Replace with New': '替换为新面板',
    'Layout Controls': '布局控制',
    'Side Question': '旁路追问',
    'Add to Chat/Quote': '添加到对话 / 引用',
    'Add to Chat / Quote': '添加到对话 / 引用',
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
    'Download File': '下载文件',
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
    'Thinking effort': '推理强度',
    'Effort': '推理强度',
    'Low': '低',
    'Medium': '中',
    'High': '高',
    'Ultra High': '超高',
    'Applies to /btw and messages sent after this turn': '适用于 /btw 及本轮之后发送的消息',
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

    // Settings — Account, Plan, Models & Usage
    'Settings': '设置',
    'General': '常规',
    'Appearance': '外观',
    'Permissions': '权限',
    'Agent Permissions': '智能体权限',
    'Sandbox': '沙盒',
    'Account': '账号',
    'Profile': '个人资料',
    'Manage your plan, credentials, and general preferences.': '管理您的套餐、凭据与常规偏好设置。',
    'Your plan: Google AI Pro': '当前套餐：Google AI Pro',
    'Your plan: Google AI Ultra': '当前套餐：Google AI Ultra',
    'Upgrade to AI Ultra': '升级至 AI Ultra',
    'Higher limits with AI Ultra': '升级 AI Ultra 获取更高额度',
    'By using this app, you agree to its': '使用本应用即表示您同意其',
    'Terms of Service': '服务条款',
    '(opens in your browser)': '（在浏览器中打开）',
    'Enable telemetry': '启用遥测',
    'Marketing emails': '产品资讯邮件',
    'Receive product updates, tips, and promotions from Google Antigravity via email.': '通过电子邮件接收 Google Antigravity 的产品更新、使用技巧与活动信息。',
    'Hide name and email': '隐藏姓名与邮箱',
    'Plan & Billing': '套餐与账单',
    'Billing': '账单',
    'Subscription': '订阅方案',
    'Manage Subscription': '管理订阅',
    'Usage': '用量',
    'Model Usage': '模型用量',
    'Models & Usage': '模型与用量',
    'Manage your model quotas and credits.': '管理您的模型配额与 AI 积分。',
    'Model Credits': '模型积分',
    'Model Quotas': '模型配额',
    'Enable AI Credit Overage': '启用 AI 积分超额抵扣',
    'Executor Model': '执行模型',
    'Orchestrator Model': '编排模型',
    'View Usage': '查看用量',
    'Quota': '额度',
    '5-hour limit': '5 小时限额',
    'Weekly limit': '周限额',
    'Weekly limit remaining': '周剩余额度',
    'Weekly limit left': '周剩余额度',
    '5-hour limit remaining': '5 小时剩余额度',
    '5-hour limit left': '5 小时剩余额度',
    'Five-hour limit remaining': '5 小时剩余额度',
    'API Keys': 'API 密钥',
    'API Key': 'API 密钥',
    'Your Google AI Studio key': '您的 Google AI Studio 密钥',
    'Token Usage': 'Token 用量',
    'No token data available.': '暂无 Token 用量数据。',
    'Loading token usage...': '正在加载 Token 用量...',

    // Settings — Layout, Appearance, Notifications, Voice & App
    'Interface Layout': '界面布局',
    'Knowledge Work': '知识办公',
    'Simplified interface for research, writing, and everyday tasks.': '面向调研、写作与日常办公的精简界面。',
    'Software Engineering': '软件工程',
    'Full coding interface, developer tools, and managed agents.': '完整的编程界面、开发者工具与多智能体管理。',
    'Full coding interface, developer tools, and agent management.': '完整的编程界面、开发者工具与多智能体管理。',
    'Configure agent execution, queued message delivery, and permissions.': '配置智能体执行方式、排队消息投递与权限策略。',
    'Configure agent execution, queued message delivery, and permission settings.': '配置智能体执行方式、排队消息投递与权限设置。',
    'Configure the agent\'s visual theme and display preferences.': '配置智能体的视觉主题与显示偏好。',
    'Configure visual theme and display preferences for the agent.': '配置智能体的视觉主题与显示偏好。',
    'Conversation steps': '对话步骤展示',
    'Choose how much detail is shown in conversations.': '选择对话过程中展示的执行细节程度。',
    'Seasonal touches': '节日彩蛋',
    'Light Theme': '浅色主题',
    'Default Light': '默认浅色',
    'Dark Theme': '深色主题',
    'Default Dark': '默认深色',
    'Code Preview': '代码预览',
    'System default': '跟随系统默认',
    'Advanced Settings': '高级设置',
    'Developer-only tools. These settings do not affect other users.': '仅供开发者调试使用的工具，不会影响其他用户。',
    'Shortcuts': '快捷键',
    'Keyboard Shortcuts': '键盘快捷键',
    'Notifications': '通知',
    'Manage your notification preferences.': '管理您的通知提醒偏好。',
    'Enable notifications for agent': '启用智能体通知',
    'Show system notifications when your action is needed or the agent finishes.': '在需要您操作或智能体完成任务时发送系统通知。',
    'Enable sounds for agent': '启用智能体提示音',
    'Enable sound for agent': '启用智能体提示音',
    'Play a sound when your action is needed or the agent finishes.': '在需要您操作或智能体完成任务时播放提示音。',
    'Set the volume of agent sounds.': '调节智能体提示音的音量。',
    'Notification settings': '系统通知设置',
    'Open System Preferences': '打开系统设置',
    'Sound': '提示音',
    'Notify on completion': '任务完成时通知',
    'Notify when waiting for approval': '等待审批时通知',
    'Voice engine': '语音引擎',
    'Default (Mendel)': '默认 (Mendel)',
    'Voice mode and voice input devices.': '语音模式与音频输入设备设置。',
    'Manage Antigravity app settings.': '管理 Antigravity 应用运行设置。',
    'Prevent sleep': '防止系统休眠',
    'Prevent the computer from sleeping while the app is running.': '应用运行期间防止电脑进入休眠状态。',
    'Keep in menu bar': '驻留托盘菜单栏',
    'Keep the app accessible from the menu bar and running in the background when all windows are closed.': '关闭所有窗口后仍保留在系统托盘并在后台运行。',
    'Automatically check for updates': '自动检查更新',
    'App version': '应用版本',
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

    // Settings — Permissions, Browser, Remote & Secrets
    'Global Permissions': '全局权限',
    'Local Permissions': '本地权限',
    'From settings': '继承自设置',
    'Permission preset': '权限预设',
    'Tool permissions': '工具权限',
    'Network access rules': '网络访问规则',
    'Every command requires approval.': '每条命令执行前均需手动批准。',
    'Run all commands without restrictions.': '无限制自动运行所有命令。',
    'Run all commands without restriction.': '无限制自动运行所有命令。',
    'Configure global allow and deny resource permissions.': '配置全局允许与拒绝的资源访问权限。',
    'Configure global allow and deny permissions for resources.': '配置全局允许与拒绝的资源访问权限。',
    'Control what actions the agent can perform.': '控制智能体可执行的操作范围。',
    'Modify permissions for file, terminal, and MCP tools.': '修改文件、终端与 MCP 工具的执行权限。',
    'Modify permissions for files, terminal, and MCP tools.': '修改文件、终端与 MCP 工具的执行权限。',
    'Configure allowed and denied URLs for reading.': '配置允许与拒绝读取的 URL 规则。',
    'Configure default behavior, skills, and MCP servers.': '配置默认行为、技能与 MCP 服务。',
    'Configure what the agent can do in local and remote sessions.': '配置智能体在本地与远程会话中的可执行权限。',
    'Built-in Browser': '内置浏览器',
    'External Browser': '外部浏览器',
    'Open links in': '默认打开链接位置',
    'Choose where links open by default when clicked.': '选择点击外部链接时的默认打开方式。',
    'Download location': '下载保存位置',
    'Browsing history': '浏览历史记录',
    'Clear visited URLs and autocomplete suggestions from the built-in browser.': '清除内置浏览器的访问历史与地址栏自动补全记录。',
    'Browser Subagent': '浏览器子智能体',
    'Browser Execution Rules': '浏览器执行规则',
    'Configure built-in browser, link opening, and browser subagent preferences.': '配置内置浏览器、链接打开方式与浏览器子智能体偏好。',
    'Remote Control': '远程控制',
    'Enable Remote Control': '启用远程控制',
    'Collaborate with your local agent from other devices.': '从其他设备连接并协作控制本地智能体。',
    'Collaborate with local agents from other devices.': '从其他设备连接并协作控制本地智能体。',
    'Remote Agent Data': '远程智能体数据',
    'Controls permissions for remote conversations.': '控制远程会话的访问与执行权限。',
    'Control permissions for remote conversations.': '控制远程会话的访问与执行权限。',
    'Delete All Data': '删除全部数据',
    'Delete All Remote Agent Data': '删除全部远程智能体数据',
    'Configure global network secrets and environment variables for your remote environments.': '为远程运行环境配置全局网络密钥与环境变量。',
    'Network secrets': '网络密钥',
    '+ Add secret': '+ 添加密钥',
    'No global network secrets saved yet.': '暂未保存全局网络密钥。',
    'Environment variables': '环境变量',
    '+ Add variable': '+ 添加变量',
    'No global environment variables saved yet.': '暂未保存全局环境变量。',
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
    'Not connected': '未连接',

    // Feedback & Legal
    'Give Feedback': '提交反馈',
    'Provide Feedback': '提交反馈',
    'Send Feedback': '发送反馈',
    'Feedback Type': '反馈类型',
    'Bug Report': '问题报告',
    'Feature Request': '功能建议',
    'Authentication & Billing': '账号认证与计费',
    'Auth & Billing': '账号认证与计费',
    'Remote Control Issue': '远程控制问题',
    'General Feedback': '常规反馈',
    'Steps to reproduce the issue': '问题复现步骤',
    'Reproduction steps': '复现步骤',
    'Steps to reproduce': '复现步骤',
    'Expected behavior': '预期表现',
    'Actual behavior': '实际表现',
    'Any error messages': '相关报错信息',
    'Any relevant information': '其他补充信息',
    'Attach a screenshot (optional)': '添加截图（可选）',
    'Attach screenshot (optional)': '添加截图（可选）',
    'Attach Antigravity server logs': '附带 Antigravity 服务日志',
    'Legal Help': '法律与合规支持',
    'Request content changes for legal reasons.': '因法律合规原因申请内容处理。',
    'For legal reasons, request content changes.': '因法律合规原因申请内容处理。',

    // Keyboard Shortcuts
    'Keyboard shortcuts for quick navigation and control.': '用于快速导航与界面控制的键盘快捷键。',
    'Open Conversation Picker': '打开对话切换器',
    'Open Conversation Switcher': '打开对话切换器',
    'Open File Search': '打开文件搜索',
    'Open Command Palette': '打开命令面板',
    'Close Tab': '关闭标签页',
    'Reopen Closed Tab': '重新打开已关闭的标签页',
    'Select Previous Conversation': '切换到上一个对话',
    'Select Next Conversation': '切换到下一个对话',
    'Move Conversation Up': '向上移动对话',
    'Move Conversation Down': '向下移动对话',
    'Previous Side Panel Tab': '上一个右侧栏标签页',
    'Next Side Panel Tab': '下一个右侧栏标签页',
    'Open Keyboard Shortcuts': '打开键盘快捷键列表',
    'Open Settings': '打开设置',
    'Search Settings': '搜索设置项',
    'Focus Input': '聚焦输入框',
    'Submit Prompt (Alternate)': '发送消息（备用快捷键）',
    'Submit Prompt (Alternative Enter)': '发送消息（备用快捷键）',
    'Always submit on Enter. This adds a second shortcut.': '按 Enter 始终发送，此项可额外绑定第二组发送快捷键。',
    'Jump to Previous Prompt': '跳转到上一条提问',
    'Jump to Next Prompt': '跳转到下一条提问',
    'Cancel Generation': '取消生成',
    'Toggle Model Selector': '切换模型选择器',
    'Toggle Project Selector': '切换项目选择器',
    'Toggle Environment Selector': '切换环境选择器',
    'Toggle Voice Recording': '切换语音录制',
    'Mute Microphone': '麦克风静音',
    'Mute Speaker': '扬声器静音',
    'Find in Conversation': '在对话中查找',
    'Find in Pane': '在面板中查找',
    'Ask About Selection': '针对选中内容提问',
    'Side Question on Selection': '针对选中内容旁路追问',
    'Split Conversation Horizontally': '水平拆分对话',
    'Split Conversation Vertically': '垂直拆分对话',
    'Pin/Unpin Conversation': '置顶 / 取消置顶对话',
    'Archive This Conversation': '归档当前对话',
    'Toggle Maximize Side Panel': '最大化 / 还原右侧面板',
    'Toggle Terminal': '切换终端面板',
    'Split Terminal': '拆分终端',
    'New Terminal Tab': '新建终端标签页',
    'Terminal: Add to Chat': '终端：添加到对话',
    'Terminal: Select All': '终端：全选',
    'Zoom In': '放大界面',
    'Zoom Out': '缩小界面',
    'Reset Zoom': '重置缩放'
  };

  const EXACT_DICT = new Map(Object.entries(RAW_DICT));
  const LOWER_DICT = new Map(Object.entries(RAW_DICT).map(([k, v]) => [k.toLowerCase(), v]));

  function formatEnDurationToZh(raw) {
    return String(raw || '')
      .replace(/\band\b/gi, ' ')
      .replace(/,/g, ' ')
      .replace(/(\d+)\s*(?:days?|d)\b/gi, '$1 天')
      .replace(/(\d+)\s*(?:hours?|hrs?|h)\b/gi, '$1 小时')
      .replace(/(\d+)\s*(?:minutes?|mins?|m)\b/gi, '$1 分钟')
      .replace(/(\d+)\s*(?:seconds?|secs?|s)\b/gi, '$1 秒')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const REGEX_DICT = [
    // Thought & Tool timing labels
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

    // Retry countdown banners
    [/^Model unavailable,\s*retrying in (\d+(?:\.\d+)?)s\s*\(attempt (\d+)\s*(?:\/|of)\s*(\d+)\)\.?$/i, (_, s, a, b) => `模型暂不可用，${s} 秒后重试（第 ${a}/${b} 次）`],
    [/^Retrying in (\d+(?:\.\d+)?)s\s*\(attempt (\d+)\s*(?:\/|of)\s*(\d+)\)\.?$/i, (_, s, a, b) => `${s} 秒后重试（第 ${a}/${b} 次）`],

    // Quota & usage dynamic templates
    [/^Resets in ((?:\d+\s*(?:d|days?|h|hrs?|hours?|m|mins?|minutes?|s|secs?|seconds?)\s*)+)$/i, (_, d) => `${formatEnDurationToZh(d)}后重置`],
    [/^You(?:'ve| have) used part of your (?:5-hour|five-hour) limit[,.]?\s*It (?:will )?(?:fully )?refresh(?:es)? in (.+?)\.?$/i, (_, d) => `您已使用部分 5 小时额度，将在 ${formatEnDurationToZh(d)}后完全重置。`],
    [/^You(?:'ve| have) used part of your weekly limit[,.]?\s*It (?:will )?(?:fully )?refresh(?:es)? in (.+?)\.?$/i, (_, d) => `您已使用部分周额度，将在 ${formatEnDurationToZh(d)}后完全重置。`],
    [/^Models (?:within|in) this group:\s*(.+)$/i, (_, list) => `本组包含模型：${list}`],
    [/^(?:5-hour|Five-hour) limit (?:remaining|left)$/i, () => '5 小时剩余额度'],
    [/^Weekly limit (?:remaining|left)$/i, () => '周剩余额度'],
    [/^Show (\d+) breakdowns?$/i, (_, n) => `展开 ${n} 项明细`],
    [/^Hide (\d+) breakdowns?$/i, (_, n) => `收起 ${n} 项明细`],
    [/^Plugin:\s*(.+)$/i, (_, name) => `插件：${name}`],
    [/^(\d+) tasks? running$/i, (_, n) => `${n} 个任务运行中`],
    [/^Your plan:\s*(.+)$/i, (_, p) => `当前套餐：${p}`],

    // Home greetings (preserve user's name untouched)
    [/^Hey,?\s+(.+?),\s*what are we building today\??$/i, (_, u) => `嗨，${u}，今天想构建什么？`],
    [/^Welcome back,\s*(.+?)\.\s*Where should we (?:pick up|continue)\??$/i, (_, u) => `欢迎回来，${u}。我们从哪里继续？`],
    [/^(?:Good|Nice) to see you,\s*(.+?)\.\s*What(?:'s| is) next\??$/i, (_, u) => `很高兴见到你，${u}。接下来做什么？`],

    // Relative timestamps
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

    // Counts & status labels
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
    [/^(\d+)% remaining$/i, (_, n) => `剩余 ${n}%`],

    // Long Settings prose descriptions (resilient to minor wording variants)
    [/^Controls? how much time and quota the model spends reasoning before responding\..*$/i, () => '控制模型在回复前投入推理的时间与额度。更高的推理强度可提升复杂问题的准确率，但响应更慢且消耗更多额度。'],
    [/^When enabled,\s*Antigravity uses your AI credits to fulfill model requests.*$/i, () => '开启后，当模型配额用尽时，Antigravity 会使用 AI 积分继续响应请求（优先消耗模型配额，再消耗 AI 积分）。'],
    [/^Choose the models? used by Orchestrator\..*$/i, () => '选择 Orchestrator 使用的模型。搭配更强的编排规划模型与更快、更经济的执行模型，可以更少 Token 获得高质量结果。'],
    [/^Plans work,\s*makes design decisions,\s*and reviews results\..*$/i, () => '负责规划任务、制定设计决策并审查结果。建议选择旗舰模型，也可在模型菜单的 Orchestrator 行按对话单独指定。'],
    [/^Executes the plan:\s*searches,\s*edits,\s*builds,\s*and tests\..*$/i, () => '负责执行计划：搜索、编辑、构建与测试。建议选择响应更快、成本更低的模型。'],
    [/^Offload routine steps to a faster executor\..*$/i, () => '将常规执行步骤交由更快的执行模型处理，保持同等质量并节省 Token。'],
    [/^Permanently deletes? your remote conversations,\s*projects,\s*scheduled tasks.*$/i, () => '永久删除您的远程对话、项目、定时任务、已连接插件及设置。桌面端本地数据与您的 Google 账号不受影响。'],
    [/^Automatically prompts? you to restart the app when a new update is available\..*$/i, () => '有新版本可用时自动提示重启应用更新；关闭后仍可在应用菜单中手动检查更新。'],
    [/^When enabled,\s*Antigravity collects usage data to help Google improve.*$/i, () => '开启后，Antigravity 会收集使用数据以帮助 Google 改进性能与功能。'],
    [/^Hide your name,\s*email,\s*and avatar in greetings.*$/i, () => '在首页问候语、设置页与反馈界面中隐藏您的姓名、邮箱和头像。'],
    [/^You can upgrade to (?:a |the )?Google AI Ultra plan.*$/i, () => '您可升级至 Google AI Ultra 套餐以获取更高的速率与额度上限。'],
    [/^Auto requires (?:a )?Terminal Sandbox,\s*which is not available on this host\.?$/i, () => '自动模式需要终端沙盒支持，当前主机环境暂不可用。'],
    [/^Choose the key (?:that|used to|to|for) sends?(?:ing)? messages in the chat (?:composer|editor)\.?$/i, () => '选择在聊天输入框中发送消息的快捷键。'],
    [/^Voice used in Voice mode\.\s*Powered by Gemini Live\.?$/i, () => '语音模式使用的音色（由 Gemini Live 驱动）。'],
    [/^How loud Antigravity(?:'s)? sounds(?: are)?\.?$/i, () => '设置 Antigravity 提示音的音量大小。'],
    [/^Festive (?:little )?(?:details|touches) through Jan(?:uary)? 1\.?$/i, () => '节日主题点缀（持续至 1 月 1 日）'],
    [/^The breakdown below shows token usage for customizations like rules,\s*skills,\s*and MCP\..*$/i, () => '下方明细展示了规则、技能与 MCP 等定制项的 Token 占用；超出预算时，大体积规则会降级为路径引用，超大定制项会被自动排除。'],
    [/^Configure allowed and denied URLs for the browser subagent\..*$/i, () => '配置浏览器子智能体允许与拒绝访问的 URL（基于内置浏览器运行，无需额外安装浏览器）。'],
    [/^Folder where files downloaded in the built-in browser are stored\.?$/i, () => '内置浏览器下载文件的默认保存目录。'],
    [/^To modify notification settings,\s*open your operating system's System Preferences\.?$/i, () => '如需修改系统通知权限，请前往操作系统的系统设置。'],
    [/^Please describe the issue in detail\..*$/i, () => '请详细描述问题；提供越具体的信息，团队就能越快定位处理。建议包含：'],
    [/^Available directly in your environment\.\s*Code running in the environment can read these values\.?$/i, () => '直接注入运行环境，环境内执行的代码可读取这些变量值。'],
    [/^Never exposed in your environment\.\s*Injected by a proxy only on requests to allowed hosts\.?$/i, () => '不会暴露在运行环境中，仅由代理在请求允许的目标主机时自动注入。'],
    [/^This (?:undo|revert)(?: operation)? will not make any changes to (?:your )?code\.?$/i, () => '此次撤回仅回退对话节点，不会修改您的代码文件。'],
    [/^Chat (?:with|using) Gemini models (?:on this computer at API pricing|at API pricing on this computer)\.?$/i, () => '在此电脑上按 API 计费价格使用 Gemini 模型对话。'],
    [/^Whatever the --?voice-engine-addr flag does for you\.?$/i, () => '自定义语音引擎服务地址（对应 voice-engine-addr 参数）。']
  ];

  // Never translate user chat content, assistant markdown, code, terminals, or conversation titles
  const SKIP_TEXT_SELECTOR = [
    'pre', 'code', 'script', 'style', 'noscript', 'textarea', 'input', 'svg',
    '[contenteditable="true"]',
    '[data-testid="user-message-content"]',
    '[data-testid="planner-response-text"]',
    '[data-testid="agent-response"] [data-step-index] .select-text',
    '[data-quotable]',
    '[data-quotable-inline]',
    '[data-testid="conversation-row-sidebar"]',
    '[data-testid="model-selector-trigger"]',
    '[data-agylite-skip="true"]',
    'a[href^="/c/"]',
    '.xterm', '.monaco-editor', '.cm-editor'
  ].join(',');

  // For attributes (placeholder/aria-label/title), we DO allow input/textarea placeholder & buttons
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

  function lookupTranslation(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed || trimmed.length > 450) return null;
    if (/[\u4e00-\u9fff]/.test(trimmed)) return null;
    if (EXACT_DICT.has(trimmed)) return EXACT_DICT.get(trimmed);
    const lower = trimmed.toLowerCase();
    if (LOWER_DICT.has(lower)) return LOWER_DICT.get(lower);
    for (const [re, fn] of REGEX_DICT) {
      const m = trimmed.match(re);
      if (m) return fn(...m);
    }
    return null;
  }

  function translateTextNode(node) {
    const el = node.parentElement;
    if (!el || el.closest(SKIP_TEXT_SELECTOR)) return;
    const orig = resolveCurrentOriginalText(node);
    const hit = lookupTranslation(orig);
    if (hit) {
      applyTextReplacement(node, orig, hit);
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

    // 2. Translate text nodes (while keeping conversation list relative timestamps translated)
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      if (!el) continue;
      if (el.closest('[data-testid="conversation-row-sidebar"], a[href^="/c/"]')) {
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

  // ---------------- Host Styles (Sidebar Button & Conversation Highlight) ----------------
  function ensureHostStyles() {
    if (document.getElementById('agylite-host-style')) return;
    const style = document.createElement('style');
    style.id = 'agylite-host-style';
    style.textContent = `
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
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running,
      html body .agy-sidebar-row.agylite-conv-active,
      html body .agy-sidebar-row.agylite-conv-running {
        position: relative;
        border-radius: 7px;
        transition: background-color 180ms ease, box-shadow 180ms ease;
      }
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active::before,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running::before,
      html body .agy-sidebar-row.agylite-conv-active::before,
      html body .agy-sidebar-row.agylite-conv-running::before {
        content: "";
        position: absolute;
        left: 2px;
        top: 5px;
        bottom: 5px;
        width: 3px;
        border-radius: 999px;
        pointer-events: none;
        z-index: 2;
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active,
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active:hover,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active:hover {
        background-color: color-mix(in srgb, #3b82f6 22%, transparent);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, #3b82f6 58%, transparent);
        --row-bg: color-mix(in srgb, #3b82f6 22%, var(--background, #111318));
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active span.truncate,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active span.truncate {
        font-weight: 600;
        color: var(--foreground, inherit);
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active::before,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active::before {
        background: #3b82f6;
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.7);
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-running,
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-running:hover,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running:hover {
        background-color: transparent;
        background-image: linear-gradient(
          90deg,
          rgba(66, 133, 244, 0.18) 0%,
          rgba(234, 67, 53, 0.16) 12.5%,
          rgba(251, 188, 5, 0.15) 25%,
          rgba(52, 168, 83, 0.18) 37.5%,
          rgba(38, 180, 160, 0.18) 43.75%,
          rgba(66, 133, 244, 0.18) 50%,
          rgba(234, 67, 53, 0.16) 62.5%,
          rgba(251, 188, 5, 0.15) 75%,
          rgba(52, 168, 83, 0.18) 87.5%,
          rgba(38, 180, 160, 0.18) 93.75%,
          rgba(66, 133, 244, 0.18) 100%
        );
        background-size: 200% 100%;
        box-shadow: none;
        --row-bg: color-mix(in srgb, #4285f4 18%, var(--background, #111318));
        animation: agyliteGoogleFlow 2.4s linear infinite;
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-running span.truncate,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running span.truncate {
        font-weight: 500;
        color: var(--foreground, inherit);
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-running:not([class*="after:"])::after,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running:not([class*="after:"])::after,
      html body .agy-sidebar-row.agylite-conv-running:not([class*="after:"])::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1px;
        background: linear-gradient(
          90deg,
          rgba(66, 133, 244, 0.78) 0%,
          rgba(234, 67, 53, 0.75) 12.5%,
          rgba(251, 188, 5, 0.75) 25%,
          rgba(52, 168, 83, 0.78) 37.5%,
          rgba(38, 180, 160, 0.78) 43.75%,
          rgba(66, 133, 244, 0.78) 50%,
          rgba(234, 67, 53, 0.75) 62.5%,
          rgba(251, 188, 5, 0.75) 75%,
          rgba(52, 168, 83, 0.78) 87.5%,
          rgba(38, 180, 160, 0.78) 93.75%,
          rgba(66, 133, 244, 0.78) 100%
        );
        background-size: 200% 100%;
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        pointer-events: none;
        z-index: 2;
        animation: agyliteGoogleBorderFlow 2.4s linear infinite, agyliteGoogleBorderWave 2.4s ease-in-out infinite;
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-running::before,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-running::before,
      html body .agy-sidebar-row.agylite-conv-running::before {
        background: #4285f4;
        box-shadow: 0 0 9px rgba(66, 133, 244, 0.78);
        animation: agyliteGoogleBarWave 2.4s ease-in-out infinite, agyliteGoogleBarColor 2.4s linear infinite;
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active.agylite-conv-running,
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active.agylite-conv-running:hover,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active.agylite-conv-running,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active.agylite-conv-running:hover {
        background-color: transparent;
        background-image: linear-gradient(
          90deg,
          rgba(66, 133, 244, 0.27) 0%,
          rgba(234, 67, 53, 0.24) 12.5%,
          rgba(251, 188, 5, 0.22) 25%,
          rgba(52, 168, 83, 0.26) 37.5%,
          rgba(38, 180, 160, 0.26) 43.75%,
          rgba(66, 133, 244, 0.27) 50%,
          rgba(234, 67, 53, 0.24) 62.5%,
          rgba(251, 188, 5, 0.22) 75%,
          rgba(52, 168, 83, 0.26) 87.5%,
          rgba(38, 180, 160, 0.26) 93.75%,
          rgba(66, 133, 244, 0.27) 100%
        );
        background-size: 200% 100%;
        box-shadow: none;
        --row-bg: color-mix(in srgb, #4285f4 26%, var(--background, #111318));
        animation: agyliteGoogleFlowActive 2.4s linear infinite;
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active.agylite-conv-running span.truncate,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active.agylite-conv-running span.truncate {
        font-weight: 600;
        color: var(--foreground, inherit);
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active.agylite-conv-running:not([class*="after:"])::after,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active.agylite-conv-running:not([class*="after:"])::after,
      html body .agy-sidebar-row.agylite-conv-active.agylite-conv-running:not([class*="after:"])::after {
        background: linear-gradient(
          90deg,
          rgba(66, 133, 244, 0.95) 0%,
          rgba(234, 67, 53, 0.92) 12.5%,
          rgba(251, 188, 5, 0.92) 25%,
          rgba(52, 168, 83, 0.95) 37.5%,
          rgba(38, 180, 160, 0.95) 43.75%,
          rgba(66, 133, 244, 0.95) 50%,
          rgba(234, 67, 53, 0.92) 62.5%,
          rgba(251, 188, 5, 0.92) 75%,
          rgba(52, 168, 83, 0.95) 87.5%,
          rgba(38, 180, 160, 0.95) 93.75%,
          rgba(66, 133, 244, 0.95) 100%
        );
        background-size: 200% 100%;
      }
      html body[data-agy-theme] [data-testid="conversation-row-sidebar"].agy-sidebar-row.agylite-conv-active.agylite-conv-running::before,
      html body [data-testid="conversation-row-sidebar"].agylite-conv-active.agylite-conv-running::before,
      html body .agy-sidebar-row.agylite-conv-active.agylite-conv-running::before {
        background: #4285f4;
        box-shadow: 0 0 10px rgba(66, 133, 244, 0.85);
        animation: agyliteGoogleBarWave 2.4s ease-in-out infinite, agyliteGoogleBarColor 2.4s linear infinite;
      }
      @keyframes agyliteGoogleFlow {
        0%    { background-position: 100% 50%; --row-bg: color-mix(in srgb, #4285f4 18%, var(--background, #111318)); }
        12.5% { background-position: 87.5% 50%; --row-bg: color-mix(in srgb, #26b4a0 18%, var(--background, #111318)); }
        25%   { background-position: 75% 50%; --row-bg: color-mix(in srgb, #34a853 18%, var(--background, #111318)); }
        50%   { background-position: 50% 50%; --row-bg: color-mix(in srgb, #fbbc05 16%, var(--background, #111318)); }
        75%   { background-position: 25% 50%; --row-bg: color-mix(in srgb, #ea4335 16%, var(--background, #111318)); }
        100%  { background-position: 0% 50%; --row-bg: color-mix(in srgb, #4285f4 18%, var(--background, #111318)); }
      }
      @keyframes agyliteGoogleFlowActive {
        0%    { background-position: 100% 50%; --row-bg: color-mix(in srgb, #4285f4 26%, var(--background, #111318)); }
        12.5% { background-position: 87.5% 50%; --row-bg: color-mix(in srgb, #26b4a0 26%, var(--background, #111318)); }
        25%   { background-position: 75% 50%; --row-bg: color-mix(in srgb, #34a853 26%, var(--background, #111318)); }
        50%   { background-position: 50% 50%; --row-bg: color-mix(in srgb, #fbbc05 22%, var(--background, #111318)); }
        75%   { background-position: 25% 50%; --row-bg: color-mix(in srgb, #ea4335 24%, var(--background, #111318)); }
        100%  { background-position: 0% 50%; --row-bg: color-mix(in srgb, #4285f4 26%, var(--background, #111318)); }
      }
      @keyframes agyliteGoogleBorderFlow {
        0%   { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      @keyframes agyliteGoogleBorderWave {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.58; }
      }
      @keyframes agyliteGoogleBarColor {
        0%    { background-color: #4285f4; box-shadow: 0 0 9px rgba(66, 133, 244, 0.78); }
        12.5% { background-color: #26b4a0; box-shadow: 0 0 9px rgba(38, 180, 160, 0.78); }
        25%   { background-color: #34a853; box-shadow: 0 0 9px rgba(52, 168, 83, 0.78); }
        50%   { background-color: #fbbc05; box-shadow: 0 0 9px rgba(251, 188, 5, 0.78); }
        75%   { background-color: #ea4335; box-shadow: 0 0 9px rgba(234, 67, 53, 0.78); }
        100%  { background-color: #4285f4; box-shadow: 0 0 9px rgba(66, 133, 244, 0.78); }
      }
      @keyframes agyliteGoogleBarWave {
        0%, 100% { opacity: 1; transform: scaleY(1); }
        50% { opacity: 0.55; transform: scaleY(0.76); }
      }
    `;
    document.head.appendChild(style);
  }

  // ---------------- Read-only React Fiber Helpers (Quota & Global Sidebar) ----------------
  const PROVIDER_ANCHOR_SELECTORS = [
    '[data-testid="toggle-aux-sidebar"]',
    '[data-testid="overview-panel-host"]',
    '[data-testid="pane-titlebar-toolbar"]',
    '[data-testid="agent-input-box"]',
    'main',
    'a[href="/customizations"]',
    '[data-testid="settings-button"]',
    '#root'
  ];

  function getReactFiber(el) {
    if (!el) return null;
    const key = Object.keys(el).find(k => k.startsWith('__reactFiber$'));
    return key ? el[key] : null;
  }

  function collectAllProviders() {
    const values = [];
    const seenFibers = new WeakSet();
    const seenElements = new Set();

    const walkFrom = el => {
      if (!el || seenElements.has(el)) return;
      seenElements.add(el);
      for (let node = getReactFiber(el); node; node = node.return) {
        if (seenFibers.has(node)) break;
        seenFibers.add(node);
        if (node.tag === 10 && node.memoizedProps?.value !== undefined) {
          values.push(node.memoizedProps.value);
        }
      }
    };

    for (const sel of PROVIDER_ANCHOR_SELECTORS) {
      const el = document.querySelector(sel);
      if (el) walkFrom(el);
    }
    const rootChild = document.querySelector('#root')?.firstElementChild;
    if (rootChild) walkFrom(rootChild);
    if (document.body?.firstElementChild) walkFrom(document.body.firstElementChild);

    return values;
  }

  function findStore() {
    for (const val of collectAllProviders()) {
      if (val?.store?.getState && val?.store?.dispatch) return val.store;
    }
    return null;
  }

  function findCloudCodeService() {
    for (const val of collectAllProviders()) {
      if (val?.core?.cloudCodeService) return val.core.cloudCodeService;
    }
    return null;
  }

  function findConversationService() {
    for (const val of collectAllProviders()) {
      if (typeof val?.retrieveUserQuotaSummary === 'function') return val;
    }
    return null;
  }

  function findOverviewController() {
    for (const val of collectAllProviders()) {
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
      link.querySelector('[data-testid="status-loading-spinner"], .animate-spin, [role="progressbar"], [aria-busy="true"], [data-status="running" i], [data-running="true"]')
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
    ensureHostStyles();
    for (const stale of document.querySelectorAll('a[href^="/c/"].agylite-conv-active, a[href^="/c/"].agylite-conv-running')) {
      stale.classList.remove('agylite-conv-active', 'agylite-conv-running');
    }
    const activeConvId = extractConvIdFromPath(location.pathname);
    const rows = document.querySelectorAll('[data-testid="conversation-row-sidebar"]');
    if (rows.length > 0) {
      for (const row of rows) {
        if (row.closest(SKIP_CONV_HIGHLIGHT_SELECTOR)) {
          row.classList.remove('agylite-conv-active', 'agylite-conv-running');
          continue;
        }
        const link = row.querySelector('a[href^="/c/"]');
        const convId =
          String(row.getAttribute('data-cascade-id') || '').trim() ||
          extractConvIdFromPath(link?.getAttribute('href'));
        const isActive = Boolean(
          row.getAttribute('data-selected') === 'true' ||
          (activeConvId && convId === activeConvId) ||
          link?.getAttribute('aria-current') === 'page' ||
          link?.getAttribute('data-active') === 'true'
        );
        const isRunning = Boolean(
          (convId && runningConvIds.has(convId)) ||
          hasDomRunningIndicator(row)
        );
        row.classList.toggle('agylite-conv-active', isActive);
        row.classList.toggle('agylite-conv-running', isRunning);
      }
      return;
    }
    for (const link of document.querySelectorAll('a[href^="/c/"]')) {
      const target = link.closest('.agy-sidebar-row, [data-cascade-id]') || link;
      if (target.closest(SKIP_CONV_HIGHLIGHT_SELECTOR)) {
        target.classList.remove('agylite-conv-active', 'agylite-conv-running');
        continue;
      }
      const convId =
        String(target.getAttribute('data-cascade-id') || '').trim() ||
        extractConvIdFromPath(link.getAttribute('href'));
      const isActive = Boolean(
        target.getAttribute('data-selected') === 'true' ||
        (activeConvId && convId === activeConvId) ||
        link.getAttribute('aria-current') === 'page' ||
        link.getAttribute('data-active') === 'true'
      );
      const isRunning = Boolean(
        (convId && runningConvIds.has(convId)) ||
        hasDomRunningIndicator(target)
      );
      target.classList.toggle('agylite-conv-active', isActive);
      target.classList.toggle('agylite-conv-running', isRunning);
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
    const nativeBtn = document.querySelector('[data-testid="toggle-aux-sidebar"]');
    if (nativeBtn && nativeBtn.getAttribute('aria-expanded') === 'false') {
      nativeBtn.click();
      return true;
    }
    const ov = findOverviewController();
    if (ov && !ov.isPanelVisible && typeof ov.togglePanel === 'function') {
      ov.togglePanel(true);
      return true;
    }
    return false;
  }

  function syncHomeAuxButton() {
    const existing = document.getElementById('agylite-home-aux-btn');
    const isHome = location.pathname === '/' || location.pathname === '';
    const hasNativeToggle = Boolean(document.querySelector('[data-testid="toggle-aux-sidebar"]'));
    const hasController = Boolean(findOverviewController());

    if (!config.keepSidebarGlobal || !isHome || hasNativeToggle || !hasController) {
      if (existing) existing.remove();
      return;
    }
    const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
    if (!toolbar) return;
    if (existing && existing.isConnected) return;

    ensureHostStyles();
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
      const tryOpen = () => {
        if (disposed || !config.keepSidebarGlobal || userManuallyClosed) return;
        if (!isAuxPaneOpen()) openAgyLitePane();
      };
      setTimeout(tryOpen, 350);
      if (location.pathname.startsWith('/c/')) {
        setTimeout(tryOpen, 1000);
      }
    }
  }

  function onDocumentClick(e) {
    const closeBtn = e.target?.closest?.('[data-testid="toggle-aux-sidebar"],[data-testid="toggle-overview-panel"]');
    if (closeBtn && isAuxPaneOpen()) {
      userManuallyClosed = true;
    } else if (closeBtn && !isAuxPaneOpen()) {
      userManuallyClosed = false;
    }
    if (e.target?.closest?.('[data-testid="conversation-row-sidebar"], a[href^="/c/"]')) {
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
      attributeFilter: ['placeholder', 'aria-label', 'title', 'aria-current', 'aria-expanded', 'data-active', 'data-selected', 'data-state']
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
    const prevKeepGlobal = config.keepSidebarGlobal;
    config = { ...config, ...(next || {}) };

    if (!prevKeepGlobal && config.keepSidebarGlobal) {
      userManuallyClosed = false;
      lastRouteKey = '';
    }

    if (prevUi && !config.uiTranslate) {
      restoreAllUiTranslations();
    } else if (config.uiTranslate) {
      translateElementTree(document.body);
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
    cleanupLegacyThoughtDom();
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
    getCurrentRoute: () => ({ pathname: location.pathname, search: location.search }),
    dispose
  };

  scheduleScan();
})();
