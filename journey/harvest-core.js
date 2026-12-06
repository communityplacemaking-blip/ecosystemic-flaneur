/* The shared harvest (06.12, creator's brief): the core that both the participant's collection space (/journey/#invite=…)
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
  var KINDS = ['צילום', 'קול', 'מילה', 'תצפית', 'אה אה!', 'וואלה!', 'פרשנות שלי', 'מילה ששמעתי'].concat(NEW_KINDS);
  /* participant colours: readable on the navy night and on paper */
  var COLORS = ['#E3A857', '#3FB7A8', '#E07A5F', '#8FA9E0', '#B98AD6', '#9CC46A', '#E07A9B', '#D9C48F', '#5FA8D3', '#F2B880', '#7FD1B9', '#C9A0DC'];
  var MARKS = { tension: 'מתח', surprise: 'הפתעה', pattern: 'חוזר על עצמו' };
  var CREATE_TYPES = { insight: 'תובנה', question: 'שאלה חדשה', possibility: 'אפשרות', action: 'משהו שנרצה לעשות' };
  var OPEN_TYPES = { question: 'שאלה פתוחה', disagreement: 'מחלוקת', readings: 'פרשנויות שונות' };
  var LIM = { text: 2000, short: 300, name: 60, traces: 400, people: 80, threads: 400, items: 600, readings: 1200, file: 120 * 1024 * 1024, img: 6 * 1024 * 1024, au: 8 * 1024 * 1024 };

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
      people: [], traces: [], threads: [], items: [], readings: [] };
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
    touch(H);
    return { added: true, person: p, differentInvite: !!(F.invite && H.invite.id && F.invite.id !== H.invite.id && F.invite.q && F.invite.q !== H.invite.q) };
  }
  function removePerson(H, pid) {
    var gone = {}; H.traces.forEach(function (t) { if (t.pid === pid) gone[t.id] = 1; });
    H.people = H.people.filter(function (p) { return p.id !== pid; });
    H.traces = H.traces.filter(function (t) { return !gone[t.id]; });
    H.threads.forEach(function (th) { th.ids = th.ids.filter(function (id) { return !gone[id]; }); });
    H.readings = H.readings.filter(function (r) { return !gone[r.target]; });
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
  function findTarget(H, id) {
    return H.traces.filter(function (t) { return t.id === id; })[0] || H.threads.filter(function (t) { return t.id === id; })[0]
      || H.items.filter(function (t) { return t.id === id; })[0] || null;
  }
  var AREAS = ['notice', 'create', 'open', 'take'];
  function addItem(H, area, type, text, by, links) {
    text = str(text, LIM.text).trim(); if (!text || AREAS.indexOf(area) < 0) return null;
    if (area === 'create' && !CREATE_TYPES[type]) type = 'insight';
    if (area === 'open' && !OPEN_TYPES[type]) type = 'question';
    if (area === 'notice' || area === 'take') type = area;
    by = okBy(H, by);
    var it = { id: uid('n'), area: area, type: type, text: text, by: by, status: statusFor(by), links: cleanLinks(H, links), voices: [], diff: false };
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
    var before = H.items.length + H.readings.length + H.threads.length;
    H.items = H.items.filter(function (x) { return x.id !== id; });
    H.readings = H.readings.filter(function (x) { return x.id !== id && x.target !== id; });
    H.threads = H.threads.filter(function (x) { return x.id !== id; });
    H.items.forEach(function (it) { it.links = it.links.filter(function (l) { return l !== id; }); it.voices = it.voices.filter(function (v) { return v.id !== id; }); });
    touch(H);
    return H.items.length + H.readings.length + H.threads.length < before;
  }

  /* the shared record: five open parts. Empty parts are left out. */
  var SECTIONS = [['brought', 'מה הבאנו'], ['found', 'מה גילינו יחד'], ['growing', 'מה מתחיל לצמוח'], ['open', 'מה נשאר פתוח'], ['todo', 'מה אולי נרצה לעשות']];
  function recordSections(H) {
    var S = { brought: [], found: [], growing: [], open: [], todo: [] };
    H.people.forEach(function (p) {
      var ts = H.traces.filter(function (t) { return t.pid === p.id; });
      if (ts.length) S.brought.push({ kind: 'person', person: p, traces: ts });
    });
    H.threads.forEach(function (th) { S.found.push({ kind: 'thread', thread: th, readings: H.readings.filter(function (r) { return r.target === th.id; }) }); });
    H.items.forEach(function (it) {
      var key = it.area === 'notice' || it.area === 'take' ? 'found' : it.area === 'open' ? 'open' : it.type === 'action' ? 'todo' : 'growing';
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
      c.pid = t.pid; tids[c.id] = 1; H.traces.push(c);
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
      var type = it.area === 'create' ? (CREATE_TYPES[it.type] ? it.type : 'insight') : it.area === 'open' ? (OPEN_TYPES[it.type] ? it.type : 'question') : it.area;
      var b = by(it.by);
      iids[it.id] = 1;
      H.items.push({ id: it.id, area: it.area, type: type, text: text, by: b, status: st(it.status, b),
        links: (Array.isArray(it.links) ? it.links : []).filter(function (id, i, a) { return known(id) && a.indexOf(id) === i; }),
        voices: (Array.isArray(it.voices) ? it.voices : []).slice(0, 50).map(function (v) {
          return v && str(v.text, LIM.text).trim() ? { id: okId(v.id) ? v.id : uid('v'), text: str(v.text, LIM.text).trim(), by: by(v.by) } : null; }).filter(Boolean),
        diff: !!it.diff });
    });
    (Array.isArray(o.readings) ? o.readings : []).slice(0, LIM.readings).forEach(function (r) {
      if (!r || !okId(r.id) || !(known(r.target) || iids[r.target])) return;
      var text = str(r.text, LIM.text).trim(); if (!text) return;
      var b = by(r.by);
      H.readings.push({ id: r.id, target: r.target, text: text, by: b, status: st(r.status, b) });
    });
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
  /* the persistent bar: the reading question large, the value under it, the intention opens and closes */
  function topBar(inv, opts) {
    opts = opts || {};
    var bar = h('div', { 'class': 'hv-bar', role: 'region', 'aria-label': TERM }, [
      h('p', { 'class': 'hv-bar-k', text: opts.kicker || 'אנחנו יוצאים לשוטט עם השאלה:' }),
      h('p', { 'class': 'hv-bar-q', text: inv.q || '' }),
      inv.val ? h('p', { 'class': 'hv-bar-v' }, [h('span', { text: 'הערך: ' }), inv.val]) : null
    ]);
    if (inv.int) {
      var d = h('details', { 'class': 'hv-bar-i' }, [h('summary', { text: 'הכוונה' }), h('p', { text: inv.int })]);
      bar.appendChild(d);
    }
    if (opts.extra) bar.appendChild(opts.extra);
    return bar;
  }

  var API = { V: V, TERM: TERM, PRINCIPLE: PRINCIPLE, PRIVACY: PRIVACY, NEW_KINDS: NEW_KINDS, KINDS: KINDS, COLORS: COLORS, MARKS: MARKS,
    CREATE_TYPES: CREATE_TYPES, OPEN_TYPES: OPEN_TYPES, SECTIONS: SECTIONS, LIM: LIM,
    uid: uid, str: str, safeImage: safeImage, safeAudio: safeAudio,
    cleanInvite: cleanInvite, encodeInvite: encodeInvite, decodeInvite: decodeInvite, inviteFromHash: inviteFromHash,
    cleanTrace: cleanTrace, makeTraceFile: makeTraceFile, parseTraceFile: parseTraceFile,
    newHarvest: newHarvest, addTraceFile: addTraceFile, removePerson: removePerson, personLabel: personLabel, statusFor: statusFor,
    addThread: addThread, addReading: addReading, addItem: addItem, addVoice: addVoice, markDiff: markDiff, accept: accept, remove: remove,
    findTarget: findTarget, recordSections: recordSections, harvestFile: harvestFile, parseHarvestFile: parseHarvestFile,
    store: store, saveBlob: saveBlob, blobToDataUrl: blobToDataUrl, shrinkImage: shrinkImage, fileName: fileName, h: h, topBar: topBar };
  if (typeof module === 'object' && module.exports) module.exports = API;
  else root.EF_HV = API;
})(typeof window !== 'undefined' ? window : globalThis);
