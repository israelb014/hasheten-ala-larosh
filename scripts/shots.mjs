// Screenshots of every screen at 412x915 (run `npm run dev` first, or pass a URL).

import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] || 'http://localhost:5173/';
const only = process.argv[3];
const out = 'shots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, locale: 'he-IL', timezoneId: 'Asia/Jerusalem' });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
page.on('pageerror', (e) => console.log('page error:', e.message));

const DAY = 86400000;
function seed(n = 3, goal = 5) {
  const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const t = (h, m, back = 0) => d0.getTime() - back * DAY + h * 3600000 + m * 60000;
  const ids = ['star', 'rocket', 'dino', 'car', 'lion', 'rainbow', 'train', 'whale', 'bee', 'robot', 'cat', 'moon'];
  const entries = [
    { id: 'a', t: t(8, 10), type: 'pee', sticker: ids[0] }, { id: 'b', t: t(10, 45), type: 'accident' },
    { id: 'c', t: t(12, 30), type: 'poop', sticker: ids[1] }, { id: 'd', t: t(15, 20), type: 'pee', sticker: ids[2] },
    { id: 'e', t: t(9, 5, 1), type: 'pee' }, { id: 'f', t: t(13, 40, 1), type: 'accident' }, { id: 'g', t: t(17, 0, 1), type: 'poop' },
    { id: 'h', t: t(7, 30, 2), type: 'pee' }, { id: 'i', t: t(11, 15, 2), type: 'pee' }, { id: 'j', t: t(16, 10, 3), type: 'accident' }, { id: 'k', t: t(18, 20, 4), type: 'pee' },
  ];
  return { v: 1, settings: { name: 'נתנאל', reminderOn: true, reminderMin: 45, goal, prize: 'הפתעה מאבא ואמא', quietStart: '19:30', quietEnd: '07:00', sounds: true, shabbat: false },
    entries, board: ids.slice(0, n), album: ids.slice(0, Math.max(n, 9)), lockUntil: 0, anchor: now, snoozeUntil: 0 };
}
async function load(state) {
  await page.goto(url);
  await page.evaluate((s) => localStorage.setItem('hasheten-state-v1', JSON.stringify(s)), state);
  await page.goto(url);
  await page.waitForFunction(() => window.__dbg && document.fonts.ready.then(() => true));
}
async function shot(name, fn, wait = 1500, opts = {}) {
  if (only && !name.includes(only)) return;
  if (fn) await page.evaluate(fn);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png`, ...opts });
  // layout check: nothing wider than the viewport
  const over = await page.evaluate(() => { const a = document.getElementById('app'); return a.scrollWidth > a.clientWidth + 1 ? a.scrollWidth : 0; });
  if (over) console.log(name, 'HORIZONTAL OVERFLOW', over);
  console.log('shot', name);
}

await load(seed());
await shot('01-splash', null, 700);
await shot('02-home', () => __dbg.home());
await shot('04-celebrate', () => __dbg.celebrate('rocket', false), 1900);
await shot('05-board', () => __dbg.board());
await shot('07-prize', () => __dbg.prize(), 2600);
await shot('08-reminder', () => __dbg.reminder());
await shot('09-shabbat', () => { __dbg.preview(true); __dbg.shabbat(); });
await page.evaluate(() => __dbg.preview(false));
await shot('10-parent-log', () => { __dbg.setUpdate({ version: '1.0.1', url: '' }); __dbg.tab('log'); });
await shot('11-parent-log-bottom', () => { document.querySelector('.pbody').scrollTop = 9999; }, 400);
await shot('12-parent-confirm', () => { document.querySelector('.entry').click(); }, 600);
await page.evaluate(() => document.querySelector('.modal [data-a=n]').click());
await shot('13-parent-settings', () => __dbg.tab('set'), 800);
await shot('14-parent-settings-bottom', () => { document.querySelector('.pbody').scrollTop = 9999; }, 400);
await shot('03-home-locked', () => { __dbg.state.lockUntil = Date.now() + 40000; __dbg.home(); });
await load(seed(10, 10));
await shot('06-board-10', () => __dbg.board());
await load(seed(5, 5));
await shot('02b-home-full', () => __dbg.home());
// gallery of all art
await shot('20-gallery', () => {
  const a = document.getElementById('app');
  a.innerHTML = '<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:8px">' + __dbg.stickers.map((s) => __dbg.sticker(s)).join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:8px">' + ['wave', 'jump', 'bell', 'dance', 'point', 'sleep'].map((p) => __dbg.tipi(p)).join('') + __dbg.toilet() + __dbg.poop() + '</div>';
}, 500);
// small phone and desktop
await page.setViewportSize({ width: 360, height: 640 });
await load(seed());
await shot('30-small-home', () => __dbg.home());
await shot('31-small-celebrate', () => __dbg.celebrate('lion', false), 1900);
await shot('32-small-prize', () => __dbg.prize(), 2600);
await shot('33-small-reminder', () => __dbg.reminder());
await page.setViewportSize({ width: 1280, height: 800 });
await load(seed());
await shot('40-desktop-home', () => __dbg.home());
await browser.close();
