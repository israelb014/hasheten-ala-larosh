// Renders the app icons from the SVG character (system Chrome via playwright-core). Run with the dev server up.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })).newPage();
await page.goto(url);
await page.waitForFunction(() => window.__dbg);

async function render(file, size, { scale = 0.78, radius = 0, bg = true, y = 0.05 } = {}) {
  await page.setViewportSize({ width: size, height: size });
  await page.evaluate(({ size, scale, radius, bg, y }) => {
    document.documentElement.style.background = 'transparent';
    document.body.style.cssText = 'margin:0;background:transparent;display:block';
    const a = document.getElementById('app');
    a.style.cssText = `all:unset;display:block;position:fixed;inset:0;overflow:hidden;border-radius:${radius * size}px;` +
      (bg ? 'background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.7),rgba(255,255,255,0) 60%),linear-gradient(180deg,#7CCBF2,#A9E0FA)' : 'background:transparent');
    a.innerHTML = `<div style="position:absolute;left:50%;top:${50 + y * 100}%;width:${scale * 100}%;transform:translate(-50%,-50%)">${__dbg.tipi('wave')}</div>`;
    const s = a.querySelector('svg'); s.style.width = '100%'; s.style.height = 'auto';
    a.querySelector('ellipse').remove(); // ground shadow
  }, { size, scale, radius, bg, y });
  await page.waitForTimeout(80);
  await page.screenshot({ path: file, omitBackground: true });
  console.log(file);
}
mkdirSync('public', { recursive: true }); mkdirSync('build', { recursive: true });
await render('public/icon-192.png', 192, { radius: 0.22 });
await render('public/icon-512.png', 512, { radius: 0.22 });
await render('public/icon-maskable-512.png', 512, { scale: 0.6 });
await render('build/icon.png', 512, { radius: 0.22 });
const res = 'android/app/src/main/res';
for (const [d, px] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  mkdirSync(`${res}/mipmap-${d}`, { recursive: true });
  await render(`${res}/mipmap-${d}/ic_launcher.png`, px, { radius: 0.22 });
  await render(`${res}/mipmap-${d}/ic_launcher_round.png`, px, { radius: 0.5, scale: 0.7 });
  await render(`${res}/mipmap-${d}/ic_launcher_foreground.png`, Math.round(px * 2.25), { bg: false, scale: 0.5, y: 0.02 });
}
await browser.close();
