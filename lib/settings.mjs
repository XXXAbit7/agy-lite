import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const DEFAULT_SETTINGS = Object.freeze({
  uiTranslate: true,
  thinkingTranslate: true,
  thinkingMode: 'bilingual', // 'bilingual' | 'replace'
  quotaPollSeconds: 30,
  currency: 'CNY', // 'CNY' | 'USD'
  cnyRate: 7.25,
  contextWarnPct: 75,
  lowQuotaWarnPct: 15,
  stuckMinutes: 5,
  cacheTtlMinutes: 5,
  keepSidebarGlobal: true,
  highlightActiveConversation: true
});

export function getAppDataDir(home = homedir()) {
  return process.env.ANTIGRAVITY_APP_DATA_DIR || join(home, '.gemini', 'antigravity');
}

export function getPluginDataDir(home = homedir()) {
  return join(getAppDataDir(home), 'plugin_data', 'agy-lite');
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampFloat(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Number(n.toFixed(4))));
}

export function normalizeSettings(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  return {
    uiTranslate: typeof src.uiTranslate === 'boolean' ? src.uiTranslate : DEFAULT_SETTINGS.uiTranslate,
    thinkingTranslate: typeof src.thinkingTranslate === 'boolean' ? src.thinkingTranslate : DEFAULT_SETTINGS.thinkingTranslate,
    thinkingMode: src.thinkingMode === 'replace' || src.thinkingMode === 'bilingual'
      ? src.thinkingMode
      : DEFAULT_SETTINGS.thinkingMode,
    quotaPollSeconds: clampInt(src.quotaPollSeconds, 15, 300, DEFAULT_SETTINGS.quotaPollSeconds),
    currency: src.currency === 'USD' || src.currency === 'CNY' ? src.currency : DEFAULT_SETTINGS.currency,
    cnyRate: clampFloat(src.cnyRate, 1, 20, DEFAULT_SETTINGS.cnyRate),
    contextWarnPct: clampInt(src.contextWarnPct, 30, 98, DEFAULT_SETTINGS.contextWarnPct),
    lowQuotaWarnPct: clampInt(src.lowQuotaWarnPct, 1, 80, DEFAULT_SETTINGS.lowQuotaWarnPct),
    stuckMinutes: clampInt(src.stuckMinutes, 1, 60, DEFAULT_SETTINGS.stuckMinutes),
    cacheTtlMinutes: clampInt(src.cacheTtlMinutes, 1, 60, DEFAULT_SETTINGS.cacheTtlMinutes),
    keepSidebarGlobal: typeof src.keepSidebarGlobal === 'boolean' ? src.keepSidebarGlobal : DEFAULT_SETTINGS.keepSidebarGlobal,
    highlightActiveConversation: typeof src.highlightActiveConversation === 'boolean'
      ? src.highlightActiveConversation
      : DEFAULT_SETTINGS.highlightActiveConversation
  };
}

export function atomicWriteJson(filePath, data) {
  const dir = dirname(filePath);
  mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  renameSync(tmpPath, filePath);
}

export function createSettingsStore(dataDir = getPluginDataDir()) {
  const filePath = join(dataDir, 'settings.json');
  let current = { ...DEFAULT_SETTINGS };

  const load = () => {
    try {
      if (existsSync(filePath)) {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
        current = normalizeSettings(parsed);
      }
    } catch {
      current = { ...DEFAULT_SETTINGS };
    }
    return { ...current };
  };

  load();

  return {
    filePath,
    get() {
      return { ...current };
    },
    set(patch = {}) {
      current = normalizeSettings({ ...current, ...(patch || {}) });
      try {
        atomicWriteJson(filePath, current);
      } catch {}
      return { ...current };
    },
    reset() {
      current = { ...DEFAULT_SETTINGS };
      try {
        atomicWriteJson(filePath, current);
      } catch {}
      return { ...current };
    }
  };
}
