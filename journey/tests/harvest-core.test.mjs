// node journey/tests/harvest-core.test.mjs — the shared harvest's core: invitation, trace files, harvest, record, safety
import { createRequire } from 'module'; import assert from 'assert';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
const HV = require('../harvest-core.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('✓', name); };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const inv = { q: 'כיצד נוכל להרגיש בבית ברחוב שלנו?', val: 'שייכות', int: 'להכיר את מי שגר לידנו' };

t('one term: "שאלת הקריאה"', () => assert.equal(HV.TERM, 'שאלת הקריאה'));
t('the privacy wording is the approved one, word for word', () => assert.equal(HV.PRIVACY, 'שום דבר לא נשלח מהמכשיר שלך. אם תבחרו, הליקוט יישמר רק במכשיר הזה, ותוכלו למחוק אותו בכל רגע.'));
t('three new optional trace types', () => assert.deepEqual(HV.NEW_KINDS, ['סיפור או מפגש', 'משהו ששמעתי', 'שאלה חדשה']));

t('invitation: Hebrew round-trips through the fragment, URL-safe', () => {
  const code = HV.encodeInvite(inv);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  const back = HV.decodeInvite(code);
  assert.equal(back.q, inv.q); assert.equal(back.val, inv.val); assert.equal(back.int, inv.int); assert.ok(back.id);
  const got = HV.inviteFromHash('#invite=' + code);
  assert.equal(got.role, 'invite'); assert.equal(got.invite.q, inv.q);
  assert.equal(HV.inviteFromHash('#harvest=' + code).role, 'harvest');
});
t('invitation: only value, intention and question travel (no other fields)', () => {
  const code = HV.encodeInvite({ ...inv, secret: 'x', traces: [1, 2] });
  const raw = JSON.parse(Buffer.from(code.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  assert.deepEqual(Object.keys(raw).sort(), ['id', 'int', 'q', 'v', 'val']);
});
t('invitation: broken or hostile fragments are refused', () => {
  for (const h of ['#invite=', '#invite=@@@', '#invite=' + 'A'.repeat(20000), '#personal', '#invite=eyJ2IjoyfQ', '']) assert.equal(HV.inviteFromHash(h), null, h);
});
t('invitation length stays QR-friendly for a long question', () => {
  const code = HV.encodeInvite({ q: 'א'.repeat(300), val: 'ב'.repeat(80), int: 'ג'.repeat(200) });
  assert.ok(code.length < 2000, code.length);   // a QR code (level M) holds up to 2331 bytes
});

t('trace file: only chosen traces, cleaned; images must be raster data', () => {
  const F = HV.makeTraceFile({ invite: inv, name: 'דנה', traces: [
    { id: 'a1', k: 'מילה', w: 'ספסל', t: '10:02' },
    { id: 'a2', k: 'צילום', w: '', img: PNG },
    { id: 'a3', k: 'צילום', w: '', img: 'data:image/svg+xml;base64,PHN2Zy8+' },   // SVG refused, nothing left: dropped
    { id: 'a4', k: 'שאלה חדשה', w: 'מי עוד לא כאן?' }] });
  assert.equal(F.kind, 'shotetut-traces'); assert.equal(F.name, 'דנה');
  assert.deepEqual(F.traces.map(x => x.id), ['a1', 'a2', 'a4']);
  assert.equal(F.traces[1].img, PNG);
});
t('trace file: parse rejects other files and strips unknown fields', () => {
  assert.throws(() => HV.parseTraceFile('not json'));
  assert.throws(() => HV.parseTraceFile(JSON.stringify({ kind: 'other' })));
  assert.throws(() => HV.parseTraceFile(JSON.stringify({ kind: 'shotetut-traces', v: 9, traces: [] })));
  const F = HV.parseTraceFile(JSON.stringify({ kind: 'shotetut-traces', v: 1, id: 'f1', name: '<img src=x onerror=alert(1)>', evil: 1,
    traces: [{ id: 'x"><script>', k: '<b>', w: 'שלום', onload: 'alert(1)', img: 'javascript:alert(1)', au: 'data:text/html;base64,PHNjcmlwdD4=' }] }));
  assert.equal(F.evil, undefined);
  const tr = F.traces[0];
  assert.ok(/^t[a-z0-9]{8}$/.test(tr.id), 'unsafe id replaced: ' + tr.id);
  assert.equal(tr.img, ''); assert.equal(tr.au, ''); assert.equal(tr.onload, undefined);
  assert.equal(F.name, '<img src=x onerror=alert(1)>');   // kept as plain text: the pages only ever set it with textContent
});

function sample() {
  const H = HV.newHarvest(inv);
  const a = HV.parseTraceFile(HV.makeTraceFile({ invite: inv, name: 'דנה', traces: [{ id: 't1', k: 'מילה', w: 'ספסל' }, { id: 't2', k: 'צילום', img: PNG }] }));
  const b = HV.parseTraceFile(HV.makeTraceFile({ invite: inv, name: '', traces: [{ id: 't1', k: 'סיפור או מפגש', w: 'שכנה עם עוגה' }, { id: 't3', k: 'משהו ששמעתי', w: 'פה כולם מכירים' }] }));
  HV.addTraceFile(H, a); HV.addTraceFile(H, b);
  return { H, a, b };
}
t('harvest: several files, each participant distinct, colours distinct, ids unique', () => {
  const { H } = sample();
  assert.equal(H.people.length, 2); assert.notEqual(H.people[0].color, H.people[1].color);
  assert.equal(HV.personLabel(H.people[1]), 'משוטט/ת 2');
  assert.equal(H.traces.length, 4); assert.equal(new Set(H.traces.map(x => x.id)).size, 4);
  assert.ok(H.traces.every(x => H.people.some(p => p.id === x.pid)));
});
t('harvest: the same file twice is not added twice', () => {
  const { H, a } = sample();
  assert.equal(HV.addTraceFile(H, a).added, false); assert.equal(H.people.length, 2);
});
t('connect: a thread needs two traces or more, named in the group\'s words, optional marks', () => {
  const { H } = sample();
  assert.equal(HV.addThread(H, [H.traces[0].id], 'לבד'), null);
  const th = HV.addThread(H, [H.traces[0].id, H.traces[2].id, H.traces[0].id], 'מקומות של עצירה', ['surprise', 'bogus']);
  assert.deepEqual(th.ids, [H.traces[0].id, H.traces[2].id]); assert.deepEqual(th.marks, ['surprise']); assert.equal(th.name, 'מקומות של עצירה');
});
t('differences kept: several readings of one thread live side by side, each with its author', () => {
  const { H } = sample();
  const th = HV.addThread(H, [H.traces[0].id, H.traces[2].id], 'חוט');
  const p1 = 'p:' + H.people[0].id, p2 = 'p:' + H.people[1].id;
  HV.addReading(H, th.id, 'זה על שייכות', p1); HV.addReading(H, th.id, 'זה על בדידות', p2); HV.addReading(H, th.id, 'אולי שניהם', 'facil');
  const rs = H.readings.filter(r => r.target === th.id);
  assert.equal(rs.length, 3); assert.deepEqual(rs.map(r => r.status), ['voice', 'voice', 'suggestion']);
  assert.deepEqual(rs.map(r => r.by), [p1, p2, 'facil']);
});
t('facilitator suggestions stay suggestions until the group accepts them', () => {
  const { H } = sample();
  const it = HV.addItem(H, 'create', 'insight', 'המקום מזמין עצירה', 'facil');
  assert.equal(it.status, 'suggestion');
  HV.accept(H, it.id); assert.equal(it.status, 'ours'); assert.equal(it.text, 'המקום מזמין עצירה');
  assert.equal(HV.addItem(H, 'notice', null, 'משהו', 'group').status, 'ours');
});
t('"קולות שונים": another version stands beside, nothing replaced', () => {
  const { H } = sample();
  const it = HV.addItem(H, 'create', 'insight', 'גרסה א', 'group');
  HV.addVoice(H, it.id, 'גרסה ב', 'p:' + H.people[1].id);
  assert.equal(it.text, 'גרסה א'); assert.equal(it.voices.length, 1); assert.equal(it.diff, true);
  const open = HV.recordSections(H).find(s => s.key === 'open');
  assert.ok(open && open.entries.some(e => e.kind === 'voices' && e.item.id === it.id));
});
t('formulations link to the traces and threads they came from (unknown ids dropped)', () => {
  const { H } = sample();
  const th = HV.addThread(H, [H.traces[0].id, H.traces[1].id], 'x');
  const it = HV.addItem(H, 'create', 'question', 'מי עוד?', 'group', [th.id, H.traces[3].id, 'nope']);
  assert.deepEqual(it.links, [th.id, H.traces[3].id]);
});
t('record: follows the six movements, empty parts left out', () => {
  const { H } = sample();
  assert.deepEqual(HV.recordSections(H).map(s => s.title), ['מה הבאנו']);
  HV.addItem(H, 'notice', 'insight', 'מקום מפגש נוצר כשיש סיבה לעצור', 'group');
  HV.addItem(H, 'create', 'action', 'ארוחת רחוב', 'group');
  HV.addItem(H, 'open', 'disagreement', 'האם זה שייך לכולם?', 'group');
  assert.deepEqual(HV.recordSections(H).map(s => s.title), ['מה הבאנו', 'מה נעשה גלוי עכשיו', 'מה מתחיל לצמוח', 'מה נשאר פתוח']);
  HV.addEcho(H, H.traces[2].id, 'touched', 'שמישהו פשוט יצא החוצה', 'p:' + H.people[0].id);
  HV.addThread(H, [H.traces[0].id, H.traces[2].id], 'הספסל');
  assert.deepEqual(HV.recordSections(H).map(s => s.key), ['brought', 'heard', 'found', 'visible', 'growing', 'open']);
});
t('the six harvest questions and the 18 prompts are the approved wording, word for word, keyed and never numbered', () => {
  assert.deepEqual(HV.HQ.map(m => m.name), ['מה הבאנו?', 'מה אנחנו שומעים?', 'אילו חיבורים מתגלים?', 'מה נעשה גלוי עכשיו?', 'מה מתחיל לצמוח?', 'מה נשאר פתוח?']);
  assert.ok(HV.HQ.every(m => m.qs.length === 3 && typeof m.k === 'string' && !('n' in m)));
  assert.equal(HV.HQ[0].qs[1], 'האם יש משהו שפגשתם בדרך ובחרתם שלא להביא לכאן?');
  assert.equal(HV.HQ[2].qs[2], 'האם יש עקבה שנשארת כרגע מחוץ לחיבורים שגילינו? מה כדאי לנו להמשיך לראות בה?');
  assert.equal(HV.HQ[5].qs[1], 'האם יש כאן אי־הסכמה שחשוב לנו לשמור ולא לפתור כרגע?');
  assert.ok(HV.HQ.every(m => m.qs.every(q => !q.includes('/'))), 'no slash gender forms');
  assert.equal(HV.MOVES, undefined, 'the old "six movements" are gone');
});
t('the compass holds all seven movements of the approach; Celebration keeps the 07.11 questions; Release has none invented', () => {
  assert.deepEqual(HV.SEVEN.map(m => m.name), ['ערך', 'שחרור', 'שוטטות', 'קשב', 'הבחנה', 'יצירה', 'חגיגה']);
  assert.deepEqual(HV.SEVEN[6].qs, ['על מה מודים?', 'מה היה מאתגר?', 'כיצד נוכל לשפר?', 'מהו הצעד הראשון הבא קדימה?']);
  assert.deepEqual(HV.SEVEN[1].qs, []);
});
t('movements are optional on contributions: none by default, several allowed, junk dropped; nothing else is classified', () => {
  const { H } = sample();
  const a = HV.addItem(H, 'notice', 'insight', 'בלי תנועה', 'group', []);
  const b = HV.addItem(H, 'notice', 'insight', 'כמה תנועות', 'group', [], ['attention', 'discern', 'attention', 'nope', 3]);
  assert.deepEqual(a.moves, []); assert.deepEqual(b.moves, ['attention', 'discern']);
  assert.equal(H.q, '', 'no harvest question is chosen at the start');
  const th = HV.addThread(H, [H.traces[0].id, H.traces[2].id], 'x');
  const r = HV.addRelation(H, H.traces[0].id, H.traces[3].id, 'tension', '', 'group');
  HV.addEcho(H, H.traces[2].id, 'touched', 'x', 'p:' + H.people[0].id);
  [th, r, H.echoes[0]].concat(H.traces).forEach(x => { assert.ok(!('moves' in x) && !('mv' in x), 'unclassified'); });
});
t('echoes: a participant writes their own; never the group, the facilitator, or the trace\'s author', () => {
  const { H } = sample();
  const dana = 'p:' + H.people[0].id, other = 'p:' + H.people[1].id, hers = H.traces[0], his = H.traces[2];
  assert.equal(HV.addEcho(H, hers.id, 'touched', 'מילה', dana), null, 'own trace');
  assert.equal(HV.addEcho(H, his.id, 'touched', 'מילה', 'group'), null, 'group');
  assert.equal(HV.addEcho(H, his.id, 'touched', 'מילה', 'facil'), null, 'facilitator');
  assert.equal(HV.addEcho(H, his.id, 'ranking', 'מילה', dana), null, 'unknown kind');
  assert.equal(HV.addEcho(H, his.id, 'touched', '   ', dana), null, 'empty');
  const e = HV.addEcho(H, his.id, 'surprised', 'א'.repeat(300), dana);
  assert.equal(e.by, dana); assert.equal(e.kind, 'surprised'); assert.equal(e.text.length, 140);
  assert.ok(HV.addEcho(H, hers.id, 'thought', 'אולי צריך סיבה', other));
  assert.equal(H.echoes.length, 2);
});
t('relations: five kinds, tension and contradiction kept; ends must exist and differ', () => {
  const { H } = sample();
  const th = HV.addThread(H, [H.traces[0].id, H.traces[1].id], 'הספסל');
  assert.deepEqual(Object.keys(HV.REL_KINDS), ['connection', 'pattern', 'tension', 'contradiction', 'surprise']);
  assert.ok(HV.addRelation(H, th.id, H.traces[3].id, 'contradiction', 'פה כולם מכירים / לא יודע שמות', 'p:' + H.people[1].id));
  assert.equal(HV.addRelation(H, H.traces[2].id, H.traces[2].id, 'tension'), null);
  assert.equal(HV.addRelation(H, H.traces[2].id, 'ghost', 'tension'), null);
  assert.equal(HV.addRelation(H, H.traces[2].id, H.traces[3].id, 'harmony'), null);
  HV.remove(H, th.id);
  assert.equal(H.relations.length, 0, 'a line to a removed island goes with it');
});
t('traces may stay unconnected: they are listed as they are, not forced into a pattern', () => {
  const { H } = sample();
  assert.equal(HV.alone(H).length, 4);
  HV.addThread(H, [H.traces[0].id, H.traces[1].id], 'x');
  HV.addRelation(H, H.traces[2].id, H.traces[0].id, 'surprise');
  assert.deepEqual(HV.alone(H).map(t => t.id), [H.traces[3].id]);
  const found = HV.recordSections(H).find(s => s.key === 'found');
  assert.ok(found.entries.some(e => e.kind === 'alone' && e.traces.length === 1));
});
t('islands: traces join and leave; an empty island is gone', () => {
  const { H } = sample();
  const th = HV.addThread(H, [H.traces[0].id, H.traces[1].id], 'x');
  assert.ok(HV.islandAdd(H, th.id, H.traces[2].id)); assert.equal(HV.islandAdd(H, th.id, H.traces[2].id), null);
  [0, 1, 2].forEach(i => HV.islandDrop(H, th.id, H.traces[i].id));
  assert.equal(H.threads.length, 0);
});
t('wall: every opened trace gets a place; moving clamps to the wall; places survive the file', () => {
  const { H } = sample();
  assert.ok(H.traces.every(t => typeof t.x === 'number' && typeof t.y === 'number'));
  assert.equal(new Set(H.traces.map(t => t.x + ':' + t.y)).size, 4);
  HV.setPos(H, H.traces[0].id, 99999, -5);
  assert.deepEqual([H.traces[0].x, H.traces[0].y], [HV.WALL.w, 0]);
  HV.setPos(H, H.traces[1].id, 700, 400);
  const R = HV.parseHarvestFile(JSON.stringify(HV.harvestFile(H)));
  assert.deepEqual([R.traces[1].x, R.traces[1].y], [700, 400]);
});
t('harvest file: echoes, relations, the open question and optional movements survive; hostile ones are dropped', () => {
  const { H } = sample();
  const dana = 'p:' + H.people[0].id;
  HV.addEcho(H, H.traces[2].id, 'connected', 'סבתא שלי', dana);
  HV.addRelation(H, H.traces[0].id, H.traces[3].id, 'tension', 'קרוב ורחוק', 'group');
  HV.addItem(H, 'notice', 'tension', 'אפשר להיות מוכרים ובכל זאת זרים', dana, [H.traces[3].id], ['discern', 'celebrate']);
  H.q = 'found';
  const o = HV.harvestFile(H);
  o.echoes.push({ id: 'e1', tid: H.traces[0].id, kind: 'touched', text: 'self', by: dana });       // own trace
  o.echoes.push({ id: 'e2', tid: H.traces[2].id, kind: 'touched', text: 'facil', by: 'facil' });
  o.relations.push({ id: 'l1', a: H.traces[0].id, b: 'ghost', kind: 'tension' });
  const R = HV.parseHarvestFile(JSON.stringify(o));
  assert.deepEqual(R.echoes, H.echoes); assert.deepEqual(R.relations, H.relations);
  assert.equal(R.q, 'found'); assert.deepEqual(R.items[0].moves, ['discern', 'celebrate']); assert.equal(R.items[0].type, 'tension');
});
t('removing a participant removes only their traces, and links to them', () => {
  const { H } = sample();
  const th = HV.addThread(H, [H.traces[0].id, H.traces[2].id], 'x');
  HV.removePerson(H, H.people[1].id);
  assert.equal(H.people.length, 1); assert.equal(H.traces.length, 2); assert.deepEqual(th.ids, [H.traces[0].id]);
});
t('harvest file: reopen and continue, everything preserved', () => {
  const { H } = sample();
  const th = HV.addThread(H, [H.traces[0].id, H.traces[2].id], 'חוט', ['tension']);
  HV.addReading(H, th.id, 'קריאה א', 'p:' + H.people[0].id); HV.addReading(H, th.id, 'קריאה ב', 'p:' + H.people[1].id);
  const it = HV.addItem(H, 'create', 'insight', 'תובנה', 'facil', [th.id]); HV.addVoice(H, it.id, 'אחרת', 'group');
  HV.addItem(H, 'open', 'question', 'שאלה פתוחה', 'group'); H.mode = 'full';
  const R = HV.parseHarvestFile(JSON.stringify(HV.harvestFile(H)));
  assert.equal(R.mode, 'full'); assert.equal(R.invite.q, inv.q);
  assert.deepEqual(R.people.map(p => [p.id, p.color, p.name]), H.people.map(p => [p.id, p.color, p.name]));
  assert.deepEqual(R.traces.map(x => x.pid), H.traces.map(x => x.pid));
  assert.deepEqual(R.threads, H.threads); assert.deepEqual(R.readings, H.readings);
  assert.deepEqual(R.items, H.items);
  // and it continues: new work can be added after reopening
  assert.ok(HV.addItem(R, 'notice', null, 'במפגש השני', 'group'));
});
t('harvest file: hostile content is reduced to safe data', () => {
  const bad = { kind: 'shotetut-harvest', v: 1, invite: { q: 'q' }, people: [{ id: 'p1', name: 'x', color: 'red;background:url(//evil)' }, { id: '../../', name: 'y' }],
    traces: [{ id: 't1', pid: 'p1', k: 'מילה', w: 'ok' }, { id: 't2', pid: 'ghost', k: 'מילה', w: 'orphan' }, { id: 't3', pid: 'p1', k: 'צילום', img: 'data:image/svg+xml;base64,PHN2Zz4=' }],
    threads: [{ id: 'c1', ids: ['t1', 't2'], name: 'n' }], items: [{ id: 'n1', area: 'script', text: 'x' }, { id: 'n2', area: 'open', type: 'question', text: 'ש', by: 'p:ghost', status: 'hacked' }],
    readings: [{ id: 'r1', target: 'zzz', text: 'x' }] };
  const R = HV.parseHarvestFile(JSON.stringify(bad));
  assert.equal(R.people.length, 1); assert.match(R.people[0].color, /^#[0-9A-Fa-f]{6}$/);
  assert.deepEqual(R.traces.map(x => x.id), ['t1']);       // orphan and SVG-only traces dropped
  assert.equal(R.threads.length, 0);                        // a thread left with one trace is not a thread
  assert.deepEqual(R.items.map(i => [i.id, i.by, i.status]), [['n2', 'group', 'ours']]);
  assert.equal(R.readings.length, 0);
});
t('an older harvest file (numbered movement on items) opens with no movement assigned', () => {
  const { H } = sample();
  HV.addItem(H, 'notice', 'insight', 'ישן', 'group', []);
  const o = HV.harvestFile(H); o.mv = 4; o.items[0].mv = 4; delete o.items[0].moves; delete o.q;
  const R = HV.parseHarvestFile(JSON.stringify(o));
  assert.deepEqual(R.items[0].moves, []); assert.equal(R.q, ''); assert.ok(!('mv' in R) && !('mv' in R.items[0]));
});
console.log(n + ' tests pass');
