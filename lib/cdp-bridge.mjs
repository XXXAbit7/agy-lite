import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOST_SCRIPT_PATH = join(__dirname, 'dom-i18n.js');

function httpGetJsonLoopback(port, path, timeoutMs = 2500) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port,
      path,
      method: 'GET',
      timeout: timeoutMs
    }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        if ((res.statusCode || 0) < 200 || (res.statusCode || 0) >= 300) {
          reject(new Error(`CDP HTTP ${res.statusCode}`));
          return;
        }
        try { resolve(JSON.parse(body)); } catch (err) { reject(err); }
      });
    });
    req.on('timeout', () => { req.destroy(new Error('CDP HTTP timeout')); });
    req.on('error', reject);
    req.end();
  });
}

// Lightweight RFC 6455 loopback WebSocket client built on node:http.
// Immune to undici's browser BAD_PORTS blocklist (e.g. 2049, 6000, 6666, 10080).
function connectLoopbackWebSocket(wsUrl, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(wsUrl);
    const key = randomBytes(16).toString('base64');
    let settled = false;
    const req = http.request({
      host: parsed.hostname || '127.0.0.1',
      port: Number(parsed.port) || 80,
      path: `${parsed.pathname}${parsed.search}`,
      method: 'GET',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': key,
        'Sec-WebSocket-Version': '13'
      }
    });

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        req.destroy(new Error('CDP WebSocket open timeout'));
        reject(new Error('CDP WebSocket open timeout'));
      }
    }, timeoutMs);

    req.on('upgrade', (_res, socket, head) => {
      if (settled) { socket.destroy(); return; }
      settled = true;
      clearTimeout(timer);

      let closed = false;
      let buffer = head?.length ? Buffer.from(head) : Buffer.alloc(0);
      let fragChunks = [];
      const messageListeners = new Set();
      const closeListeners = new Set();

      const emitClose = () => {
        if (closed) return;
        closed = true;
        for (const fn of closeListeners) { try { fn(); } catch {} }
        closeListeners.clear();
        messageListeners.clear();
      };

      const sendFrame = (opcode, payloadBuf) => {
        if (closed || socket.destroyed) return;
        const len = payloadBuf.length;
        const mask = randomBytes(4);
        let header;
        if (len < 126) {
          header = Buffer.alloc(6);
          header[0] = 0x80 | opcode;
          header[1] = 0x80 | len;
          mask.copy(header, 2);
        } else if (len < 65536) {
          header = Buffer.alloc(8);
          header[0] = 0x80 | opcode;
          header[1] = 0x80 | 126;
          header.writeUInt16BE(len, 2);
          mask.copy(header, 4);
        } else {
          header = Buffer.alloc(14);
          header[0] = 0x80 | opcode;
          header[1] = 0x80 | 127;
          header.writeBigUInt64BE(BigInt(len), 2);
          mask.copy(header, 10);
        }
        const masked = Buffer.allocUnsafe(len);
        for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ mask[i & 3];
        socket.write(Buffer.concat([header, masked]));
      };

      const drainFrames = () => {
        while (buffer.length >= 2) {
          const b0 = buffer[0];
          const b1 = buffer[1];
          const fin = (b0 & 0x80) !== 0;
          const opcode = b0 & 0x0f;
          const isMasked = (b1 & 0x80) !== 0;
          let payloadLen = b1 & 0x7f;
          let offset = 2;

          if (payloadLen === 126) {
            if (buffer.length < 4) return;
            payloadLen = buffer.readUInt16BE(2);
            offset = 4;
          } else if (payloadLen === 127) {
            if (buffer.length < 10) return;
            payloadLen = Number(buffer.readBigUInt64BE(2));
            offset = 10;
          }
          if (isMasked) offset += 4;
          if (buffer.length < offset + payloadLen) return;

          const payload = buffer.subarray(offset, offset + payloadLen);
          buffer = buffer.subarray(offset + payloadLen);

          if (opcode === 0x8) { // close
            try { sendFrame(0x8, Buffer.alloc(0)); } catch {}
            socket.end();
            emitClose();
            return;
          }
          if (opcode === 0x9) { // ping -> pong
            sendFrame(0xa, payload);
            continue;
          }
          if (opcode === 0xa) continue; // pong

          if (opcode === 0x1 || opcode === 0x0) {
            fragChunks.push(Buffer.from(payload));
            if (fin) {
              const text = Buffer.concat(fragChunks).toString('utf8');
              fragChunks = [];
              for (const fn of messageListeners) {
                try { fn({ data: text }); } catch {}
              }
            }
          }
        }
      };

      socket.on('data', chunk => {
        buffer = buffer.length ? Buffer.concat([buffer, chunk]) : chunk;
        drainFrames();
      });
      socket.on('close', emitClose);
      socket.on('error', emitClose);
      drainFrames();

      resolve({
        get readyState() { return closed ? 3 : 1; },
        send(text) { sendFrame(0x1, Buffer.from(String(text), 'utf8')); },
        close() {
          if (closed) return;
          try { sendFrame(0x8, Buffer.alloc(0)); } catch {}
          try { socket.end(); } catch {}
          emitClose();
        },
        addEventListener(type, fn) {
          if (type === 'message') messageListeners.add(fn);
          else if (type === 'close') closeListeners.add(fn);
        }
      });
    });

    req.on('response', res => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        res.resume();
        reject(new Error(`CDP WebSocket upgrade rejected: HTTP ${res.statusCode}`));
      }
    });
    req.on('error', err => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
    req.end();
  });
}

export function findDevToolsPortFile(env = process.env) {
  const candidates = [
    env.ANTIGRAVITY_CDP_PORT_FILE,
    env.APPDATA && join(env.APPDATA, 'Antigravity', 'DevToolsActivePort'),
    env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Antigravity', 'DevToolsActivePort'),
    env.USERPROFILE && join(env.USERPROFILE, 'AppData', 'Roaming', 'Antigravity', 'DevToolsActivePort'),
    env.HOME && join(env.HOME, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'),
    env.HOME && join(env.HOME, '.config', 'Antigravity', 'DevToolsActivePort')
  ].filter(Boolean);

  for (const file of candidates) {
    if (existsSync(file)) return file;
  }
  return '';
}

export function readCdpEndpoint(env = process.env) {
  const file = findDevToolsPortFile(env);
  if (!file) return null;
  try {
    const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const port = Number(lines[0]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
    return { port, browserPath: lines[1] || '', file };
  } catch {
    return null;
  }
}

function toResetMs(ts) {
  if (ts == null) return null;
  if (typeof ts === 'number' && Number.isFinite(ts)) {
    return ts > 1e12 ? ts : ts * 1000;
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof ts === 'object' && ts.seconds != null) {
    return Number(ts.seconds) * 1000 + Math.floor((Number(ts.nanos) || 0) / 1e6);
  }
  return null;
}

function normalizeWindowLabel(bucket = {}) {
  const id = String(bucket.bucketId || bucket.windowId || bucket.window || bucket.id || bucket.label || '').toLowerCase();
  const durSec = Number(bucket.durationSeconds || bucket.windowSeconds || bucket.duration?.seconds || 0);
  if (id.includes('week') || id.includes('7d') || durSec >= 5 * 86400) return 'weekly';
  if (id.includes('5h') || id.includes('hour') || id.includes('short') || (durSec > 0 && durSec <= 12 * 3600)) return '5h';
  return id || '5h';
}

function extractRemainingFraction(b = {}) {
  if (b.remaining && typeof b.remaining === 'object' && b.remaining.value != null) {
    const v = Number(b.remaining.value);
    if (Number.isFinite(v)) return v;
  }
  const direct = Number(b.remainingFraction ?? b.remaining ?? b.fraction);
  return Number.isFinite(direct) ? direct : NaN;
}

function extractModelsFromDescription(desc = '') {
  const m = String(desc || '').match(/Models within this group:\s*(.+)/i);
  if (!m) return [];
  return m[1].split(',').map(s => s.trim()).filter(Boolean);
}

export function normalizeQuotaResponse(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const rawGroups = Array.isArray(raw.groups)
    ? raw.groups
    : Array.isArray(raw.quotaGroups)
      ? raw.quotaGroups
      : [];
  if (!rawGroups.length) return null;

  const groups = rawGroups.map((g, idx) => {
    const name = String(g.displayName || g.groupName || g.name || g.id || `模型池 ${idx + 1}`).trim();
    const rawBuckets = Array.isArray(g.buckets)
      ? g.buckets
      : Array.isArray(g.windows)
        ? g.windows
        : Array.isArray(g.quotas)
          ? g.quotas
          : (g.remainingFraction != null || g.remaining != null ? [g] : []);

    let fiveHour = null;
    let weekly = null;
    const extraBuckets = [];

    for (const b of rawBuckets) {
      if (b.disabled === true) continue;
      const frac = extractRemainingFraction(b);
      if (!Number.isFinite(frac)) continue;
      const pct = Math.max(0, Math.min(100, Math.round(frac * 100)));
      const resetMs = toResetMs(b.resetTime || b.resetsAt || b.resetAt);
      const win = normalizeWindowLabel(b);
      const item = {
        window: win,
        pct,
        remainingFraction: frac,
        resetMs
      };
      if (win === 'weekly' && !weekly) weekly = item;
      else if (win === '5h' && !fiveHour) fiveHour = item;
      else extraBuckets.push(item);
    }

    // If API returned two buckets without clear window names, shorter reset = 5h, longer = weekly
    if ((!fiveHour || !weekly) && extraBuckets.length) {
      const all = [fiveHour, weekly, ...extraBuckets].filter(Boolean);
      all.sort((a, b) => (a.resetMs || Infinity) - (b.resetMs || Infinity));
      fiveHour = all[0] || fiveHour;
      weekly = all.length > 1 ? all[all.length - 1] : weekly;
    }

    const minPct = Math.min(
      fiveHour ? fiveHour.pct : 100,
      weekly ? weekly.pct : 100
    );

    const parsedModels = Array.isArray(g.models) && g.models.length
      ? g.models.map(m => String(m?.displayName || m?.model || m))
      : extractModelsFromDescription(g.description);

    return {
      id: String(g.groupId || g.id || name),
      name,
      models: parsedModels,
      fiveHour,
      weekly,
      minPct
    };
  });

  return {
    updatedAtMs: nowMs,
    groups
  };
}

export function createCdpBridge({ settingsStore, translator, onQuotaUpdate, getRunningConversationIds } = {}) {
  let ws = null;
  let connected = false;
  let connecting = false;
  let targetUrl = '';
  let lastError = '';
  let msgId = 0;
  const pending = new Map();
  let quotaSnapshot = null;
  let lastQuotaFetchAt = 0;
  let lastRunningIds = [];
  let lastRunningSig = '';
  let reconnectTimer = null;
  let quotaTimer = null;
  let runningTimer = null;
  let stopped = false;

  const hostScript = readFileSync(HOST_SCRIPT_PATH, 'utf8');

  function sendCdp(method, params = {}) {
    if (!ws || ws.readyState !== 1) {
      return Promise.reject(new Error('CDP not connected'));
    }
    const id = ++msgId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 12_000);
      pending.set(id, {
        resolve: res => { clearTimeout(timer); resolve(res); },
        reject: err => { clearTimeout(timer); reject(err); }
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate(expression, awaitPromise = false) {
    const res = await sendCdp('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise
    });
    if (res?.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Runtime.evaluate exception');
    }
    return res?.result?.value;
  }

  async function handleTranslateBinding(payloadStr) {
    let parsed;
    try {
      parsed = JSON.parse(payloadStr);
    } catch {
      return;
    }
    const { id, text } = parsed || {};
    if (!id) return;
    let out;
    try {
      out = await translator.translate(text);
    } catch (err) {
      out = { error: err?.message || 'translate failed' };
    }
    if (connected) {
      try {
        await evaluate(`globalThis.__agyLiteHost?.resolveTranslateResponse(${JSON.stringify(id)}, ${JSON.stringify(out)})`);
      } catch {}
    }
  }

  async function injectHostScript() {
    await sendCdp('Runtime.enable');
    await sendCdp('Runtime.addBinding', { name: '__agyLiteTranslateBridge' });
    await evaluate(hostScript);
    await syncSettings(settingsStore.get());
    lastRunningSig = '';
    await syncRunningConversations(null, true);
  }

  async function syncSettings(settings) {
    if (!connected) return;
    const payload = {
      uiTranslate: Boolean(settings.uiTranslate),
      thinkingTranslate: Boolean(settings.thinkingTranslate),
      thinkingMode: settings.thinkingMode || 'bilingual',
      keepSidebarGlobal: Boolean(settings.keepSidebarGlobal),
      highlightActiveConversation: Boolean(settings.highlightActiveConversation)
    };
    try {
      await evaluate(`globalThis.__agyLiteHost?.applyConfig(${JSON.stringify(payload)})`);
    } catch {}
    if (payload.highlightActiveConversation) {
      await syncRunningConversations(null, true);
    }
  }

  async function syncRunningConversations(ids = null, force = false) {
    const rawList = Array.isArray(ids)
      ? ids
      : (typeof getRunningConversationIds === 'function' ? getRunningConversationIds() : lastRunningIds);
    const normalized = [...new Set((rawList || []).map(v => String(v || '').trim()).filter(Boolean))].sort();
    const sig = normalized.join(',');
    lastRunningIds = normalized;
    if (!connected) return normalized;
    if (!force && sig === lastRunningSig) return normalized;
    try {
      await evaluate(`globalThis.__agyLiteHost?.setRunningConversations(${JSON.stringify(normalized)})`);
      lastRunningSig = sig;
    } catch {}
    return normalized;
  }

  async function refreshQuota(force = false) {
    if (!connected) return quotaSnapshot;
    try {
      const raw = await evaluate(`globalThis.__agyLiteHost?.fetchQuotaSummary(${Boolean(force)})`, true);
      const normalized = normalizeQuotaResponse(raw, Date.now());
      if (normalized) {
        quotaSnapshot = normalized;
        lastQuotaFetchAt = Date.now();
        onQuotaUpdate?.(quotaSnapshot);
      }
    } catch (err) {
      lastError = err?.message || 'quota fetch failed';
    }
    return quotaSnapshot;
  }

  async function selectMainPageTarget(port) {
    const targets = await httpGetJsonLoopback(port, '/json/list', 2500);
    if (!Array.isArray(targets)) return null;
    // Pick the real Antigravity Electron main window page (skip data: splash pages, devtools, and sidecar iframes)
    const pages = targets.filter(t => {
      if (t.type !== 'page' || !t.webSocketDebuggerUrl) return false;
      const u = String(t.url || '');
      if (u.startsWith('devtools://') || u.startsWith('data:') || u.startsWith('plugin://')) return false;
      return true;
    });
    const exactLocal = pages.find(t => {
      try {
        const parsed = new URL(t.url);
        return (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
          !parsed.pathname.startsWith('/preload');
      } catch {
        return false;
      }
    });
    return exactLocal || pages[0] || null;
  }

  async function connectOnce() {
    if (stopped || connected || connecting) return;
    connecting = true;
    try {
      const endpoint = readCdpEndpoint();
      if (!endpoint) {
        lastError = '未检测到调试端口（重启带 --remote-debugging-port=0 即可启用全模型额度与汉化）';
        return;
      }
      const target = await selectMainPageTarget(endpoint.port);
      if (!target?.webSocketDebuggerUrl) {
        lastError = '未找到 Antigravity 主窗口页面目标';
        return;
      }

      const socket = await connectLoopbackWebSocket(target.webSocketDebuggerUrl, 5000);

      ws = socket;
      targetUrl = target.url || '';
      connected = true;
      lastError = '';

      socket.addEventListener('message', ev => {
        let msg;
        try { msg = JSON.parse(String(ev.data)); } catch { return; }
        if (msg.id && pending.has(msg.id)) {
          const entry = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(msg.error.message || 'CDP error'));
          else entry.resolve(msg.result);
          return;
        }
        if (msg.method === 'Runtime.bindingCalled' && msg.params?.name === '__agyLiteTranslateBridge') {
          void handleTranslateBinding(msg.params.payload);
        }
      });

      socket.addEventListener('close', () => {
        connected = false;
        ws = null;
        for (const entry of pending.values()) entry.reject(new Error('CDP socket closed'));
        pending.clear();
        scheduleReconnect();
      });

      await injectHostScript();
      await refreshQuota(false);
    } catch (err) {
      connected = false;
      lastError = err?.message || 'CDP 连接失败';
      scheduleReconnect();
    } finally {
      connecting = false;
    }
  }

  function scheduleReconnect() {
    if (stopped || reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      void connectOnce();
    }, 5000);
    reconnectTimer.unref?.();
  }

  function resetQuotaTimer() {
    if (quotaTimer) clearInterval(quotaTimer);
    const sec = Math.max(15, Number(settingsStore.get().quotaPollSeconds) || 30);
    quotaTimer = setInterval(() => {
      if (!stopped && connected) void refreshQuota(false);
    }, sec * 1000);
    quotaTimer.unref?.();
  }

  function start() {
    stopped = false;
    void connectOnce();
    resetQuotaTimer();
    if (runningTimer) clearInterval(runningTimer);
    runningTimer = setInterval(() => {
      if (!stopped && connected && settingsStore.get().highlightActiveConversation) {
        void syncRunningConversations(null, false);
      }
    }, 2000);
    runningTimer.unref?.();
  }

  async function stop() {
    stopped = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (quotaTimer) clearInterval(quotaTimer);
    if (runningTimer) clearInterval(runningTimer);
    if (connected) {
      try { await evaluate('globalThis.__agyLiteHost?.dispose?.()'); } catch {}
    }
    try { ws?.close(); } catch {}
    ws = null;
    connected = false;
  }

  function status() {
    return {
      connected,
      targetUrl,
      lastError,
      lastQuotaFetchAt
    };
  }

  return {
    start,
    stop,
    syncSettings,
    syncRunningConversations,
    resetQuotaTimer,
    refreshQuota,
    getQuota: () => quotaSnapshot,
    status
  };
}
