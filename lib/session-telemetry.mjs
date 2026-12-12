import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { estimateStepCostUsd, getModelSpec } from './pricing.mjs';
import { buildTaskProgress } from './progress.mjs';

const VALID_CONV_ID_RE = /^[a-zA-Z0-9_-]{6,128}$/;

export function extractRunningConversationIds(rows = []) {
  if (!Array.isArray(rows) || !rows.length) return [];
  const parentById = new Map();
  for (const row of rows) {
    if (row?.conversation_id) {
      parentById.set(String(row.conversation_id), String(row.parent_conversation_id || ''));
    }
  }
  const running = new Set();
  for (const row of rows) {
    if (!row?.conversation_id || row.killed) continue;
    const statusStr = String(row.status || '').toUpperCase();
    const isRunning = Boolean(
      row.not_fully_idle ||
      statusStr.includes('RUNNING') ||
      statusStr.includes('ACTIVE')
    );
    if (!isRunning) continue;
    let cur = String(row.conversation_id);
    const seen = new Set();
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      running.add(cur);
      cur = parentById.get(cur) || '';
    }
  }
  return [...running].sort();
}

function startOfLocalDayMs(nowMs) {
  const d = new Date(nowMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function parseTranscriptLines(rawText = '') {
  const steps = [];
  for (const line of String(rawText || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') steps.push(parsed);
    } catch {}
  }
  return steps;
}

export function analyzeTranscriptSteps(steps = [], {
  cacheTtlMinutes = 5,
  contextWarnPct = 75,
  nowMs = Date.now()
} = {}) {
  let latestModel = '';
  let totalUncachedInput = 0;
  let totalCacheRead = 0;
  let totalOutput = 0;
  let sessionCostUsd = 0;
  let sessionTodayCostUsd = 0;
  let lastStepCostUsd = 0;
  const sessionLocalDays = new Set();
  const todayStartMs = startOfLocalDayMs(nowMs);
  let latestContextTokens = 0;
  let latestUncached = 0;
  let latestCacheRead = 0;
  let latestOutput = 0;
  let lastStepAtMs = 0;
  let plannerStepCount = 0;
  let userTurnCount = 0;

  let prevHitRate = null;
  let prevStepAtMs = 0;
  let lastStepHitRate = null;
  let cacheDropped = false;
  let cacheDropDetail = null;

  const speedSamples = [];
  let lastStepTokPerSec = null;
  let lastLatencySec = null;
  let prevEventAtMs = 0;
  const byModel = new Map();
  const cacheTtlMs = Math.max(1, Number(cacheTtlMinutes) || 5) * 60_000;

  for (const step of steps) {
    const ts = Date.parse(step?.created_at || '');
    const stepMs = Number.isFinite(ts) ? ts : 0;

    if (step?.type === 'USER_INPUT') {
      userTurnCount++;
      if (stepMs > 0) prevEventAtMs = stepMs;
      continue;
    }

    if (step?.type !== 'PLANNER_RESPONSE') {
      if (stepMs > 0) prevEventAtMs = stepMs;
      continue;
    }

    plannerStepCount++;
    const model = String(step.model || latestModel || '');
    if (model) latestModel = model;

    const uncached = Math.max(0, Number(step.input_tokens) || 0);
    const cacheRead = Math.max(0, Number(step.cache_read_tokens) || 0);
    const output = Math.max(0, Number(step.output_tokens) || 0);
    const stepInputTotal = uncached + cacheRead;
    const stepCost = estimateStepCostUsd({
      model,
      inputTokens: uncached,
      cacheReadTokens: cacheRead,
      outputTokens: output
    });

    totalUncachedInput += uncached;
    totalCacheRead += cacheRead;
    totalOutput += output;
    sessionCostUsd += stepCost;
    if (stepMs > 0) {
      const d = new Date(stepMs);
      sessionLocalDays.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
      if (stepMs >= todayStartMs) sessionTodayCostUsd += stepCost;
    }

    if (model) {
      const entry = byModel.get(model) || { model, steps: 0, inputTokens: 0, cacheReadTokens: 0, outputTokens: 0, costUsd: 0 };
      entry.steps++;
      entry.inputTokens += uncached;
      entry.cacheReadTokens += cacheRead;
      entry.outputTokens += output;
      entry.costUsd += stepCost;
      byModel.set(model, entry);
    }

    if (stepInputTotal > 0) {
      latestContextTokens = stepInputTotal;
      latestUncached = uncached;
      latestCacheRead = cacheRead;
      latestOutput = output;
      lastStepCostUsd = stepCost;

      const hitRate = cacheRead / stepInputTotal;
      // Detect cache drop: within TTL window, meaningful context, sharp hit-rate cliff.
      if (
        prevHitRate !== null &&
        prevStepAtMs > 0 &&
        stepMs > prevStepAtMs &&
        stepMs - prevStepAtMs < cacheTtlMs &&
        stepInputTotal >= 8000 &&
        prevHitRate >= 0.5 &&
        (prevHitRate - hitRate >= 0.25 || hitRate < 0.2)
      ) {
        cacheDropped = true;
        cacheDropDetail = {
          fromPct: Math.round(prevHitRate * 100),
          toPct: Math.round(hitRate * 100),
          gapSec: Math.round((stepMs - prevStepAtMs) / 1000)
        };
      } else {
        cacheDropped = false;
        cacheDropDetail = null;
      }
      prevHitRate = hitRate;
      lastStepHitRate = hitRate;
    }

    if (stepMs > 0 && prevEventAtMs > 0 && stepMs > prevEventAtMs) {
      const deltaSec = (stepMs - prevEventAtMs) / 1000;
      if (deltaSec >= 0.4 && deltaSec <= 180) {
        lastLatencySec = Number(deltaSec.toFixed(1));
        if (output >= 40) {
          const tps = output / deltaSec;
          if (tps >= 1 && tps <= 600) {
            lastStepTokPerSec = Number(tps.toFixed(1));
            speedSamples.push(tps);
          }
        }
      }
    }

    if (stepMs > 0) {
      lastStepAtMs = stepMs;
      prevStepAtMs = stepMs;
      prevEventAtMs = stepMs;
    }
  }

  const totalInputAll = totalUncachedInput + totalCacheRead;
  const sessionHitRate = totalInputAll > 0 ? totalCacheRead / totalInputAll : null;
  const modelSpec = getModelSpec(latestModel);
  const contextLimit = modelSpec.contextWindow || 1_000_000;
  const contextPct = contextLimit > 0 ? Number(((latestContextTokens / contextLimit) * 100).toFixed(1)) : 0;
  const contextWarn = contextPct >= (Number(contextWarnPct) || 75);

  const recentSpeedSlice = speedSamples.slice(-8);
  const avgTokPerSec = recentSpeedSlice.length
    ? Number((recentSpeedSlice.reduce((a, b) => a + b, 0) / recentSpeedSlice.length).toFixed(1))
    : null;

  const cacheRemainingSec = lastStepAtMs > 0
    ? Math.max(0, Math.round((lastStepAtMs + cacheTtlMs - nowMs) / 1000))
    : 0;

  return {
    model: latestModel,
    userTurnCount,
    plannerStepCount,
    contextTokens: latestContextTokens,
    contextLimit,
    contextPct,
    contextWarn,
    latestUncached,
    latestCacheRead,
    latestOutput,
    totalUncachedInput,
    totalCacheRead,
    totalOutput,
    lastStepHitRatePct: lastStepHitRate === null ? null : Number((lastStepHitRate * 100).toFixed(1)),
    sessionHitRatePct: sessionHitRate === null ? null : Number((sessionHitRate * 100).toFixed(1)),
    cacheDropped,
    cacheDropDetail,
    cacheLastAtMs: lastStepAtMs,
    cacheTtlSec: Math.round(cacheTtlMs / 1000),
    cacheRemainingSec,
    sessionCostUsd,
    sessionTodayCostUsd,
    sessionDayCount: sessionLocalDays.size,
    lastStepCostUsd,
    avgTokPerSec,
    lastStepTokPerSec,
    lastLatencySec,
    models: [...byModel.values()].sort((a, b) => b.costUsd - a.costUsd)
  };
}

export function createTelemetryReader(appDataDir) {
  const transcriptCache = new Map(); // convId -> { stamp, steps }
  const costSummaryCache = new Map(); // convId -> { stamp, dayBuckets, weekCostUsd, weekTokens, modelCosts }
  let cachedTotals = { atMs: 0, activeStamp: '', data: null };

  function readSummaryMap() {
    const dbPath = join(appDataDir, 'conversation_summaries.db');
    const byId = new Map();
    const recent = [];
    if (!existsSync(dbPath)) return { byId, recent };
    let db;
    try {
      db = new DatabaseSync(dbPath, { readOnly: true });
      const rows = db.prepare(`
        SELECT conversation_id, title, step_count, last_modified_time, status, not_fully_idle, parent_conversation_id, killed
        FROM conversation_summaries
        ORDER BY last_modified_time DESC
        LIMIT 80
      `).all();
      const runningSet = new Set(extractRunningConversationIds(rows));
      for (const row of rows) {
        byId.set(row.conversation_id, row);
        if (!row.parent_conversation_id) {
          recent.push({
            id: row.conversation_id,
            title: row.title || row.conversation_id.slice(0, 8),
            stepCount: Number(row.step_count) || 0,
            lastModified: row.last_modified_time || '',
            status: row.status || '',
            running: runningSet.has(row.conversation_id)
          });
        }
      }
    } catch {} finally {
      try { db?.close(); } catch {}
    }
    return { byId, recent: recent.slice(0, 12) };
  }

  function readTranscriptSteps(conversationId) {
    if (!conversationId || !VALID_CONV_ID_RE.test(conversationId)) return { steps: [], stamp: '' };
    const filePath = join(appDataDir, 'brain', conversationId, '.system_generated', 'logs', 'transcript.jsonl');
    if (!existsSync(filePath)) return { steps: [], stamp: '' };
    try {
      const st = statSync(filePath);
      const stamp = `${st.mtimeMs}:${st.size}`;
      const hit = transcriptCache.get(conversationId);
      if (hit && hit.stamp === stamp) return { steps: hit.steps, stamp };
      const steps = parseTranscriptLines(readFileSync(filePath, 'utf8'));
      transcriptCache.set(conversationId, { stamp, steps });
      if (transcriptCache.size > 24) {
        transcriptCache.delete(transcriptCache.keys().next().value);
      }
      return { steps, stamp };
    } catch {
      return { steps: [], stamp: '' };
    }
  }

  function aggregateRecentCosts(nowMs = Date.now(), activeStamp = '') {
    if (cachedTotals.data && cachedTotals.activeStamp === activeStamp && nowMs - cachedTotals.atMs < 15_000) {
      return cachedTotals.data;
    }
    const brainDir = join(appDataDir, 'brain');
    const todayStart = startOfLocalDayMs(nowMs);
    const weekStart = nowMs - 7 * 24 * 60 * 60 * 1000;
    let todayCostUsd = 0;
    let weekCostUsd = 0;
    let todaySteps = 0;
    let weekSteps = 0;
    const modelWeekCosts = new Map();

    if (existsSync(brainDir)) {
      let entries = [];
      try {
        entries = readdirSync(brainDir, { withFileTypes: true });
      } catch {}

      for (const entry of entries) {
        if (!entry.isDirectory() || !VALID_CONV_ID_RE.test(entry.name)) continue;
        const txPath = join(brainDir, entry.name, '.system_generated', 'logs', 'transcript.jsonl');
        let st;
        try {
          st = statSync(txPath);
        } catch {
          continue;
        }
        if (st.mtimeMs < weekStart) continue;

        const stamp = `${st.mtimeMs}:${st.size}`;
        let cached = costSummaryCache.get(entry.name);
        if (!cached || cached.stamp !== stamp) {
          const steps = parseTranscriptLines(readFileSync(txPath, 'utf8'));
          const events = [];
          for (const s of steps) {
            if (s?.type !== 'PLANNER_RESPONSE') continue;
            const ts = Date.parse(s.created_at || '');
            if (!Number.isFinite(ts) || ts < weekStart) continue;
            const cost = estimateStepCostUsd({
              model: s.model,
              inputTokens: s.input_tokens,
              cacheReadTokens: s.cache_read_tokens,
              outputTokens: s.output_tokens
            });
            events.push({ ts, model: String(s.model || 'unknown'), cost });
          }
          cached = { stamp, events };
          costSummaryCache.set(entry.name, cached);
        }

        for (const ev of cached.events) {
          if (ev.ts >= weekStart) {
            weekCostUsd += ev.cost;
            weekSteps++;
            modelWeekCosts.set(ev.model, (modelWeekCosts.get(ev.model) || 0) + ev.cost);
          }
          if (ev.ts >= todayStart) {
            todayCostUsd += ev.cost;
            todaySteps++;
          }
        }
      }
    }

    const data = {
      todayCostUsd,
      weekCostUsd,
      todaySteps,
      weekSteps,
      topModelsWeek: [...modelWeekCosts.entries()]
        .map(([model, costUsd]) => ({ model, costUsd }))
        .sort((a, b) => b.costUsd - a.costUsd)
        .slice(0, 6)
    };
    cachedTotals = { atMs: nowMs, activeStamp, data };
    return data;
  }

  function getSnapshot(requestedConversationId, settings = {}) {
    const nowMs = Date.now();
    const { byId, recent } = readSummaryMap();
    const validReq = requestedConversationId && VALID_CONV_ID_RE.test(requestedConversationId)
      ? requestedConversationId
      : '';

    const activeId = validReq || recent[0]?.id || '';
    const summaryRow = activeId ? byId.get(activeId) || null : null;
    const { steps, stamp } = activeId ? readTranscriptSteps(activeId) : { steps: [], stamp: '' };

    const telemetry = analyzeTranscriptSteps(steps, {
      cacheTtlMinutes: settings.cacheTtlMinutes,
      contextWarnPct: settings.contextWarnPct,
      nowMs
    });
    const progress = buildTaskProgress({
      appDataDir,
      conversationId: activeId,
      steps,
      summaryRow,
      stuckMinutes: settings.stuckMinutes,
      nowMs
    });
    const totals = aggregateRecentCosts(nowMs, `${activeId}:${stamp}`);

    return {
      nowMs,
      conversationId: activeId,
      isFallbackConversation: !validReq && Boolean(activeId),
      conversationTitle: summaryRow?.title || (activeId ? activeId.slice(0, 8) : '暂无会话'),
      recentConversations: recent,
      telemetry,
      progress,
      totals
    };
  }

  function getRunningConversationIds() {
    const dbPath = join(appDataDir, 'conversation_summaries.db');
    if (!existsSync(dbPath)) return [];
    let db;
    try {
      db = new DatabaseSync(dbPath, { readOnly: true });
      const rows = db.prepare(`
        SELECT conversation_id, status, not_fully_idle, parent_conversation_id, killed
        FROM conversation_summaries
        WHERE COALESCE(killed, 0) = 0
      `).all();
      return extractRunningConversationIds(rows);
    } catch {
      return [];
    } finally {
      try { db?.close(); } catch {}
    }
  }

  return { getSnapshot, getRunningConversationIds };
}
