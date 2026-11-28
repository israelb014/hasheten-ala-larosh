// Shabbat / Yom Tov windows for Ramla, Israel — computed offline with @hebcal/core.
import { HebrewCalendar, Location } from '@hebcal/core';
import type { Win } from './logic';

const RAMLA = new Location(31.9297, 34.8667, true, 'Asia/Jerusalem', 'Ramla', 'IL');

/** Every window (candle lighting -> havdalah) that touches [from, to]. Adjacent Shabbat + Yom Tov merge into one window. */
export function windowsBetween(from: number, to: number): Win[] {
  const DAY = 86400_000;
  const events = HebrewCalendar.calendar({
    start: new Date(from - 5 * DAY), end: new Date(to + 5 * DAY),
    location: RAMLA, il: true, candlelighting: true,
    candleLightingMins: 18, havdalahDeg: 8.5,
  });
  const timed: { t: number; candle: boolean }[] = [];
  for (const ev of events) {
    const desc = ev.getDesc();
    const time = (ev as any).eventTime as Date | undefined;
    if (!time) continue;
    if (desc === 'Candle lighting') timed.push({ t: time.getTime(), candle: true });
    else if (desc === 'Havdalah') timed.push({ t: time.getTime(), candle: false });
  }
  timed.sort((a, b) => a.t - b.t);
  const wins: Win[] = [];
  let cur: Win | null = null;
  for (const e of timed) {
    if (e.candle) {
      // Candles on Friday start Shabbat; any other evening starts a Yom Tov day.
      // (Candle lighting in Israel is 13:00-18:00 UTC, so the UTC weekday is the Israeli weekday.)
      const kind = new Date(e.t).getUTCDay() === 5 ? 'shabbat' : 'chag';
      if (!cur) cur = { start: e.t, end: 0, segs: [] };
      cur.segs.push({ t: e.t, kind });
    } else if (cur) {
      cur.end = e.t;
      wins.push(cur);
      cur = null;
    }
  }
  return wins.filter((w) => w.end >= from && w.start <= to);
}

let cache: { from: number; to: number; wins: Win[] } | null = null;
/** Cached windows covering now-2d .. now+45d at least. */
export function windowsAround(now: number): Win[] {
  const DAY = 86400_000;
  if (!cache || now - 2 * DAY < cache.from || now + 45 * DAY > cache.to) {
    const from = now - 10 * DAY, to = now + 120 * DAY;
    cache = { from, to, wins: windowsBetween(from, to) };
  }
  return cache.wins;
}

/** Is `now` inside Shabbat or Yom Tov? Returns which, and when it ends. */
export function holyAt(now: number, wins: Win[] = windowsAround(now)): { kind: 'shabbat' | 'chag'; end: number } | null {
  for (const w of wins) {
    if (now >= w.start && now < w.end) {
      let kind = w.segs[0].kind;
      for (const s of w.segs) if (s.t <= now) kind = s.kind;
      return { kind, end: w.end };
    }
  }
  return null;
}
