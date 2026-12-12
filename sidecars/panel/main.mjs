import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCdpBridge } from '../../lib/cdp-bridge.mjs';
import { createTelemetryReader } from '../../lib/session-telemetry.mjs';
import { createSettingsStore, getAppDataDir, getPluginDataDir } from '../../lib/settings.mjs';
import { createTranslator } from '../../lib/translator.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = join(__dirname, '..', '..');
const PANEL_HTML_PATH = join(PLUGIN_ROOT, 'ui', 'panel.html');
const VERSION = (() => {
  try {
    return JSON.parse(readFileSync(join(PLUGIN_ROOT, 'plugin.json'), 'utf8')).version || '0.1.0';
  } catch {
    return '0.1.0';
  }
})();

async function loadSidecarSdk(appDataDir) {
  const candidates = [
    join(appDataDir, 'lib', 'node_modules', 'sidecar_sdk', 'index.mjs'),
    join(homedir(), '.gemini', 'antigravity', 'lib', 'node_modules', 'sidecar_sdk', 'index.mjs')
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      return import(pathToFileURL(p).href);
    }
  }
  return null;
}

export async function startServer({ devPort = 0 } = {}) {
  const appDataDir = getAppDataDir();
  const dataDir = getPluginDataDir();
  const settingsStore = createSettingsStore(dataDir);
  const translator = createTranslator(dataDir);
  const telemetry = createTelemetryReader(appDataDir);
  const cdp = createCdpBridge({
    settingsStore,
    translator,
    getRunningConversationIds: () => telemetry.getRunningConversationIds()
  });

  cdp.start();

  const renderPanelHtml = () => readFileSync(PANEL_HTML_PATH, 'utf8');

  const handleSnapshot = (params = {}) => {
    const settings = settingsStore.get();
    const convId = String(params.conversationId || '').trim();
    const snap = telemetry.getSnapshot(convId, settings);
    if (settings.highlightActiveConversation) {
      void cdp.syncRunningConversations();
    }
    return {
      version: VERSION,
      settings,
      cdp: cdp.status(),
      quota: cdp.getQuota(),
      ...snap
    };
  };

  const handleUpdateSettings = async (patch = {}) => {
    const prev = settingsStore.get();
    const next = settingsStore.set(patch);
    await cdp.syncSettings(next);
    if (prev.quotaPollSeconds !== next.quotaPollSeconds) {
      cdp.resetQuotaTimer();
    }
    return { settings: next, cdp: cdp.status() };
  };

  const handleRefreshQuota = async () => {
    const quota = await cdp.refreshQuota(true);
    return { quota, cdp: cdp.status() };
  };

  const handleTranslate = async (data = {}) => {
    const text = String(data.text || '');
    return translator.translate(text);
  };

  // Official Antigravity Sidecar runtime mode
  const inSidecarEnv = Boolean(
    process.env.ANTIGRAVITY_LS_ADDRESS &&
    process.env.ANTIGRAVITY_CSRF_TOKEN &&
    process.env.ANTIGRAVITY_SIDECAR_WEB_PORT &&
    !devPort
  );

  if (inSidecarEnv) {
    const sdk = await loadSidecarSdk(appDataDir);
    if (sdk?.SidecarApp) {
      const app = new sdk.SidecarApp();
      app.page('/', renderPanelHtml);
      app.api('/api/snapshot', handleSnapshot, 'GET');
      app.api('/api/settings', handleUpdateSettings, 'POST');
      app.api('/api/quota/refresh', handleRefreshQuota, 'POST');
      app.api('/api/translate', handleTranslate, 'POST');
      await app.run();
      return {
        close: async () => {
          await cdp.stop();
          await app.close();
        }
      };
    }
  }

  // Standalone local preview / test mode (loopback only)
  const port = Number(devPort || process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || 18999);
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    try {
      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderPanelHtml());
        return;
      }
      if (req.method === 'GET' && url.pathname === '/preload.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end('window.sidecar = window.sidecar || { conversationId: new URLSearchParams(location.search).get("conversationId") || "", fetch: (u, o) => fetch(u, o) };');
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/snapshot') {
        const body = handleSnapshot({ conversationId: url.searchParams.get('conversationId') || '' });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(body));
        return;
      }
      if (req.method === 'POST') {
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const payload = raw.trim() ? JSON.parse(raw) : {};
        let out;
        if (url.pathname === '/api/settings') out = await handleUpdateSettings(payload);
        else if (url.pathname === '/api/quota/refresh') out = await handleRefreshQuota();
        else if (url.pathname === '/api/translate') out = await handleTranslate(payload);
        else {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Not found' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(out));
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err?.message || 'Internal error' }));
    }
  });

  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  console.log(`[agy-lite] listening on http://127.0.0.1:${server.address().port}`);
  return {
    port: server.address().port,
    close: async () => {
      await cdp.stop();
      await new Promise(resolve => server.close(() => resolve()));
    }
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  const devIdx = process.argv.indexOf('--dev');
  const devPort = devIdx >= 0 ? Number(process.argv[devIdx + 1] || 18999) : 0;
  const runtime = await startServer({ devPort });
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await runtime.close();
      process.exit(0);
    });
  }
}
