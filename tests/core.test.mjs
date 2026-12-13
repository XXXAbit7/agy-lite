import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { estimateStepCostUsd, formatMoney, getModelSpec } from '../lib/pricing.mjs';
import { buildTaskProgress, parseTaskMarkdown, parseUpdateStepsFromTranscript } from '../lib/progress.mjs';
import { analyzeTranscriptSteps, extractRunningConversationIds } from '../lib/session-telemetry.mjs';
import { createSettingsStore, DEFAULT_SETTINGS } from '../lib/settings.mjs';
import { normalizeQuotaResponse } from '../lib/cdp-bridge.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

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

test('dom-i18n translates verified UI phrases locally, skips non-UI text, restores cleanly, and uses Google 4-color running highlight', () => {
  class MockNode {
    constructor(nodeType) {
      this.nodeType = nodeType;
      this.parentElement = null;
      this.childNodes = [];
      this.isConnected = true;
    }
  }
  class MockText extends MockNode {
    constructor(val) { super(3); this.nodeValue = val; }
  }
  class MockEl extends MockNode {
    constructor(tag, attrs = {}) {
      super(1);
      this.tagName = tag.toUpperCase();
      this.attrs = new Map(Object.entries(attrs));
      this.classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
      this.textContent = '';
      this.classList = {
        add: c => this.classes.add(c),
        remove: (...cs) => cs.forEach(c => this.classes.delete(c)),
        toggle: (c, f) => (f === undefined ? (this.classes.has(c) ? this.classes.delete(c) : this.classes.add(c)) : (f ? this.classes.add(c) : this.classes.delete(c))),
        contains: c => this.classes.has(c)
      };
    }
    get id() { return this.attrs.get('id') || ''; }
    set id(v) { this.attrs.set('id', v); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    removeAttribute(k) { this.attrs.delete(k); }
    appendChild(child) { child.parentElement = this; this.childNodes.push(child); return child; }
    remove() {
      this.isConnected = false;
      if (this.parentElement) {
        this.parentElement.childNodes = this.parentElement.childNodes.filter(c => c !== this);
      }
    }
    matches(sel) {
      return sel.split(',').some(part => {
        const s = part.trim();
        if (!s) return false;
        if (s === '[placeholder]') return this.attrs.has('placeholder');
        if (s === '[aria-label]') return this.attrs.has('aria-label');
        if (s === '[title]') return this.attrs.has('title');
        if (s === '[data-quotable]') return this.attrs.has('data-quotable');
        return false;
      });
    }
    closest(sel) {
      let cur = this;
      while (cur) {
        if (cur.matches && cur.matches(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = n => {
        for (const c of n.childNodes) {
          if (c.nodeType === 1) {
            if (c.matches(sel)) out.push(c);
            walk(c);
          }
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  const head = new MockEl('head');
  const body = new MockEl('body');
  const cases = [
    ['Models & Usage', '模型与用量'],
    ['Model Credits', '模型积分'],
    ['Thinking effort', '推理强度'],
    ['Applies to /btw and messages sent after this turn', '适用于 /btw 及本轮之后发送的消息'],
    ['Model unavailable, retrying in 6s (attempt 2/9)', '模型暂不可用，6 秒后重试（第 2/9 次）'],
    ['Resets in 1d 8h', '1 天 8 小时后重置'],
    ['Hey, DemoUser, what are we building today?', '嗨，DemoUser，今天想构建什么？']
  ];
  const untouched = ['demo@example.com', 'sample-video.mp4'];

  const nodes = cases.map(([src]) => {
    const span = new MockEl('span');
    const tn = new MockText(src);
    span.appendChild(tn);
    body.appendChild(span);
    return tn;
  });
  const untouchedNodes = untouched.map(src => {
    const span = new MockEl('span');
    const tn = new MockText(src);
    span.appendChild(tn);
    body.appendChild(span);
    return { src, tn };
  });
  const quotable = new MockEl('div', { 'data-quotable': 'true' });
  const qText = new MockText('Models & Usage');
  quotable.appendChild(qText);
  body.appendChild(quotable);

  const inputEl = new MockEl('input', { placeholder: 'Ask anything...', title: 'Open Settings' });
  body.appendChild(inputEl);

  const rafQueue = [];
  const sandbox = {
    console, Map, Set, WeakSet, RegExp, Object, Array, String, Number, Boolean, Date, JSON,
    setTimeout: () => 1, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {},
    requestAnimationFrame: fn => rafQueue.push(fn),
    NodeFilter: { SHOW_TEXT: 4 },
    MutationObserver: class { observe() {} disconnect() {} },
    location: { pathname: '/', search: '' },
    window: { addEventListener() {}, removeEventListener() {} },
    document: {
      head, body,
      createElement: t => new MockEl(t),
      getElementById: id => head.childNodes.find(e => e.id === id) || body.childNodes.find(e => e.id === id) || null,
      querySelector: sel => body.querySelector(sel),
      querySelectorAll: sel => body.querySelectorAll(sel),
      addEventListener() {}, removeEventListener() {},
      createTreeWalker(root) {
        const list = [];
        const walk = n => {
          for (const c of n.childNodes) {
            if (c.nodeType === 3) list.push(c);
            else if (c.nodeType === 1) walk(c);
          }
        };
        walk(root);
        let idx = 0;
        return { nextNode: () => (idx < list.length ? list[idx++] : null) };
      }
    }
  };
  sandbox.globalThis = sandbox;

  const domCode = readFileSync(join(__dirname, '..', 'lib', 'dom-i18n.js'), 'utf8');
  vm.runInNewContext(domCode, sandbox);
  while (rafQueue.length) rafQueue.shift()();

  assert.equal(sandbox.__agyLiteHost.version, '0.6.2');
  assert.equal('openAgyLitePane' in sandbox.__agyLiteHost, false);
  assert.equal(body.querySelectorAll('#agylite-home-aux-btn').length, 0);
  for (let i = 0; i < cases.length; i++) {
    assert.equal(nodes[i].nodeValue, cases[i][1]);
  }
  for (const item of untouchedNodes) {
    assert.equal(item.tn.nodeValue, item.src);
  }
  assert.equal(qText.nodeValue, 'Models & Usage');
  assert.equal(inputEl.getAttribute('placeholder'), '输入任何问题...');
  assert.equal(inputEl.getAttribute('title'), '打开设置');

  const styleEl = head.childNodes.find(e => e.id === 'agylite-host-style');
  assert.ok(styleEl);
  const css = styleEl.textContent;
  assert.ok(css.includes('#3b82f6'));
  assert.ok(!css.includes('#10b981'));
  for (const token of ['#4285f4', '#ea4335', '#fbbc05', '#34a853', '#26b4a0', '2.4s', 'agyliteGoogleFlow']) {
    assert.ok(css.includes(token), `Expected CSS token: ${token}`);
  }

  sandbox.__agyLiteHost.applyConfig({ uiTranslate: false });
  for (let i = 0; i < cases.length; i++) {
    assert.equal(nodes[i].nodeValue, cases[i][0]);
  }
  assert.equal(inputEl.getAttribute('placeholder'), 'Ask anything...');
  assert.equal(inputEl.getAttribute('title'), 'Open Settings');
  sandbox.__agyLiteHost.dispose();
});

test('progress never marks killed conversations as running', () => {
  const prog = buildTaskProgress({
    steps: [],
    summaryRow: { status: 'CASCADE_RUN_STATUS_RUNNING', not_fully_idle: 1, killed: 1 },
    stuckMinutes: 5,
    nowMs: Date.now()
  });
  assert.equal(prog.isRunning, false);
  assert.equal(prog.phase.key, 'idle');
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

test('settings store persists, clamps, and strips legacy thinking keys safely', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agylite-test-'));
  try {
    const store = createSettingsStore(dir);
    assert.equal(store.get().quotaPollSeconds, DEFAULT_SETTINGS.quotaPollSeconds);
    assert.equal(store.get().highlightActiveConversation, true);
    const updated = store.set({
      quotaPollSeconds: 5,
      currency: 'USD',
      highlightActiveConversation: false
    });
    assert.equal(updated.quotaPollSeconds, 15); // clamped
    assert.equal(updated.currency, 'USD');
    assert.equal(updated.highlightActiveConversation, false);

    // Simulate legacy settings.json with removed thinkingTranslate / thinkingMode / keepSidebarGlobal keys
    writeFileSync(
      join(dir, 'settings.json'),
      JSON.stringify({
        quotaPollSeconds: 15,
        currency: 'USD',
        thinkingTranslate: true,
        thinkingMode: 'replace',
        keepSidebarGlobal: true,
        highlightActiveConversation: false
      }),
      'utf8'
    );

    const reloaded = createSettingsStore(dir);
    assert.equal(reloaded.get().currency, 'USD');
    assert.equal(reloaded.get().highlightActiveConversation, false);
    assert.equal('thinkingTranslate' in reloaded.get(), false);
    assert.equal('thinkingMode' in reloaded.get(), false);
    assert.equal('keepSidebarGlobal' in reloaded.get(), false);

    const onDisk = JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8'));
    assert.equal('thinkingTranslate' in onDisk, false);
    assert.equal('thinkingMode' in onDisk, false);
    assert.equal('keepSidebarGlobal' in onDisk, false);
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
