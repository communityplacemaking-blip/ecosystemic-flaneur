/* The shared harvest (06.12, creator's brief): the core that both the participant's collection space (/journey/collect/#invite=…)
   and the facilitator's harvest space (/journey/harvest/) use.
   Everything here runs in the browser. Nothing is sent anywhere: the invitation travels in the link's fragment (after #),
   which browsers never send to a server; traces travel as a file that the participant sends by hand; local saving is
   opt-in and lives only in this browser's IndexedDB. Imported files are treated as untrusted data: they are parsed as
   JSON, reduced to known fields, checked, and later shown only as text (never as HTML). */
(function (root) {
  'use strict';
  var V = 1;
  var TERM = 'שאלת הקריאה';
  var PRINCIPLE = 'ידע משותף אינו בהכרח הסכמה משותפת.';
  var PRIVACY = 'שום דבר לא נשלח מהמכשיר שלך. אם תבחרו, הליקוט יישמר רק במכשיר הזה, ותוכלו למחוק אותו בכל רגע.';
  /* trace types. The three new ones are optional prompts, never categories one must use. */
  var NEW_KINDS = ['סיפור או מפגש', 'משהו ששמעתי', 'שאלה חדשה'];
  var KINDS = ['צילום', 'קול', 'מילה', 'סיפור', 'תצפית', 'אה אה!', 'וואלה!', 'פרשנות שלי', 'מילה ששמעתי'].concat(NEW_KINDS);
  /* participant colours: readable on the navy night and on paper */
  var COLORS = ['#E3A857', '#3FB7A8', '#E07A5F', '#8FA9E0', '#B98AD6', '#9CC46A', '#E07A9B', '#D9C48F', '#5FA8D3', '#F2B880', '#7FD1B9', '#C9A0DC'];
  var MARKS = { tension: 'מתח', surprise: 'הפתעה', pattern: 'חוזר על עצמו' };
  var CREATE_TYPES = { insight: 'תובנה', question: 'שאלה חדשה', possibility: 'אפשרות', action: 'משהו שנרצה לעשות' };
  var OPEN_TYPES = { question: 'שאלה פתוחה', disagreement: 'מחלוקת', readings: 'פרשנויות שונות' };
  /* 07.12 (creator, Harvest 2.0) */
  var ECHO_KINDS = { touched: 'מה נגע בי?', surprised: 'מה הפתיע אותי?', connected: 'למה התחברתי?', thought: 'איזו מחשבה התעוררה בי?' };
  var REL_KINDS = { connection: 'חיבור', pattern: 'דפוס חוזר', tension: 'מתח', contradiction: 'סתירה', surprise: 'הפתעה' };
  var NOTICE_TYPES = { insight: 'תגלית', tension: 'מתח שהתגלה' };
  /* "שאלות הקציר": six open prompts for the group, in any order, never stages and never numbered. They are the creator's
     harvest sequence and his exact wording (approved 07.12), optional and shown only when the facilitator opens them. */
  var HQ = [
    { k: 'brought', name: 'מה הבאנו?', qs: ['מה בעקבה שהבאתם עדיין מעסיק אתכם עכשיו, אחרי ההליכה?', 'האם יש משהו שפגשתם בדרך ובחרתם שלא להביא לכאן?', 'על איזו עקבה של מישהו אחר הייתם רוצים לשמוע עוד?'] },
    { k: 'heard', name: 'מה אנחנו שומעים?', qs: ['מה שמעתם בעקבה של מישהו אחר שלא ראיתם בעצמכם?', 'האם ההקשבה לאחרים שינתה משהו באופן שבו אתם רואים את העקבה שהבאתם?', 'מה נשמע כאן בשקט, או כמעט לא נאמר?'] },
    { k: 'found', name: 'אילו חיבורים מתגלים?', qs: ['מה חוזר אצל כמה מכם, בלי שתיאמתם?', 'אילו עקבות נראות רחוקות, אבל אולי מדברות זו עם זו?', 'האם יש עקבה שנשארת כרגע מחוץ לחיבורים שגילינו? מה כדאי לנו להמשיך לראות בה?'] },
    { k: 'visible', name: 'מה נעשה גלוי עכשיו?', qs: ['האם התגלה כאן משהו שלא יכולתם לראות לבד?', 'האם יש כאן דברים שסותרים זה את זה, או שקשה להחזיק אותם יחד?', 'האם משהו השתנה במבט שלכם על העקבה שהבאתם?'] },
    { k: 'growing', name: 'מה מתחיל לצמוח?', qs: ['מה מבקש להמשיך מכאן, אפילו בצעד קטן?', 'איך נוכל להמשיך ולחקור את מה שגילינו במרחב עצמו?', 'מה מישהו כאן היה רוצה לנסות, גם אם לא כולם מסכימים?'] },
    { k: 'open', name: 'מה נשאר פתוח?', qs: ['איזו שאלה יוצאת מכאן גדולה יותר ממה שנכנסה?', 'האם יש כאן אי־הסכמה שחשוב לנו לשמור ולא לפתור כרגע?', 'איזה קול נוסף עשוי להרחיב את מה שאנחנו מבינים כאן?'] }
  ];
  /* the seven movements of the approach: a compass for the facilitator, not navigation and not a sequence (ruling 07.12).
     Names and lines are the site's approved wording (/method/ #moves). Prompts only where the creator gave the wording:
     Celebration = the four questions he set on 07.11. Release has no prompts, by his decision (07.12). */
  var SEVEN = [
    { k: 'value', name: 'ערך', line: 'מעניק כיוון. מה חשוב לי, או לנו? מה נותן כיוון לשוטטות, בלי לקבוע מראש את התוצאה?', qs: [] },
    { k: 'release', name: 'שחרור', line: 'משהה את הצורך לשלוט ולמצוא תשובה מיד. היכולת לרפות שליטה, ציפיות והצורך לדעת מראש, ולפנות מקום לאי־ודאות ולגילוי.', qs: [] },
    { k: 'wander', name: 'שוטטות', line: 'פותחת מפגש עם העולם. נכנסים למפגש פתוח, נעים, חוקרים, ומאפשרים למפגש להתפתח.', qs: [] },
    { k: 'attention', name: 'קשב', line: 'מאפשר לשים לב: לעצמי, לאחר, למרחב, ולמה שביניהם.', qs: [] },
    { k: 'discern', name: 'הבחנה', line: 'מבחינה בקשרים ובאפשרויות: יחסים, דפוסים ומתחים שכבר קיימים, ואפשרויות שמתחילות להתהוות.', qs: [] },
    { k: 'create', name: 'יצירה', line: 'נותנת ביטוי למה שהתגלה, ומאפשרת למשהו חדש לצמוח מתוך המפגש.', qs: [] },
    { k: 'celebrate', name: 'חגיגה', line: 'תנועה שנשענת על הכרת תודה: הכרה במה שעלה, במה שהתאפשר ובאנשים שתרמו.', qs: ['על מה מודים?', 'מה היה מאתגר?', 'כיצד נוכל לשפר?', 'מהו הצעד הראשון הבא קדימה?'] }
  ];
  var SEVEN_K = {}; SEVEN.forEach(function (m) { SEVEN_K[m.k] = m; });
  var HQ_K = {}; HQ.forEach(function (q) { HQ_K[q.k] = q; });
  var WALL = { w: 2400, h: 1500 };
  var LIM = { relations: 300, echo: 140, echoes: 2000, text: 2000, short: 300, name: 60, traces: 400, people: 80, threads: 400, items: 600, readings: 1200, file: 120 * 1024 * 1024, img: 6 * 1024 * 1024, au: 8 * 1024 * 1024 };

  /* ---------------------------------------------------------------- small helpers */
  function uid(p) {
    var s = '';
    try { var a = new Uint8Array(8); (root.crypto || {}).getRandomValues(a); for (var i = 0; i < a.length; i++) s += (a[i] % 36).toString(36); }
    catch (e) { s = Math.random().toString(36).slice(2, 10); }
    if (s.length < 8) s = (s + Math.random().toString(36).slice(2)).slice(0, 8);
    return (p || 'x') + s;
  }
  function str(v, max) {
    if (typeof v !== 'string') return '';
    // control characters out (keep new lines and tabs), then cut
    return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max || LIM.text);
  }
  function okId(v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{1,48}$/.test(v); }
  function okColor(v) { return typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v); }
  function okTime(v) { return typeof v === 'string' && /^\d{1,2}:\d{2}$/.test(v) ? v : ''; }
  /* only raster images as base64 data. SVG is refused: it could carry script. */
  function safeImage(v) {
    if (typeof v !== 'string' || v.length > LIM.img) return '';
    return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '';
  }
  function safeAudio(v) {
    if (typeof v !== 'string' || v.length > LIM.au) return '';
    return /^data:audio\/(?:webm|ogg|mp4|mpeg|wav|aac|x-m4a)(?:;codecs=[A-Za-z0-9.,"'= -]{1,40})?;base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '';
  }
  function now() { return new Date().toISOString(); }

  /* ---------------------------------------------------------------- the invitation, in the link's fragment */
  function b64urlFromBytes(bytes) {
    var bin = ''; for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return (root.btoa ? root.btoa(bin) : Buffer.from(bin, 'binary').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function bytesFromB64url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = root.atob ? root.atob(s) : Buffer.from(s, 'base64').toString('binary');
    var out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function utf8(s) { return new TextEncoder().encode(s); }
  function unutf8(b) { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
  function cleanInvite(o) {
    o = o && typeof o === 'object' ? o : {};
    return { id: okId(o.id) ? o.id : uid('i'), q: str(o.q, 600).trim(), val: str(o.val, 600).trim(), int: str(o.int, 900).trim() };
  }
  function encodeInvite(inv) {
    var c = cleanInvite(inv);
    return b64urlFromBytes(utf8(JSON.stringify({ v: V, id: c.id, q: c.q, val: c.val, int: c.int })));
  }
  function decodeInvite(s) {
    if (typeof s !== 'string' || s.length > 12000 || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
    try {
      var o = JSON.parse(unutf8(bytesFromB64url(s)));
      if (!o || typeof o !== 'object' || o.v !== V) return null;
      var c = cleanInvite(o);
      return c.q || c.val || c.int ? c : null;
    } catch (e) { return null; }
  }
  /* "#invite=…" (the participant) or "#harvest=…" (the facilitator's own harvest link). */
  function inviteFromHash(hash) {
    var m = /^#(invite|harvest)=([A-Za-z0-9_-]+)$/.exec(hash || '');
    if (!m) return null;
    var inv = decodeInvite(m[2]);
    return inv ? { role: m[1], invite: inv } : null;
  }

  /* ---------------------------------------------------------------- the participant's trace file */
  function cleanTrace(t, stopNames) {
    if (!t || typeof t !== 'object') return null;
    var k = str(t.k, 40).trim();
    if (KINDS.indexOf(k) < 0) k = k ? k.slice(0, 40) : 'עקבה';
    var r = { id: okId(t.id) ? t.id : uid('t'), k: k, w: str(t.w, LIM.text).trim(), t: okTime(t.t), stop: str(t.stop, LIM.short).trim(),
      img: safeImage(t.img), au: safeAudio(t.au) };
    if (!r.w && !r.img && !r.au && ['אה אה!', 'וואלה!'].indexOf(k) < 0) return null;
    return r;
  }
  function makeTraceFile(o) {
    var traces = (o.traces || []).map(function (t) { return cleanTrace(t); }).filter(Boolean);
    return { kind: 'shotetut-traces', v: V, id: uid('f'), created: now(), invite: cleanInvite(o.invite), name: str(o.name, LIM.name).trim(), traces: traces };
  }
  function parseJson(text) {
    if (typeof text !== 'string') throw new Error('הקובץ ריק.');
    if (text.length > LIM.file) throw new Error('הקובץ גדול מדי.');
    try { return JSON.parse(text); } catch (e) { throw new Error('זה לא קובץ עקבות או קציר שהאתר מכיר.'); }
  }
  function parseTraceFile(text) {
    var o = typeof text === 'string' ? parseJson(text) : text;
    if (!o || o.kind !== 'shotetut-traces') throw new Error('זה לא קובץ עקבות של המשוטט.');
    if (o.v !== V) throw new Error('גרסת הקובץ לא מוכרת.');
    if (!Array.isArray(o.traces)) throw new Error('אין בקובץ עקבות.');
    var traces = o.traces.slice(0, LIM.traces).map(function (t) { return cleanTrace(t); }).filter(Boolean);
    return { kind: 'shotetut-traces', v: V, id: okId(o.id) ? o.id : uid('f'), invite: cleanInvite(o.invite), name: str(o.name, LIM.name).trim(), traces: traces };
  }

  /* ---------------------------------------------------------------- the harvest */
  function newHarvest(invite) {
    return { kind: 'shotetut-harvest', v: V, id: uid('h'), created: now(), updated: now(), invite: cleanInvite(invite || {}), mode: 'short',
      people: [], traces: [], threads: [], items: [], readings: [], echoes: [], relations: [], q: '' };
  }
  function personLabel(p) { return p.name || ('משוטט/ת ' + p.n); }
  function nextColor(H) {
    var used = H.people.map(function (p) { return p.color; });
    for (var i = 0; i < COLORS.length; i++) if (used.indexOf(COLORS[i]) < 0) return COLORS[i];
    return COLORS[H.people.length % COLORS.length];
  }
  /* add one participant's file. Every trace keeps its author; ids are made unique inside this harvest. */
  function addTraceFile(H, F) {
    if (H.people.some(function (p) { return p.fileId === F.id; })) return { added: false, reason: 'הקובץ הזה כבר נפתח.' };
    if (H.people.length >= LIM.people) return { added: false, reason: 'יש כבר יותר מדי משתתפים בקציר.' };
    var n = H.people.reduce(function (m, p) { return Math.max(m, p.n); }, 0) + 1;
    var p = { id: uid('p'), n: n, name: F.name, color: nextColor(H), fileId: F.id };
    H.people.push(p);
    if (!H.invite.q && F.invite && F.invite.q) H.invite = cleanInvite(F.invite);
    var have = {}; H.traces.forEach(function (t) { have[t.id] = 1; });
    F.traces.slice(0, LIM.traces).forEach(function (t) {
      var c = cleanTrace(t); if (!c) return;
      if (have[c.id]) c.id = uid('t'); have[c.id] = 1;
      c.pid = p.id; H.traces.push(c);
    });
    place(H);
    touch(H);
    return { added: true, person: p, differentInvite: !!(F.invite && H.invite.id && F.invite.id !== H.invite.id && F.invite.q && F.invite.q !== H.invite.q) };
  }
  /* where a newly opened trace first sits on the wall: the next free cell, in the order the files were opened.
     This is only a starting place, not a grouping: the group moves the traces wherever it wants. */
  function place(H) {
    var cw = 230, ch = 210, taken = {};
    /* a block about as wide as it is tall (not one long row), starting from the right */
    var cols = Math.max(3, Math.min(Math.floor((WALL.w - 120) / cw), Math.ceil(Math.sqrt(H.traces.length * 1.8))));
    H.traces.forEach(function (t) { if (isNum(t.x) && isNum(t.y)) taken[Math.round((WALL.w - 60 - cw / 2 - t.x) / cw) + ':' + Math.round((t.y - 60 - ch / 2) / ch)] = 1; });
    var i = 0;
    H.traces.forEach(function (t) {
      if (isNum(t.x) && isNum(t.y)) return;
      for (;; i++) { var c = i % cols, r = Math.floor(i / cols), k = c + ':' + r; if (!taken[k]) { taken[k] = 1; break; } }
      t.x = WALL.w - 60 - cw / 2 - c * cw; t.y = Math.min(WALL.h - 100, 60 + ch / 2 + r * ch); i++;
    });
  }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function clampPos(x, y) { return { x: Math.max(0, Math.min(WALL.w, Math.round(x))), y: Math.max(0, Math.min(WALL.h, Math.round(y))) }; }
  function setPos(H, id, x, y) {
    var t = H.traces.filter(function (t) { return t.id === id; })[0];
    if (!t || !isNum(x) || !isNum(y)) return null;
    var c = clampPos(x, y); t.x = c.x; t.y = c.y; touch(H); return t;
  }
  function removePerson(H, pid) {
    var gone = {}; H.traces.forEach(function (t) { if (t.pid === pid) gone[t.id] = 1; });
    H.people = H.people.filter(function (p) { return p.id !== pid; });
    H.traces = H.traces.filter(function (t) { return !gone[t.id]; });
    H.threads.forEach(function (th) { th.ids = th.ids.filter(function (id) { return !gone[id]; }); });
    H.readings = H.readings.filter(function (r) { return !gone[r.target]; });
    H.echoes = H.echoes.filter(function (e) { return !gone[e.tid] && e.by !== 'p:' + pid; });
    H.threads = H.threads.filter(function (th) { return th.ids.length > 0; });
    var live = {}; H.traces.forEach(function (t) { live[t.id] = 1; }); H.threads.forEach(function (t) { live[t.id] = 1; });
    H.relations = H.relations.filter(function (r) { return live[r.a] && live[r.b]; });
    H.items.forEach(function (it) { it.links = it.links.filter(function (id) { return !gone[id]; }); });
    touch(H);
  }
  function touch(H) { H.updated = now(); }
  /* who speaks: a participant ('p:<id>'), the group ('group') or the facilitator ('facil').
     What the facilitator proposes stays a suggestion until the group accepts it. */
  function statusFor(by) { return by === 'facil' ? 'suggestion' : by === 'group' ? 'ours' : 'voice'; }
  function okBy(H, by) {
    if (by === 'group' || by === 'facil') return by;
    if (typeof by === 'string' && by.slice(0, 2) === 'p:' && H.people.some(function (p) { return p.id === by.slice(2); })) return by;
    return 'group';
  }
  function addThread(H, ids, name, marks, by) {
    var known = {}; H.traces.forEach(function (t) { known[t.id] = 1; });
    ids = (ids || []).filter(function (id, i, a) { return known[id] && a.indexOf(id) === i; });
    if (ids.length < 2) return null;
    var th = { id: uid('c'), ids: ids, name: str(name, LIM.short).trim(), marks: (marks || []).filter(function (m) { return MARKS[m]; }), by: okBy(H, by) };
    H.threads.push(th); touch(H); return th;
  }
  function addReading(H, target, text, by) {
    text = str(text, LIM.text).trim(); if (!text) return null;
    if (!findTarget(H, target)) return null;
    by = okBy(H, by);
    var r = { id: uid('r'), target: target, text: text, by: by, status: statusFor(by) };
    H.readings.push(r); touch(H); return r;
  }
  /* 07.12 (creator): "מה אנחנו שומעים". An echo is what touched a listener, in a word or two. Not an interpretation. */
  /* 07.12 (creator's review): the person who responds names themself and writes the echo. Only a participant can echo,
     never "the group" or the facilitator, and never on the trace they brought. Echoing is voluntary. */
  function canEcho(H, tid, by) {
    var t = H.traces.filter(function (x) { return x.id === tid; })[0];
    if (!t || typeof by !== 'string' || by.slice(0, 2) !== 'p:') return false;
    var pid = by.slice(2);
    return pid !== t.pid && H.people.some(function (p) { return p.id === pid; });
  }
  function addEcho(H, tid, kind, text, by) {
    text = str(text, LIM.echo).trim();
    if (!text || !ECHO_KINDS[kind] || !canEcho(H, tid, by) || H.echoes.length >= LIM.echoes) return null;
    var e = { id: uid('e'), tid: tid, kind: kind, text: text, by: by };
    H.echoes.push(e); touch(H); return e;
  }
  /* a line between two traces or islands. Not every relation is harmony: tension and contradiction are kept as they are. */
  function addRelation(H, a, b, kind, text, by) {
    var known = {}; H.traces.forEach(function (t) { known[t.id] = 1; }); H.threads.forEach(function (t) { known[t.id] = 1; });
    if (!known[a] || !known[b] || a === b || !REL_KINDS[kind] || H.relations.length >= LIM.relations) return null;
    var r = { id: uid('l'), a: a, b: b, kind: kind, text: str(text, LIM.short).trim(), by: okBy(H, by) };
    H.relations.push(r); touch(H); return r;
  }
  /* islands (the record calls them threads): a trace may join or leave an island. An island with no trace left is gone. */
  function islandAdd(H, iid, tid) {
    var th = H.threads.filter(function (x) { return x.id === iid; })[0];
    if (!th || !H.traces.some(function (t) { return t.id === tid; }) || th.ids.indexOf(tid) > -1) return null;
    th.ids.push(tid); touch(H); return th;
  }
  function islandDrop(H, iid, tid) {
    var th = H.threads.filter(function (x) { return x.id === iid; })[0];
    if (!th) return null;
    th.ids = th.ids.filter(function (x) { return x !== tid; });
    if (!th.ids.length) remove(H, iid); else touch(H);
    return th;
  }
  /* traces that no island holds and no line touches. They stay on the wall and on the map, full size, with no mark on them. */
  function alone(H) {
    var held = {};
    H.threads.forEach(function (th) { th.ids.forEach(function (id) { held[id] = 1; }); });
    H.relations.forEach(function (r) { held[r.a] = 1; held[r.b] = 1; });
    return H.traces.filter(function (t) { return !held[t.id]; });
  }
  function findTarget(H, id) {
    return H.traces.filter(function (t) { return t.id === id; })[0] || H.threads.filter(function (t) { return t.id === id; })[0]
      || H.items.filter(function (t) { return t.id === id; })[0] || null;
  }
  var AREAS = ['notice', 'create', 'open', 'take'];
  function itemType(area, type) {
    if (area === 'create') return CREATE_TYPES[type] ? type : 'insight';
    if (area === 'open') return OPEN_TYPES[type] ? type : 'question';
    if (area === 'notice') return NOTICE_TYPES[type] ? type : 'insight';
    return area;
  }
  /* a contribution may touch none, one or several movements. Nothing is assigned by default. */
  function okMoves(a) { return (Array.isArray(a) ? a : []).filter(function (k, i, x) { return typeof k === 'string' && SEVEN_K[k] && x.indexOf(k) === i; }); }
  function addItem(H, area, type, text, by, links, moves) {
    text = str(text, LIM.text).trim(); if (!text || AREAS.indexOf(area) < 0) return null;
    type = itemType(area, type);
    by = okBy(H, by);
    var it = { id: uid('n'), area: area, type: type, text: text, by: by, status: statusFor(by), links: cleanLinks(H, links), voices: [], diff: false, moves: okMoves(moves) };
    H.items.push(it); touch(H); return it;
  }
  function cleanLinks(H, links) {
    var known = {}; H.traces.forEach(function (t) { known[t.id] = 1; }); H.threads.forEach(function (t) { known[t.id] = 1; });
    return (links || []).filter(function (id, i, a) { return known[id] && a.indexOf(id) === i; });
  }
  /* "קולות שונים": another version stands beside the first one. Nothing is replaced and nothing wins. */
  function addVoice(H, itemId, text, by) {
    var it = H.items.filter(function (x) { return x.id === itemId; })[0]; text = str(text, LIM.text).trim();
    if (!it || !text) return null;
    var v = { id: uid('v'), text: text, by: okBy(H, by) };
    it.voices.push(v); it.diff = true; touch(H); return v;
  }
  function markDiff(H, itemId, on) { var it = H.items.filter(function (x) { return x.id === itemId; })[0]; if (it) { it.diff = !!on; touch(H); } return it; }
  /* the group accepts a facilitator's suggestion: it becomes "ours". The text stays as it was proposed. */
  function accept(H, id) {
    var x = H.items.filter(function (i) { return i.id === id; })[0] || H.readings.filter(function (r) { return r.id === id; })[0];
    if (x && x.status === 'suggestion') { x.status = 'ours'; touch(H); }
    return x;
  }
  /* removing is for correcting a mistake, never for settling a disagreement (the screen says so beside the button) */
  function remove(H, id) {
    var before = H.items.length + H.readings.length + H.threads.length + H.echoes.length + H.relations.length;
    H.echoes = H.echoes.filter(function (x) { return x.id !== id; });
    H.relations = H.relations.filter(function (x) { return x.id !== id && x.a !== id && x.b !== id; });
    H.items = H.items.filter(function (x) { return x.id !== id; });
    H.readings = H.readings.filter(function (x) { return x.id !== id && x.target !== id; });
    H.threads = H.threads.filter(function (x) { return x.id !== id; });
    H.items.forEach(function (it) { it.links = it.links.filter(function (l) { return l !== id; }); it.voices = it.voices.filter(function (v) { return v.id !== id; }); });
    touch(H);
    return H.items.length + H.readings.length + H.threads.length + H.echoes.length + H.relations.length < before;
  }

  /* the shared record follows the six harvest questions. Empty parts are left out. Nothing here ranks or sums up. */
  var SECTIONS = [['brought', 'מה הבאנו'], ['heard', 'מה אנחנו שומעים'], ['found', 'אילו חיבורים מתגלים'], ['visible', 'מה נעשה גלוי עכשיו'], ['growing', 'מה מתחיל לצמוח'], ['open', 'מה נשאר פתוח']];
  function recordSections(H) {
    var S = { brought: [], heard: [], found: [], visible: [], growing: [], open: [] };
    H.people.forEach(function (p) {
      var ts = H.traces.filter(function (t) { return t.pid === p.id; });
      if (ts.length) S.brought.push({ kind: 'person', person: p, traces: ts });
    });
    H.traces.forEach(function (t) {
      var es = H.echoes.filter(function (e) { return e.tid === t.id; });
      if (es.length) S.heard.push({ kind: 'echoes', trace: t, echoes: es });
    });
    H.threads.forEach(function (th) { S.found.push({ kind: 'thread', thread: th, readings: H.readings.filter(function (r) { return r.target === th.id; }) }); });
    H.relations.forEach(function (r) { S.found.push({ kind: 'relation', relation: r }); });
    var al = alone(H);
    if (al.length && (H.threads.length || H.relations.length)) S.found.push({ kind: 'alone', traces: al });
    H.items.forEach(function (it) {
      var key = it.area === 'notice' || it.area === 'take' ? 'visible' : it.area === 'open' ? 'open' : 'growing';
      S[key].push({ kind: 'item', item: it });
      if (it.diff && key !== 'open') S.open.push({ kind: 'voices', item: it });
    });
    return SECTIONS.map(function (s) { return { key: s[0], title: s[1], entries: S[s[0]] }; }).filter(function (s) { return s.entries.length; });
  }

  /* ---------------------------------------------------------------- the harvest file (reopen and continue) */
  function harvestFile(H) { var c = JSON.parse(JSON.stringify(H)); c.kind = 'shotetut-harvest'; c.v = V; c.saved = now(); return c; }
  function parseHarvestFile(text) {
    var o = typeof text === 'string' ? parseJson(text) : text;
    if (!o || o.kind !== 'shotetut-harvest') throw new Error('זה לא קובץ קציר של המשוטט.');
    if (o.v !== V) throw new Error('גרסת הקובץ לא מוכרת.');
    var H = newHarvest(o.invite);
    H.id = okId(o.id) ? o.id : H.id; H.created = str(o.created, 40) || H.created; H.mode = o.mode === 'full' ? 'full' : 'short';
    var pids = {};
    (Array.isArray(o.people) ? o.people : []).slice(0, LIM.people).forEach(function (p, i) {
      if (!p || !okId(p.id) || pids[p.id]) return;
      pids[p.id] = 1;
      H.people.push({ id: p.id, n: Number.isInteger(p.n) && p.n > 0 && p.n < 1000 ? p.n : i + 1, name: str(p.name, LIM.name).trim(),
        color: okColor(p.color) ? p.color : COLORS[i % COLORS.length], fileId: okId(p.fileId) ? p.fileId : uid('f') });
    });
    var tids = {};
    (Array.isArray(o.traces) ? o.traces : []).slice(0, LIM.traces * 4).forEach(function (t) {
      if (!t || !pids[t.pid]) return;
      var c = cleanTrace(t); if (!c || tids[c.id]) return;
      c.pid = t.pid; tids[c.id] = 1;
      if (isNum(t.x) && isNum(t.y)) { var cp = clampPos(t.x, t.y); c.x = cp.x; c.y = cp.y; }
      H.traces.push(c);
    });
    var by = function (b) { return b === 'group' || b === 'facil' ? b : (typeof b === 'string' && b.slice(0, 2) === 'p:' && pids[b.slice(2)]) ? b : 'group'; };
    var st = function (s, b) { return s === 'ours' || s === 'suggestion' || s === 'voice' ? s : statusFor(b); };
    var cids = {};
    (Array.isArray(o.threads) ? o.threads : []).slice(0, LIM.threads).forEach(function (th) {
      if (!th || !okId(th.id) || cids[th.id]) return;
      var ids = (Array.isArray(th.ids) ? th.ids : []).filter(function (id, i, a) { return tids[id] && a.indexOf(id) === i; });
      if (ids.length < 2) return;
      cids[th.id] = 1;
      H.threads.push({ id: th.id, ids: ids, name: str(th.name, LIM.short).trim(), marks: (Array.isArray(th.marks) ? th.marks : []).filter(function (m) { return MARKS[m]; }), by: by(th.by) });
    });
    var known = function (id) { return tids[id] || cids[id]; };
    var iids = {};
    (Array.isArray(o.items) ? o.items : []).slice(0, LIM.items).forEach(function (it) {
      if (!it || !okId(it.id) || iids[it.id] || AREAS.indexOf(it.area) < 0) return;
      var text = str(it.text, LIM.text).trim(); if (!text) return;
      var type = itemType(it.area, it.type);
      var b = by(it.by);
      iids[it.id] = 1;
      H.items.push({ id: it.id, area: it.area, type: type, text: text, by: b, status: st(it.status, b),
        links: (Array.isArray(it.links) ? it.links : []).filter(function (id, i, a) { return known(id) && a.indexOf(id) === i; }),
        voices: (Array.isArray(it.voices) ? it.voices : []).slice(0, 50).map(function (v) {
          return v && str(v.text, LIM.text).trim() ? { id: okId(v.id) ? v.id : uid('v'), text: str(v.text, LIM.text).trim(), by: by(v.by) } : null; }).filter(Boolean),
        diff: !!it.diff, moves: okMoves(it.moves) });
    });
    (Array.isArray(o.readings) ? o.readings : []).slice(0, LIM.readings).forEach(function (r) {
      if (!r || !okId(r.id) || !(known(r.target) || iids[r.target])) return;
      var text = str(r.text, LIM.text).trim(); if (!text) return;
      var b = by(r.by);
      H.readings.push({ id: r.id, target: r.target, text: text, by: b, status: st(r.status, b) });
    });
    var eids = {};
    (Array.isArray(o.echoes) ? o.echoes : []).slice(0, LIM.echoes).forEach(function (e) {
      if (!e || !okId(e.id) || eids[e.id] || !tids[e.tid] || !ECHO_KINDS[e.kind] || !canEcho(H, e.tid, e.by)) return;
      var text = str(e.text, LIM.echo).trim(); if (!text) return;
      eids[e.id] = 1; H.echoes.push({ id: e.id, tid: e.tid, kind: e.kind, text: text, by: e.by });
    });
    var lids = {};
    (Array.isArray(o.relations) ? o.relations : []).slice(0, LIM.relations).forEach(function (r) {
      if (!r || !okId(r.id) || lids[r.id] || !known(r.a) || !known(r.b) || r.a === r.b || !REL_KINDS[r.kind]) return;
      lids[r.id] = 1; H.relations.push({ id: r.id, a: r.a, b: r.b, kind: r.kind, text: str(r.text, LIM.short).trim(), by: by(r.by) });
    });
    H.q = typeof o.q === 'string' && HQ_K[o.q] ? o.q : '';
    place(H);
    H.updated = str(o.updated, 40) || H.updated;
    return H;
  }

  /* ---------------------------------------------------------------- local saving (opt-in), IndexedDB only */
  var DB = 'ef-harvest', STORE = 'kv';
  function idb() {
    return new Promise(function (ok, no) {
      if (!root.indexedDB) { no(new Error('no-idb')); return; }
      var r = root.indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error || new Error('idb')); };
      r.onblocked = function () { no(new Error('blocked')); };
    });
  }
  function tx(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (ok, no) {
        var t = db.transaction(STORE, mode), s = t.objectStore(STORE), res;
        try { res = fn(s); } catch (e) { db.close(); no(e); return; }
        t.oncomplete = function () { db.close(); ok(res && 'result' in res ? res.result : res); };
        t.onerror = function () { db.close(); no(t.error); };
        t.onabort = function () { db.close(); no(t.error || new Error('abort')); };
      });
    });
  }
  var store = {
    put: function (k, v) { return tx('readwrite', function (s) { s.put(v, k); }); },
    get: function (k) { return tx('readonly', function (s) { return s.get(k); }); },
    del: function (k) { return tx('readwrite', function (s) { s.delete(k); }); },
    keys: function () { return tx('readonly', function (s) { return s.getAllKeys(); }); },
    /* write, then read back: a save is reported only after it was verified */
    putVerified: function (k, v) {
      return store.put(k, v).then(function () { return store.get(k); }).then(function (back) {
        if (!back || back.savedAt !== v.savedAt) throw new Error('verify');
        return back;
      });
    },
    /* delete every key with this prefix, then check that none is left */
    wipe: function (prefix) {
      return store.keys().then(function (ks) {
        var mine = ks.filter(function (k) { return String(k).indexOf(prefix) === 0; });
        return Promise.all(mine.map(function (k) { return store.del(k); }));
      }).then(function () { return store.keys(); }).then(function (ks) {
        var left = ks.filter(function (k) { return String(k).indexOf(prefix) === 0; });
        if (left.length) throw new Error('left');
        return true;
      });
    }
  };

  /* ---------------------------------------------------------------- files out: share sheet when it can, else a download */
  function fileName(base) { return String(base || 'shotetut').replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '').replace(/\s+/g, '-').slice(0, 60) || 'shotetut'; }
  function saveBlob(blob, name, title) {
    var file = null;
    try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
    if (file && root.navigator && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: title || name }).then(function () { return 'shared'; }, function (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
        return download(blob, name);
      });
    }
    return Promise.resolve(download(blob, name));
  }
  function download(blob, name) {
    var a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    return 'downloaded';
  }
  function blobToDataUrl(b) {
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(b); });
  }
  /* photos travel smaller: 1400 px on the long side, JPEG .8 (ten photos are about 1–2 MB) */
  function shrinkImage(src, px, q) {
    return new Promise(function (ok) {
      if (!src) { ok(''); return; }
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, (px || 1400) / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        try { ok(c.toDataURL('image/jpeg', q || 0.8)); } catch (e) { ok(''); }
      };
      im.onerror = function () { ok(''); };
      im.src = src;
    });
  }

  /* one DOM helper for both pages: text is always set as text, never as HTML */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === false || v == null) continue;
      if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  /* the persistent bar (07.12: kept small, so the screen stays for the wandering): the reading question on one line;
     the value and the intention open on a tap */
  function topBar(inv, opts) {
    opts = opts || {};
    var bar = h('div', { 'class': 'hv-bar', role: 'region', 'aria-label': TERM }, [
      h('p', { 'class': 'hv-bar-k', text: opts.kicker || TERM }),
      h('p', { 'class': 'hv-bar-q', text: inv.q || '' })
    ]);
    if (inv.val || inv.int) {
      bar.appendChild(h('details', { 'class': 'hv-bar-i' }, [h('summary', { text: inv.val && inv.int ? 'הערך והכוונה' : inv.val ? 'הערך' : 'הכוונה' }),
        inv.val ? h('p', { 'class': 'hv-bar-v' }, [h('span', { text: 'הערך: ' }), inv.val]) : null,
        inv.int ? h('p', { 'class': 'hv-bar-int' }, [h('span', { text: 'הכוונה: ' }), inv.int]) : null]));
    }
    if (opts.extra) bar.appendChild(opts.extra);
    return bar;
  }

  var API = { V: V, TERM: TERM, PRINCIPLE: PRINCIPLE, PRIVACY: PRIVACY, NEW_KINDS: NEW_KINDS, KINDS: KINDS, COLORS: COLORS, MARKS: MARKS,
    CREATE_TYPES: CREATE_TYPES, OPEN_TYPES: OPEN_TYPES, SECTIONS: SECTIONS, LIM: LIM,
    ECHO_KINDS: ECHO_KINDS, REL_KINDS: REL_KINDS, NOTICE_TYPES: NOTICE_TYPES, HQ: HQ, SEVEN: SEVEN, okMoves: okMoves, WALL: WALL,
    setPos: setPos, place: place, canEcho: canEcho, addRelation: addRelation, islandAdd: islandAdd, islandDrop: islandDrop, alone: alone,
    uid: uid, str: str, safeImage: safeImage, safeAudio: safeAudio,
    cleanInvite: cleanInvite, encodeInvite: encodeInvite, decodeInvite: decodeInvite, inviteFromHash: inviteFromHash,
    cleanTrace: cleanTrace, makeTraceFile: makeTraceFile, parseTraceFile: parseTraceFile,
    newHarvest: newHarvest, addTraceFile: addTraceFile, removePerson: removePerson, personLabel: personLabel, statusFor: statusFor,
    addThread: addThread, addReading: addReading, addEcho: addEcho, addItem: addItem, addVoice: addVoice, markDiff: markDiff, accept: accept, remove: remove,
    findTarget: findTarget, recordSections: recordSections, harvestFile: harvestFile, parseHarvestFile: parseHarvestFile,
    store: store, saveBlob: saveBlob, blobToDataUrl: blobToDataUrl, shrinkImage: shrinkImage, fileName: fileName, h: h, topBar: topBar };
  if (typeof module === 'object' && module.exports) module.exports = API;
  else root.EF_HV = API;
})(typeof window !== 'undefined' ? window : globalThis);
