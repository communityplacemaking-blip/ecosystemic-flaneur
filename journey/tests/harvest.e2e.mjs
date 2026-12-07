// End-to-end check of the shared harvest 2.0 in a real browser (Chromium, Playwright).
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
const MOVE3 = ['מה חוזר אצל כמה מכם, בלי שתיאמתם?', 'אילו עקבות נראות רחוקות, אבל אולי מדברות זו עם זו?', 'האם יש עקבה שנשארת כרגע מחוץ לחיבורים שגילינו? מה כדאי לנו להמשיך לראות בה?'];
const openMore = async page => { if ((await page.getAttribute('.cl-more-b', 'aria-expanded')) !== 'true') await page.click('.cl-more-b'); };
const harvestPage = async () => (await browser.contexts()).pop().pages()[0];

/* ---------------------------------------------------------------- 1. the facilitator invites the group, from the harvest space */
await t('facilitator: the harvest space creates the invitation (link to the collection space + local QR)', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/');
  await page.waitForSelector('#inv-q');
  await page.fill('#inv-q', Q); await page.fill('#inv-val', 'שייכות'); await page.fill('#inv-int', 'להכיר את מי שגר לידנו');
  await page.click('text=ליצור קישור הזמנה');
  inviteUrl = await page.inputValue('.inv-link');
  assert.match(inviteUrl, /\/journey\/collect\/#invite=[A-Za-z0-9_-]+$/);
  harvestUrl = page.url();
  assert.match(harvestUrl, /\/journey\/harvest\/#harvest=[A-Za-z0-9_-]+$/);
  await page.click('text=להציג קוד QR');
  await page.waitForFunction(() => document.querySelector('.inv-qr') && document.querySelector('.inv-qr').width > 100);
  await shot(page, '01-start-invite');
  await ctx.close();
});

/* ---------------------------------------------------------------- 2. participants */
let fileDana, fileTwo, fileYossi, fileBad, fileJunk;
await t('participant (phone): a lean pocket under the reading question; saving asked once at the first trace, off unless chosen', async () => {
  const ctx = await ctxFor(browser, { ...devices['iPhone 13'] }); const page = await ctx.newPage(); watch(page);
  await page.goto(inviteUrl);
  await page.waitForSelector('.cl-pocket');
  assert.equal((await page.locator('.hv-bar-q').textContent()).trim(), Q);
  assert.equal(await page.locator('.hv-bar-i').getAttribute('open'), null);
  await page.click('.hv-bar-i summary'); assert.match(await page.locator('.hv-bar-i').textContent(), /שייכות/);
  await page.click('.hv-bar-i summary');
  assert.deepEqual(await page.locator('.cl-kinds:not(.cl-more) .cl-k span').allTextContents(), ['צילום', 'קול', 'מילה', 'סיפור']);
  assert.equal((await page.locator('.cl-saved').textContent()).trim(), 'בדף הזה בלבד');
  assert.equal(await page.locator('.cl-ask').count(), 0);
  assert.deepEqual(await idbKeys(page), []);
  await shot(page, '02-collect-phone-first');
  const put = async (k, w) => { await page.click(`.cl-k:has-text("${k}")`); await page.fill('#cl-text', w); await page.click('text=לשים בכיס'); };
  await put('מילה', 'ספסל');
  assert.equal(await page.locator('.cl-ask').count(), 1, 'asked at the first trace');
  await page.click('text=לא, רק בדף');
  assert.equal(await page.locator('.cl-ask').count(), 0);
  await put('סיפור', 'שכנה עם עוגה');
  await page.click('text=המשכתי ללכת');
  assert.match(await page.locator('.cl-stop').textContent(), /תחנה 2/);
  await openMore(page);
  await put('שאלה חדשה', 'מי עוד לא כאן?');
  await page.setInputFiles('#cl-file', IMG); await page.waitForFunction(() => document.querySelectorAll('.cl-th').length === 3 && document.querySelector('.cl-th img'));
  await page.click('.cl-k:has-text("קול")'); await page.waitForTimeout(1200); await page.click('.cl-k:has-text("לעצור")');
  await page.waitForFunction(() => /בכיס 5/.test(document.querySelector('.cl-count').textContent));
  await shot(page, '03-collect-phone-gathered');
  // opt in later: verified, survives reload
  await openMore(page); await page.click('.chips .opt:has-text("פרטיות ושמירה")');
  await page.check('#save-on');
  await page.waitForFunction(() => /נשמר במכשיר הזה/.test(document.querySelector('.cl-saved').textContent));
  assert.equal((await idbKeys(page)).filter(k => k.startsWith('collect:')).length, 1);
  await page.reload(); await page.waitForFunction(() => /בכיס 5/.test((document.querySelector('.cl-count') || {}).textContent || ''));
  // choosing what to bring: nothing chosen by default
  await page.click('text=סיימתי לשוטט');
  assert.equal(await page.locator('.sh-list input:checked').count(), 0);
  assert.ok(await page.locator('button:has-text("ליצור קובץ עקבות")').isDisabled());
  for (const w of ['ספסל', 'שכנה עם עוגה', 'מי עוד לא כאן?']) await page.check(`.sh-list li:has-text("${w}") input`);
  await page.fill('#sh-name', 'דנה');
  fileDana = await download(page, () => page.click('button:has-text("ליצור קובץ עקבות")'));
  const F = JSON.parse(fs.readFileSync(fileDana, 'utf8'));
  assert.equal(F.kind, 'shotetut-traces'); assert.equal(F.name, 'דנה'); assert.equal(F.invite.q, Q);
  assert.deepEqual(F.traces.map(x => x.w).sort(), ['מי עוד לא כאן?', 'ספסל', 'שכנה עם עוגה'].sort());
  assert.equal(F.traces.find(x => x.w === 'מי עוד לא כאן?').stop, 'תחנה 2');
  // delete from this device
  await openMore(page); await page.click('.chips .opt:has-text("פרטיות ושמירה")');
  await page.click('text=למחוק מהמכשיר');
  await page.waitForFunction(() => /נמחקו מהמכשיר/.test(document.querySelector('#save-msg').textContent));
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('collect:')), []);
  await ctx.close();
});

await t('two more participants (desktop), one with a photo and no name', async () => {
  for (const who of [{ name: '', img: IMG2, words: [['תצפית', 'ילדים משחקים ליד הספסל']] }, { name: 'יוסי', words: [['מילה', 'שקט'], ['סיפור', 'פה כולם מכירים את כולם']] }]) {
    const ctx = await ctxFor(browser, { viewport: { width: 1366, height: 860 } }); const page = await ctx.newPage(); watch(page);
    await page.goto(inviteUrl); await page.waitForSelector('.cl-pocket');
    for (const [k, w] of who.words) {
      if (!(await page.locator(`.cl-k:has-text("${k}")`).count())) await openMore(page);
      await page.click(`.cl-k:has-text("${k}")`); await page.fill('#cl-text', w); await page.click('text=לשים בכיס');
    }
    if (who.img) { await page.setInputFiles('#cl-file', who.img); await page.waitForFunction(() => document.querySelector('.cl-th img')); }
    await page.click('text=סיימתי לשוטט'); await page.click('text=לבחור הכול');
    if (who.name) await page.fill('#sh-name', who.name);
    const f = await download(page, () => page.click('button:has-text("ליצור קובץ עקבות")'));
    const F = JSON.parse(fs.readFileSync(f, 'utf8')); assert.equal(F.name, who.name);
    if (who.img) { const img = F.traces.find(x => x.img).img; assert.match(img, /^data:image\/jpeg;base64,/); assert.ok(img.length < 1.2 * 1024 * 1024); fileTwo = f; } else fileYossi = f;
    assert.deepEqual(await idbKeys(page), []);
    await ctx.close();
  }
  fileBad = path.join(TMP, 'evil.json');
  fs.writeFileSync(fileBad, JSON.stringify({ kind: 'shotetut-traces', v: 1, id: 'evil1', name: '<img src=x onerror="window.__xss=1">', invite: { q: '<script>window.__xss=2</script>' },
    traces: [{ id: 'e1', k: 'מילה', w: '<b onmouseover="window.__xss=3">hi</b>', x: 'NaN', y: 1e9 }, { id: 'e2', k: 'צילום', img: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIi8+' }] }));
  fileJunk = path.join(TMP, 'notes.json'); fs.writeFileSync(fileJunk, 'hello');
});

/* ---------------------------------------------------------------- 3. the facilitator's harvest: the wall */
let harvestFile;
await t('harvest: files open locally onto the wall; participants distinct; bad files refused; nothing executes', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(harvestUrl); await page.waitForSelector('#hv-files', { state: 'attached' });
  assert.equal((await page.locator('.hv-bar-q').textContent()).trim(), Q);
  await page.setInputFiles('#hv-files', [fileDana, fileTwo, fileYossi, fileBad, fileJunk, fileDana]);
  await page.waitForSelector('#hv-wall .hv-tr');
  await page.click('.hv-tool:has-text("משתתפים והזמנה")');
  const msgs = await page.locator('.hv-msgs li').allTextContents();
  assert.equal(msgs.length, 6);
  assert.ok(msgs.some(m => /notes\.json/.test(m))); assert.ok(msgs.some(m => /כבר נפתח/.test(m)));
  const names = await page.locator('.hv-people li b').allTextContents();
  assert.deepEqual(names, ['דנה', 'משוטט/ת 2', 'יוסי', '<img src=x onerror="window.__xss=1">']);
  assert.equal(await page.locator('#hv-wall .hv-tr').count(), 3 + 2 + 2 + 1);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.equal(await page.locator('img[src="x"], script:has-text("__xss")').count(), 0);
  // no two traces on top of each other
  const boxes = await page.locator('#hv-wall .hv-tr').evaluateAll(es => es.map(e => [parseFloat(e.style.left), parseFloat(e.style.top)]));
  assert.equal(new Set(boxes.map(b => b.join(','))).size, boxes.length);
  await page.click('.hv-tool:has-text("משתתפים והזמנה")');
  assert.deepEqual(await page.locator('.hv-hq .hv-mv').allTextContents(), ['מה הבאנו?', 'מה אנחנו שומעים?', 'אילו חיבורים מתגלים?', 'מה נעשה גלוי עכשיו?', 'מה מתחיל לצמוח?', 'מה נשאר פתוח?']);
  assert.match(await page.locator('.hv-rail').textContent(), /שאלות הקציר/);
  assert.doesNotMatch(await page.locator('.hv-rail').textContent(), /שש תנועות|תנועה \d|[1-6]\./, 'unnumbered, no "six movements"');
  assert.equal(await page.locator('.hv-mv.on').count(), 0, 'no question chosen at the start');
  assert.equal(await page.locator('.hv-qs').count(), 0, 'questions only on demand');
  assert.equal(await page.locator('.hv-compass[open]').count(), 0, 'compass folded by default');
  await shot(page, '04-wall-desktop');
});

await t('wall: a trace moves by dragging and by the keyboard; nothing groups or connects by itself', async () => {
  const page = await harvestPage();
  assert.equal(await page.locator('.hv-isl-l, .hv-rel-l').count(), 0);
  const tr = page.locator('.hv-tr:has-text("ספסל")').first();
  const before = await tr.evaluate(e => [parseFloat(e.style.left), parseFloat(e.style.top)]);
  const b = await tr.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 60, b.y + b.height / 2 + 40, { steps: 8 }); await page.mouse.up();
  const after = await tr.evaluate(e => [parseFloat(e.style.left), parseFloat(e.style.top)]);
  assert.ok(after[0] < before[0] - 20 && after[1] > before[1] + 10, 'dragged ' + before + ' → ' + after);
  assert.equal(await page.locator('.hv-tr.sel').count(), 0, 'a drag does not select');
  await tr.focus(); await page.keyboard.press('ArrowDown');
  assert.equal(await tr.evaluate(e => parseFloat(e.style.top)), after[1] + 24);
});

await t('islands: the group gathers traces and names the island in its own words; a line of tension between two traces', async () => {
  const page = await harvestPage();
  await page.click('.hv-tr:has-text("ספסל")'); await page.click('.hv-tr:has-text("ילדים משחקים")');
  assert.equal(await page.locator('.hv-tr.sel').count(), 2);
  await page.fill('#new-isl', 'הספסל כמקום מפגש');
  await page.click('button:has-text("לקבץ לאי")'); await page.waitForSelector('.hv-isl-l');
  assert.equal(await page.locator('.hv-isl-l').count(), 1);
  assert.match(await page.locator('.hv-isl-l').textContent(), /הספסל כמקום מפגש/);
  assert.equal(await page.locator('.hv-isl-l.sel').count(), 1, 'the new island stays selected');
  await page.click('.hv-side .opt:has-text("הפתעה")'); await page.waitForSelector('.hv-isl-l small');
  assert.match(await page.locator('.hv-isl-l').textContent(), /הפתעה/);
  await page.click('.hv-side-x');
  // a line: kind chosen by the group, words optional
  await page.click('.hv-tr:has-text("שקט")'); await page.click('.hv-tr:has-text("פה כולם מכירים")');
  assert.deepEqual(await page.locator('.hv-side .chips[aria-label="סוג הקשר"] .opt').allTextContents(), ['חיבור', 'דפוס חוזר', 'מתח', 'סתירה', 'הפתעה']);
  await page.click('.hv-side .opt:has-text("מתח")'); await page.fill('#rel-t', 'שקט מול היכרות');
  await page.click('button:has-text("למתוח קו")'); await page.waitForSelector('.hv-rel-l');
  assert.equal(await page.locator('.hv-rel-l').count(), 1);
  assert.match(await page.locator('.hv-rel-l').textContent(), /מתח · שקט מול היכרות/);
  assert.ok(await page.locator('#hv-svg path').count() >= 2);
  await shot(page, '05-wall-island-line');
});

await t('echoes: each person writes their own; the author of a trace cannot echo it; echoing is optional', async () => {
  const page = await harvestPage();
  await page.click('.hv-tr:has-text("שכנה עם עוגה")');
  await page.click('.hv-side button:has-text("להדהד")');
  await page.waitForSelector('.hv-echo');
  const who = await page.locator('.hv-echo .opt.who').allTextContents();
  assert.ok(!who.includes('דנה'), 'the author is not offered: ' + who);
  assert.ok(who.includes('יוסי') && who.includes('משוטט/ת 2'));
  assert.deepEqual(await page.locator('.hv-ekinds .opt').allTextContents(), ['מה נגע בי?', 'מה הפתיע אותי?', 'למה התחברתי?', 'איזו מחשבה התעוררה בי?']);
  await page.fill('#echo-t', 'גם אצלי ככה'); await page.click('.hv-echo-f .btn.primary');
  assert.match(await page.locator('.hv-echo-f [role=status]').textContent(), /קודם בוחרים מי כותב/);
  await page.click('.hv-echo .opt.who:has-text("יוסי")'); await page.click('.hv-ekinds .opt:has-text("מה הפתיע אותי?")');
  await page.fill('#echo-t', 'שמישהי עוד אופה לשכנים');
  await page.click('.hv-echo-f .btn.primary');
  assert.equal(await page.locator('.hv-echoes li').count(), 1);
  assert.match(await page.locator('.hv-echoes li').textContent(), /מה הפתיע אותי\?.*שמישהי עוד אופה לשכנים.*יוסי/);
  assert.equal(await page.locator('.hv-echo .opt.who.on').count(), 0, 'the next person chooses their own name again');
  assert.match(await page.locator('.hv-echo').textContent(), /המנחה לא כותב בשם אף אחד/);
  await shot(page, '06-echo');
  await page.click('text=העקבה הבאה'); assert.match(await page.locator('#echo-h').textContent(), /עקבה 3 מתוך 8/);
  await page.click('text=חזרה לקיר');
  assert.equal(await page.locator('.hv-echo').count(), 0);
  assert.match(await page.locator('.hv-tr:has-text("שכנה עם עוגה")').textContent(), /1 הד/);
});

await t('harvest questions: open prompts in any order, unnumbered, exact wording, opened and closed on demand', async () => {
  const page = await harvestPage();
  await page.click('.hv-mv:has-text("אילו חיבורים מתגלים?")');
  assert.deepEqual(await page.locator('.hv-qs li').allTextContents(), MOVE3);
  await page.click('.hv-mv:has-text("מה נשאר פתוח?")');
  assert.equal(await page.locator('.hv-mv.on').count(), 1); assert.equal(await page.locator('.hv-qs').count(), 1);
  await page.click('.hv-mv:has-text("מה נשאר פתוח?")');
  assert.equal(await page.locator('.hv-mv.on').count(), 0); assert.equal(await page.locator('.hv-qs').count(), 0);
});

await t('compass: all seven movements, a reference only; wandering continues in the harvest; Celebration prompts optional', async () => {
  const page = await harvestPage();
  await page.click('.hv-compass summary');
  assert.deepEqual(await page.locator('.hv-cmp > li > b').allTextContents(), ['ערך', 'שחרור', 'שוטטות', 'קשב', 'הבחנה', 'יצירה', 'חגיגה']);
  const txt = await page.locator('.hv-compass').textContent();
  assert.match(txt, /השוטטות ממשיכה גם בקציר: עכשיו בין עקבות, נקודות מבט ומשמעויות שמתהוות/);
  assert.match(txt, /לא ניווט ולא רצף/);
  assert.deepEqual(await page.locator('.hv-cmp .cmp-celebrate .hv-cmp-q li').allTextContents(), ['על מה מודים?', 'מה היה מאתגר?', 'כיצד נוכל לשפר?', 'מהו הצעד הראשון הבא קדימה?']);
  assert.equal(await page.locator('.hv-compass button, .hv-compass input, .hv-compass textarea').count(), 0, 'nothing to fill, nothing to select');
  await page.locator('.hv-compass').scrollIntoViewIfNeeded(); await shot(page, '15-compass');
  const before = await page.locator('.hv-tr').count();
  await page.click('.hv-compass summary');
  assert.equal(await page.locator('.hv-tr').count(), before, 'the wall does not change');
});

await t('at any moment: discoveries (several, a tension among them), a question, a disagreement, something growing; facilitator = suggestion', async () => {
  const page = await harvestPage();
  const add = async (cap, text, opts = {}) => {
    await page.click(`.hv-cap-b:has-text("${cap}")`);
    if (opts.type) await page.click(`.hv-capp .opt:has-text("${opts.type}")`);
    await page.click(`.hv-capp .hv-speak .opt:has-text("${opts.by || 'הקבוצה'}")`);
    await page.fill('#cap-t', text); await page.click('.hv-capp .btn.primary');
    await page.click('.hv-side-x');
  };
  await add('+ תגלית', 'הספסל הוא הכיכר של הרחוב');
  await add('+ תגלית', 'בין שקט להיכרות יש מתח', { type: 'מתח שהתגלה' });
  await add('+ תגלית', 'שכנות נבנית מאוכל', { by: 'קורא התהליך' });
  await add('+ שאלה', 'מי עוד לא כאן?');
  await add('+ מחלוקת', 'האם הספסל שייך לכולם?');
  await add('+ משהו שמתחיל לצמוח', 'ארוחת רחוב', { type: 'משהו שנרצה לעשות' });
  assert.equal(await page.locator('.hv-compass[open]').count(), 0, 'the whole harvest so far without the compass');
  // one discovery touches two movements; nothing is chosen by default
  await page.click('.hv-cap-b:has-text("+ תגלית")');
  assert.equal(await page.locator('.hv-capp > .hv-mvpick .opt.on').count(), 0);
  await page.click('.hv-capp > .hv-mvpick summary');
  await page.click('.hv-capp > .hv-mvpick .opt:has-text("קשב")'); await page.click('.hv-capp > .hv-mvpick .opt:has-text("הבחנה")');
  await page.fill('#cap-t', 'מה ששמענו זה מזה שינה את מה שראינו'); await shot(page, '16-capture-moves'); await page.click('.hv-capp .btn.primary');
  assert.equal(await page.locator('.hv-capp > .hv-mvpick .opt.on').count(), 0, 'reset after adding');
  await page.click('.hv-side-x');
  await page.click('.hv-tool:has-text("מה נוצר")');
  assert.equal(await page.locator('.hv-made .hv-item:has-text("ארוחת רחוב") .hv-mvtag').count(), 0, 'no movement by default');
  assert.equal(await page.locator('.hv-made .hv-item:has-text("מה ששמענו") .hv-mvtag').textContent(), 'קשב · הבחנה');
  // a movement can be added later, or taken away
  const it = page.locator('.hv-made .hv-item:has-text("הספסל הוא הכיכר")');
  await it.locator('.hv-mvpick summary').click(); await it.locator('.hv-mvchips .opt:has-text("חגיגה")').click();
  assert.equal(await page.locator('.hv-made .hv-item:has-text("הספסל הוא הכיכר") .hv-mvtag').textContent(), 'חגיגה');
  await page.locator('.hv-made .hv-item:has-text("הספסל הוא הכיכר") .hv-mvchips .opt:has-text("חגיגה")').click();
  assert.equal(await page.locator('.hv-made .hv-item:has-text("הספסל הוא הכיכר") .hv-mvtag').count(), 0);
  assert.deepEqual(await page.locator('.hv-made .hv-mini').allTextContents(), ['מה נעשה גלוי (4)', 'מה מתחיל לצמוח (1)', 'מה נשאר פתוח (2)']);
  const sug = page.locator('.hv-made .hv-item:has-text("שכנות נבנית מאוכל")');
  assert.match(await sug.textContent(), /הצעה/);
  await sug.locator('text=הקבוצה מאשרת: שלנו').click();
  assert.match(await page.locator('.hv-made .hv-item:has-text("שכנות נבנית מאוכל")').textContent(), /שלנו/);
  // another voice is kept beside, not instead
  await page.click('.hv-made .hv-speak .opt:has-text("יוסי")');
  await page.locator('.hv-made .hv-item:has-text("הספסל הוא הכיכר")').locator('text=להוסיף קול אחר').click();
  await page.fill('.hv-voice-f textarea', 'הספסל הוא דווקא של הילדים'); await page.click('.hv-voice-f .btn');
  assert.match(await page.locator('.hv-made .hv-item:has-text("הספסל הוא הכיכר")').textContent(), /קולות שונים.*הספסל הוא דווקא של הילדים/s);
  await shot(page, '07-made');
  await page.click('.hv-side-x');
});

await t('final map: several equal discoveries, unconnected traces kept, an open area; image, harvest file and print', async () => {
  const page = await harvestPage();
  await page.click('.hv-tab:has-text("המפה והרשומה")');
  await page.waitForFunction(() => { const i = document.querySelector('.hv-map'); return i && i.naturalWidth === 1600; });
  assert.deepEqual(await page.locator('.hv-rec-s h3').allTextContents(), ['מה הבאנו', 'מה אנחנו שומעים', 'אילו חיבורים מתגלים', 'מה נעשה גלוי עכשיו', 'מה מתחיל לצמוח', 'מה נשאר פתוח']);
  const found = await page.locator('.hv-rec-s:has(h3:text-is("אילו חיבורים מתגלים"))').textContent();
  assert.match(found, /הספסל כמקום מפגש/); assert.match(found, /מתח/); assert.match(found, /עקבות שנשארו בפני עצמן/);
  assert.match(await page.locator('.hv-rec-s:has(h3:text-is("מה אנחנו שומעים"))').textContent(), /שמישהי עוד אופה לשכנים/);
  await shot(page, '08-map');
  const png = await download(page, () => page.click('text=תמונה באיכות גבוהה'));
  const b = fs.readFileSync(png); assert.equal(b.readUInt32BE(16), 4800); assert.equal(b.readUInt32BE(20), 3300);
  if (SHOTS) fs.copyFileSync(png, path.join(SHOTS, '09-map-4800.png'));
  harvestFile = await download(page, () => page.click('.hv-exp button:has-text("קובץ קציר")'));
  const HF = JSON.parse(fs.readFileSync(harvestFile, 'utf8'));
  assert.equal(HF.kind, 'shotetut-harvest'); assert.equal(HF.people.length, 4); assert.equal(HF.threads.length, 1);
  assert.equal(HF.relations.length, 1); assert.equal(HF.relations[0].kind, 'tension');
  assert.equal(HF.echoes.length, 1); assert.equal(HF.echoes[0].kind, 'surprised');
  assert.ok(HF.traces.every(x => typeof x.x === 'number' && typeof x.y === 'number'));
  assert.equal(HF.items.filter(i => i.area === 'notice').length, 4);
  assert.ok(HF.items.every(i => Array.isArray(i.moves) && !('mv' in i)) && !('mv' in HF));
  assert.deepEqual(HF.items.filter(i => i.moves.length).map(i => i.moves), [['attention', 'discern']]);
  await page.emulateMedia({ media: 'print' });
  assert.ok(await page.locator('.hv-tools').isHidden()); assert.ok(await page.locator('.hv-record').isVisible());
  const pdf = await page.pdf({ format: 'A4' }); assert.ok(pdf.length > 50000, 'pdf ' + pdf.length);
  fs.writeFileSync(path.join(SHOTS || TMP, '10-record.pdf'), pdf);
  await page.emulateMedia({ media: 'screen' });
  await page.click('.hv-tab:has-text("קיר העקבות")');
});

await t('projection mode: the wall fills the screen, the site header hides', async () => {
  const page = await harvestPage();
  await page.click('.hv-tool:has-text("מצב הקרנה")');
  assert.ok(await page.evaluate(() => document.body.classList.contains('hv-proj')));
  assert.ok(await page.locator('.wb').first().isHidden());
  await shot(page, '11-projection');
  await page.click('.hv-tool:has-text("לצאת ממצב הקרנה")');
  assert.ok(!(await page.evaluate(() => document.body.classList.contains('hv-proj'))));
});

await t('harvest local save: opt-in, verified, survives reload, deletion removes it', async () => {
  const page = await harvestPage();
  await page.click('.hv-tool:has-text("שמירה וקבצים")');
  assert.equal(await page.isChecked('#hv-save-on'), false);
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('harvest:')), []);
  await page.check('#hv-save-on');
  await page.waitForFunction(() => /נשמר במכשיר הזה/.test(document.querySelector('#hv-save-msg').textContent));
  await page.reload(); await page.waitForSelector('.hv-rel-l');
  assert.equal(await page.locator('.hv-isl-l').count(), 1); assert.equal(await page.locator('.hv-rel-l').count(), 1);
  await page.click('.hv-tool:has-text("שמירה וקבצים")');
  assert.match(await page.locator('#hv-save-msg').textContent(), /חזר/);
  await page.click('.hv-keep button:has-text("למחוק מהמכשיר")');
  await page.waitForFunction(() => /נמחקו מהמכשיר/.test(document.querySelector('#hv-save-msg').textContent));
  assert.deepEqual((await idbKeys(page)).filter(k => k.startsWith('harvest:')), []);
});

/* ---------------------------------------------------------------- 4. other screens, a later meeting */
await t('tablet: the full wall; a later meeting reopens the harvest file with islands, lines and echoes', async () => {
  const ctx = await ctxFor(browser, { ...devices['iPad (gen 7) landscape'] }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('#hv-hfile', { state: 'attached' });
  await page.setInputFiles('#hv-hfile', harvestFile);
  await page.waitForSelector('#hv-wall .hv-tr'); await page.waitForSelector('.hv-isl-l'); await page.waitForSelector('.hv-rel-l');
  assert.equal((await page.locator('.hv-bar-q').textContent()).trim(), Q);
  assert.equal(await page.locator('.hv-isl-l').count(), 1); assert.equal(await page.locator('.hv-rel-l').count(), 1);
  assert.match(await page.locator('.hv-tr:has-text("שכנה עם עוגה")').textContent(), /1 הד/);
  await shot(page, '12-wall-tablet');
  await ctx.close();
});

await t('phone: no free canvas; islands as a list, a trace opens to its echoes', async () => {
  const ctx = await ctxFor(browser, { ...devices['iPhone 13'] }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('#hv-hfile', { state: 'attached' });
  await page.setInputFiles('#hv-hfile', harvestFile);
  await page.waitForSelector('.hv-phone');
  assert.equal(await page.locator('#hv-wall, .hv-scroll').count(), 0);
  assert.deepEqual(await page.locator('.hv-ph-isl > h2').allTextContents(), ['הספסל כמקום מפגש', 'עקבות שלא באף אי', 'קווים']);
  await shot(page, '13-phone-islands');
  await page.click('.hv-ph-tr:has-text("שכנה עם עוגה")');
  await page.waitForSelector('.hv-echo');
  assert.match(await page.locator('.hv-echoes').textContent(), /שמישהי עוד אופה לשכנים/);
  await shot(page, '14-phone-echo');
  await page.click('.hv-echo button:has-text("חזרה")');
  await ctx.close();
});

/* ---------------------------------------------------------------- 5. the personal companion is the one on main */
/* ---------------------------------------------------------------- 5. a first-time user (07.12): intro, help, hints, tips, key, walkthrough */
const FIRST = { desktop: { viewport: { width: 1366, height: 900 } }, tablet: { ...devices['iPad (gen 7) landscape'] }, phone: { ...devices['iPhone 13'] } };
await t('first time (desktop): an intro, the three actions explained, hints on selecting, a tip after each action, a key', async () => {
  const ctx = await ctxFor(browser, FIRST.desktop); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('#hv-hfile', { state: 'attached' });
  await page.setInputFiles('#hv-hfile', harvestFile); await page.waitForSelector('#hv-wall .hv-tr');
  const intro = page.locator('.hv-intro');
  assert.match(await intro.textContent(), /זה קיר העקבות/);
  assert.deepEqual(await intro.locator('.hv-act-k').allTextContents(), ['איים', 'קווים', '1הדים']);
  await shot(page, '20-first-intro');
  await page.click('text=הבנתי, להתחיל'); assert.equal(await page.locator('.hv-intro').count(), 0);
  // the help: three actions, five kinds of line, how they meet (not a sequence), the map, the method
  await page.click('.hv-tool:has-text("איך זה עובד?")');
  const help = page.locator('.hv-help');
  assert.deepEqual(await help.locator('.hv-rk b').allTextContents(), ['חיבור', 'דפוס חוזר', 'מתח', 'סתירה', 'הפתעה']);
  assert.match(await help.textContent(), /מה נגע בי\? · מה הפתיע אותי\? · למה התחברתי\? · איזו מחשבה התעוררה בי\?/);
  assert.deepEqual(await help.locator('.hv-flow7 li').allTextContents(), ['עקבות אישיות', 'הדים', 'איים וקווים', 'תגליות ושאלות חדשות', 'הקציר המשותף']);
  assert.match(await help.textContent(), /זה לא סדר חובה/);
  assert.match(await help.textContent(), /לא כל עקבה צריכה להיות באי, לא כל עקבה צריכה הד, ולא כל קו צריך להוביל למסקנה/);
  assert.match(await help.textContent(), /ההדים מופיעים ברשומה הכתובה/);
  await shot(page, '21-help');
  await page.click('.hv-side-x');
  // key under the wall
  assert.match(await page.locator('.hv-key').textContent(), /אי.*קו.*קו של מתח.*הדים לעקבה/s);
  // hints while selecting
  await page.click('.hv-tr:has-text("שקט")', { position: { x: 20, y: 20 } });
  assert.match(await page.locator('.hv-hint').textContent(), /לפתוח אותה ולכתוב הד/);
  await page.click('.hv-tr:has-text("מי עוד לא כאן")', { position: { x: 20, y: 20 } });
  assert.match(await page.locator('.hv-hint').textContent(), /לקבץ אותן לאי, או למתוח ביניהן קו/);
  await page.fill('#new-isl', 'שקט ושאלה'); await page.click('.hv-form button:has-text("לקבץ לאי")');
  assert.match(await page.locator('.hv-tip').textContent(), /נוצר אי "שקט ושאלה"\. הצל הרך/);
  await shot(page, '22-tip-island');
  await page.click('.hv-tip-x'); assert.equal(await page.locator('.hv-tip').count(), 0);
  await ctx.close();
});

async function walkthrough(kind) {
  const ctx = await ctxFor(browser, FIRST[kind]); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('.hv-tourcta');
  await page.click('text=סיור מודרך קצר על קיר לדוגמה');
  const card = page.locator('.hv-tour');
  assert.match(await card.textContent(), /1 מתוך 8/);
  if (kind !== 'phone') assert.equal(await page.locator('#hv-wall .hv-tr').count(), 6); else assert.ok(await page.locator('.hv-ph-tr').count() === 6);
  assert.equal(await page.locator('.hv-intro').count(), 0, 'no intro over the walkthrough');
  const steps = ['לבחור אותן', 'לקבץ לאי', 'למתוח קו', 'להוסיף הד', 'להוסיף תגלית', 'לפתוח את המפה'];
  const opaque = async () => assert.match(await card.evaluate(e => getComputedStyle(e).backgroundColor), /^rgb\(/, 'the walkthrough card is opaque');
  let n = 0; const vshot = async () => { await opaque(); if (kind === 'phone') await shot(page, `28-tour-phone-${String(++n).padStart(2, '0')}`); };
  await vshot();
  await card.locator('text=הבא').click();
  for (const s of steps) {
    await vshot();
    await card.locator(`button:has-text("${s}")`).click();
    if (s === 'לקבץ לאי' && kind !== 'phone') { await page.waitForSelector('.hv-isl-l'); assert.match(await page.locator('.hv-isl-l').textContent(), /הספסל כמקום מפגש/); }
    if (s === 'למתוח קו' && kind !== 'phone') await page.waitForSelector('.hv-rel-l');
    if (s === 'להוסיף הד') { assert.match(await page.locator('.hv-echo').textContent(), /שמישהי עוד אופה לשכנים/); await shot(page, `23-tour-echo-${kind}`); }
    if (s === 'לבחור אותן' && kind !== 'phone') await shot(page, `24-tour-select-${kind}`);
    if (s === 'לפתוח את המפה') { await page.waitForFunction(() => { const i = document.querySelector('.hv-map'); return i && i.naturalWidth === 1600; }); await shot(page, `25-tour-map-${kind}`); }
    await vshot();
    await card.locator('button:has-text("הבא")').click();
  }
  await vshot();
  assert.match(await card.textContent(), /8 מתוך 8/);
  await card.locator('text=לסיים ולחזור לקיר שלי').click();
  assert.equal(await page.locator('.hv-tour').count(), 0);
  assert.equal(await page.locator('.hv-tr, .hv-ph-tr').count(), 0, 'the example is gone; the empty start is back');
  assert.ok(await page.locator('#hv-files-h').isVisible());
  assert.deepEqual(await idbKeys(page), [], 'nothing of the example was saved');
  await ctx.close();
}
await t('walkthrough (desktop): select, island, line, echo, discovery, map; then the real (empty) space is back, nothing saved', () => walkthrough('desktop'));
await t('walkthrough (tablet): the same, on a tablet', () => walkthrough('tablet'));
await t('walkthrough (phone): the same, on a phone', () => walkthrough('phone'));
await t('walkthrough can be skipped, and the real harvest returns exactly as it was', async () => {
  const ctx = await ctxFor(browser, FIRST.desktop); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('#hv-hfile', { state: 'attached' });
  await page.setInputFiles('#hv-hfile', harvestFile); await page.waitForSelector('#hv-wall .hv-tr');
  const before = await page.locator('#hv-wall .hv-tr').allTextContents();
  await page.click('.hv-intro >> text=סיור מודרך קצר');
  assert.equal(await page.locator('#hv-wall .hv-tr').count(), 6);
  await page.click('.hv-tour >> text=לדלג על הסיור');
  assert.deepEqual(await page.locator('#hv-wall .hv-tr').allTextContents(), before);
  await page.waitForSelector('.hv-isl-l'); assert.equal(await page.locator('.hv-isl-l').count(), 1);
  await ctx.close();
});
await t('first time (phone): a short intro, help on demand, no wall tools', async () => {
  const ctx = await ctxFor(browser, FIRST.phone); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/harvest/'); await page.waitForSelector('#hv-hfile', { state: 'attached' });
  await page.setInputFiles('#hv-hfile', harvestFile); await page.waitForSelector('.hv-phone');
  assert.match(await page.locator('.hv-intro').textContent(), /את האיים והקווים יוצרים במחשב או בטאבלט/);
  await shot(page, '26-first-phone');
  await page.click('.hv-intro >> text=הבנתי, להתחיל');
  await page.locator('.hv-ph-help').evaluate(e => e.click());
  await page.waitForSelector('.hv-help'); await page.locator('.hv-help').evaluate(e => e.scrollIntoView({ block: 'start' }));
  assert.ok(await page.locator('.hv-help').isVisible());
  await shot(page, '27-help-phone');
  await ctx.close();
});

await t('personal journey: no harvest parts, nothing saved; the term is "שאלת הקריאה" in the participatory path', async () => {
  const ctx = await ctxFor(browser, { viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage(); watch(page);
  await page.goto(BASE + '/journey/');
  const html = await page.content();
  assert.doesNotMatch(html, /harvest-core|collect\.js|harvest\.js/);
  assert.doesNotMatch(await page.locator('main').textContent(), /שאלת היציאה|שאלת יציאה/);
  assert.deepEqual(await idbKeys(page), []);
  await ctx.close();
});

await t('no broken links on the harvest, collection and journey pages', async () => {
  const ctx = await ctxFor(browser, {}); const page = await ctx.newPage();
  for (const u of ['/journey/', '/journey/harvest/', '/journey/collect/']) {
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
