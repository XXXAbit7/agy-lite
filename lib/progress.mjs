import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const NATIVE_STATUS_MAP = Object.freeze({
  done: 'done',
  complete: 'done',
  completed: 'done',
  in_progress: 'in_progress',
  running: 'in_progress',
  pending: 'pending',
  skipped: 'skipped',
  failed: 'failed'
});

const SEARCH_TOOL_RE = /search|grep|find|list|read|view|inspect|outline/i;
const EXEC_TOOL_RE = /run_command|exec|shell|write|edit|delete|browser|mcp/i;

export function parseTaskMarkdown(markdown = '') {
  const lines = String(markdown || '').split(/\r?\n/);
  const items = [];
  for (const line of lines) {
    const m = line.match(/^(\s*)[-*+]\s+\[([ xX/\-])\]\s+(.+)/);
    if (!m) continue;
    const depth = m[1].length;
    const mark = m[2];
    const status = /x/i.test(mark) ? 'done' : /[/\-]/.test(mark) ? 'in_progress' : 'pending';
    const title = m[3].replace(/\*\*|`/g, '').trim();
    if (title) items.push({ depth, status, title });
  }
  // Keep leaf items so parent groups aren't double-counted.
  return items
    .filter((item, idx) => !items[idx + 1] || items[idx + 1].depth <= item.depth)
    .map(({ title, status }) => ({ title, status }));
}

export function parseUpdateStepsFromTranscript(steps = []) {
  let tasks = [];
  let updatedAtMs = 0;
  let lastArrayIdx = -1;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step?.type !== 'PLANNER_RESPONSE') continue;
    const calls = Array.isArray(step.tool_calls) ? step.tool_calls : [];
    for (const call of calls) {
      if (!/(?:^|[:.])update_steps$/.test(String(call?.name || ''))) continue;
      let rawList = call?.args?.steps ?? call?.arguments?.steps;
      if (typeof rawList === 'string') {
        try { rawList = JSON.parse(rawList); } catch { continue; }
      }
      if (!Array.isArray(rawList)) continue;
      const parsed = rawList
        .map(item => {
          const title = String(item?.title || '').trim();
          const status = NATIVE_STATUS_MAP[String(item?.status || '').trim().toLowerCase()] || 'pending';
          return title ? { title, status } : null;
        })
        .filter(Boolean);
      if (parsed.length) {
        tasks = parsed;
        lastArrayIdx = i;
        const ts = Date.parse(step.created_at);
        updatedAtMs = Number.isFinite(ts) ? ts : updatedAtMs;
      }
    }
  }
  return { tasks, updatedAtMs, lastArrayIdx };
}

function summarizeToolArgs(name, args) {
  if (!args || typeof args !== 'object') return '';
  const pick =
    args.toolSummary ||
    args.focus ||
    args.Path ||
    args.path ||
    args.query ||
    args.Query ||
    args.CommandLine ||
    args.command ||
    args.Role ||
    '';
  const text = String(pick || '').trim().replace(/\s+/g, ' ');
  return text.length > 64 ? `${text.slice(0, 61)}...` : text;
}

export function derivePhase({ isRunning, latestStep, latestFocus, recentTools }) {
  if (!isRunning) {
    return { key: 'idle', label: '空闲待命', detail: '' };
  }
  const lastTool = recentTools.at(-1);
  if (lastTool) {
    if (SEARCH_TOOL_RE.test(lastTool.name)) {
      return { key: 'searching', label: '检索查阅', detail: latestFocus || lastTool.summary || lastTool.name };
    }
    if (EXEC_TOOL_RE.test(lastTool.name)) {
      return { key: 'working', label: '工具执行', detail: latestFocus || lastTool.summary || lastTool.name };
    }
  }
  if (latestStep?.type === 'USER_INPUT') {
    return { key: 'thinking', label: '思考推演', detail: latestFocus || '正在规划方案' };
  }
  if (latestStep?.thinking && !latestStep?.content) {
    return { key: 'thinking', label: '思考推演', detail: latestFocus || '深度推理中' };
  }
  return { key: 'composing', label: '生成回复', detail: latestFocus || '正在输出内容' };
}

export function buildTaskProgress({
  appDataDir,
  conversationId,
  steps = [],
  summaryRow = null,
  stuckMinutes = 5,
  nowMs = Date.now()
} = {}) {
  // 1. Merge task.md and native update_steps (latest wins)
  let mdTasks = [];
  let mdUpdatedAtMs = 0;
  if (appDataDir && conversationId) {
    try {
      const taskMdPath = join(appDataDir, 'brain', conversationId, 'task.md');
      mdUpdatedAtMs = statSync(taskMdPath).mtimeMs;
      mdTasks = parseTaskMarkdown(readFileSync(taskMdPath, 'utf8'));
    } catch {}
  }
  const native = parseUpdateStepsFromTranscript(steps);
  let tasks = mdTasks;
  let source = mdTasks.length ? 'task.md' : '';
  let tasksUpdatedAtMs = mdUpdatedAtMs;
  if (native.tasks.length && (!mdTasks.length || native.updatedAtMs >= mdUpdatedAtMs)) {
    tasks = native.tasks;
    source = 'update_steps';
    tasksUpdatedAtMs = native.updatedAtMs;
  }

  // 2. Collect latest focus + recent tool activity from latest user turn
  let latestUserIdx = -1;
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i]?.type === 'USER_INPUT') {
      latestUserIdx = i;
      break;
    }
  }
  const turnSteps = latestUserIdx >= 0 ? steps.slice(latestUserIdx) : steps.slice(-10);
  let latestFocus = '';
  const recentTools = [];
  for (const s of turnSteps) {
    if (s?.type !== 'PLANNER_RESPONSE') continue;
    const calls = Array.isArray(s.tool_calls) ? s.tool_calls : [];
    const ts = Date.parse(s.created_at) || 0;
    for (const c of calls) {
      const rawName = String(c?.name || '').replace(/^default_api:/, '');
      const args = c?.args || c?.arguments || {};
      if (rawName === 'update_focus' && args.focus) {
        let f = String(args.focus).trim();
        if (f.length >= 2 && ((f.startsWith('"') && f.endsWith('"')) || (f.startsWith("'") && f.endsWith("'")))) {
          f = f.slice(1, -1).trim();
        }
        latestFocus = f;
        continue;
      }
      if (rawName === 'update_steps') continue;
      if (rawName) {
        recentTools.push({
          name: rawName,
          summary: summarizeToolArgs(rawName, args),
          atMs: ts
        });
      }
    }
  }
  const lastStep = steps.at(-1) || null;
  const lastActivityMs = (() => {
    const ts = Date.parse(lastStep?.created_at || '');
    if (Number.isFinite(ts)) return ts;
    const modTs = Date.parse(summaryRow?.last_modified_time || '');
    return Number.isFinite(modTs) ? modTs : 0;
  })();

  // 3. Determine running state & stuck warning
  const statusStr = String(summaryRow?.status || '').toUpperCase();
  const isKilled = Boolean(summaryRow?.killed);
  const notFullyIdle = Boolean(summaryRow?.not_fully_idle);
  const hasRunningTask = tasks.some(t => t.status === 'in_progress');
  const recentOpenTurn = Boolean(
    lastStep &&
    (lastStep.type === 'USER_INPUT' ||
      (lastStep.type === 'PLANNER_RESPONSE' && Array.isArray(lastStep.tool_calls) && lastStep.tool_calls.length > 0)) &&
    lastActivityMs > 0 &&
    nowMs - lastActivityMs < 15 * 60 * 1000
  );
  const isRunning = !isKilled && Boolean(
    notFullyIdle ||
    statusStr.includes('RUNNING') ||
    statusStr.includes('ACTIVE') ||
    (hasRunningTask && recentOpenTurn)
  );

  const stuckThresholdMs = Math.max(1, Number(stuckMinutes) || 5) * 60_000;
  const idleElapsedMs = lastActivityMs > 0 ? Math.max(0, nowMs - lastActivityMs) : 0;
  const isStuck = Boolean(isRunning && lastActivityMs > 0 && idleElapsedMs >= stuckThresholdMs);

  const doneCount = tasks.filter(t => t.status === 'done' || t.status === 'skipped').length;
  const totalCount = tasks.length;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : (isRunning ? null : 100);
  const phase = derivePhase({ isRunning, latestStep: lastStep, latestFocus, recentTools });

  return {
    isRunning,
    isStuck,
    idleElapsedSec: Math.round(idleElapsedMs / 1000),
    stuckMinutes: Math.max(1, Number(stuckMinutes) || 5),
    phase,
    focus: latestFocus,
    source,
    tasksUpdatedAtMs,
    doneCount,
    totalCount,
    percent,
    tasks,
    recentTools: recentTools.slice(-5).reverse(),
    lastActivityMs
  };
}
