// In-App OTA Updater (works inside Android WebView APK via AndroidOTA bridge AND in browsers)

const LOCAL_VERSION_KEY = 'biz_app_version';
const DEFAULT_VERSION = { version: '1.0.0', build: 1, notes: 'Initial release' };

export function isAndroidApp() {
  return typeof window !== 'undefined' && !!window.AndroidOTA;
}

export function getInstalledVersion() {
  try {
    if (isAndroidApp() && window.AndroidOTA.getAppVersion) {
      const info = JSON.parse(window.AndroidOTA.getAppVersion());
      return info.webVersion || localStorage.getItem(LOCAL_VERSION_KEY) || DEFAULT_VERSION.version;
    }
    return localStorage.getItem(LOCAL_VERSION_KEY) || DEFAULT_VERSION.version;
  } catch {
    return DEFAULT_VERSION.version;
  }
}

export async function fetchLocalManifest() {
  try {
    const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return DEFAULT_VERSION;
    const data = await res.json();
    localStorage.setItem(LOCAL_VERSION_KEY, data.version);
    return data;
  } catch {
    return DEFAULT_VERSION;
  }
}

export async function checkForUpdate() {
  const local = await fetchLocalManifest();
  const baseUrl = isAndroidApp()
    ? (window.AndroidOTA.getUpdateUrl?.() || 'https://quantumking176.github.io/business-game/')
    : './';
  const url = baseUrl.replace(/\/?$/, '/') + 'version.json?nocache=' + Date.now();
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not reach update server (HTTP ' + res.status + ')');
  const remote = await res.json();
  const hasUpdate = (remote.build || 0) > (local.build || 0) || remote.version !== local.version;
  return { local, remote, hasUpdate };
}

export async function applyUpdate(remote, onProgress) {
  onProgress?.(20, 'Clearing old cached files...');

  // Clear browser Cache API if present
  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  }

  onProgress?.(50, 'Refreshing service worker...');
  if ('serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.update().catch(() => r.unregister())));
  }

  if (remote?.version) {
    localStorage.setItem(LOCAL_VERSION_KEY, remote.version);
  }

  onProgress?.(85, 'Applying latest version...');

  if (isAndroidApp() && window.AndroidOTA.applyUpdate) {
    window.AndroidOTA.applyUpdate(remote?.version || '', remote?.build || 0);
    return;
  }

  onProgress?.(100, 'Reloading game...');
  const u = new URL(window.location.href);
  u.searchParams.set('v', remote?.version || String(Date.now()));
  u.searchParams.set('t', String(Date.now()));
  window.location.replace(u.toString());
}
