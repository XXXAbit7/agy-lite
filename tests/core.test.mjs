import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { estimateStepCostUsd, formatMoney, getModelSpec } from '../lib/pricing.mjs';
import { buildTaskProgress, parseTaskMarkdown, parseUpdateStepsFromTranscript } from '../lib/progress.mjs';
import { analyzeTranscriptSteps, extractRunningConversationIds } from '../lib/session-telemetry.mjs';
import { createSettingsStore, DEFAULT_SETTINGS } from '../lib/settings.mjs';
import { maskTechnicalText, unmaskTechnicalText } from '../lib/translator.mjs';
import { normalizeQuotaResponse } from '../lib/cdp-bridge.mjs';

test('pricing computes uncached + cache + output accurately', () => {
  const spec = getModelSpec('gemini-4-neon-xhigh');
  assert.equal(spec.input, 3);
  assert.equal(spec.cache, 0.15);
  assert.equal(spec.output, 15);

  const cost = estimateStepCostUsd({
    model: 'gemini-4-neon-xhigh',
    inputTokens: 100_000,
    cacheReadTokens: 1_000_000,
    outputTokens: 10_000
  });
  // 0.3 + 0.15 + 0.15 = 0.60 USD
  assert.ok(Math.abs(cost - 0.6) < 1e-9);
  assert.equal(formatMoney(1, { currency: 'CNY', cnyRate: 7.2 }), '¥7.20');
  assert.equal(formatMoney(1, { currency: 'USD', cnyRate: 7.2 }), '$1.00');
});

test('analyzeTranscriptSteps detects context warning, cache hit, cache drop and speed', () => {
  const t0 = Date.parse('2026-12-12T04:00:00Z');
  const steps = [
    { type: 'USER_INPUT', created_at: new Date(t0).toISOString(), content: 'hi' },
    {
      type: 'PLANNER_RESPONSE',
      created_at: new Date(t0 + 10_000).toISOString(),
      model: 'gemini-4-neon-xhigh',
      input_tokens: 10_000,
      cache_read_tokens: 790_000, // 800k total -> 80% of 1M, 98.8% hit
      output_tokens: 500
    },
    {
      type: 'PLANNER_RESPONSE',
      created_at: new Date(t0 + 30_000).toISOString(),
      model: 'gemini-4-neon-xhigh',
      input_tokens: 720_000,
      cache_read_tokens: 80_000, // 10% hit within 20s -> cache drop!
      output_tokens: 600
    }
  ];

  const out = analyzeTranscriptSteps(steps, {
    cacheTtlMinutes: 5,
    contextWarnPct: 75,
    nowMs: t0 + 90_000
  });
  assert.equal(out.contextTokens, 800_000);
  assert.equal(out.contextPct, 80);
  assert.equal(out.contextWarn, true);
  assert.equal(out.lastStepHitRatePct, 10);
  assert.equal(out.cacheDropped, true);
  assert.equal(out.cacheDropDetail.fromPct, 99);
  assert.equal(out.cacheDropDetail.toPct, 10);
  assert.equal(out.avgTokPerSec, 40); // (500/10 + 600/20) / 2 = 40
  assert.equal(out.cacheRemainingSec, 240);
});

test('progress parses update_steps, task.md and flags stuck tasks', () => {
  const md = parseTaskMarkdown('- [x] Step A\n- [/] Step B\n- [ ] Step C');
  assert.equal(md.length, 3);
  assert.equal(md[0].status, 'done');
  assert.equal(md[1].status, 'in_progress');

  const nowMs = Date.parse('2026-12-12T04:10:00Z');
  const steps = [
    {
      type: 'PLANNER_RESPONSE',
      created_at: '2026-12-12T04:02:00Z',
      tool_calls: [
        {
          name: 'default_api:update_steps',
          args: {
            steps: [
              { title: 'Clean old plugins', status: 'done' },
              { title: 'Build agy-lite', status: 'in_progress' }
            ]
          }
        },
        {
          name: 'default_api:run_command',
          args: { toolSummary: 'Run test suite' }
        }
      ]
    }
  ];
  const parsed = parseUpdateStepsFromTranscript(steps);
  assert.equal(parsed.tasks.length, 2);

  const prog = buildTaskProgress({
    steps,
    summaryRow: { status: 'RUNNING', not_fully_idle: 1 },
    stuckMinutes: 5,
    nowMs
  });
  assert.equal(prog.isRunning, true);
  assert.equal(prog.isStuck, true);
  assert.equal(prog.doneCount, 1);
  assert.equal(prog.totalCount, 2);
  assert.equal(prog.percent, 50);
  assert.equal(prog.phase.key, 'working');
});

test('translator masks and restores technical markdown safely', () => {
  const raw = 'Inspect `lib/cdp-bridge.mjs` at C:\\Users\\demo\\test.js and visit https://example.com/a?b=1\n```js\nconst x = 1;\n```';
  const { masked, placeholders } = maskTechnicalText(raw);
  assert.equal(placeholders.length, 4);
  assert.ok(!masked.includes('cdp-bridge.mjs'));
  assert.ok(!masked.includes('const x = 1'));
  assert.equal(unmaskTechnicalText(masked, placeholders), raw);
});

test('normalizeQuotaResponse parses protobuf oneof and direct quota formats', () => {
  const res = normalizeQuotaResponse({
    groups: [
      {
        displayName: 'Gemini Models',
        description: 'Models within this group: Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen',
        buckets: [
          { bucketId: 'gemini-5h', window: '5h', remaining: { case: 'remainingFraction', value: 0.8847 }, resetTime: { seconds: 1800000000, nanos: 0 } },
          { bucketId: 'gemini-weekly', window: 'weekly', remaining: { case: 'remainingFraction', value: 0.7922 }, resetTime: { seconds: 1800500000, nanos: 0 } }
        ]
      },
      {
        groupId: 'claude',
        displayName: 'Claude and GPT models',
        description: 'Models within this group: Claude Opus 5.5, Claude Sonnet 5.5',
        buckets: [
          { bucketId: '3p-5h', window: '5h', remaining: { case: 'remainingFraction', value: 0.12 }, resetTime: { seconds: 1800001000 } },
          { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 1 }
        ]
      }
    ]
  }, 1799999000000);

  assert.equal(res.groups.length, 2);
  assert.equal(res.groups[0].fiveHour.pct, 88);
  assert.equal(res.groups[0].weekly.pct, 79);
  assert.deepEqual(res.groups[0].models, ['Gemini 4 Neon', 'Gemini 4 Carbon', 'Gemini 4 Hydrogen']);
  assert.equal(res.groups[1].fiveHour.pct, 12);
  assert.equal(res.groups[1].weekly.pct, 100);
  assert.equal(res.groups[1].minPct, 12);
});

test('settings store persists and clamps settings safely', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agylite-test-'));
  try {
    const store = createSettingsStore(dir);
    assert.equal(store.get().quotaPollSeconds, DEFAULT_SETTINGS.quotaPollSeconds);
    assert.equal(store.get().highlightActiveConversation, true);
    const updated = store.set({
      quotaPollSeconds: 5,
      currency: 'USD',
      thinkingMode: 'replace',
      highlightActiveConversation: false
    });
    assert.equal(updated.quotaPollSeconds, 15); // clamped
    assert.equal(updated.currency, 'USD');
    assert.equal(updated.thinkingMode, 'replace');
    assert.equal(updated.highlightActiveConversation, false);

    const reloaded = createSettingsStore(dir);
    assert.equal(reloaded.get().currency, 'USD');
    assert.equal(reloaded.get().thinkingMode, 'replace');
    assert.equal(reloaded.get().highlightActiveConversation, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('extractRunningConversationIds resolves active top-level and subagent parents while ignoring killed rows', () => {
  const ids = extractRunningConversationIds([
    { conversation_id: 'conv-idle', status: 'CASCADE_RUN_STATUS_IDLE', not_fully_idle: 0, parent_conversation_id: '', killed: 0 },
    { conversation_id: 'conv-running', status: 'CASCADE_RUN_STATUS_RUNNING', not_fully_idle: 1, parent_conversation_id: '', killed: 0 },
    { conversation_id: 'conv-killed', status: 'CASCADE_RUN_STATUS_RUNNING', not_fully_idle: 1, parent_conversation_id: '', killed: 1 },
    { conversation_id: 'conv-parent', status: 'CASCADE_RUN_STATUS_IDLE', not_fully_idle: 0, parent_conversation_id: '', killed: 0 },
    { conversation_id: 'conv-child', status: 'CASCADE_RUN_STATUS_RUNNING', not_fully_idle: 1, parent_conversation_id: 'conv-parent', killed: 0 }
  ]);
  assert.deepEqual(ids, ['conv-child', 'conv-parent', 'conv-running']);
});
