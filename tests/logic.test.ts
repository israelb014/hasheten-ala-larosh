import { describe, it, expect } from 'vitest';
import * as L from '../src/logic';

const T = (s: string) => new Date(s).getTime(); // local = Asia/Jerusalem (vitest env TZ)
const ALL = Array.from({ length: 8 }, (_, i) => 's' + i);

describe('quiet hours', () => {
  it('wraps past midnight (19:30 - 07:00)', () => {
    expect(L.inQuiet(T('2026-12-01T19:29'), '19:30', '07:00')).toBe(false);
    expect(L.inQuiet(T('2026-12-01T19:30'), '19:30', '07:00')).toBe(true);
    expect(L.inQuiet(T('2026-12-01T23:59'), '19:30', '07:00')).toBe(true);
    expect(L.inQuiet(T('2026-12-02T03:00'), '19:30', '07:00')).toBe(true);
    expect(L.inQuiet(T('2026-12-02T06:59'), '19:30', '07:00')).toBe(true);
    expect(L.inQuiet(T('2026-12-02T07:00'), '19:30', '07:00')).toBe(false);
    expect(L.inQuiet(T('2026-12-02T12:00'), '19:30', '07:00')).toBe(false);
  });
  it('same-day range and empty range', () => {
    expect(L.inQuiet(T('2026-12-01T13:30'), '13:00', '15:00')).toBe(true);
    expect(L.inQuiet(T('2026-12-01T15:00'), '13:00', '15:00')).toBe(false);
    expect(L.inQuiet(T('2026-12-01T13:30'), '08:00', '08:00')).toBe(false);
  });
  it('quietEndAfter gives the next end of quiet time', () => {
    expect(L.quietEndAfter(T('2026-12-01T21:00'), '19:30', '07:00')).toBe(T('2026-12-02T07:00'));
    expect(L.quietEndAfter(T('2026-12-02T05:00'), '19:30', '07:00')).toBe(T('2026-12-02T07:00'));
    expect(L.quietEndAfter(T('2026-12-02T10:00'), '19:30', '07:00')).toBe(T('2026-12-02T10:00'));
  });
});

describe('reminder scheduling', () => {
  const o = { anchor: T('2026-12-01T10:00'), snoozeUntil: 0, intervalMin: 45, quietStart: '19:30', quietEnd: '07:00', windows: [] as L.Win[] };
  it('is due one interval after the last event', () => {
    expect(L.nextReminder(o)).toBe(T('2026-12-01T10:45'));
    expect(L.nextReminder({ ...o, intervalMin: 120 })).toBe(T('2026-12-01T12:00'));
  });
  it('snooze wins over the interval', () => {
    expect(L.nextReminder({ ...o, anchor: T('2026-12-01T10:45'), snoozeUntil: T('2026-12-01T10:55') })).toBe(T('2026-12-01T10:55'));
    expect(L.nextReminder({ ...o, snoozeUntil: T('2026-12-01T09:00') })).toBe(T('2026-12-01T10:45')); // stale snooze ignored
  });
  it('moves out of quiet hours to the morning', () => {
    expect(L.nextReminder({ ...o, anchor: T('2026-12-01T19:00') })).toBe(T('2026-12-02T07:00'));
    expect(L.nextReminder({ ...o, anchor: T('2026-12-01T18:44') })).toBe(T('2026-12-01T19:29'));
  });
  it('series is spaced by the interval and skips the night', () => {
    const s = L.reminderSeries({ ...o, anchor: T('2026-12-01T17:30') }, T('2026-12-01T17:31'), 5);
    expect(s).toEqual([T('2026-12-01T18:15'), T('2026-12-01T19:00'), T('2026-12-02T07:00'), T('2026-12-02T07:45'), T('2026-12-02T08:30')]);
  });
  it('series never starts in the past', () => {
    const now = T('2026-12-01T15:00');
    const s = L.reminderSeries(o, now, 3);
    expect(s[0]).toBe(now + 5000);
    expect(s[1]).toBe(now + 5000 + 45 * 60_000);
  });
  it('skips a Shabbat window with margin', () => {
    const w: L.Win = { start: T('2026-12-04T16:15'), end: T('2026-12-05T17:17'), segs: [{ t: T('2026-12-04T16:15'), kind: 'shabbat' }] };
    const r = L.nextReminder({ ...o, anchor: T('2026-12-04T15:15'), windows: [w], marginMs: 30 * 60_000 });
    expect(r).toBe(T('2026-12-05T17:18'));
    expect(L.nextReminder({ ...o, anchor: T('2026-12-04T14:00'), windows: [w], marginMs: 30 * 60_000 })).toBe(T('2026-12-04T14:45'));
  });
});

describe('sticker selection', () => {
  it('always gives a sticker he does not have yet', () => {
    const album: string[] = [];
    for (let i = 0; i < ALL.length; i++) {
      const s = L.pickSticker(album, ALL);
      expect(album).not.toContain(s);
      album.push(s);
    }
    expect(new Set(album).size).toBe(ALL.length);
  });
  it('after all are collected, repeats randomly from all', () => {
    const got = new Set<string>();
    for (let i = 0; i < 200; i++) got.add(L.pickSticker([...ALL], ALL));
    expect(got.size).toBe(ALL.length);
  });
  it('respects the random source', () => {
    expect(L.pickSticker(['s0'], ALL, () => 0)).toBe('s1');
    expect(L.pickSticker(['s0'], ALL, () => 0.9999)).toBe('s7');
    expect(L.pickSticker([], ALL, () => 1)).toBe('s7');
  });
});

describe('recording, lock and prize flow', () => {
  it('locks both buttons for 60 seconds after a success', () => {
    const s = L.defaultState();
    const t0 = T('2026-12-01T10:00');
    expect(L.recordSuccess(s, 'pee', t0, ALL)).not.toBeNull();
    expect(L.recordSuccess(s, 'poop', t0 + 59_000, ALL)).toBeNull();
    expect(s.entries.length).toBe(1);
    expect(L.recordSuccess(s, 'poop', t0 + 60_000, ALL)).not.toBeNull();
    expect(s.entries.map((e) => e.type)).toEqual(['pee', 'poop']);
    expect(s.anchor).toBe(t0 + 60_000);
  });
  it('fills the board, keeps it full until the prize is given, then starts empty; album keeps everything', () => {
    const s = L.defaultState();
    s.settings.goal = 3;
    let t = T('2026-12-01T08:00');
    const res = [];
    for (let i = 0; i < 3; i++, t += 3600_000) res.push(L.recordSuccess(s, 'pee', t, ALL)!);
    expect(res.map((r) => r.prize)).toEqual([false, false, true]);
    expect(L.boardFull(s)).toBe(true);
    expect(L.boardCount(s)).toBe(3);
    // another success while the prize is pending: still celebrated, board stays full
    const extra = L.recordSuccess(s, 'poop', t, ALL)!;
    expect(extra.prize).toBe(true);
    expect(L.boardCount(s)).toBe(3);
    expect(L.boardFull(s)).toBe(true);
    expect(L.prizeGiven(s)).toBe(true);
    expect(s.board).toEqual([extra.sticker]); // the extra sticker opens the new board
    expect(L.boardFull(s)).toBe(false);
    expect(s.album.length).toBe(4);
    expect(L.prizeGiven(s)).toBe(false);       // nothing to give on a board that is not full
  });
  it('accidents are logged without sticker and without lock', () => {
    const s = L.defaultState();
    const t = T('2026-12-01T08:00');
    L.addAccident(s, t);
    expect(s.album.length).toBe(0);
    expect(L.isLocked(s, t + 1)).toBe(false);
    expect(L.countByType(L.entriesOfDay(s, t))).toEqual({ pee: 0, poop: 0, accident: 1 });
  });
  it('deleting a success takes its sticker back', () => {
    const s = L.defaultState();
    const t = T('2026-12-01T08:00');
    L.recordSuccess(s, 'pee', t, ALL);
    L.recordSuccess(s, 'poop', t + 100_000, ALL);
    const id = s.entries[1].id, st = s.entries[1].sticker!;
    expect(L.deleteEntry(s, id)).toBe(true);
    expect(s.board).not.toContain(st);
    expect(s.album).not.toContain(st);
    expect(s.entries.length).toBe(1);
    expect(L.deleteEntry(s, 'nope')).toBe(false);
  });
  it('entriesOfDay returns only that day, newest first', () => {
    const s = L.defaultState();
    L.addAccident(s, T('2026-12-01T23:50'));
    L.recordSuccess(s, 'pee', T('2026-12-02T08:00'), ALL);
    L.recordSuccess(s, 'poop', T('2026-12-02T12:00'), ALL);
    const d = L.entriesOfDay(s, T('2026-12-02T15:00'));
    expect(d.map((e) => e.type)).toEqual(['poop', 'pee']);
  });
});

describe('backup and restore', () => {
  it('round-trips the whole state', () => {
    const s = L.defaultState();
    s.settings.name = 'דני'; s.settings.goal = 7; s.settings.prize = 'גלידה';
    L.recordSuccess(s, 'pee', T('2026-12-01T08:00'), ALL);
    L.addAccident(s, T('2026-12-01T09:00'));
    const back = L.importBackup(L.exportBackup(s, T('2026-12-01T10:00'), '1.0.0'));
    expect(back).toEqual(s);
  });
  it('rejects files that are not a backup', () => {
    expect(() => L.importBackup('hello')).toThrow();
    expect(() => L.importBackup('{"a":1}')).toThrow();
    expect(() => L.importBackup('{"app":"other","state":{}}')).toThrow();
  });
  it('repairs out-of-range and missing values', () => {
    const back = L.importBackup(JSON.stringify({ app: 'hasheten-ala-larosh', state: { settings: { goal: 99, reminderMin: 1, quietStart: 'x', name: '' }, entries: [{ t: 5, type: 'pee' }, { t: 'bad', type: 'pee' }, { t: 1, type: 'zzz' }], album: ['a', 3] } }));
    expect(back.settings.goal).toBe(10);
    expect(back.settings.reminderMin).toBe(15);
    expect(back.settings.quietStart).toBe('19:30');
    expect(back.settings.name).toBe('נתנאל');
    expect(back.settings.shabbat).toBe(true);
    expect(back.entries.length).toBe(1);
    expect(back.album).toEqual(['a']);
  });
});

describe('version compare', () => {
  it('orders semver', () => {
    expect(L.cmpVersion('v1.0.1', '1.0.0')).toBeGreaterThan(0);
    expect(L.cmpVersion('1.10.0', '1.9.9')).toBeGreaterThan(0);
    expect(L.cmpVersion('1.0.0', 'v1.0.0')).toBe(0);
    expect(L.cmpVersion('1.0.0', '2.0.0')).toBeLessThan(0);
  });
});
