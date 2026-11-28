// End-to-end check of the production build (run `npm run build && npm run preview` first).
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const url = process.argv[2] || 'http://localhost:4317/';
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
async function fresh(time) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'he-IL', timezoneId: 'Asia/Jerusalem' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (time) {
    // The fake clock also fakes Intl, which breaks time-zone math; keep the real Intl.
    await page.addInitScript(() => { window.__realIntl = Intl; });
    await page.clock.install({ time: new Date(time) });
    await page.addInitScript(() => { globalThis.Intl = window.__realIntl; });
  }
  await page.goto(url);
  return { ctx, page };
}
const text = (page, sel) => page.locator(sel).first().innerText();
const step = (s) => console.log('ok -', s);

// ---- weekday flow (Tuesday 1 Dec 2026, 10:00 Israel) ----
{
  const { ctx, page } = await fresh('2026-12-01T10:00:00+02:00');
  assert.equal(await page.getAttribute('html', 'dir'), 'rtl');
  assert.equal(await text(page, '.splash h1'), 'השתן עלה לראש');
  assert.equal(await text(page, '.splash .sub'), 'שלום נתנאל!');
  step('splash');
  await page.clock.runFor(3000);
  assert.equal(await text(page, '.home h1'), 'מה עשית, נתנאל?');
  assert.equal((await text(page, '.prog')).replace(/\s+/g, ' '), '0 מתוך 5');
  await page.waitForTimeout(600); // let the real-time CSS entry animation finish
  for (const sel of ['.big.pee', '.big.poop', '.prog', '.giftb', '.lock']) {
    const b = await page.locator(sel).boundingBox();
    assert.ok(b.width >= 96 && b.height >= 96, sel + ' is at least 96px: ' + b.width + 'x' + b.height);
  }
  step('home, tap targets >= 96px');
  await page.click('.big.pee', { force: true });
  await page.clock.runFor(400);
  assert.equal(await text(page, '.cel h1'), 'כל הכבוד!');
  assert.equal(await text(page, '.cel .sub'), 'קיבלת מדבקה');
  step('celebration');
  await page.clock.runFor(4200);
  await page.waitForTimeout(1200); // the sticker flight is a real-time animation
  assert.ok(await page.locator('.home.locked').count(), 'buttons locked after celebration');
  assert.equal((await text(page, '.prog')).replace(/\s+/g, ' '), '1 מתוך 5');
  await page.click('.big.poop', { force: true }); // locked: must do nothing
  await page.clock.runFor(500);
  assert.ok(await page.locator('.home').count());
  let st = await page.evaluate(() => JSON.parse(localStorage.getItem('hasheten-state-v1')));
  assert.equal(st.entries.length, 1);
  step('60 second lock blocks the second tap');
  await page.clock.runFor(61_000);
  assert.equal(await page.locator('.home.locked').count(), 0);
  // fill the board: 4 more
  for (let i = 0; i < 4; i++) {
    await page.click(i % 2 ? '.big.pee' : '.big.poop');
    await page.clock.runFor(400);
    await page.click('.cel', { position: { x: 30, y: 30 }, timeout: 3000 }).catch(() => {});
    await page.clock.runFor(700); await page.click('.cel', { position: { x: 30, y: 30 }, timeout: 500 }).catch(() => {});
    await page.clock.runFor(4000); await page.waitForTimeout(1200);
    if (i < 3) await page.clock.runFor(61_000);
  }
  assert.equal(await text(page, '.prize h1'), 'הגעת לפרס!');
  assert.equal(await text(page, '.prize .ptext'), 'הפתעה מאבא ואמא');
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('hasheten-state-v1')));
  assert.equal(st.board.length, 5); assert.equal(new Set(st.album).size, 5);
  step('prize screen after 5 different stickers');
  await page.click('.prize .homeb', { force: true }); await page.clock.runFor(400);
  await page.click('.giftb', { force: true }); await page.clock.runFor(400);
  assert.ok(await page.locator('.prize').count(), 'gift opens prize while board is full');
  // long-press "הפרס ניתן"
  assert.equal((await text(page, '.given')).trim(), 'הפרס ניתן');
  const g = await page.locator('.given').boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
  await page.clock.runFor(1000);
  assert.ok(await page.locator('.prize').count(), 'short press does nothing');
  await page.clock.runFor(1200); await page.mouse.up(); await page.clock.runFor(300);
  assert.equal((await text(page, '.prog')).replace(/\s+/g, ' '), '0 מתוך 5');
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('hasheten-state-v1')));
  assert.equal(st.board.length, 0); assert.equal(st.album.length, 5);
  step('prize given: new empty board, album kept');
  // board screen
  await page.click('.prog', { force: true }); await page.clock.runFor(400);
  assert.equal(await text(page, '.board h1'), 'המדבקות שלי');
  assert.equal(await text(page, '.board .left'), 'עוד 5 והפרס שלך!');
  assert.equal(await page.locator('.album svg').count(), 5);
  await page.click('.homeb', { force: true }); await page.clock.runFor(400);
  step('sticker board');
  // reminder after 45 minutes
  await page.clock.runFor(46 * 60_000);
  assert.equal(await text(page, '.rem h1'), 'בוא ננסה לשבת');
  assert.equal(await text(page, '.rem .go'), 'הולכים!');
  assert.equal(await text(page, '.rem .later'), 'אחר כך');
  await page.click('.later', { force: true }); await page.clock.runFor(9 * 60_000);
  assert.ok(await page.locator('.home').count(), 'snoozed');
  await page.clock.runFor(70_000);
  assert.ok(await page.locator('.rem').count(), 'reminder again after 10 minutes');
  await page.click('.go', { force: true }); await page.clock.runFor(300);
  step('reminder + snooze 10 minutes');
  // parent area: hold lock 3 seconds
  const l = await page.locator('.lock').boundingBox();
  await page.mouse.move(l.x + 48, l.y + 48); await page.mouse.down();
  await page.clock.runFor(2000);
  assert.equal(await page.locator('.parent').count(), 0, '2 seconds is not enough');
  await page.clock.runFor(1200); await page.mouse.up(); await page.clock.runFor(300);
  assert.equal(await text(page, '.pbody h2'), 'יומן');
  assert.deepEqual(await page.locator('.mini .l').allInnerTexts(), ['פיפי', 'קקי', 'פספוסים']);
  assert.equal(await page.locator('.entry').count(), 5);
  await page.click('#addacc', { force: true }); await page.clock.runFor(200);
  assert.equal(await page.locator('.entry').count(), 6);
  assert.deepEqual(await page.locator('.mini .n').allInnerTexts(), ['3', '2', '1']);
  await page.locator('.entry').first().click(); await page.clock.runFor(200);
  assert.equal(await text(page, '.modal p'), 'למחוק את הרישום?');
  await page.click('.modal [data-a=y]', { force: true }); await page.clock.runFor(200);
  assert.equal(await page.locator('.entry').count(), 5);
  step('parent log: add accident, delete with confirmation');
  await page.click('.tabs [data-tab=set]', { force: true }); await page.clock.runFor(200);
  assert.equal(await text(page, '.pbody h2'), 'הגדרות');
  assert.equal(await page.inputValue('#name'), 'נתנאל');
  assert.equal(await page.inputValue('#remMin'), '45');
  assert.equal(await page.inputValue('#prize'), 'הפתעה מאבא ואמא');
  assert.equal(await page.inputValue('#qs'), '19:30'); assert.equal(await page.inputValue('#qe'), '07:00');
  assert.equal(await page.getAttribute('#shb', 'aria-checked'), 'true');
  assert.equal(await page.getAttribute('#snd', 'aria-checked'), 'true');
  assert.equal(await text(page, '#bk'), 'גיבוי לקובץ'); assert.equal(await text(page, '#rs'), 'שחזור מקובץ'); assert.equal(await text(page, '#reset'), 'איפוס הכל');
  assert.match(await text(page, '.ver'), /^גרסה \d+\.\d+\.\d+$/);
  await page.click('#gPlus', { force: true }); await page.clock.runFor(100);
  assert.equal(await text(page, '.stepper b'), '6');
  await page.fill('#name', 'דני'); await page.locator('#name').blur(); await page.clock.runFor(100);
  // backup download
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bk', { force: true })]);
  assert.match(dl.suggestedFilename(), /^hasheten-backup-2026-12-01\.json$/);
  const backupPath = await dl.path();
  step('settings + backup file');
  // reset behind two confirmations
  await page.click('#reset', { force: true }); await page.clock.runFor(100); await page.click('.modal [data-a=y]', { force: true }); await page.clock.runFor(100);
  assert.ok(await page.locator('.modal').count(), 'second confirmation shown');
  await page.click('.modal [data-a=y]', { force: true }); await page.clock.runFor(100);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('hasheten-state-v1')));
  assert.equal(st.entries.length, 0); assert.equal(st.settings.name, 'נתנאל');
  // restore
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#rs', { force: true })]);
  await fc.setFiles(backupPath); await page.clock.runFor(300);
  await page.click('.modal [data-a=y]', { force: true }); await page.clock.runFor(200);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('hasheten-state-v1')));
  assert.equal(st.entries.length, 5); assert.equal(st.settings.name, 'דני'); assert.equal(st.settings.goal, 6);
  step('reset (two confirmations) + restore from file');
  // auto exit after 60s idle
  await page.clock.runFor(62_000);
  assert.ok(await page.locator('.home').count(), 'parent area closes after 60s');
  assert.equal(await text(page, '.home h1'), 'מה עשית, דני?');
  step('parent area auto-exit after 60 seconds');
  await ctx.close();
}

// ---- Shabbat (Saturday 5 Dec 2026, 10:00) ----
{
  const { ctx, page } = await fresh('2026-12-05T10:00:00+02:00');
  assert.equal(await text(page, '.shab h1'), 'שבת שלום');
  assert.equal(await text(page, '.shab .sub'), 'נתראה במוצאי שבת');
  assert.equal(await page.locator('button').count(), 0, 'no buttons on Shabbat');
  await page.clock.runFor(3 * 3600_000);
  assert.ok(await page.locator('.shab').count());
  const st = await page.evaluate(() => localStorage.getItem('hasheten-state-v1'));
  assert.equal(st, null, 'nothing is written on Shabbat');
  step('Shabbat screen: static, no buttons, nothing logged');
  await page.clock.runFor(5 * 3600_000); // 18:00, after havdalah
  assert.equal(await page.locator('.shab').count(), 0, 'back to normal after havdalah');
  assert.ok(await page.locator('.home, .rem').count());
  step('returns to normal after havdalah');
  await ctx.close();
}
// ---- Friday: turns to Shabbat at candle lighting while open ----
{
  const { ctx, page } = await fresh('2026-12-04T15:50:00+02:00');
  await page.clock.runFor(3000);
  assert.ok(await page.locator('.home').count());
  await page.clock.runFor(40 * 60_000);
  assert.equal(await text(page, '.shab h1'), 'שבת שלום');
  step('switches to Shabbat screen at candle lighting');
  await ctx.close();
}
// ---- Yom Tov (Shavuot, Friday 11 Jun 2027) ----
{
  const { ctx, page } = await fresh('2027-06-11T11:00:00+03:00');
  assert.equal(await text(page, '.shab h1'), 'חג שמח');
  step('Yom Tov screen');
  await ctx.close();
}
// ---- quiet hours: no reminder at night ----
{
  const { ctx, page } = await fresh('2026-12-01T19:00:00+02:00');
  await page.clock.runFor(3000);
  await page.clock.runFor(3 * 3600_000);
  assert.ok(await page.locator('.home').count(), 'no reminder during quiet hours');
  step('no reminder during quiet hours');
  await ctx.close();
}
// ---- PWA: works offline after first load ----
{
  const { ctx, page } = await fresh();
  await page.waitForFunction(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload();
  assert.equal(await text(page, '.splash h1'), 'השתן עלה לראש');
  const fontOk = await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('900 40px Rubik')));
  assert.ok(fontOk, 'Rubik loaded offline');
  const reqs = [];
  page.on('request', (r) => { if (!r.url().startsWith(location?.origin ?? '')) reqs.push(r.url()); });
  step('offline reload works, font bundled');
  await ctx.close();
}
// ---- no external requests at all on the web ----
{
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  const ext = [];
  page.on('request', (r) => { if (!r.url().startsWith(url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
  await page.goto(url); await page.waitForTimeout(4000);
  assert.deepEqual(ext, [], 'no external network requests');
  step('no external requests');
  await ctx.close();
}
await browser.close();
if (errors.length) { console.log('ERRORS:', errors); process.exit(1); }
console.log('ALL E2E CHECKS PASSED');
