// End-to-end check of the shared harvest in a real browser (Chromium, Playwright).
//   python3 -m http.server 8765   (from the repository root, in another terminal)
//   node journey/tests/harvest.e2e.mjs [http://localhost:8765] [screenshot-dir]
// Outside requests are blocked and listed; the test fails if the feature makes any request beyond this site
// (the site's Google Fonts stylesheet, which existed before, is the only allowed outside address).
import { createRequire } from 'module'; import assert from 'assert'; import fs from 'fs'; import os from 'os'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8765';
const SHOTS = process.argv[3] || '';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-e2e-'));
const IMG = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../img/getting-lost.jpg');
const IMG2 = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../img/ego-eco.jpg');
let n = 0; const results = [];
async function t(name, f) { try { await f(); n++; results.push('✓ ' + name); console.log('✓', name); } catch (e) { console.log('✗', name, errors); throw e; } }

const outside = [], errors = [], dialogs = [];
const ALLOWED = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
async function ctxFor(browser, opts) {
  const ctx = await browser.newContext({ acceptDownloads: true, ...opts });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(BASE)) return r.continue(); outside.push(u); return r.abort(); });
  ctx.on('page', p => watch(p));
  return ctx;
}
function watch(p) {
  if (p._w) return; p._w = 1; p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  p.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
}
async function download(page, click) {
  const [d] = await Promise.all([page.waitForEvent('download'), click()]);
  const f = path.join(TMP, d.suggestedFilename()); await d.saveAs(f); return f;
}
async function idbKeys(page) {
  return page.evaluate(() => new Promise(ok => { const r = indexedDB.open('ef-harvest', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; r.onerror = () => ok(['ERR']); }));
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); };

const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let inviteUrl, harvestUrl;
const Q = 'כיצד נוכל להרגיש בבית ברחוב שלנו?';

/* ---------------------------------------------------------------- 1. the facilitator invites the group */
await t('facilitator: participatory journey ends with "להזמין את הקבוצה", fields prefilled and editable', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/#participatory');
  const fill = { place: 'הרחוב שלנו', gvalue: 'שייכות', purpose: 'להכיר את מי שגר לידנו', gcall: 'כיצד נוכל להרגיש בבית?' };
  for (let i = 0; i < 12; i++) {
    const title = await page.locator('#q-t').textContent();
    if (/נכון\?/.test(title)) break;
    const key = title.includes('איזה מקום') ? 'place' : title.includes('ערך מכוון') ? 'gvalue' : title.includes('כוונה נכנסים') ? 'purpose' : title.includes('שאלה או קריאה') ? 'gcall' : null;
    if (key) await page.fill('#ans', fill[key]);
    await page.click('.q-nav .btn.primary');
  }
  assert.match(await page.locator('.heard').textContent(), /שאלת הקריאה/);
  await page.click('text=זה נכון. בנו את המסע');
  await page.waitForSelector('#invite');
  assert.equal(await page.inputValue('#inv-q'), 'כיצד נוכל להרגיש בבית?');
  assert.equal(await page.inputValue('#inv-val'), 'שייכות');
  assert.match(await page.inputValue('#inv-int'), /להכיר את מי שגר לידנו/);
  assert.match(await page.locator('.j-story').textContent(), /שאלת הקריאה/);
  assert.doesNotMatch(await page.locator('main').textContent(), /שאלת היציאה|שאלת יציאה/);
  await page.fill('#inv-q', Q);
  await page.click('text=ליצור קישור הזמנה');
  inviteUrl = await page.inputValue('.inv-link');
  harvestUrl = await page.getAttribute('a:has-text("לפתוח את מרחב הקציר")', 'href');
  assert.match(inviteUrl, /\/journey\/#invite=[A-Za-z0-9_-]+$/);
  assert.match(harvestUrl, /\/journey\/harvest\/#harvest=[A-Za-z0-9_-]+$/);
  await page.click('text=להציג קוד QR');
  await page.waitForFunction(() => document.querySelector('.inv-qr') && document.querySelector('.inv-qr').width > 100);
  await page.locator('#invite').scrollIntoViewIfNeeded(); await shot(page, '1-invite-desktop');
  await ctx.close();
});

/* ---------------------------------------------------------------- 2. a participant on a phone */
let fileDana;
await t('participant (phone): the link opens the collection space with the question bar; nothing saved by default', async () => {
  const ctx = await ctxFor(browser, { ...devices['iPhone 13'] }); const page = await ctx.newPage(); watch(page);
  await page.goto(inviteUrl);
  await page.waitForSelector('.hv-bar');
  assert.equal((await page.locator('.hv-bar-q').textContent()).trim(), Q);
  assert.match(await page.locator('.hv-bar-v').textContent(), /שייכות/);
  assert.equal(await page.locator('.hv-bar-i').getAttribute('open'), null);
  await page.click('.hv-bar-i summary'); assert.notEqual(await page.locator('.hv-bar-i').getAttribute('open'), null);
  await page.click('.hv-bar-i summary');
  assert.ok(await page.locator('.stage').isHidden(), 'journey questions are skipped');
  assert.equal(await page.isChecked('#save-on'), false);
  assert.equal((await page.locator('.hv-privacy').first().textContent()).trim(), 'שום דבר לא נשלח מהמכשיר שלך. אם תבחרו, הליקוט יישמר רק במכשיר הזה, ותוכלו למחוק אותו בכל רגע.');
  assert.deepEqual(await idbKeys(page), []);
  // the bar stays visible while scrolling
  await page.evaluate(() => window.scrollTo(0, 1200)); await page.waitForTimeout(150);
  const top = await page.locator('.hv-bar').evaluate(e => e.getBoundingClientRect().top);
  assert.ok(top >= 0 && top < 140, 'sticky bar top ' + top);

  // pocket: a word, the three optional prompts, a photo, a voice
  await page.click('.wf-btns button:has-text("מילה")'); await page.fill('.wf-pocket input[aria-label="מילה לליקוט"]', 'ספסל'); await page.press('.wf-pocket input[aria-label="מילה לליקוט"]', 'Enter');
  await page.click('.wf-more button:has-text("סיפור או מפגש")'); await page.fill('.wf-note textarea', 'שכנה עם עוגה'); await page.click('.wf-note .btn');
  await page.click('.wf-more button:has-text("משהו ששמעתי")'); await page.fill('.wf-note textarea', 'פה כולם מכירים'); await page.click('.wf-note .btn');
  await page.click('text=עצירה חדשה +');
  await page.click('.wf-more button:has-text("שאלה חדשה")'); await page.fill('.wf-note textarea', 'מי עוד לא כאן?'); await page.click('.wf-note .btn');
  await page.setInputFiles('.wf-pocket input[type=file]', IMG); await page.waitForFunction(() => document.querySelectorAll('.sh-list li').length >= 5);
  await page.click('.wf-btns button:has-text("קול")'); await page.waitForTimeout(1200); await page.click('.wf-btns button:has-text("לעצור")');
  await page.waitForFunction(() => document.querySelectorAll('.sh-list li').length >= 6);
  // gallery and step-by-step journal
  await page.click('.view-c:has-text("גלריית")'); await page.setInputFiles('.gal input[type=file]', [IMG, IMG2]);
  await page.waitForFunction(() => document.querySelectorAll('.gal-grid li').length === 2);
  await page.click('.view-c:has-text("צעד אחר צעד")');
  assert.deepEqual(await page.locator('.wst-journal .chips .opt').allTextContents(), ['תצפית', 'פרשנות שלי', 'משהו ששמעתי', 'סיפור או מפגש', 'שאלה חדשה']);
  await page.click('.wst-journal .opt:has-text("פרשנות שלי")'); await page.fill('.wst-journal textarea', 'הספסל הוא כיכר קטנה'); await page.click('.wst-journal .btn:has-text("להוסיף")');
  const total = await page.locator('.sh-list li').count();
  assert.equal(total, 9);
  await shot(page, '2-collect-phone');

  // selective sharing: nothing chosen by default
  assert.equal(await page.locator('.sh-list input:checked').count(), 0);
  assert.ok(await page.locator('button:has-text("ליצור קובץ עקבות")').isDisabled());
  await page.click('text=לבחור הכול'); assert.equal(await page.locator('.sh-list input:checked').count(), total);
  await page.click('text=לנקות את הבחירה'); assert.equal(await page.locator('.sh-list input:checked').count(), 0);

  // local save: opt in, verified, survives reload
  await page.check('#save-on');
  await page.waitForFunction(() => /נשמר במכשיר הזה/.test(document.querySelector('#save-msg').textContent));
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('collect:')).length, 1);
  await page.reload(); await page.waitForSelector('.sh-list');
  await page.waitForFunction(n => document.querySelectorAll('.sh-list li').length === n, total);
  assert.equal(await page.isChecked('#save-on'), true);
  assert.equal(await page.locator('.sh-list input:checked').count(), 0, 'selection is not restored: still nothing chosen');
  assert.ok((await page.locator('.sh-list audio, .sh-list small:has-text("הקלטה")').count()) >= 1, 'the voice survived');

  // choose three, name, export
  for (const w of ['ספסל', 'שכנה עם עוגה', 'מי עוד לא כאן?']) await page.check(`.sh-list li:has-text("${w}") input`);
  await page.fill('#sh-name', 'דנה');
  fileDana = await download(page, () => page.click('button:has-text("ליצור קובץ עקבות")'));
  const F = JSON.parse(fs.readFileSync(fileDana, 'utf8'));
  assert.equal(F.kind, 'shotetut-traces'); assert.equal(F.name, 'דנה'); assert.equal(F.invite.q, Q);
  assert.deepEqual(F.traces.map(x => x.w).sort(), ['מי עוד לא כאן?', 'ספסל', 'שכנה עם עוגה'].sort());
  assert.ok(F.traces.find(x => x.w === 'מי עוד לא כאן?').stop === 'עצירה 2');

  // delete from this device: everything goes, verified
  await page.click('text=למחוק מהמכשיר');
  await page.waitForFunction(() => /נמחקו מהמכשיר/.test(document.querySelector('#save-msg').textContent));
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('collect:')), []);
  await page.reload(); await page.waitForSelector('.hv-bar');
  assert.equal(await page.locator('.sh-list li').count(), 0); assert.equal(await page.isChecked('#save-on'), false);
  await ctx.close();
});

let fileTwo, fileBad, fileJunk;
await t('second participant (desktop), with a photo and no name; export works with local save off', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1366, height: 860 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(inviteUrl); await page.waitForSelector('.hv-bar');
  await page.click('.wf-btns button:has-text("תצפית")'); await page.fill('.wf-obs textarea', 'ילדים משחקים ליד הספסל'); await page.click('.wf-obs:not(.wf-note) .btn');
  await page.setInputFiles('.wf-pocket input[type=file]', IMG2); await page.waitForFunction(() => document.querySelectorAll('.sh-list li').length === 2);
  await page.click('text=לבחור הכול');
  fileTwo = await download(page, () => page.click('button:has-text("ליצור קובץ עקבות")'));
  const F = JSON.parse(fs.readFileSync(fileTwo, 'utf8'));
  assert.equal(F.name, ''); assert.equal(F.traces.length, 2);
  const img = F.traces.find(x => x.img).img; assert.match(img, /^data:image\/jpeg;base64,/);
  assert.ok(img.length < 1.2 * 1024 * 1024, 'photo compressed: ' + img.length);
  assert.deepEqual(await idbKeys(page), []);
  await ctx.close();
  // a hostile file and a broken file
  fileBad = path.join(TMP, 'evil.json');
  fs.writeFileSync(fileBad, JSON.stringify({ kind: 'shotetut-traces', v: 1, id: 'evil1', name: '<img src=x onerror="window.__xss=1">', invite: { q: '<script>window.__xss=2</script>' },
    traces: [{ id: 'e1', k: 'מילה', w: '<b onmouseover="window.__xss=3">hi</b>' }, { id: 'e2', k: 'צילום', img: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIi8+' }] }));
  fileJunk = path.join(TMP, 'notes.json'); fs.writeFileSync(fileJunk, 'hello');
});

/* ---------------------------------------------------------------- 3. the facilitator's harvest */
let harvestFile;
await t('harvest: several files open locally, participants distinct, bad files refused, nothing executes', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(harvestUrl); await page.waitForSelector('#hv-files', { state: 'attached' });
  assert.equal((await page.locator('.hv-bar-q').textContent()).trim(), Q);
  await page.setInputFiles('#hv-files', [fileDana, fileTwo, fileBad, fileJunk, fileDana]);
  await page.waitForSelector('.hv-msgs');
  const msgs = await page.locator('.hv-msgs li').allTextContents();
  assert.equal(msgs.length, 5);
  assert.ok(msgs.some(m => /notes\.json/.test(m)), 'junk refused'); assert.ok(msgs.some(m => /כבר נפתח/.test(m)), 'duplicate refused');
  assert.equal(await page.locator('.hv-people li').count(), 3);
  const names = await page.locator('.hv-people li b').allTextContents();
  assert.deepEqual(names, ['דנה', 'משוטט/ת 2', '<img src=x onerror="window.__xss=1">']);
  const colors = await page.locator('.hv-people li').evaluateAll(ls => ls.map(l => l.style.getPropertyValue('--pc')));
  assert.equal(new Set(colors).size, 3);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.equal(await page.locator('img[src="x"], script:has-text("__xss")').count(), 0);
  assert.equal(dialogs.length, 0);
});

await t('short harvest: share and listen one trace at a time (no interpretation field), then "what are we taking with us"', async () => {
  const page = (await browser.contexts()).pop().pages()[0];
  assert.deepEqual(await page.locator('.hv-areas button').allTextContents(), ['לשתף ולהקשיב', 'מה לקחנו איתנו', 'הרשומה']);
  assert.equal(await page.locator('.hv-listen .hv-trace').count(), 1);
  assert.equal(await page.locator('.hv-listen textarea, .hv-listen input').count(), 0);
  const first = await page.locator('.hv-listen .hv-who b').textContent();
  await page.click('text=הבאה ←'); assert.match(await page.locator('.hv-listen-nav span').textContent(), /^2 \/ /);
  assert.equal(first, 'דנה');
  await shot(page, '3-listen');
  await page.click('.hv-areas button:has-text("מה לקחנו איתנו")');
  await page.fill('#f-take', 'נחזור לספסל בשבוע הבא'); await page.click('.hv-form .btn.primary');
  assert.equal(await page.locator('.hv-item').count(), 1);
});

await t('switch to full harvest mid-way: nothing lost; connect traces with a named thread and optional marks', async () => {
  const page = (await browser.contexts()).pop().pages()[0];
  await page.click('.hv-mode-b:has-text("קציר מלא")');
  assert.deepEqual(await page.locator('.hv-areas button').allTextContents(), ['לשתף ולהקשיב', 'לחבר', 'להבחין', 'ליצור', 'מה נשאר פתוח', 'הרשומה']);
  await page.click('.hv-areas button:has-text("לחבר")');
  await page.click('.hv-board button.hv-chip:has-text("ספסל")');
  await page.click('.hv-board button.hv-chip:has-text("ילדים משחקים")');
  await page.fill('#th-name', 'הספסל כמקום מפגש');
  await page.click('.hv-form .opt:has-text("הפתעה")');
  await page.click('text=לקשור חוט');
  assert.equal(await page.locator('.hv-thread').count(), 1);
  assert.equal(await page.locator('.hv-thread input').inputValue(), 'הספסל כמקום מפגש');
  assert.equal(await page.locator('.hv-thread .opt.on').textContent(), 'הפתעה');
  assert.equal(await page.locator('.hv-thread .hv-chip').count(), 2);
});

await t('differences kept: two participants read the same thread differently, the facilitator\'s reading is a suggestion until accepted', async () => {
  const page = (await browser.contexts()).pop().pages()[0];
  await page.click('.hv-speak .opt:has-text("דנה")');
  await page.fill('.hv-thread .hv-readings textarea', 'זה על שייכות'); await page.click('.hv-thread .hv-readings .btn');
  await page.click('.hv-speak .opt:has-text("משוטט/ת 2")');
  await page.fill('.hv-thread .hv-readings textarea', 'זה על משחק, לא על שייכות'); await page.click('.hv-thread .hv-readings .btn');
  await page.click('.hv-speak .opt:has-text("קורא התהליך")');
  await page.fill('.hv-thread .hv-readings textarea', 'אולי שניהם'); await page.click('.hv-thread .hv-readings .btn');
  const rs = await page.locator('.hv-thread .hv-readings li').allTextContents();
  assert.equal(rs.length, 3);
  assert.ok(/דנה/.test(rs[0]) && /משוטט\/ת 2/.test(rs[1]) && /הצעה/.test(rs[2]));
  assert.match(await page.locator('.hv-thread .hv-readings').textContent(), /אין הצבעה/);
  await page.click('.hv-thread .hv-readings li >> text=הקבוצה מאשרת');
  assert.match(await page.locator('.hv-thread .hv-readings li').nth(2).textContent(), /שלנו/);
  // a reading of one trace
  await page.click('.hv-speak .opt:has-text("הקבוצה")');
  await page.click('.hv-board[role=group] button.hv-chip:has-text("שכנה עם עוגה")');
  await page.fill('.hv-connect > .hv-form .hv-readings textarea', 'הכנסת אורחים'); await page.click('.hv-connect > .hv-form .hv-readings .btn');
  assert.match(await page.locator('.hv-connect > .hv-form .hv-readings').textContent(), /הכנסת אורחים/);
  await shot(page, '4-connect');
});

await t('notice, create (linked to its sources, voices side by side), what remains open', async () => {
  const page = (await browser.contexts()).pop().pages()[0];
  await page.click('.hv-areas button:has-text("להבחין")');
  assert.match(await page.locator('.hv-big-q').textContent(), /שלא היה גלוי לאף אחד מאיתנו לבד/);
  await page.fill('#f-notice', 'הספסל הוא הכיכר של הרחוב'); await page.click('.hv-form .btn.primary');
  await page.click('.hv-areas button:has-text("ליצור")');
  await page.click('.hv-speak .opt:has-text("קורא התהליך")');
  await page.click('.hv-form .opt:has-text("תובנה")');
  await page.fill('#f-create', 'מקום מפגש נוצר כשיש סיבה לעצור');
  await page.click('.hv-linker summary'); await page.click('.hv-linker .hv-chip.th');
  await page.click('.hv-form .btn.primary');
  const item = page.locator('.hv-item').first();
  assert.match(await item.textContent(), /הצעה/); assert.match(await item.locator('.hv-links').textContent(), /הספסל כמקום מפגש/);
  await item.locator('text=הקבוצה מאשרת: שלנו').click();
  assert.match(await page.locator('.hv-item').first().textContent(), /שלנו/);
  await page.click('.hv-speak .opt:has-text("משוטט/ת 2")');
  await page.locator('.hv-item').first().locator('text=להוסיף קול אחר').click();
  await page.fill('.hv-voice-f textarea', 'מקום מפגש נוצר כשילדים משחקים'); await page.click('.hv-voice-f .btn');
  const it = page.locator('.hv-item').first();
  assert.match(await it.textContent(), /קולות שונים/); assert.match(await it.textContent(), /מקום מפגש נוצר כשיש סיבה לעצור/); assert.match(await it.locator('.hv-voices').textContent(), /כשילדים משחקים/);
  await page.click('.hv-speak .opt:has-text("הקבוצה")');
  await page.click('.hv-form .opt:has-text("משהו שנרצה לעשות")'); await page.fill('#f-create', 'ארוחת רחוב'); await page.click('.hv-form .btn.primary');
  await page.click('.hv-areas button:has-text("מה נשאר פתוח")');
  assert.match(await page.locator('.hv-big-q').textContent(), /ידע משותף אינו בהכרח הסכמה משותפת/);
  await page.click('.hv-form .opt:has-text("מחלוקת")'); await page.fill('#f-open', 'האם הספסל שייך לכולם?'); await page.click('.hv-form .btn.primary');
  assert.match(await page.locator('main').textContent(), /קולות שונים מחלקים אחרים/);
  // removing is two taps, and says it is for correcting a mistake
  const del = page.locator('.hv-item .hv-del').first(); await del.click(); assert.match(await del.textContent(), /רק לתיקון טעות/); await page.locator('.hv-bar').click();
  assert.equal(await page.locator('.hv-items').first().locator('> li').count(), 1);
});

await t('record: a collective map + only the non-empty open parts; image, harvest file and print/PDF export', async () => {
  const page = (await browser.contexts()).pop().pages()[0];
  await page.click('.hv-areas button:has-text("הרשומה")');
  await page.waitForFunction(() => { const i = document.querySelector('.hv-map'); return i && i.naturalWidth === 1600; });
  assert.deepEqual(await page.locator('.hv-rec-s h3').allTextContents(), ['מה הבאנו', 'מה גילינו יחד', 'מה מתחיל לצמוח', 'מה נשאר פתוח', 'מה אולי נרצה לעשות']);
  assert.match(await page.locator('.hv-record').textContent(), /נחזור לספסל בשבוע הבא/);   // the short harvest's take-away is kept
  await shot(page, '5-record');
  const png = await download(page, () => page.click('text=תמונה באיכות גבוהה'));
  const b = fs.readFileSync(png); assert.equal(b.readUInt32BE(16), 4800); assert.equal(b.readUInt32BE(20), 3600);
  if (SHOTS) fs.copyFileSync(png, path.join(SHOTS, '6-map-4800.png'));
  harvestFile = await download(page, () => page.click('.hv-exp button:has-text("קובץ קציר")'));
  const HF = JSON.parse(fs.readFileSync(harvestFile, 'utf8'));
  assert.equal(HF.kind, 'shotetut-harvest'); assert.equal(HF.people.length, 3); assert.equal(HF.threads.length, 1); assert.equal(HF.mode, 'full');
  assert.equal(HF.readings.length, 4); assert.ok(HF.items.some(i => i.voices.length === 1 && i.diff));
  await page.emulateMedia({ media: 'print' });
  assert.ok(await page.locator('.hv-setup').isHidden()); assert.ok(await page.locator('.hv-record').isVisible());
  const pdf = await page.pdf({ format: 'A4' }); assert.ok(pdf.length > 50000, 'pdf ' + pdf.length);
  fs.writeFileSync(path.join(SHOTS || TMP, '7-record.pdf'), pdf);
  await page.emulateMedia({ media: 'screen' });
});

await t('harvest local save: opt-in, verified, survives reload, deletion removes it', async () => {
  const page = (await browser.contexts()).pop().pages()[0];
  assert.equal(await page.isChecked('#hv-save-on'), false);
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('harvest:')), []);
  await page.check('#hv-save-on');
  await page.waitForFunction(() => /נשמר במכשיר הזה/.test(document.querySelector('#hv-save-msg').textContent));
  await page.reload(); await page.waitForSelector('.hv-areas');
  assert.match(await page.locator('#hv-save-msg').textContent(), /חזר/);
  assert.equal(await page.locator('.hv-people li').count(), 3);
  await page.click('.hv-areas button:has-text("לחבר")'); assert.equal(await page.locator('.hv-thread').count(), 1);
  await page.click('.hv-keep button:has-text("למחוק מהמכשיר")');
  await page.waitForFunction(() => /נמחקו מהמכשיר/.test(document.querySelector('#hv-save-msg').textContent));
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('harvest:')), []);
});

await t('a later meeting reopens the harvest file and continues', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1280, height: 860 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('#hv-hfile', { state: 'attached' });
  await page.setInputFiles('#hv-hfile', harvestFile);
  await page.waitForSelector('.hv-areas');
  assert.equal((await page.locator('.hv-bar-q').textContent()).trim(), Q);
  assert.equal(await page.locator('.hv-people li').count(), 3);
  await page.click('.hv-areas button:has-text("לחבר")'); assert.equal(await page.locator('.hv-thread .hv-readings li').count(), 3);
  await page.click('.hv-areas button:has-text("להבחין")'); await page.fill('#f-notice', 'במפגש השני: הספסל זז'); await page.click('.hv-form .btn.primary');
  assert.equal(await page.locator('.hv-item').count(), 2);
  await ctx.close();
});

/* ---------------------------------------------------------------- 4. the existing journey still works */
await t('personal journey unchanged at heart; pocket and journal offer the new optional prompts', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/#personal');
  for (let i = 0; i < 10; i++) {
    const title = await page.locator('#q-t').textContent();
    if (/נכון\?/.test(title)) break;
    if (title.includes('איזה מקום')) await page.fill('#ans', 'השכונה שלי');
    if (title.includes('איזו שאלה')) await page.fill('#ans', 'לגלות היכן נוצרים חיבורים בין אנשים');
    await page.click('.q-nav .btn.primary');
  }
  await page.click('text=זה נכון. בנו את המסע');
  await page.waitForSelector('.wf-pocket');
  assert.deepEqual(await page.locator('.wf-more button').allTextContents(), ['סיפור או מפגש', 'משהו ששמעתי', 'שאלה חדשה']);
  await page.click('.wf-more button:has-text("שאלה חדשה")'); await page.fill('.wf-note textarea', 'למה כאן?'); await page.click('.wf-note .btn');
  assert.match(await page.locator('.wf-list').textContent(), /שאלה חדשה למה כאן\?/);
  assert.equal(await page.locator('#invite').count(), 0, 'no invitation in the personal journey');
  assert.match(await page.locator('.privacy').textContent(), /שום דבר ממה שתכתבו לא נשמר ולא נשלח/);
  assert.deepEqual(await idbKeys(page), []);
  await ctx.close();
});

await t('no broken links on the harvest page and the journey', async () => {
  const ctx = await ctxFor(browser, {}); const page = await ctx.newPage();
  for (const u of ['/journey/', '/journey/harvest/']) {
    await page.goto(BASE + u);
    const hrefs = await page.locator('a[href]').evaluateAll(as => as.map(a => a.href).filter(h => h.startsWith(location.origin)));
    for (const h of [...new Set(hrefs.map(h => h.split('#')[0]))]) { const r = await page.request.get(h); assert.equal(r.status(), 200, h); }
  }
  await ctx.close();
});

await t('no JavaScript errors, no dialogs, and no outside requests beyond the existing font stylesheet', async () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(dialogs, []);
  const bad = outside.filter(u => !ALLOWED.test(u));
  assert.deepEqual(bad, []);
});
await browser.close();
console.log(n + ' end-to-end checks pass. Outside requests blocked (all fonts): ' + new Set(outside.map(u => new URL(u).host)).size + ' hosts');
