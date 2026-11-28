// Everything that touches a platform API: Capacitor (Android), Electron (desktop), browser.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { cmpVersion } from './logic';

declare const __APP_VERSION__: string;
export const VERSION: string = __APP_VERSION__;
export const REPO = 'israelb014/hasheten-ala-larosh';
export const isNative = Capacitor.isNativePlatform();
interface Desktop { checkUpdates(): void; onUpdate(cb: (u: { version: string; url: string }) => void): void; openExternal(url: string): void }
const desktop: Desktop | undefined = (window as any).desktop;
export const isDesktop = !!desktop;

const ApkUpdater = registerPlugin<{ downloadAndInstall(o: { url: string }): Promise<void> }>('ApkUpdater');
export const REMINDER_TEXT = 'בוא ננסה לשבת';
export const APP_NAME = 'השתן עלה לראש';
const NOTIF_IDS = Array.from({ length: 16 }, (_, i) => 100 + i);

// ---------- notifications ----------
export type Perm = 'granted' | 'denied' | 'prompt' | 'unsupported';
export async function notifPermission(): Promise<Perm> {
  try {
    if (isNative) { const p = await LocalNotifications.checkPermissions(); return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt'; }
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission === 'default' ? 'prompt' : (Notification.permission as Perm);
  } catch { return 'unsupported'; }
}
export async function requestNotifPermission(): Promise<Perm> {
  try {
    if (isNative) { const p = await LocalNotifications.requestPermissions(); return p.display === 'granted' ? 'granted' : 'denied'; }
    if (!('Notification' in window)) return 'unsupported';
    const r = await Notification.requestPermission();
    return r === 'default' ? 'prompt' : (r as Perm);
  } catch { return 'unsupported'; }
}
/** Android: replace all pending reminder notifications with these times. The caller guarantees none is inside Shabbat/Yom Tov or quiet hours. */
export async function scheduleNative(times: number[]): Promise<void> {
  if (!isNative) return;
  try {
    await LocalNotifications.cancel({ notifications: NOTIF_IDS.map((id) => ({ id })) });
    if (!times.length || (await notifPermission()) !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: times.slice(0, NOTIF_IDS.length).map((t, i) => ({
        id: NOTIF_IDS[i], title: APP_NAME, body: REMINDER_TEXT, schedule: { at: new Date(t), allowWhileIdle: true },
        smallIcon: 'ic_stat_drop', iconColor: '#F2A100', autoCancel: true,
      })),
    });
  } catch (e) { console.warn('schedule failed', e); }
}
export async function clearDelivered(): Promise<void> {
  if (!isNative) return;
  try { await LocalNotifications.removeAllDeliveredNotifications(); } catch { /* ignore */ }
}
export function onNativeNotificationTap(cb: () => void): void {
  if (!isNative) return;
  void LocalNotifications.addListener('localNotificationActionPerformed', () => cb());
}
export function onResume(cb: () => void): void {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cb(); });
}
/** Web/desktop: a system notification when the app is open in the background. */
export function browserNotify(): void {
  try {
    if (isNative || !('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
    const n = new Notification(APP_NAME, { body: REMINDER_TEXT, icon: './icon-192.png', lang: 'he', dir: 'rtl' });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* some browsers only allow notifications from a service worker */ }
}

// ---------- updates ----------
export interface UpdateInfo { version: string; url: string }
/** Android: ask GitHub for the latest release. The only network call the app makes. */
export async function checkAndroidUpdate(): Promise<UpdateInfo | null> {
  if (!isNative) return null;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    const j = await r.json();
    const tag: string = j.tag_name || '';
    const apk = (j.assets || []).find((a: any) => typeof a.name === 'string' && a.name.endsWith('.apk'));
    if (!apk || cmpVersion(tag, VERSION) <= 0) return null;
    return { version: tag.replace(/^v/, ''), url: apk.browser_download_url };
  } catch { return null; }
}
export function checkDesktopUpdate(cb: (u: UpdateInfo) => void): void {
  if (!desktop) return;
  desktop.onUpdate(cb);
  desktop.checkUpdates();
}
export async function installUpdate(u: UpdateInfo): Promise<void> {
  if (isNative) {
    try { await ApkUpdater.downloadAndInstall({ url: u.url }); }
    catch { window.open(u.url, '_system'); }
  } else if (desktop) desktop.openExternal(u.url);
}

// ---------- backup file ----------
export async function saveBackupFile(name: string, json: string): Promise<void> {
  if (isNative) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const w = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [w.uri] });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function pickBackupFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = () => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve(String(r.result)); r.onerror = () => resolve(null);
      r.readAsText(f);
    };
    inp.click();
  });
}

// ---------- service worker (web only) ----------
export function registerServiceWorker(): void {
  if (isNative || isDesktop || !('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || import.meta.env.DEV) return;
  // No update prompt: a new version installs in the background and takes over the next time the app is opened.
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {}); });
}
