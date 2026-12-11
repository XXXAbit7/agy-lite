import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { join } from 'node:path';
import tls from 'node:tls';
import { atomicWriteJson } from './settings.mjs';

const GOOGLE_GTX_URL = 'https://translate.googleapis.com/translate_a/single';
const EDGE_TRANSLATE_URL = 'https://edge.microsoft.com/translate/translatetext?from=&to=zh-Hans';
const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

const MAX_CACHE_ENTRIES = 1500;
const PROXY_CACHE_TTL_MS = 30_000;
let cachedSysProxy = { atMs: 0, url: '' };

/**
 * Protect code blocks, inline code, URLs, and file paths so machine translation
 * never corrupts identifiers or paths.
 */
export function maskTechnicalText(text = '') {
  const placeholders = [];
  const stash = match => {
    const token = `[[AGYT${placeholders.length}]]`;
    placeholders.push(match);
    return token;
  };
  let masked = String(text || '');
  masked = masked.replace(/```[\s\S]*?```/g, stash);
  masked = masked.replace(/`[^`\n]+`/g, stash);
  masked = masked.replace(/https?:\/\/[^\s<>()]+/gi, stash);
  masked = masked.replace(/[A-Za-z]:\\(?:[^\s"'`<>|*?]+\\)*[^\s"'`<>|*?]+/g, stash);
  masked = masked.replace(/(?:^|[\s(])((?:\/[A-Za-z0-9._-]+){2,})/g, (full, p) => full.replace(p, stash(p)));
  return { masked, placeholders };
}

export function unmaskTechnicalText(text = '', placeholders = []) {
  return String(text || '').replace(/\[\[\s*AGYT\s*(\d+)\s*\]\]/gi, (full, idx) => {
    const n = Number(idx);
    return Number.isInteger(n) && n >= 0 && n < placeholders.length ? placeholders[n] : full;
  });
}

function detectSystemProxyUrl() {
  const envProxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy || '';
  if (envProxy.trim()) return envProxy.trim();
  if (process.platform !== 'win32') return '';
  const now = Date.now();
  if (now - cachedSysProxy.atMs < PROXY_CACHE_TTL_MS) return cachedSysProxy.url;

  let detected = '';
  try {
    const out = execFileSync('reg.exe', [
      'query',
      'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'
    ], { encoding: 'utf8', timeout: 1000, windowsHide: true });
    const enabled = /ProxyEnable\s+REG_DWORD\s+0x1/i.test(out);
    if (enabled) {
      const m = out.match(/ProxyServer\s+REG_SZ\s+([^\r\n]+)/i);
      const raw = (m?.[1] || '').trim();
      if (raw) {
        let hostPort = raw;
        if (raw.includes('=')) {
          const map = Object.fromEntries(
            raw.split(';').map(part => part.split('=')).filter(p => p.length === 2).map(([k, v]) => [k.toLowerCase(), v])
          );
          hostPort = map.https || map.http || '';
        }
        if (hostPort) {
          detected = /^https?:\/\//i.test(hostPort) ? hostPort : `http://${hostPort}`;
        }
      }
    }
  } catch {}

  cachedSysProxy = { atMs: now, url: detected };
  return detected;
}

function requestViaHttpProxy(targetUrl, proxyUrl, { method = 'GET', headers = {}, body = null, timeoutMs = 10_000 } = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(targetUrl);
    const proxy = new URL(proxyUrl);
    const targetPort = Number(target.port) || 443;
    const proxyPort = Number(proxy.port) || (proxy.protocol === 'https:' ? 443 : 80);

    const connectReq = http.request({
      host: proxy.hostname,
      port: proxyPort,
      method: 'CONNECT',
      path: `${target.hostname}:${targetPort}`,
      headers: { Host: `${target.hostname}:${targetPort}` }
    });
    const timer = setTimeout(() => {
      connectReq.destroy(new Error('Proxy CONNECT timeout'));
    }, timeoutMs);

    connectReq.on('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        clearTimeout(timer);
        socket.destroy();
        reject(new Error(`Proxy CONNECT failed: HTTP ${res.statusCode}`));
        return;
      }
      const tlsSocket = tls.connect({ socket, servername: target.hostname });
      const req = https.request({
        host: target.hostname,
        port: targetPort,
        path: `${target.pathname}${target.search}`,
        method,
        headers: { 'User-Agent': UA, ...headers },
        createConnection: () => tlsSocket
      }, resp => {
        let chunks = '';
        resp.setEncoding('utf8');
        resp.on('data', d => { chunks += d; });
        resp.on('end', () => {
          clearTimeout(timer);
          resolve({ status: resp.statusCode || 0, text: chunks });
        });
      });
      req.on('error', err => {
        clearTimeout(timer);
        reject(err);
      });
      if (body) req.write(body);
      req.end();
    });
    connectReq.on('error', err => {
      clearTimeout(timer);
      reject(err);
    });
    connectReq.end();
  });
}

async function httpRequest(targetUrl, options = {}) {
  const { method = 'GET', headers = {}, body = null, timeoutMs = 10_000 } = options;
  const proxyUrl = detectSystemProxyUrl();
  if (proxyUrl && /^https?:\/\//i.test(proxyUrl)) {
    return requestViaHttpProxy(targetUrl, proxyUrl, { method, headers, body, timeoutMs });
  }
  const resp = await fetch(targetUrl, {
    method,
    headers: { 'User-Agent': UA, ...headers },
    body,
    signal: AbortSignal.timeout(timeoutMs)
  });
  return { status: resp.status, text: await resp.text() };
}

async function translateViaGoogleGtx(text) {
  const url = `${GOOGLE_GTX_URL}?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(text)}`;
  const res = await httpRequest(url, { timeoutMs: 9000 });
  if (res.status < 200 || res.status >= 300) throw new Error(`Google GTX HTTP ${res.status}`);
  const parsed = JSON.parse(res.text);
  if (!Array.isArray(parsed?.[0])) throw new Error('Google GTX unexpected payload');
  return parsed[0].map(seg => (Array.isArray(seg) ? seg[0] || '' : '')).join('');
}

async function translateViaEdge(text) {
  const opts = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([text]),
    timeoutMs: 9000
  };
  let res;
  try {
    res = await httpRequest(EDGE_TRANSLATE_URL, opts);
  } catch {
    // Edge endpoint also works directly without proxy in many regions
    const direct = await fetch(EDGE_TRANSLATE_URL, {
      method: 'POST',
      headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
      body: opts.body,
      signal: AbortSignal.timeout(8000)
    });
    res = { status: direct.status, text: await direct.text() };
  }
  if (res.status < 200 || res.status >= 300) throw new Error(`Edge translate HTTP ${res.status}`);
  const parsed = JSON.parse(res.text);
  const translated = parsed?.[0]?.translations?.[0]?.text;
  if (typeof translated !== 'string') throw new Error('Edge translate unexpected payload');
  return translated;
}

async function translateViaMyMemory(text) {
  const url = `${MYMEMORY_URL}?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|zh-CN`;
  const res = await httpRequest(url, { timeoutMs: 9000 });
  if (res.status < 200 || res.status >= 300) throw new Error(`MyMemory HTTP ${res.status}`);
  const parsed = JSON.parse(res.text);
  const translated = parsed?.responseData?.translatedText;
  if (typeof translated !== 'string' || !translated.trim()) throw new Error('MyMemory empty payload');
  return translated;
}

function isAlreadyMostlyChinese(text = '') {
  const clean = String(text || '').replace(/\[\[AGYT\d+\]\]/g, '').trim();
  if (!clean) return true;
  const cjk = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (clean.match(/[A-Za-z]/g) || []).length;
  return cjk > 0 && cjk >= latin * 0.6;
}

function splitIntoChunks(text, maxChars = 1600) {
  if (text.length <= maxChars) return [text];
  const chunks = [];
  let buf = '';
  for (const para of text.split('\n')) {
    if (buf.length + para.length + 1 > maxChars && buf) {
      chunks.push(buf);
      buf = para;
    } else {
      buf = buf ? `${buf}\n${para}` : para;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function createTranslator(dataDir) {
  const cachePath = dataDir ? join(dataDir, 'translate-cache.json') : '';
  const cache = new Map();
  let saveTimer = null;

  if (cachePath && existsSync(cachePath)) {
    try {
      const saved = JSON.parse(readFileSync(cachePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        for (const [k, v] of Object.entries(saved)) {
          if (typeof v === 'string') cache.set(k, v);
        }
      }
    } catch {}
  }

  const scheduleSave = () => {
    if (!cachePath || saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try {
        atomicWriteJson(cachePath, Object.fromEntries(cache.entries()));
      } catch {}
    }, 1500);
    saveTimer.unref?.();
  };

  async function translate(rawText) {
    const input = String(rawText || '').trim();
    if (!input) return { translated: '', cached: true, skipped: true };
    const { masked, placeholders } = maskTechnicalText(input);
    if (isAlreadyMostlyChinese(masked)) {
      return { translated: input, cached: true, skipped: true };
    }

    const hash = createHash('sha256').update(input).digest('hex').slice(0, 24);
    if (cache.has(hash)) {
      const hit = cache.get(hash);
      cache.delete(hash);
      cache.set(hash, hit);
      return { translated: hit, cached: true, skipped: false };
    }

    const chunks = splitIntoChunks(masked, 1500);
    const providers = [translateViaEdge, translateViaGoogleGtx, translateViaMyMemory];
    const translatedChunks = [];
    for (const chunk of chunks) {
      let out = '';
      let lastErr = null;
      for (const fn of providers) {
        try {
          out = await fn(chunk);
          if (out) break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (!out) throw lastErr || new Error('All translation providers failed');
      translatedChunks.push(out);
    }

    const finalText = unmaskTechnicalText(translatedChunks.join('\n'), placeholders);
    cache.set(hash, finalText);
    while (cache.size > MAX_CACHE_ENTRIES) {
      cache.delete(cache.keys().next().value);
    }
    scheduleSave();
    return { translated: finalText, cached: false, skipped: false };
  }

  return { translate };
}
