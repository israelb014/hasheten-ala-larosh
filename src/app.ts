import { state, save, replaceState } from './store';
import * as L from './logic';
import { windowsAround, holyAt } from './shabbat';
import { tipi, toilet, poop, dropIcon, gift, starSvg, rays, ICON } from './art/chars';
import { sticker, STICKER_IDS } from './art/stickers';
import { DEFS } from './art/defs';
import { sfx, setSoundGate } from './audio';
import * as P from './platform';

type Screen = 'splash' | 'home' | 'celebrate' | 'board' | 'prize' | 'reminder' | 'shabbat' | 'parent';
const app = document.getElementById('app')!;
const now = () => Date.now();
const C = 263.9; // circumference of the r=42 ring
const NATIVE_MARGIN = 30 * 60_000;

let screen: Screen = 'splash';
let timers: number[] = [];
let update: P.UpdateInfo | null = null;
let previewShabbat = false;
let wentOnline = false;
let perm: P.Perm = 'unsupported';
let ptab: 'log' | 'set' = 'log';
let logDay = L.dayStart(now());
let lastTouch = now();
let shownTab = '';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = app) => root.querySelector(sel) as T | null;
const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = app) => Array.from(root.querySelectorAll(sel)) as T[];
const later = (fn: () => void, ms: number) => { const t = window.setTimeout(fn, ms); timers.push(t); return t; };
const every = (fn: () => void, ms: number) => { const t = window.setInterval(fn, ms); timers.push(t); return t; };
function setScreen(s: Screen) { for (const t of timers) { clearTimeout(t); clearInterval(t); } timers = []; screen = s; }

function ring(frac: number, color: string, track = '#E3EEF6', sw = 10): string {
  const f = Math.max(0, Math.min(1, frac));
  return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="${track}" stroke-width="${sw}"/><circle class="ring-v" cx="50" cy="50" r="42" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - f)).toFixed(1)}" transform="rotate(-90 50 50)"/></svg>`;
}
/** Press-and-hold: a ring fills while holding; fires after ms. */
function hold(el: HTMLElement, ms: number, done: () => void) {
  let t = 0;
  el.style.setProperty('--hold', ms + 'ms');
  const stop = () => { clearTimeout(t); el.classList.remove('holding'); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); stop(); el.classList.add('holding'); t = window.setTimeout(() => { stop(); done(); }, ms); timers.push(t); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, stop);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------- Shabbat / reminders ----------
function shabbatWindows(): L.Win[] { return state.settings.shabbat ? windowsAround(now()) : []; }
function holy(): { kind: 'shabbat' | 'chag'; end: number } | null {
  if (previewShabbat) return { kind: 'shabbat', end: 0 };
  return state.settings.shabbat ? holyAt(now()) : null;
}
function reminderOpts(marginMs = 0): L.ReminderOpts {
  const s = state.settings;
  return { anchor: state.anchor, snoozeUntil: state.snoozeUntil, intervalMin: s.reminderMin, quietStart: s.quietStart, quietEnd: s.quietEnd, windows: shabbatWindows(), marginMs };
}
/** Android: (re)schedule the upcoming reminder notifications. Never called during Shabbat/Yom Tov. */
function reschedule() {
  if (!P.isNative || holy()) return;
  void P.scheduleNative(state.settings.reminderOn ? L.reminderSeries(reminderOpts(NATIVE_MARGIN), now(), 16) : []);
}
function showReminder() {
  state.anchor = now(); state.snoozeUntil = 0; save();
  reschedule(); void P.clearDelivered();
  reminder();
  sfx.bell();
  P.browserNotify();
}
/** Runs once, the first time the app is open outside Shabbat/Yom Tov. */
function goOnline() {
  if (wentOnline) return;
  wentOnline = true;
  reschedule();
  void P.checkAndroidUpdate().then((u) => { if (u) { update = u; if (screen === 'parent') parent(); } });
  P.checkDesktopUpdate((u) => { update = u; if (screen === 'parent') parent(); });
}
function tick() {
  const h = holy();
  if (h) { if (screen !== 'shabbat') shabbat(); return; }
  if (screen === 'shabbat') home();
  goOnline();
  if (!state.settings.reminderOn) return;
  const due = L.nextReminder(reminderOpts());
  if (now() < due) return;
  if (now() - due > 90_000) { state.anchor = now(); state.snoozeUntil = 0; save(); reschedule(); return; } // long overdue (app was closed): start counting again
  if (screen === 'home' || screen === 'board') showReminder();
}

// ---------- child screens ----------
function splash() {
  setScreen('splash');
  app.innerHTML = `<section class="scr splash idle">${tipi('wave')}<h1 class="hero">${P.APP_NAME}</h1><p class="sub">שלום ${esc(state.settings.name)}!</p></section>`;
  later(home, 2600);
  $('.splash')!.addEventListener('click', () => { sfx.soft(); home(); });
}

function home(shownCount?: number) {
  setScreen('home');
  const s = state, goal = s.settings.goal, n = shownCount ?? L.boardCount(s), full = L.boardFull(s);
  const left = s.lockUntil - now(), locked = left > 0;
  const wait = `<span class="wait">${ring(1, '#fff', 'rgba(255,255,255,.35)', 5)}</span>`;
  app.innerHTML = `<section class="scr home ${locked ? 'locked' : ''}" style="--lock-left:${(left / 1000).toFixed(1)}s;--lock-from:${(C * (1 - left / L.LOCK_MS)).toFixed(1)}">
<button class="lock hold" aria-label="אזור ההורים"><span class="lk">${ICON.lock}${ring(0, '#1D4E7A', 'transparent', 10)}</span></button>
<h1>מה עשית, ${esc(s.settings.name)}?</h1>
<div class="bigs">
<button class="big pee" data-t="pee"><span class="art">${dropIcon()}</span><b>פיפי</b>${wait}</button>
<button class="big poop" data-t="poop"><span class="art">${poop()}</span><b>קקי</b>${wait}</button>
</div>
<div class="bottom">
<button class="round giftb ${full ? 'ready' : ''}" aria-label="המדבקות שלי">${gift()}</button>
<button class="prog" aria-label="המדבקות שלי">${ring(n / goal, '#3CCB8A', '#E3EEF6', 11)}<span class="pin"><span class="n">${n}</span><span class="of">מתוך ${goal}</span></span></button>
</div></section>`;
  if (locked) later(() => $('.home')?.classList.remove('locked'), left);
  hold($('.lock')!, 3000, () => { sfx.soft(); ptab = 'log'; logDay = L.dayStart(now()); parent(); });
  for (const b of $$('.big')) b.addEventListener('click', () => {
    if (holy()) return;
    const r = L.recordSuccess(state, b.dataset.t as 'pee' | 'poop', now(), STICKER_IDS);
    if (!r) { sfx.soft(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; }
    save(); reschedule(); sfx.tap();
    b.classList.add('squish');
    later(() => celebrate(r.sticker, r.prize), 170);
  });
  const openBoard = () => { sfx.tap(); L.boardFull(state) ? prize() : board(); };
  $('.prog')!.addEventListener('click', () => { sfx.tap(); board(); });
  $('.giftb')!.addEventListener('click', openBoard);
}

function confetti(n = 70): string {
  const colors = ['#FFC93C', '#3CCB8A', '#F0506A', '#B58CF2', '#3FA9F5', '#FF9A2E', '#fff'];
  let h = '';
  for (let i = 0; i < n; i++) {
    const w = 8 + Math.random() * 8;
    h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${w.toFixed(0)}px;height:${(w * (0.6 + Math.random())).toFixed(0)}px;background:${colors[i % colors.length]};border-radius:${Math.random() < 0.3 ? '50%' : '3px'};animation-duration:${(2.2 + Math.random() * 2.2).toFixed(2)}s;animation-delay:${(-Math.random() * 4).toFixed(2)}s"></i>`;
  }
  return `<div class="confetti">${h}</div>`;
}

function celebrate(id: string, isPrize: boolean) {
  setScreen('celebrate');
  const stars = [[8, 10, 0], [80, 4, 0.3], [2, 62, 0.6], [84, 58, 0.15], [70, 30, 0.45], [18, 36, 0.75]]
    .map(([l, t, d]) => `<span class="star" style="left:${l}%;top:${t}%;animation-delay:-${d}s">${starSvg()}</span>`).join('');
  app.innerHTML = `<section class="scr cel">${confetti()}<div class="stage">${stars}<div class="jumping">${tipi('jump')}</div></div>
<h1 class="hero">כל הכבוד!</h1><p class="sub">קיבלת מדבקה</p><div class="cel-sticker">${sticker(id)}</div></section>`;
  sfx.jingle();
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    const from = $('.cel-sticker')!.getBoundingClientRect();
    if (isPrize) { prize(true); fly(id, from, '.prize .gift', () => sfx.fanfare()); }
    else {
      home(L.boardCount(state) - 1);
      fly(id, from, '.prog', () => {
        const n = L.boardCount(state), p = $('.prog');
        if (!p || screen !== 'home') return;
        ($('.ring-v', p) as unknown as SVGElement).style.strokeDashoffset = String(C * (1 - n / state.settings.goal));
        $('.n', p)!.textContent = String(n);
        p.classList.add('pulse');
        sfx.pop();
      });
    }
  };
  later(finish, 4000);
  later(() => $('.cel')?.addEventListener('click', finish), 500);
}

function fly(id: string, from: DOMRect, targetSel: string, landed: () => void) {
  const t = $(targetSel)?.getBoundingClientRect();
  if (!t) { landed(); return; }
  const f = document.createElement('div');
  f.className = 'fly'; f.innerHTML = sticker(id);
  Object.assign(f.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
  document.body.appendChild(f);
  const dx = t.left + t.width / 2 - (from.left + from.width / 2), dy = t.top + t.height / 2 - (from.top + from.height / 2);
  const sc = Math.max(0.2, (t.width * 0.45) / from.width);
  const a = f.animate([
    { transform: 'translate(0,0) scale(1) rotate(0)' },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(${(1 + sc) / 1.6}) rotate(200deg)`, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${sc}) rotate(360deg)` },
  ], { duration: 800, easing: 'ease-in-out', fill: 'forwards' });
  a.onfinish = () => { f.remove(); landed(); };
}

function board() {
  setScreen('board');
  const s = state, goal = s.settings.goal, full = L.boardFull(s), n = L.boardCount(s);
  const cols = goal <= 6 ? goal + 1 : Math.ceil((goal + 1) / 2);
  let slots = '';
  for (let i = 0; i < goal; i++) slots += i < n ? `<div class="slot full" style="animation-delay:${i * 0.05}s">${sticker(s.board[i])}</div>` : `<div class="slot"></div>`;
  slots += `<div class="g ${full ? 'round-ready' : ''}">${gift()}</div>`;
  const album = s.album.length ? `<div class="album">${s.album.map((id) => sticker(id)).join('')}</div>` : '';
  app.innerHTML = `<div class="board-wrap"><section class="scr board"><h1 class="hero">המדבקות שלי</h1>
<div class="card slots" style="--cols:${cols}">${slots}</div>
<p class="left">${full ? 'הגעת לפרס!' : `עוד ${goal - n} והפרס שלך!`}</p>${album}</section>
<button class="round fab homeb" aria-label="חזרה">${ICON.home}</button></div>`;
  $('.homeb')!.addEventListener('click', () => { sfx.tap(); home(); });
  if (full) $('.slots .g')!.addEventListener('click', () => { sfx.tap(); prize(); });
}

function prize(quiet = false) {
  setScreen('prize');
  app.innerHTML = `<section class="scr prize open"><div class="stage">${rays()}${gift()}<div class="side l dance">${tipi('dance')}</div><div class="side r dance d2">${toilet()}</div></div>
<h1 class="hero">הגעת לפרס!</h1><div class="card ptext">${esc(state.settings.prize)}</div>
<div class="row"><button class="round homeb" aria-label="חזרה">${ICON.home}</button>
<button class="given hold"><span>${ring(0, '#3CCB8A', '#fff', 14)}הפרס ניתן</span></button></div></section>`;
  if (!quiet) sfx.fanfare();
  $('.homeb')!.addEventListener('click', () => { sfx.tap(); home(); });
  hold($('.given')!, 2000, () => { L.prizeGiven(state); save(); sfx.pop(); home(); });
}

function reminder() {
  setScreen('reminder');
  app.innerHTML = `<section class="scr rem idle"><div class="duo">${tipi('bell')}${toilet()}</div><h1 class="hero">${P.REMINDER_TEXT}</h1>
<button class="go">הולכים!</button><button class="later">אחר כך</button></section>`;
  $('.go')!.addEventListener('click', () => { sfx.tap(); state.anchor = now(); state.snoozeUntil = 0; save(); reschedule(); home(); });
  $('.later')!.addEventListener('click', () => { sfx.soft(); state.anchor = now(); state.snoozeUntil = now() + L.SNOOZE_MS; save(); reschedule(); home(); });
}

function shabbat() {
  setScreen('shabbat');
  const h = holy(), chag = h?.kind === 'chag';
  // A calm static screen: no buttons, no animation, no sound.
  app.innerHTML = `<section class="scr shab">${tipi('sleep')}<h1 class="hero">${chag ? 'חג שמח' : 'שבת שלום'}</h1><p class="sub">${chag ? 'נתראה במוצאי החג' : 'נתראה במוצאי שבת'}</p></section>`;
  if (previewShabbat) $('.shab')!.addEventListener('click', () => { previewShabbat = false; parent(); });
}

// ---------- parent area ----------
function confirmBox(text: string, yes: string, danger = true): Promise<boolean> {
  return new Promise((resolve) => {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="box"><p>${esc(text)}</p><div class="two"><button class="btn soft" data-a="n">ביטול</button><button class="btn ${danger ? 'danger' : 'pri'}" data-a="y">${esc(yes)}</button></div></div>`;
    m.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest('button')?.dataset.a;
      if (!a && e.target !== m) return;
      m.remove(); resolve(a === 'y');
    });
    app.appendChild(m);
  });
}
function toast(text: string) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = text;
  app.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
const TYPE_LABEL: Record<L.EntryType, string> = { pee: 'פיפי', poop: 'קקי', accident: 'פספוס' };
const TYPE_ICON: Record<L.EntryType, string> = { pee: ICON.drop, poop: ICON.pebble, accident: ICON.splash };
const hhmm = (t: number) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
function dayLabel(day: number): string {
  const today = L.dayStart(now());
  if (day === today) return 'היום';
  if (day === addDays(today, -1)) return 'אתמול';
  return new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' }).format(new Date(day));
}

function logHtml(): string {
  const list = L.entriesOfDay(state, logDay), c = L.countByType(list), total = Math.max(1, list.length);
  const mini = (n: number, label: string, color: string) => `<div class="mini"><div class="rw">${ring(n / total, color, '#EEF5FA', 12)}<span class="n">${n}</span></div><div class="l">${label}</div></div>`;
  const today = L.dayStart(now());
  const entries = list.length
    ? list.map((e) => `<button class="pcard entry" data-id="${esc(e.id)}"><span class="eic ${e.type}">${TYPE_ICON[e.type]}</span><span class="et">${TYPE_LABEL[e.type]}</span><time>${hhmm(e.t)}</time></button>`).join('')
    : `<div class="empty">אין רישומים ביום הזה</div>`;
  // weekly view: 7 days ending at the selected day x hours 06..21
  const HOURS = 16, H0 = 6, letters = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  let grid = `<span></span>` + Array.from({ length: HOURS }, (_, i) => `<span class="h">${(H0 + i) % 3 === 0 ? H0 + i : ''}</span>`).join('');
  for (let d = 0; d < 7; d++) {
    const day = addDays(logDay, -d), es = L.entriesOfDay(state, day);
    const cell = Array.from({ length: HOURS }, () => ({ s: 0, a: 0 }));
    for (const e of es) { const i = Math.max(0, Math.min(HOURS - 1, new Date(e.t).getHours() - H0)); e.type === 'accident' ? cell[i].a++ : cell[i].s++; }
    grid += `<span class="d">${letters[new Date(day).getDay()]}</span>` + cell.map((x) => `<span class="c ${x.s && x.a ? 'sa' : x.s ? 's' : x.a ? 'a' : ''}"></span>`).join('');
  }
  const upd = update ? `<div class="pcard upd"><b>יש גרסה חדשה</b><p class="note">גרסה ${esc(update.version)}</p><button class="btn pri" id="upd" style="margin-top:12px">${P.isNative ? 'הורדה והתקנה' : 'הורדה'}</button></div>` : '';
  return `<h2>יומן</h2>${upd}
<div class="days"><button class="ibtn" id="dprev" aria-label="יום קודם">${ICON.prev}</button><b>${dayLabel(logDay)}</b><button class="ibtn" id="dnext" aria-label="יום הבא" ${logDay >= today ? 'disabled' : ''}>${ICON.next}</button></div>
<div class="pcard three">${mini(c.pee, 'פיפי', '#FFC93C')}${mini(c.poop, 'קקי', '#8A5A3B')}${mini(c.accident, 'פספוסים', '#F0506A')}</div>
${entries}
<button class="btn" id="addacc">הוסף פספוס</button>
<div class="pcard week"><div class="wt">השבוע לפי שעות</div><div class="wgrid">${grid}</div>
<div class="legend"><span><i style="background:var(--ok)"></i>הצלחות</span><span><i style="background:var(--pink)"></i>פספוסים</span></div></div>`;
}

function setHtml(): string {
  const s = state.settings;
  const sw = (id: string, on: boolean, label: string) => `<button class="sw ${on ? 'on' : ''}" id="${id}" role="switch" aria-checked="${on}" aria-label="${label}"></button>`;
  const permCard = perm === 'prompt' || perm === 'denied'
    ? `<p class="note">${P.isNative ? 'כדי שהתזכורת תגיע גם כשהאפליקציה סגורה, צריך לאשר לאפליקציה לשלוח התראות.' : 'כדי לקבל התראה גם כשהאפליקציה פתוחה ברקע, צריך לאשר לדפדפן לשלוח התראות.'}</p>
<button class="btn soft" id="perm">אישור התראות</button>` : perm === 'granted' ? `<p class="note">התראות מאושרות.</p>` : '';
  return `<h2>הגדרות</h2>
<div class="pcard field"><label for="name">שם הילד</label><input id="name" type="text" maxlength="20" value="${esc(s.name)}" autocomplete="off"></div>
<div class="pcard field"><div class="rowx"><span class="lbl">תזכורת</span>${sw('remOn', s.reminderOn, 'תזכורת')}</div>
<div class="rowx"><span class="lbl">תזכורת כל:</span><span class="val" id="remVal">${s.reminderMin} דקות</span></div>
<input id="remMin" type="range" min="15" max="120" step="5" value="${s.reminderMin}" aria-label="תזכורת כל">${permCard}</div>
<div class="pcard rowx"><span class="lbl">מדבקות עד הפרס</span><div class="stepper"><button class="ibtn" id="gMinus" aria-label="פחות" ${s.goal <= 3 ? 'disabled' : ''}>${ICON.minus}</button><b>${s.goal}</b><button class="ibtn" id="gPlus" aria-label="יותר" ${s.goal >= 10 ? 'disabled' : ''}>${ICON.plus}</button></div></div>
<div class="pcard field"><label for="prize">הפרס</label><input id="prize" type="text" maxlength="60" value="${esc(s.prize)}" autocomplete="off"></div>
<div class="pcard field"><span class="lbl">שעות שקט</span><div class="times"><span>מ־</span><input id="qs" type="time" value="${s.quietStart}" aria-label="תחילת שעות שקט"><span>עד</span><input id="qe" type="time" value="${s.quietEnd}" aria-label="סוף שעות שקט"></div></div>
<div class="pcard field"><div class="rowx"><span class="lbl">צלילים</span>${sw('snd', s.sounds, 'צלילים')}</div>
<div class="rowx"><span class="lbl">מצב שבת</span>${sw('shb', s.shabbat, 'מצב שבת')}</div>
<p class="note">בשבת ובחג האפליקציה שקטה לגמרי: בלי תזכורות, בלי צלילים ובלי רישום. המתג קיים רק לבדיקות.</p>
<button class="btn soft" id="shbPrev">תצוגת מסך שבת</button></div>
<div class="pcard field"><button class="btn soft" id="bk">גיבוי לקובץ</button><button class="btn soft" id="rs">שחזור מקובץ</button></div>
<button class="btn danger" id="reset">איפוס הכל</button>
<div class="ver">גרסה ${P.VERSION}</div>`;
}

function parent() {
  const keep = screen === 'parent' && shownTab === ptab ? $('.pbody')?.scrollTop ?? 0 : 0;
  shownTab = ptab;
  if (screen !== 'parent') { lastTouch = now(); void P.notifPermission().then((p) => { if (p !== perm) { perm = p; if (screen === 'parent' && ptab === 'set') parent(); } }); }
  setScreen('parent');
  app.innerHTML = `<section class="parent"><div class="ptop"><div class="tabs"><button data-tab="log" class="${ptab === 'log' ? 'on' : ''}">יומן</button><button data-tab="set" class="${ptab === 'set' ? 'on' : ''}">הגדרות</button></div><button class="exit">יציאה</button></div>
<div class="pbody">${ptab === 'log' ? logHtml() : setHtml()}</div></section>`;
  const root = $('.parent')!;
  $('.pbody')!.scrollTop = keep;
  const touch = () => { lastTouch = now(); };
  for (const ev of ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove']) root.addEventListener(ev, touch, { capture: true, passive: true });
  every(() => { if (now() - lastTouch > 60_000 && !$('.modal')) home(); }, 1000); // auto-exit after 60s without touch
  $('.exit')!.addEventListener('click', () => home());
  for (const b of $$('.tabs button')) b.addEventListener('click', () => { ptab = b.dataset.tab as 'log' | 'set'; parent(); });
  ptab === 'log' ? bindLog() : bindSet();
}

function bindLog() {
  $('#dprev')!.addEventListener('click', () => { logDay = addDays(logDay, -1); parent(); });
  $('#dnext')!.addEventListener('click', () => { logDay = Math.min(L.dayStart(now()), addDays(logDay, 1)); parent(); });
  $('#addacc')!.addEventListener('click', () => {
    const d = new Date(), base = new Date(logDay);
    base.setHours(d.getHours(), d.getMinutes(), d.getSeconds());
    const anchor = state.anchor;
    L.addAccident(state, base.getTime());
    if (logDay !== L.dayStart(now())) state.anchor = anchor; // an accident added to a past day does not move the reminder
    save(); reschedule(); parent();
  });
  $('#upd')?.addEventListener('click', () => { if (update) void P.installUpdate(update); });
  for (const el of $$('.entry')) {
    const ask = async () => {
      if (await confirmBox('למחוק את הרישום?', 'מחיקה')) { L.deleteEntry(state, el.dataset.id!); save(); }
      parent();
    };
    let x0 = 0, dx = 0, drag = false;
    el.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; drag = true; });
    el.addEventListener('pointermove', (e) => { if (!drag) return; dx = e.clientX - x0; if (Math.abs(dx) > 8) { el.style.transform = `translateX(${dx}px)`; el.style.opacity = String(Math.max(0.3, 1 - Math.abs(dx) / 220)); } });
    const end = () => { if (!drag) return; drag = false; if (Math.abs(dx) > 70) void ask(); else { el.style.transform = ''; el.style.opacity = ''; } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', () => { if (Math.abs(dx) <= 8) void ask(); });
  }
}

function bindSet() {
  const s = state.settings;
  const commit = (rerender = true) => { save(); reschedule(); if (rerender) parent(); };
  const name = $<HTMLInputElement>('#name')!, prizeEl = $<HTMLInputElement>('#prize')!;
  name.addEventListener('change', () => { s.name = name.value.trim().slice(0, 20) || L.DEFAULT_SETTINGS.name; commit(); });
  prizeEl.addEventListener('change', () => { s.prize = prizeEl.value.trim().slice(0, 60) || L.DEFAULT_SETTINGS.prize; commit(); });
  $('#remOn')!.addEventListener('click', () => { s.reminderOn = !s.reminderOn; if (s.reminderOn) { state.anchor = now(); state.snoozeUntil = 0; } commit(); });
  const rm = $<HTMLInputElement>('#remMin')!;
  rm.addEventListener('input', () => { $('#remVal')!.textContent = `${rm.value} דקות`; });
  rm.addEventListener('change', () => { s.reminderMin = L.sanitizeSettings({ ...s, reminderMin: Number(rm.value) }).reminderMin; commit(false); });
  $('#gMinus')!.addEventListener('click', () => { s.goal = Math.max(3, s.goal - 1); commit(); });
  $('#gPlus')!.addEventListener('click', () => { s.goal = Math.min(10, s.goal + 1); commit(); });
  const qs = $<HTMLInputElement>('#qs')!, qe = $<HTMLInputElement>('#qe')!;
  qs.addEventListener('change', () => { if (qs.value) { s.quietStart = qs.value.slice(0, 5); commit(false); } });
  qe.addEventListener('change', () => { if (qe.value) { s.quietEnd = qe.value.slice(0, 5); commit(false); } });
  $('#snd')!.addEventListener('click', () => { s.sounds = !s.sounds; commit(); if (s.sounds) sfx.tap(); });
  $('#shb')!.addEventListener('click', () => { s.shabbat = !s.shabbat; commit(); });
  $('#shbPrev')!.addEventListener('click', () => { previewShabbat = true; shabbat(); });
  $('#perm')?.addEventListener('click', async () => { perm = await P.requestNotifPermission(); reschedule(); parent(); if (perm === 'denied') toast('ההתראות חסומות בהגדרות המכשיר'); });
  $('#bk')!.addEventListener('click', async () => {
    const d = new Date(), name = `hasheten-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    try { await P.saveBackupFile(name, L.exportBackup(state, now(), P.VERSION)); toast('הגיבוי נשמר'); } catch { toast('הגיבוי לא נשמר'); }
  });
  $('#rs')!.addEventListener('click', async () => {
    const txt = await P.pickBackupFile();
    if (txt == null) return;
    let next: L.State;
    try { next = L.importBackup(txt); } catch { toast('הקובץ לא מתאים'); return; }
    if (!(await confirmBox('לשחזר מהקובץ? הנתונים הנוכחיים יוחלפו.', 'שחזור', false))) return;
    replaceState(next); reschedule(); parent(); toast('השחזור הושלם');
  });
  $('#reset')!.addEventListener('click', async () => {
    if (!(await confirmBox('לאפס את כל הנתונים?', 'איפוס'))) return;
    if (!(await confirmBox('בטוח? כל המדבקות והיומן יימחקו ואי אפשר לבטל.', 'כן, לאפס הכל'))) return;
    replaceState(L.defaultState(now())); reschedule(); ptab = 'set'; parent(); toast('הכל אופס');
  });
}

// ---------- start ----------
export function start() {
  document.body.insertAdjacentHTML('afterbegin', DEFS);
  setSoundGate(() => state.settings.sounds && !holy());
  if (holy()) shabbat();
  else { splash(); goOnline(); }
  setInterval(tick, 5000);
  P.onResume(tick);
  P.onNativeNotificationTap(() => { if (!holy()) showReminder(); });
  if (P.isNative) void import('@capacitor/app').then(({ App }) => App.addListener('backButton', () => {
    if (screen === 'parent' || screen === 'board' || screen === 'prize') home();
    else void App.minimizeApp();
  }));
  P.registerServiceWorker();
  if (import.meta.env.DEV) (window as any).__dbg = { splash, home, celebrate, board, prize, reminder, parent, shabbat, state, save, tab: (t: 'log' | 'set') => { ptab = t; parent(); }, preview: (v: boolean) => { previewShabbat = v; }, setUpdate: (u: P.UpdateInfo) => { update = u; }, stickers: STICKER_IDS, sticker, tipi, toilet, poop, confirmBox };
}
