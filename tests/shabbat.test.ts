import { describe, it, expect } from 'vitest';
import { windowsBetween, holyAt } from '../src/shabbat';
import { adjustReminder, reminderSeries, windowAt } from '../src/logic';

const il = (s: string) => new Date(s + '+02:00').getTime();   // Israel winter time
const ild = (s: string) => new Date(s + '+03:00').getTime();  // Israel summer time
const hm = (t: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
const day = (t: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(t));

describe('Shabbat windows (Ramla)', () => {
  const wins = windowsBetween(il('2026-11-23T00:00'), il('2026-11-30T00:00'));
  it('finds exactly the Shabbat of 27-28 Nov 2026', () => {
    expect(wins.length).toBe(1);
    expect(day(wins[0].start)).toBe('2026-11-27');
    expect(day(wins[0].end)).toBe('2026-11-28');
  });
  it('candle lighting is 18 minutes before sunset and havdalah at nightfall', () => {
    // Sunset in Ramla on 27 Nov 2026 is about 16:37 -> candles about 16:19; nightfall (8.5 deg) about 17:15-17:20.
    expect(hm(wins[0].start) >= '16:10' && hm(wins[0].start) <= '16:25').toBe(true);
    expect(hm(wins[0].end) >= '17:08' && hm(wins[0].end) <= '17:25').toBe(true);
  });
  it('is Shabbat inside the window and a weekday outside it', () => {
    expect(holyAt(il('2026-11-27T12:00'), wins)).toBeNull();
    expect(holyAt(wins[0].start - 60_000, wins)).toBeNull();
    expect(holyAt(wins[0].start, wins)?.kind).toBe('shabbat');
    expect(holyAt(il('2026-11-28T10:00'), wins)?.kind).toBe('shabbat');
    expect(holyAt(wins[0].end - 1, wins)?.kind).toBe('shabbat');
    expect(holyAt(wins[0].end, wins)).toBeNull();
    expect(holyAt(il('2026-11-29T10:00'), wins)).toBeNull();
  });
  it('every week of a year has a Shabbat window of about 25 hours', () => {
    const all = windowsBetween(il('2027-01-01T00:00'), il('2027-12-31T00:00'));
    let t = il('2027-01-02T11:00'); // a Saturday
    for (let i = 0; i < 52; i++, t += 7 * 86400_000) {
      const h = holyAt(t, all);
      expect(h, new Date(t).toISOString()).not.toBeNull();
    }
    for (const w of all) {
      const hours = (w.end - w.start) / 3600_000;
      expect(hours).toBeGreaterThan(24.5);
      expect(hours).toBeLessThan(74);
    }
  });
});

describe('Yom Tov windows (Israel schedule)', () => {
  const y = windowsBetween(il('2027-01-01T00:00'), il('2027-12-31T00:00'));
  const at = (s: string, summer = true) => holyAt(summer ? ild(s) : il(s), y);
  it('Pesach 2027: first day (Thu 22 Apr) and seventh day (Wed 28 Apr), not chol hamoed, no second day', () => {
    expect(at('2027-04-21T12:00')).toBeNull();
    expect(at('2027-04-21T20:30')?.kind).toBe('chag');
    expect(at('2027-04-22T12:00')?.kind).toBe('chag');
    expect(at('2027-04-22T21:30')).toBeNull();
    expect(at('2027-04-23T12:00')).toBeNull();           // Israel: no second Yom Tov day
    expect(at('2027-04-25T12:00')).toBeNull();           // chol hamoed
    expect(at('2027-04-28T12:00')?.kind).toBe('chag');
    expect(at('2027-04-29T12:00')).toBeNull();
  });
  it('Shavuot 2027 (Fri 11 Jun) is adjacent to Shabbat: one merged window, label switches to Shabbat', () => {
    const w = y.find((x) => day(x.start) === '2027-06-10')!;
    expect(w).toBeTruthy();
    expect(day(w.end)).toBe('2027-06-12');
    expect(w.segs.map((s) => s.kind)).toEqual(['chag', 'shabbat']);
    expect(at('2027-06-10T12:00')).toBeNull();
    expect(at('2027-06-10T21:00')?.kind).toBe('chag');
    expect(at('2027-06-11T12:00')?.kind).toBe('chag');
    expect(at('2027-06-11T21:30')?.kind).toBe('shabbat'); // Friday night: no gap between Yom Tov and Shabbat
    expect(at('2027-06-12T12:00')?.kind).toBe('shabbat');
    expect(at('2027-06-12T21:30')).toBeNull();
  });
  it('Rosh Hashana 5788 (Sat-Sun 2-3 Oct 2027): two days in one window, Shabbat then chag', () => {
    const w = y.find((x) => day(x.start) === '2027-10-01')!;
    expect(day(w.end)).toBe('2027-10-03');
    expect(at('2027-10-02T12:00')?.kind).toBe('shabbat');
    expect(at('2027-10-02T21:00')?.kind).toBe('chag');   // Saturday night is still Yom Tov
    expect(at('2027-10-03T12:00')?.kind).toBe('chag');
    expect(at('2027-10-03T20:30')).toBeNull();
  });
  it('Yom Kippur, Sukkot and Shmini Atzeret 2027', () => {
    expect(at('2027-10-11T12:00')?.kind).toBe('chag');   // Yom Kippur, Monday
    expect(at('2027-10-10T12:00')).toBeNull();
    expect(at('2027-10-16T12:00')?.kind).toBe('shabbat'); // Sukkot day 1 falls on Shabbat
    expect(at('2027-10-18T12:00')).toBeNull();           // chol hamoed
    expect(at('2027-10-23T12:00')?.kind).toBe('shabbat'); // Shmini Atzeret on Shabbat
  });
  it('Rosh Hashana 5787 and Sukkot 2026 on weekdays', () => {
    const w = windowsBetween(il('2026-09-01T00:00'), il('2026-10-10T00:00'));
    expect(holyAt(ild('2026-09-12T12:00'), w)?.kind).toBe('shabbat'); // RH day 1 on Shabbat
    expect(holyAt(ild('2026-09-13T12:00'), w)?.kind).toBe('chag');    // RH day 2 Sunday
    expect(holyAt(ild('2026-09-21T12:00'), w)?.kind).toBe('chag');    // Yom Kippur Monday
    expect(holyAt(ild('2026-09-22T12:00'), w)).toBeNull();
  });
  it('Chanukah and Purim are ordinary days', () => {
    expect(holyAt(il('2026-12-07T18:00'), windowsBetween(il('2026-12-01T00:00'), il('2026-12-20T00:00')))).toBeNull();
    expect(at('2027-03-23T12:00', false)).toBeNull();
  });
});

describe('reminders never fall inside Shabbat or Yom Tov', () => {
  const wins = windowsBetween(il('2027-01-01T00:00'), il('2027-12-31T00:00'));
  const base = { anchor: 0, snoozeUntil: 0, intervalMin: 45, quietStart: '19:30', quietEnd: '07:00', windows: wins, marginMs: 30 * 60_000 };
  it('a reminder due on Shabbat afternoon moves to after havdalah, then past quiet hours', () => {
    const t = adjustReminder(ild('2027-06-12T15:00'), base);
    expect(windowAt(t, wins)).toBeNull();
    expect(day(t)).toBe('2027-06-13');
    expect(hm(t)).toBe('07:00');
  });
  it('in winter, havdalah is before quiet hours so the reminder comes on Saturday night', () => {
    const t = adjustReminder(il('2027-01-02T12:00'), base);
    expect(day(t)).toBe('2027-01-02');
    expect(hm(t) > '17:20' && hm(t) < '18:10').toBe(true);
  });
  it('stays 30 minutes clear of candle lighting', () => {
    const w = wins.find((x) => day(x.start) === '2027-01-01')!;
    const t = adjustReminder(w.start - 10 * 60_000, base);
    expect(t).toBeGreaterThan(w.end);
    expect(adjustReminder(w.start - 31 * 60_000, base)).toBe(w.start - 31 * 60_000);
  });
  it('a whole year of scheduled series never touches a window, its margin, or quiet hours', () => {
    let now = il('2027-01-01T06:00');
    for (let i = 0; i < 365 * 4; i++, now += 6 * 3600_000 + 7 * 60_000) {
      for (const t of reminderSeries({ ...base, anchor: now }, now, 16)) {
        expect(windowAt(t, wins, base.marginMs), new Date(t).toISOString()).toBeNull();
        const h = hm(t);
        expect(h >= '07:00' && h < '19:30', h).toBe(true);
        expect(t).toBeGreaterThanOrEqual(now);
      }
    }
  });
});
