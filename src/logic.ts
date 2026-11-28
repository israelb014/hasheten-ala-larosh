// Pure app logic: no DOM, no platform APIs. Everything here is unit-tested.
export type EntryType = 'pee' | 'poop' | 'accident';
export interface Entry { id: string; t: number; type: EntryType; sticker?: string }
export interface Settings {
  name: string; reminderOn: boolean; reminderMin: number; goal: number; prize: string;
  quietStart: string; quietEnd: string; sounds: boolean; shabbat: boolean;
}
export interface State {
  v: 1; settings: Settings; entries: Entry[];
  board: string[];   // stickers on the current board (may exceed goal while the prize is pending)
  album: string[];   // every sticker ever earned, in order
  lockUntil: number; // child buttons locked until this time
  anchor: number;    // reminders are counted from this time
  snoozeUntil: number;
}
export interface Win { start: number; end: number; segs: { t: number; kind: 'shabbat' | 'chag' }[] }

export const DEFAULT_SETTINGS: Settings = {
  name: 'נתנאל', reminderOn: true, reminderMin: 45, goal: 5, prize: 'הפתעה מאבא ואמא',
  quietStart: '19:30', quietEnd: '07:00', sounds: true, shabbat: true,
};
export const LOCK_MS = 60_000;
export const SNOOZE_MS = 10 * 60_000;

export function defaultState(now = 0): State {
  return { v: 1, settings: { ...DEFAULT_SETTINGS }, entries: [], board: [], album: [], lockUntil: 0, anchor: now, snoozeUntil: 0 };
}

let idCounter = 0;
export function newId(now: number): string { return now.toString(36) + '-' + (idCounter++).toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

/** A random sticker the child does not have yet; once all are collected, any random one. */
export function pickSticker(album: string[], all: string[], rnd: () => number = Math.random): string {
  const have = new Set(album);
  const missing = all.filter((id) => !have.has(id));
  const pool = missing.length ? missing : all;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
}

export function isLocked(s: State, now: number): boolean { return now < s.lockUntil; }
export function boardCount(s: State): number { return Math.min(s.board.length, s.settings.goal); }
export function boardFull(s: State): boolean { return s.board.length >= s.settings.goal; }

/** Records a pee/poop success. Returns null while the buttons are locked. */
export function recordSuccess(s: State, type: 'pee' | 'poop', now: number, all: string[], rnd: () => number = Math.random): { sticker: string; prize: boolean } | null {
  if (isLocked(s, now)) return null;
  const sticker = pickSticker(s.album, all, rnd);
  s.entries.push({ id: newId(now), t: now, type, sticker });
  s.album.push(sticker);
  s.board.push(sticker);
  s.lockUntil = now + LOCK_MS;
  s.anchor = now;
  s.snoozeUntil = 0;
  return { sticker, prize: boardFull(s) };
}

export function addAccident(s: State, now: number): Entry {
  const e: Entry = { id: newId(now), t: now, type: 'accident' };
  s.entries.push(e);
  s.anchor = now;
  s.snoozeUntil = 0;
  return e;
}

function removeLast(arr: string[], v: string) { const i = arr.lastIndexOf(v); if (i >= 0) arr.splice(i, 1); }

/** Deleting a success also takes back its sticker. */
export function deleteEntry(s: State, id: string): boolean {
  const i = s.entries.findIndex((e) => e.id === id);
  if (i < 0) return false;
  const [e] = s.entries.splice(i, 1);
  if (e.sticker) { removeLast(s.board, e.sticker); removeLast(s.album, e.sticker); }
  return true;
}

/** Parent confirmed the prize was given: start a new board. Extra stickers carry over. Album is untouched. */
export function prizeGiven(s: State): boolean {
  if (!boardFull(s)) return false;
  s.board = s.board.slice(s.settings.goal);
  return true;
}

// ---------- backup / restore ----------
export function exportBackup(s: State, now: number, version: string): string {
  return JSON.stringify({ app: 'hasheten-ala-larosh', version, exportedAt: new Date(now).toISOString(), state: s }, null, 2);
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const isTime = (x: unknown): x is string => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
export function sanitizeSettings(x: any): Settings {
  const d = DEFAULT_SETTINGS; x = x && typeof x === 'object' ? x : {};
  const num = (v: any, def: number, a: number, b: number) => (typeof v === 'number' && isFinite(v) ? clamp(Math.round(v), a, b) : def);
  const bool = (v: any, def: boolean) => (typeof v === 'boolean' ? v : def);
  return {
    name: typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 20) : d.name,
    reminderOn: bool(x.reminderOn, d.reminderOn), reminderMin: num(x.reminderMin, d.reminderMin, 15, 120),
    goal: num(x.goal, d.goal, 3, 10),
    prize: typeof x.prize === 'string' && x.prize.trim() ? x.prize.trim().slice(0, 60) : d.prize,
    quietStart: isTime(x.quietStart) ? x.quietStart : d.quietStart, quietEnd: isTime(x.quietEnd) ? x.quietEnd : d.quietEnd,
    sounds: bool(x.sounds, d.sounds), shabbat: bool(x.shabbat, d.shabbat),
  };
}
export function sanitizeState(x: any): State {
  if (!x || typeof x !== 'object') throw new Error('bad state');
  const strs = (a: any): string[] => (Array.isArray(a) ? a.filter((v) => typeof v === 'string') : []);
  const entries: Entry[] = (Array.isArray(x.entries) ? x.entries : [])
    .filter((e: any) => e && typeof e.t === 'number' && isFinite(e.t) && ['pee', 'poop', 'accident'].includes(e.type))
    .map((e: any, i: number) => ({ id: typeof e.id === 'string' ? e.id : 'r' + i, t: e.t, type: e.type, ...(typeof e.sticker === 'string' ? { sticker: e.sticker } : {}) }))
    .sort((a: Entry, b: Entry) => a.t - b.t);
  const n = (v: any) => (typeof v === 'number' && isFinite(v) ? v : 0);
  return { v: 1, settings: sanitizeSettings(x.settings), entries, board: strs(x.board), album: strs(x.album), lockUntil: n(x.lockUntil), anchor: n(x.anchor), snoozeUntil: n(x.snoozeUntil) };
}
/** Throws on anything that is not a backup of this app. */
export function importBackup(json: string): State {
  const o = JSON.parse(json);
  if (!o || o.app !== 'hasheten-ala-larosh' || !o.state) throw new Error('not a backup');
  return sanitizeState(o.state);
}

// ---------- quiet hours ----------
const toMin = (hhmm: string) => parseInt(hhmm.slice(0, 2), 10) * 60 + parseInt(hhmm.slice(3), 10);
/** Quiet from start (inclusive) to end (exclusive), device local time; may wrap past midnight. */
export function inQuiet(t: number, start: string, end: string): boolean {
  const a = toMin(start), b = toMin(end);
  if (a === b) return false;
  const d = new Date(t), m = d.getHours() * 60 + d.getMinutes();
  return a < b ? m >= a && m < b : m >= a || m < b;
}
/** First moment at or after t that is outside quiet hours. */
export function quietEndAfter(t: number, start: string, end: string): number {
  if (!inQuiet(t, start, end)) return t;
  const b = toMin(end), d = new Date(t);
  const e = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(b / 60), b % 60, 0, 0);
  if (e.getTime() <= t) e.setDate(e.getDate() + 1);
  return e.getTime();
}

// ---------- reminders ----------
export interface ReminderOpts {
  anchor: number; snoozeUntil: number; intervalMin: number; quietStart: string; quietEnd: string;
  windows: Win[];   // Shabbat / Yom Tov windows (empty when Shabbat mode is off)
  marginMs?: number; // keep this far before a window start (Android alarms may fire late)
}
export function windowAt(t: number, windows: Win[], marginMs = 0): Win | null {
  for (const w of windows) if (t >= w.start - marginMs && t < w.end) return w;
  return null;
}
/** Pushes t forward until it is outside every Shabbat window and outside quiet hours. */
export function adjustReminder(t: number, o: ReminderOpts): number {
  for (let i = 0; i < 20; i++) {
    const w = windowAt(t, o.windows, o.marginMs ?? 0);
    if (w) { t = w.end + 60_000; continue; }
    const q = quietEndAfter(t, o.quietStart, o.quietEnd);
    if (q !== t) { t = q; continue; }
    break;
  }
  return t;
}
/** When the next reminder is due. */
export function nextReminder(o: ReminderOpts): number {
  const base = o.snoozeUntil > o.anchor ? o.snoozeUntil : o.anchor + o.intervalMin * 60_000;
  return adjustReminder(base, o);
}
/** The next `count` reminder times, none earlier than `now`. Used to pre-schedule Android notifications. */
export function reminderSeries(o: ReminderOpts, now: number, count: number): number[] {
  const out: number[] = [];
  let t = nextReminder(o);
  if (t < now) t = adjustReminder(now + 5_000, o);
  for (let i = 0; i < count; i++) {
    out.push(t);
    t = adjustReminder(t + o.intervalMin * 60_000, o);
  }
  return out;
}

// ---------- log helpers ----------
export function dayStart(t: number): number { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
export function entriesOfDay(s: State, day: number): Entry[] {
  const a = dayStart(day), d = new Date(a); d.setDate(d.getDate() + 1);
  const b = d.getTime();
  return s.entries.filter((e) => e.t >= a && e.t < b).sort((x, y) => y.t - x.t);
}
export function countByType(list: Entry[]): Record<EntryType, number> {
  const c = { pee: 0, poop: 0, accident: 0 };
  for (const e of list) c[e.type]++;
  return c;
}
/** Semver compare: >0 when a is newer than b. */
export function cmpVersion(a: string, b: string): number {
  const p = (v: string) => v.replace(/^v/, '').split('-')[0].split('.').map((x) => parseInt(x, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
