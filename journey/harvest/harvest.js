/* The facilitator's harvest space (06.12, creator's brief). The group wanders again, this time among the traces that
   its participants brought back. Five open areas, not stages: share and listen, connect, notice, create, what remains
   open. A short harvest (share and listen, then "what are we taking with us") or a full one, by the group's need, and
   one can switch at any moment. The group makes the meaning: nothing here interprets, sorts or connects by itself.
   Everything runs in this browser. Files are opened locally; nothing is sent. Local saving is opt-in. */
(function () {
  'use strict';
  var HV = window.EF_HV, h = HV.h;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $('#hv-app');
  if (!app || !HV) return;

  var H = null;
  var UI = { draft: {}, area: 'listen', speaker: 'group', sel: [], li: 0, save: false, saveMsg: '', fileMsgs: [], links: {}, ctype: 'insight', otype: 'question', marks: {}, voiceFor: null, proj: false };
  var AREAS = {
    listen: ['לשתף ולהקשיב', 'עקבה אחת בכל פעם. קודם מקשיבים, ורק אחר כך מפרשים.'],
    connect: ['לחבר', 'נוגעים בשתי עקבות או יותר וקושרים ביניהן חוט, עם שם במילים של הקבוצה.'],
    notice: ['להבחין', 'מה נעשה גלוי עכשיו, שלא היה גלוי לאף אחד מאיתנו לבד?'],
    create: ['ליצור', 'תובנות, שאלות חדשות ואפשרויות. כל ניסוח יכול להיקשר לחוטים ולעקבות שמהם נולד.'],
    open: ['מה נשאר פתוח', 'שאלות שלא נענו, מחלוקות ופרשנויות שונות. הן נשמרות כאן, זו לצד זו.'],
    take: ['מה לקחנו איתנו', 'אחרי השיתוף: מה כל אחד ואחת לוקחים מכאן?'],
    record: ['הרשומה', 'מפת הקציר: העקבות סביב שאלת הקריאה, החוטים ביניהן, והניסוחים ליד מה שממנו נולדו.']
  };
  var ORDER = { short: ['listen', 'take', 'record'], full: ['listen', 'connect', 'notice', 'create', 'open', 'record'] };
  var GROUP_C = '#D4A72C', FACIL_C = '#9aa7b6';

  /* ---------------------------------------------------------------- helpers */
  function person(pid) { return H.people.filter(function (p) { return p.id === pid; })[0]; }
  function traceById(id) { return H.traces.filter(function (t) { return t.id === id; })[0]; }
  function threadById(id) { return H.threads.filter(function (t) { return t.id === id; })[0]; }
  function whoLabel(by) { if (by === 'group') return 'הקבוצה'; if (by === 'facil') return 'קורא התהליך'; var p = person(String(by).slice(2)); return p ? HV.personLabel(p) : 'הקבוצה'; }
  function whoColor(by) { if (by === 'group') return GROUP_C; if (by === 'facil') return FACIL_C; var p = person(String(by).slice(2)); return p ? p.color : GROUP_C; }
  function statusLabel(x) { return x.status === 'suggestion' ? 'הצעה' : x.status === 'ours' ? 'שלנו' : 'קול של ' + whoLabel(x.by); }
  function shortText(t, n) { t = String(t || ''); n = n || 60; return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function traceLabel(t) { return t.w ? shortText(t.w, 40) : t.k; }
  function ordered() {
    var idx = {}; H.people.forEach(function (p, i) { idx[p.id] = i; });
    return H.traces.slice().sort(function (a, b) { return (idx[a.pid] - idx[b.pid]) || 0; });
  }
  function colorize(el, c) { if (/^#[0-9A-Fa-f]{6}$/.test(c)) el.style.setProperty('--pc', c); return el; }
  function twoTap(label, sure, fn, cls) {
    var b = h('button', { type: 'button', 'class': cls || 'linkish hv-del' }, [label]), armed = false;
    b.addEventListener('click', function () { if (!armed) { armed = true; b.textContent = sure; b.classList.add('armed'); return; } fn(); });
    b.addEventListener('blur', function () { armed = false; b.textContent = label; b.classList.remove('armed'); });
    return b;
  }
  function changed() { scheduleSave(); render(); }
  function drafted(el, key) { el.value = UI.draft[key] || ''; el.addEventListener('input', function () { UI.draft[key] = el.value; }); return el; }
  function clearDraft(key) { delete UI.draft[key]; }

  /* ---------------------------------------------------------------- start */
  function start() {
    var got = HV.inviteFromHash(location.hash);
    if (got) {
      var key = 'harvest:' + got.invite.id;
      HV.store.get(key).then(function (saved) {
        if (saved) { try { H = HV.parseHarvestFile(saved.data); UI.save = true; UI.saveMsg = 'הקציר שנשמר במכשיר הזה חזר.'; } catch (e) { H = null; } }
        if (!H) H = HV.newHarvest(got.invite);
        render();
      }).catch(function () { H = HV.newHarvest(got.invite); render(); });
      return;
    }
    HV.store.keys().then(function (ks) {
      var mine = ks.filter(function (k) { return String(k).indexOf('harvest:') === 0; });
      return Promise.all(mine.map(function (k) { return HV.store.get(k).then(function (v) { return { key: k, v: v }; }); }));
    }).then(function (list) { UI.savedList = (list || []).filter(function (x) { return x.v && x.v.data; }); H = HV.newHarvest({}); render(); })
      .catch(function () { H = HV.newHarvest({}); render(); });
  }

  /* ---------------------------------------------------------------- render */
  function render() {
    var keepY = window.scrollY;
    app.innerHTML = '';
    document.body.classList.toggle('hv-proj', UI.proj);
    var inv = H.invite;
    if (inv.q) app.appendChild(HV.topBar(inv, { kicker: HV.TERM + ' של הקבוצה' }));
    else app.appendChild(h('div', { 'class': 'hv-bar' }, [h('p', { 'class': 'hv-bar-k', text: HV.TERM }), h('p', { 'class': 'hv-bar-q quiet', text: 'עוד לא נכתבה. אפשר לכתוב אותה למטה, או לפתוח קובץ עקבות שכולל אותה.' })]));
    app.appendChild(h('p', { 'class': 'hv-principle', text: HV.PRINCIPLE }));
    app.appendChild(setup());
    if (H.traces.length || H.items.length) {
      app.appendChild(modeBar());
      app.appendChild(areaNav());
      var a = UI.area;
      app.appendChild(h('div', { 'class': 'hv-area-h' }, [h('h2', { id: 'area-h', tabindex: '-1', text: AREAS[a][0] }), h('p', { 'class': 'small', text: AREAS[a][1] })]));
      if (a !== 'listen' && a !== 'record') app.appendChild(speakerBar());
      app.appendChild(({ listen: areaListen, take: areaTake, connect: areaConnect, notice: areaNotice, create: areaCreate, open: areaOpen, record: areaRecord })[a]());
    }
    app.appendChild(keepBlock());
    window.scrollTo(0, keepY);
  }

  function setup() {
    var hasPeople = H.people.length > 0;
    var box = h('details', { 'class': 'hv-setup', open: !hasPeople || UI.setupOpen ? true : null });
    box.addEventListener('toggle', function () { UI.setupOpen = box.open; });
    box.appendChild(h('summary', {}, [hasPeople ? 'המשתתפים והקבצים · ' + H.people.length + ' משתתפים, ' + H.traces.length + ' עקבות' : 'לפתוח את הקציר']));
    if (!hasPeople) box.appendChild(h('p', { 'class': 'small', text: 'כל משתתף שולח לך קובץ עקבות אחד. פותחים כאן את כל הקבצים בבת אחת. הם נקראים בתוך הדפדפן הזה בלבד, ולא עולים לשום מקום.' }));
    var fin = h('input', { type: 'file', accept: '.json,application/json', multiple: true, hidden: true, id: 'hv-files', onchange: function (e) { openFiles([].slice.call(e.target.files || []), 'traces'); fin.value = ''; } });
    var hin = h('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'hv-hfile', onchange: function (e) { openFiles([].slice.call(e.target.files || []).slice(0, 1), 'harvest'); hin.value = ''; } });
    box.appendChild(h('div', { 'class': 'q-nav' }, [fin, hin,
      h('button', { type: 'button', 'class': 'btn primary', onclick: function () { fin.click(); } }, ['לפתוח קבצי עקבות']),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { hin.click(); } }, ['לפתוח קובץ קציר, ולהמשיך'])]));
    if (UI.fileMsgs.length) box.appendChild(h('ul', { 'class': 'hv-msgs', role: 'status' }, UI.fileMsgs.map(function (m) { return h('li', { 'class': m.bad ? 'bad' : '', text: m.text }); })));
    if (UI.savedList && UI.savedList.length && !hasPeople) {
      box.appendChild(h('p', { 'class': 'small', text: 'קצירים שנשמרו במכשיר הזה:' }));
      box.appendChild(h('ul', { 'class': 'hv-saved' }, UI.savedList.map(function (x) {
        var d = x.v.data || {}, q = (d.invite && d.invite.q) || 'קציר בלי שאלת קריאה';
        return h('li', {}, [h('button', { type: 'button', 'class': 'linkish', onclick: function () {
          try { H = HV.parseHarvestFile(d); UI.save = true; UI.saveMsg = 'הקציר שנשמר במכשיר הזה נפתח.'; render(); } catch (e) { UI.fileMsgs = [{ bad: true, text: e.message }]; render(); }
        } }, [shortText(q, 90)])]);
      })));
    }
    if (hasPeople) box.appendChild(h('ul', { 'class': 'hv-people' }, H.people.map(function (p) {
      var n = H.traces.filter(function (t) { return t.pid === p.id; }).length;
      return colorize(h('li', {}, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), h('b', { text: HV.personLabel(p) }), h('span', { 'class': 'small', text: ' · ' + n + ' עקבות' }),
        twoTap('להסיר', 'להסיר את כל העקבות שלו? לגעת שוב', function () { HV.removePerson(H, p.id); UI.sel = []; changed(); })]), p.color);
    })));
    /* the question, value and intention can be written or corrected here too */
    var ed = h('details', { 'class': 'hv-edit' }, [h('summary', { text: 'לכתוב או לתקן את ' + HV.TERM + ', הערך והכוונה' })]);
    [['q', HV.TERM], ['val', 'הערך המכוון'], ['int', 'הכוונה']].forEach(function (f) {
      var ta = h('textarea', { 'class': 'ans small', rows: 2, id: 'ed-' + f[0] }); ta.value = H.invite[f[0]] || '';
      ta.addEventListener('change', function () { H.invite[f[0]] = HV.str(ta.value, 900).trim(); changed(); });
      ed.appendChild(h('label', { 'class': 'inv-l', 'for': 'ed-' + f[0], text: f[1] })); ed.appendChild(ta);
    });
    box.appendChild(ed);
    return box;
  }

  function readFile(f) {
    if (f.size > HV.LIM.file) return Promise.reject(new Error('הקובץ גדול מדי.'));
    return f.text ? f.text() : new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsText(f); });
  }
  function openFiles(files, kind) {
    if (!files.length) return;
    UI.fileMsgs = [];
    var chain = Promise.resolve();
    files.forEach(function (f) {
      chain = chain.then(function () { return readFile(f); }).then(function (text) {
        var o = JSON.parse(text);
        if (o && o.kind === 'shotetut-harvest') {
          var NH = HV.parseHarvestFile(o);
          H = NH; UI.sel = []; UI.area = 'listen'; UI.li = 0;
          UI.fileMsgs.push({ text: 'נפתח קובץ קציר: ' + NH.people.length + ' משתתפים, ' + NH.traces.length + ' עקבות, ' + NH.threads.length + ' חוטים.' });
          return;
        }
        if (kind === 'harvest') throw new Error('זה לא קובץ קציר. קובצי עקבות פותחים בכפתור "לפתוח קבצי עקבות".');
        var F = HV.parseTraceFile(o), r = HV.addTraceFile(H, F);
        if (!r.added) UI.fileMsgs.push({ bad: true, text: f.name + ': ' + r.reason });
        else UI.fileMsgs.push({ text: HV.personLabel(r.person) + ': ' + F.traces.length + ' עקבות.' + (r.differentInvite ? ' (נאסף עם ' + HV.TERM + ' אחרת: "' + shortText(F.invite.q, 60) + '")' : '') });
      }).catch(function (e) {
        UI.fileMsgs.push({ bad: true, text: f.name + ': ' + (e instanceof SyntaxError ? 'זה לא קובץ עקבות או קציר שהאתר מכיר.' : e.message || 'לא הצלחתי לקרוא את הקובץ.') });
      });
    });
    chain.then(function () { changed(); var m = $('.hv-msgs'); if (m) m.scrollIntoView({ block: 'nearest' }); });
  }

  function modeBar() {
    var box = h('div', { 'class': 'hv-mode', role: 'group', 'aria-label': 'קציר קצר או מלא' });
    [['short', 'קציר קצר', 'לשתף ולהקשיב, ואז מה לקחנו איתנו'], ['full', 'קציר מלא', 'כל חמשת החלקים']].forEach(function (m) {
      var on = H.mode === m[0];
      box.appendChild(h('button', { type: 'button', 'class': 'hv-mode-b' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () {
        H.mode = m[0]; if (ORDER[H.mode].indexOf(UI.area) < 0) UI.area = 'listen'; changed(); } }, [h('b', { text: m[1] }), h('small', { text: m[2] })]));
    });
    box.appendChild(h('p', { 'class': 'small quiet', text: 'בוחרים לפי מה שהקבוצה צריכה עכשיו: הזמן, האנרגיה ומה שעלה בשוטטות. אפשר לעבור ביניהם בכל רגע, בלי לאבד דבר.' }));
    return box;
  }
  function areaNav() {
    var nav = h('nav', { 'class': 'hv-areas', 'aria-label': 'חלקי הקציר' });
    ORDER[H.mode].forEach(function (a) {
      var on = UI.area === a;
      nav.appendChild(h('button', { type: 'button', 'class': on ? 'on' : '', 'aria-current': on ? 'true' : null, onclick: function () {
        UI.area = a; render(); var t = $('#area-h'); if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'start', behavior: 'smooth' }); } } }, [AREAS[a][0]]));
    });
    return nav;
  }
  function speakerBar() {
    var opts = [['group', 'הקבוצה']].concat(H.people.map(function (p) { return ['p:' + p.id, HV.personLabel(p)]; })).concat([['facil', 'קורא התהליך (הצעה)']]);
    var row = h('div', { 'class': 'hv-speak', role: 'group', 'aria-label': 'מי מנסח עכשיו' }, [h('span', { 'class': 'small', text: 'מי מנסח עכשיו:' })]);
    opts.forEach(function (o) {
      var on = UI.speaker === o[0];
      row.appendChild(colorize(h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.speaker = o[0]; render(); } }, [o[1]]), whoColor(o[0])));
    });
    if (UI.speaker === 'facil') row.appendChild(h('p', { 'class': 'small quiet', text: 'מה שקורא התהליך מנסח נשאר מסומן "הצעה", עד שהקבוצה מאשרת אותו.' }));
    return row;
  }

  /* ---------------------------------------------------------------- traces */
  function traceBody(t, big) {
    var p = person(t.pid);
    var el = colorize(h('article', { 'class': 'hv-trace' + (big ? ' big' : '') }, [
      h('p', { 'class': 'hv-who' }, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), h('b', { text: p ? HV.personLabel(p) : '' }), h('span', { text: ' · ' + t.k + (t.stop ? ' · ' + t.stop : '') + (t.t ? ' · ' + t.t : '') })]),
      t.img ? h('img', { src: t.img, alt: t.w ? 'צילום: ' + t.w : 'צילום מהדרך' }) : null,
      t.au ? h('audio', { controls: true, preload: 'none', src: t.au }) : null,
      t.w ? h('p', { 'class': 'hv-tw', text: t.w }) : null]), p ? p.color : GROUP_C);
    return el;
  }
  function traceChip(t, onclick, on) {
    var p = person(t.pid);
    var kids = [t.img ? h('img', { src: t.img, alt: '' }) : h('i', { 'class': 'k', 'aria-hidden': 'true', text: t.k.slice(0, 1) }), h('span', { text: traceLabel(t) })];
    var el = onclick ? h('button', { type: 'button', 'class': 'hv-chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': (p ? HV.personLabel(p) + ': ' : '') + t.k + ' ' + (t.w || ''), onclick: onclick }, kids)
      : h('span', { 'class': 'hv-chip' }, kids);
    return colorize(el, p ? p.color : GROUP_C);
  }
  function areaListen() {
    var list = ordered();
    if (!list.length) return h('p', { 'class': 'small', text: 'עוד אין עקבות. פותחים קבצי עקבות למעלה.' });
    UI.li = Math.max(0, Math.min(UI.li, list.length - 1));
    var t = list[UI.li];
    var go = function (d) { UI.li = Math.max(0, Math.min(list.length - 1, UI.li + d)); render(); var s = $('.hv-listen .hv-trace'); if (s) s.scrollIntoView({ block: 'nearest' }); };
    var box = h('section', { 'class': 'hv-listen', 'aria-live': 'polite' }, [
      h('p', { 'class': 'small quiet', text: 'כאן רק מקשיבים. אין כאן שדה לפרשנות: הפירוש יבוא אחר כך.' }),
      traceBody(t, true),
      h('div', { 'class': 'q-nav hv-listen-nav' }, [
        h('button', { type: 'button', 'class': 'btn', disabled: UI.li === 0, onclick: function () { go(-1); } }, ['→ הקודמת']),
        h('span', { 'class': 'small', text: (UI.li + 1) + ' / ' + list.length }),
        h('button', { type: 'button', 'class': 'btn primary', disabled: UI.li === list.length - 1, onclick: function () { go(1); } }, ['הבאה ←'])])]);
    box.appendChild(h('div', { 'class': 'hv-jump', role: 'group', 'aria-label': 'לעבור למשתתף' }, H.people.map(function (p) {
      var first = list.findIndex(function (x) { return x.pid === p.id; });
      return first < 0 ? null : colorize(h('button', { type: 'button', 'class': 'opt', onclick: function () { UI.li = first; render(); } }, [HV.personLabel(p)]), p.color);
    })));
    return box;
  }

  /* ---------------------------------------------------------------- formulations (items) and readings */
  function linkChips(ids) {
    if (!ids || !ids.length) return null;
    return h('p', { 'class': 'hv-links' }, [h('span', { 'class': 'small quiet', text: 'נולד מתוך: ' })].concat(ids.map(function (id) {
      var t = traceById(id); if (t) return traceChip(t);
      var th = threadById(id); if (th) return h('span', { 'class': 'hv-chip th' }, ['⟿ ' + (th.name || 'חוט בלי שם')]);
      return null;
    })));
  }
  function voiceForm(it) {
    var ta = drafted(h('textarea', { 'class': 'ans small', rows: 2, placeholder: 'גרסה אחרת, במילים של מי שמציע אותה', 'aria-label': 'קול אחר' }), 'v:' + it.id);
    return h('div', { 'class': 'hv-voice-f' }, [ta, h('div', { 'class': 'q-nav' }, [
      h('button', { type: 'button', 'class': 'btn', onclick: function () { if (HV.addVoice(H, it.id, ta.value, UI.speaker)) { UI.voiceFor = null; clearDraft('v:' + it.id); changed(); } } }, ['להוסיף את הקול (' + whoLabel(UI.speaker) + ')']),
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.voiceFor = null; render(); } }, ['ביטול'])])]);
  }
  function itemView(it, opts) {
    opts = opts || {};
    var type = it.area === 'create' ? HV.CREATE_TYPES[it.type] : it.area === 'open' ? HV.OPEN_TYPES[it.type] : it.area === 'notice' ? 'מה נעשה גלוי' : 'מה לקחנו';
    var li = colorize(h('li', { 'class': 'hv-item st-' + it.status + (it.diff ? ' diff' : '') }, [
      h('p', { 'class': 'hv-item-h' }, [h('span', { 'class': 'hv-type', text: type }), h('span', { 'class': 'hv-by', text: whoLabel(it.by) }),
        h('span', { 'class': 'hv-st', text: statusLabel(it) }), it.diff ? h('span', { 'class': 'hv-st diff', text: 'קולות שונים' }) : null]),
      h('p', { 'class': 'hv-item-t', text: it.text }),
      linkChips(it.links)]), whoColor(it.by));
    if (it.voices.length) li.appendChild(h('ul', { 'class': 'hv-voices', 'aria-label': 'קולות נוספים' }, it.voices.map(function (v) {
      return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(v.by) }), h('span', { text: ' ' + v.text })]), whoColor(v.by));
    })));
    if (opts.readonly) return li;
    var acts = h('div', { 'class': 'hv-acts' }, [
      it.status === 'suggestion' ? h('button', { type: 'button', 'class': 'btn small', onclick: function () { HV.accept(H, it.id); changed(); } }, ['הקבוצה מאשרת: שלנו']) : null,
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.voiceFor = it.id; render(); } }, ['להוסיף קול אחר']),
      h('button', { type: 'button', 'class': 'linkish', 'aria-pressed': it.diff ? 'true' : 'false', onclick: function () { HV.markDiff(H, it.id, !it.diff); changed(); } }, [it.diff ? 'לא לסמן כקולות שונים' : 'לסמן: קולות שונים']),
      twoTap('למחוק', 'למחוק? רק לתיקון טעות. לגעת שוב', function () { HV.remove(H, it.id); changed(); })]);
    li.appendChild(acts);
    if (UI.voiceFor === it.id) li.appendChild(voiceForm(it));
    return li;
  }
  function readingsOf(id) { return H.readings.filter(function (r) { return r.target === id; }); }
  function readingsBlock(target, label) {
    var rs = readingsOf(target);
    var box = h('div', { 'class': 'hv-readings' }, [h('p', { 'class': 'small', text: label })]);
    if (rs.length) box.appendChild(h('ul', {}, rs.map(function (r) {
      return colorize(h('li', { 'class': 'st-' + r.status }, [h('span', { 'class': 'hv-by', text: whoLabel(r.by) }), h('span', { 'class': 'hv-st', text: statusLabel(r) }), h('span', { text: ' ' + r.text }),
        r.status === 'suggestion' ? h('button', { type: 'button', 'class': 'linkish', onclick: function () { HV.accept(H, r.id); changed(); } }, ['הקבוצה מאשרת']) : null,
        twoTap('למחוק', 'רק לתיקון טעות. לגעת שוב', function () { HV.remove(H, r.id); changed(); })]), whoColor(r.by));
    })));
    if (rs.length > 1) box.appendChild(h('p', { 'class': 'small quiet', text: 'כמה קריאות לאותו דבר נשמרות זו לצד זו. אין הצבעה ואין קריאה מנצחת.' }));
    var ta = drafted(h('textarea', { 'class': 'ans small', rows: 2, placeholder: 'קריאה, במילים של מי שמציע אותה', 'aria-label': label }), 'r:' + target);
    box.appendChild(ta);
    box.appendChild(h('button', { type: 'button', 'class': 'btn small', onclick: function () { if (HV.addReading(H, target, ta.value, UI.speaker)) { clearDraft('r:' + target); changed(); } } }, ['להוסיף קריאה (' + whoLabel(UI.speaker) + ')']));
    return box;
  }
  /* links: the threads first, then the traces, all optional */
  function linkChooser(key) {
    UI.links[key] = UI.links[key] || [];
    var cur = UI.links[key];
    var tog = function (id) { var i = cur.indexOf(id); if (i > -1) cur.splice(i, 1); else cur.push(id); render(); };
    var d = h('details', { 'class': 'hv-linker', open: cur.length ? true : null }, [h('summary', { text: 'לקשר לחוטים ולעקבות שמהם זה נולד' + (cur.length ? ' (' + cur.length + ')' : '') })]);
    if (H.threads.length) d.appendChild(h('div', { 'class': 'hv-board small' }, H.threads.map(function (th) {
      var on = cur.indexOf(th.id) > -1;
      return h('button', { type: 'button', 'class': 'hv-chip th' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { tog(th.id); } }, ['⟿ ' + (th.name || 'חוט בלי שם')]);
    })));
    d.appendChild(h('div', { 'class': 'hv-board small' }, ordered().map(function (t) { return traceChip(t, function () { tog(t.id); }, cur.indexOf(t.id) > -1); })));
    return d;
  }
  function itemForm(area, key, typeMap, typeKey, ph) {
    var box = h('div', { 'class': 'hv-form' });
    if (typeMap) box.appendChild(h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סוג' }, Object.keys(typeMap).map(function (k) {
      var on = UI[typeKey] === k;
      return h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI[typeKey] = k; render(); } }, [typeMap[k]]);
    })));
    var ta = drafted(h('textarea', { 'class': 'ans', rows: 2, placeholder: ph, 'aria-label': ph, id: 'f-' + key }), 'f:' + key);
    box.appendChild(ta);
    if (H.traces.length) box.appendChild(linkChooser(key));
    box.appendChild(h('button', { type: 'button', 'class': 'btn primary', onclick: function () {
      if (HV.addItem(H, area, typeMap ? UI[typeKey] : area, ta.value, UI.speaker, UI.links[key])) { UI.links[key] = []; clearDraft('f:' + key); changed(); var f = $('#f-' + key); if (f) f.focus(); }
    } }, ['להוסיף (' + whoLabel(UI.speaker) + ')']));
    return box;
  }
  function itemsList(filter, empty) {
    var its = H.items.filter(filter);
    if (!its.length) return empty ? h('p', { 'class': 'small quiet', text: empty }) : null;
    return h('ul', { 'class': 'hv-items' }, its.map(function (it) { return itemView(it); }));
  }

  /* ---------------------------------------------------------------- the areas */
  function areaTake() {
    return h('section', {}, [itemForm('take', 'take', null, null, 'מה אנחנו לוקחים איתנו?'), itemsList(function (it) { return it.area === 'take'; })]);
  }
  function threadView(th) {
    var li = h('li', { 'class': 'hv-thread' });
    var nm = h('input', { type: 'text', 'class': 'ans small', maxlength: 300, placeholder: 'שם לחוט, במילים של הקבוצה', 'aria-label': 'שם החוט' });
    nm.value = th.name; nm.addEventListener('change', function () { th.name = HV.str(nm.value, 300).trim(); scheduleSave(); });
    li.appendChild(h('div', { 'class': 'hv-thread-h' }, [h('span', { 'class': 'hv-thread-ic', 'aria-hidden': 'true', text: '⟿' }), nm, h('span', { 'class': 'hv-by', text: whoLabel(th.by) })]));
    li.appendChild(h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סימנים, אם רוצים' }, Object.keys(HV.MARKS).map(function (m) {
      var on = th.marks.indexOf(m) > -1;
      return h('button', { type: 'button', 'class': 'opt mk-' + m + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () {
        if (on) th.marks = th.marks.filter(function (x) { return x !== m; }); else th.marks.push(m); changed(); } }, [HV.MARKS[m]]);
    })));
    li.appendChild(h('div', { 'class': 'hv-board small' }, th.ids.map(function (id) { var t = traceById(id); return t ? traceChip(t) : null; })));
    li.appendChild(readingsBlock(th.id, 'קריאות של החוט'));
    li.appendChild(h('div', { 'class': 'hv-acts' }, [twoTap('להתיר את החוט', 'להתיר? רק לתיקון טעות. לגעת שוב', function () { HV.remove(H, th.id); changed(); })]));
    return li;
  }
  function areaConnect() {
    var box = h('section', { 'class': 'hv-connect' });
    var tog = function (id) { var i = UI.sel.indexOf(id); if (i > -1) UI.sel.splice(i, 1); else UI.sel.push(id); render(); };
    box.appendChild(h('p', { 'class': 'small quiet', text: 'אין רשימה סגורה של סוגי קשרים, ואין הצעות אוטומטיות. הקבוצה רואה, והקבוצה קושרת.' }));
    box.appendChild(h('div', { 'class': 'hv-board', role: 'group', 'aria-label': 'כל העקבות' }, ordered().map(function (t) { return traceChip(t, function () { tog(t.id); }, UI.sel.indexOf(t.id) > -1); })));
    if (UI.sel.length >= 2) {
      var nm = drafted(h('input', { type: 'text', 'class': 'ans', id: 'th-name', maxlength: 300, placeholder: 'מה מחבר ביניהן? שם במילים של הקבוצה', 'aria-label': 'שם החוט' }), 'th');
      var marks = h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סימנים, אם רוצים' }, Object.keys(HV.MARKS).map(function (m) {
        var on = !!UI.marks[m];
        return h('button', { type: 'button', 'class': 'opt mk-' + m + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.marks[m] = !on; render(); } }, [HV.MARKS[m]]);
      }));
      box.appendChild(h('div', { 'class': 'hv-form' }, [h('p', { 'class': 'small', text: 'נבחרו ' + UI.sel.length + ' עקבות.' }), nm,
        h('p', { 'class': 'small quiet', text: 'סימן הוא לא חובה:' }), marks,
        h('div', { 'class': 'q-nav' }, [
          h('button', { type: 'button', 'class': 'btn primary', onclick: function () {
            var th = HV.addThread(H, UI.sel, nm.value, Object.keys(UI.marks).filter(function (k) { return UI.marks[k]; }), UI.speaker);
            if (th) { UI.sel = []; UI.marks = {}; clearDraft('th'); changed(); } } }, ['לקשור חוט']),
          h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.sel = []; render(); } }, ['לנקות את הבחירה'])])]));
    } else if (UI.sel.length === 1) {
      var t = traceById(UI.sel[0]);
      if (t) box.appendChild(h('div', { 'class': 'hv-form' }, [h('p', { 'class': 'small', text: 'עקבה אחת נבחרה. אפשר לבחור עוד אחת כדי לקשור חוט, או להוסיף לה קריאה:' }), traceBody(t), readingsBlock(t.id, 'קריאות של העקבה')]));
    } else box.appendChild(h('p', { 'class': 'small', text: 'נוגעים בשתי עקבות או יותר כדי לקשור ביניהן חוט. נגיעה בעקבה אחת מאפשרת להוסיף לה קריאה.' }));
    box.appendChild(h('h3', { text: 'החוטים' + (H.threads.length ? ' (' + H.threads.length + ')' : '') }));
    if (H.threads.length) box.appendChild(h('ul', { 'class': 'hv-threads' }, H.threads.map(threadView)));
    else box.appendChild(h('p', { 'class': 'small quiet', text: 'עוד לא נקשר חוט.' }));
    return box;
  }
  function areaNotice() {
    var box = h('section', {}, [h('p', { 'class': 'hv-big-q', text: 'מה נעשה גלוי עכשיו, שלא היה גלוי לאף אחד מאיתנו לבד?' })]);
    if (H.threads.length) box.appendChild(h('ul', { 'class': 'hv-thsum' }, H.threads.map(function (th) {
      return h('li', {}, [h('b', { text: '⟿ ' + (th.name || 'חוט בלי שם') }), h('span', { 'class': 'small', text: ' · ' + th.ids.length + ' עקבות של ' + uniq(th.ids.map(function (id) { var t = traceById(id); return t && t.pid; })).length + ' משתתפים' + (th.marks.length ? ' · ' + th.marks.map(function (m) { return HV.MARKS[m]; }).join(', ') : '') })]);
    })));
    else box.appendChild(h('p', { 'class': 'small quiet', text: 'אפשר להבחין גם בלי חוטים. בחלק "לחבר" אפשר לקשור חוטים בכל שלב.' }));
    box.appendChild(itemForm('notice', 'notice', null, null, 'מה נעשה גלוי עכשיו?'));
    var nl = itemsList(function (it) { return it.area === 'notice'; }); if (nl) box.appendChild(nl);
    return box;
  }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function areaCreate() {
    return h('section', {}, [itemForm('create', 'create', HV.CREATE_TYPES, 'ctype', 'הניסוח, במילים של הקבוצה'),
      itemsList(function (it) { return it.area === 'create'; }, 'עוד אין ניסוחים.')]);
  }
  function areaOpen() {
    var box = h('section', {}, [h('p', { 'class': 'hv-big-q', text: HV.PRINCIPLE }),
      itemForm('open', 'open', HV.OPEN_TYPES, 'otype', 'שאלה שלא נענתה, מחלוקת, או פרשנויות שונות'),
      itemsList(function (it) { return it.area === 'open'; }, 'עוד לא נרשם כאן דבר.')]);
    var diffs = H.items.filter(function (it) { return it.diff && it.area !== 'open'; });
    if (diffs.length) {
      box.appendChild(h('h3', { text: 'קולות שונים מחלקים אחרים' }));
      box.appendChild(h('ul', { 'class': 'hv-items' }, diffs.map(function (it) { return itemView(it); })));
    }
    return box;
  }

  /* ---------------------------------------------------------------- the record: a collective map, and five open parts */
  function areaRecord() {
    var box = h('section', { 'class': 'hv-record', id: 'hv-record' });
    var img = h('img', { 'class': 'hv-map', alt: 'מפת הקציר: ' + HV.TERM + ' במרכז, העקבות סביבה, החוטים ביניהן והניסוחים לידם' });
    var mapMsg = h('p', { 'class': 'small quiet', role: 'status', text: 'מצייר את המפה…' });
    box.appendChild(h('div', { 'class': 'hv-map-w' }, [img, mapMsg]));
    var cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1200;
    drawMap(cv).then(function () { img.src = cv.toDataURL('image/png'); mapMsg.textContent = ''; }).catch(function () { mapMsg.textContent = 'לא הצלחתי לצייר את המפה בדפדפן הזה.'; });
    var secs = HV.recordSections(H);
    box.appendChild(h('h2', { 'class': 'hv-rec-t', text: 'הקציר המשותף' }));
    if (H.invite.q) box.appendChild(h('p', { 'class': 'hv-rec-q', text: H.invite.q }));
    secs.forEach(function (s) {
      var sec = h('section', { 'class': 'hv-rec-s' }, [h('h3', { text: s.title })]);
      var ul = h('ul', {});
      s.entries.forEach(function (e) {
        if (e.kind === 'person') ul.appendChild(colorize(h('li', { 'class': 'hv-rec-p' }, [h('b', { text: HV.personLabel(e.person) }), h('span', { 'class': 'small', text: ' · ' + e.traces.length + ' עקבות' }),
          h('ul', { 'class': 'hv-rec-tr' }, e.traces.map(function (t) {
            var rs = readingsOf(t.id);
            return h('li', {}, [t.img ? h('img', { src: t.img, alt: '' }) : null, h('span', { text: t.k + (t.w ? ': ' + t.w : '') }),
              rs.length ? h('ul', { 'class': 'hv-rec-rd' }, rs.map(function (r) { return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(r.by) }), ' ' + r.text, r.status === 'suggestion' ? ' (הצעה)' : '']), whoColor(r.by)); })) : null]);
          }))]), e.person.color));
        else if (e.kind === 'thread') ul.appendChild(h('li', { 'class': 'hv-rec-th' }, [h('b', { text: '⟿ ' + (e.thread.name || 'חוט בלי שם') }),
          e.thread.marks.length ? h('span', { 'class': 'small', text: ' · ' + e.thread.marks.map(function (m) { return HV.MARKS[m]; }).join(', ') }) : null,
          h('div', { 'class': 'hv-board small' }, e.thread.ids.map(function (id) { var t = traceById(id); return t ? traceChip(t) : null; })),
          e.readings.length ? h('ul', { 'class': 'hv-rec-rd' }, e.readings.map(function (r) { return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(r.by) }), ' ' + r.text, r.status === 'suggestion' ? ' (הצעה)' : '']), whoColor(r.by)); })) : null]));
        else if (e.kind === 'item') ul.appendChild(itemView(e.item, { readonly: true }));
        else if (e.kind === 'voices') ul.appendChild(colorize(h('li', { 'class': 'hv-rec-v' }, [h('b', { text: 'קולות שונים: ' }), e.item.text,
          h('ul', {}, e.item.voices.map(function (v) { return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(v.by) }), ' ' + v.text]), whoColor(v.by)); }))]), whoColor(e.item.by)));
      });
      sec.appendChild(ul); box.appendChild(sec);
    });
    if (H.people.length) box.appendChild(h('p', { 'class': 'hv-rec-legend' }, H.people.map(function (p) { return colorize(h('span', {}, [h('i', { 'class': 'dot' }), HV.personLabel(p)]), p.color); })));
    var msg = h('p', { 'class': 'small', role: 'status' });
    box.appendChild(h('div', { 'class': 'q-nav hv-exp' }, [
      h('button', { type: 'button', 'class': 'btn primary', onclick: function () { exportImage(msg); } }, ['תמונה באיכות גבוהה']),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { exportFile(msg); } }, ['קובץ קציר, להמשך']),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { window.print(); } }, ['הדפסה או PDF']), msg]));
    box.appendChild(h('p', { 'class': 'small quiet hv-noprint', text: 'חלק ריק לא מופיע ברשומה. בהדפסה בוחרים "שמירה כ־PDF" כדי לקבל קובץ PDF.' }));
    return box;
  }

  /* the map is drawn on a canvas: the same drawing serves the screen (1600 × 1200) and the export (4800 × 3600) */
  function loadImg(src) { return new Promise(function (ok) { if (!src) { ok(null); return; } var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function lines(ctx, t, maxW, max) {
    var w = String(t || '').split(/\s+/), L = [], c = '';
    w.forEach(function (x) { var n = (c + ' ' + x).trim(); if (ctx.measureText(n).width > maxW && c) { L.push(c); c = x; } else c = n; });
    if (c) L.push(c);
    if (max && L.length > max) { L = L.slice(0, max); L[max - 1] = L[max - 1].replace(/\s*\S*$/, '') + '…'; }
    return L;
  }
  /* keep a point outside the circle of the question: push it out along its own direction (or across the line it joins) */
  function outside(L, x, y, min, ps) {
    var dx = x - L.cx, dy = y - L.cy, d = Math.sqrt(dx * dx + dy * dy);
    if (d >= min) return { x: x, y: y };
    if (d < 1 && ps && ps.length > 1) { dx = -(ps[1].y - ps[0].y); dy = ps[1].x - ps[0].x; d = Math.sqrt(dx * dx + dy * dy); }
    if (d < 1) { dx = 1; dy = 0; d = 1; }
    return { x: L.cx + dx / d * min, y: L.cy + dy / d * min };
  }
  function layout(W, Hh, rows) {
    var cx = W / 2, cy = Hh * (0.47 - 0.045 * rows), list = ordered(), n = list.length, pos = {}, u = W / 1600;
    var rx = W * 0.39, ry = Hh * (0.35 - 0.045 * rows);
    /* the ring starts half a step past the top, so no trace sits right on the vertical axis of the question */
    list.forEach(function (t, i) { var a = -Math.PI / 2 + ((i + 0.5) / Math.max(1, n)) * Math.PI * 2; pos[t.id] = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }; });
    var L = { cx: cx, cy: cy, pos: pos, list: list, rq: 190 * u };
    H.threads.forEach(function (th) {
      var ps = th.ids.map(function (id) { return pos[id]; }).filter(Boolean);
      if (!ps.length) return;
      var mx = ps.reduce(function (s, p) { return s + p.x; }, 0) / ps.length, my = ps.reduce(function (s, p) { return s + p.y; }, 0) / ps.length;
      pos[th.id] = outside(L, mx + (cx - mx) * 0.3, my + (cy - my) * 0.3, L.rq + 60 * u, ps);
    });
    return L;
  }
  function drawMap(cv) {
    var W = cv.width, Hh = cv.height, u = W / 1600, ctx = cv.getContext('2d');
    var loose0 = H.items.filter(function (it) { return it.area === 'open' || !it.links.length; }).length;
    var bottomRows = Math.min(2, Math.ceil(Math.min(6, loose0) / 3));
    var L = layout(W, Hh, bottomRows), F = 'Heebo, Arial, sans-serif';
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return ready.then(function () { return Promise.all(L.list.map(function (t) { return loadImg(t.img); })); }).then(function (imgs) {
      ctx.fillStyle = '#F6F1E6'; ctx.fillRect(0, 0, W, Hh);
      ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      /* title */
      ctx.fillStyle = '#9A4E2C'; ctx.font = '500 ' + 26 * u + 'px ' + F; ctx.textAlign = 'right'; ctx.fillText('הקציר המשותף', W - 50 * u, 46 * u);
      ctx.fillStyle = '#5b6b7d'; ctx.font = '400 ' + 20 * u + 'px ' + F; ctx.fillText(new Date().toLocaleDateString('he-IL'), W - 50 * u, 78 * u);
      ctx.textAlign = 'center';
      var n = L.list.length, r = Math.max(18, Math.min(46, 46 * Math.sqrt(16 / Math.max(16, n)))) * u, obst = [];
      L.list.forEach(function (t) { var p = L.pos[t.id]; obst.push({ x: p.x, y: p.y + 10 * u, w: 2 * r + 60 * u, h: 2 * r + 70 * u }); });
      /* threads */
      H.threads.forEach(function (th) {
        var ps = th.ids.map(function (id) { return L.pos[id]; }).filter(Boolean), c = L.pos[th.id];
        if (!c) return;
        var col = th.marks.indexOf('tension') > -1 ? '#C0603F' : th.marks.indexOf('surprise') > -1 ? '#C9962B' : th.marks.indexOf('pattern') > -1 ? '#2f8f83' : '#3d6a9a';
        ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
        if (th.marks.indexOf('tension') > -1) ctx.setLineDash([14 * u, 10 * u]);
        ps.forEach(function (p) { ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.quadraticCurveTo((c.x + p.x) / 2 + (L.cy - p.y) * 0.08, (c.y + p.y) / 2 + (p.x - L.cx) * 0.08, p.x, p.y); ctx.stroke(); });
        ctx.restore();
        if (th.name) {
          ctx.font = '500 ' + 19 * u + 'px ' + F; var tw = Math.min(ctx.measureText(th.name).width, 300 * u) + 24 * u;
          ctx.fillStyle = '#FFFDF8'; ctx.strokeStyle = col; ctx.lineWidth = 2 * u; roundRect(ctx, c.x - tw / 2, c.y - 18 * u, tw, 36 * u, 18 * u); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1f3a5f'; ctx.fillText(lines(ctx, th.name, 290 * u, 1)[0], c.x, c.y + u);
          obst.push({ x: c.x, y: c.y, w: tw + 10 * u, h: 46 * u });
        } else { ctx.beginPath(); ctx.arc(c.x, c.y, 7 * u, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
      });
      /* the reading question at the centre */
      var rq = L.rq;
      ctx.beginPath(); ctx.arc(L.cx, L.cy, rq, 0, Math.PI * 2); ctx.fillStyle = '#0F2D4A'; ctx.fill();
      ctx.fillStyle = '#E6C056'; ctx.font = '500 ' + 18 * u + 'px ' + F; ctx.fillText(HV.TERM, L.cx, L.cy - rq * 0.62);
      ctx.fillStyle = '#F7F2E8'; ctx.font = '700 ' + 27 * u + 'px ' + F;
      var ql = lines(ctx, H.invite.q || '', rq * 1.6, 5); ql.forEach(function (l, i) { ctx.fillText(l, L.cx, L.cy - (ql.length - 1) * 17 * u + i * 34 * u - (H.invite.val ? 14 * u : 0)); });
      if (H.invite.val) { ctx.fillStyle = '#9fd3ca'; ctx.font = '400 ' + 18 * u + 'px ' + F; ctx.fillText(lines(ctx, 'הערך: ' + H.invite.val, rq * 1.5, 1)[0], L.cx, L.cy + rq * 0.6); }
      /* traces */
      L.list.forEach(function (t, i) {
        var p = L.pos[t.id], who = person(t.pid), col = who ? who.color : GROUP_C, im = imgs[i];
        ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, r + 5 * u, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fillStyle = '#FFFDF8'; ctx.fill();
        if (im) { ctx.clip(); var s = Math.max(2 * r / im.width, 2 * r / im.height); ctx.drawImage(im, p.x - im.width * s / 2, p.y - im.height * s / 2, im.width * s, im.height * s); }
        else { ctx.fillStyle = col; ctx.font = '700 ' + r * 0.8 + 'px ' + F; ctx.fillText(t.k === 'שאלה חדשה' ? '?' : t.k === 'קול' ? '♪' : '✎', p.x, p.y + r * 0.05); }
        ctx.restore();
        if (t.w && n <= 40) {
          ctx.fillStyle = '#1f3a5f'; ctx.font = '400 ' + 15 * u + 'px ' + F;
          var below = p.y >= L.cy, ll = lines(ctx, t.w, 170 * u, 2);
          ll.forEach(function (l, k) { ctx.fillText(l, p.x, below ? p.y + r + 20 * u + k * 19 * u : p.y - r - 16 * u - (ll.length - 1 - k) * 19 * u); });
        }
      });
      /* formulations sit near what they emerged from */
      var linked = [], loose = [];
      H.items.filter(function (it) { return it.area !== 'open'; }).forEach(function (it) { (it.links.length ? linked : loose).push(it); });
      var boxes = [];
      linked.forEach(function (it) {
        var ps = it.links.map(function (id) { return L.pos[id]; }).filter(Boolean); if (!ps.length) { loose.push(it); return; }
        var x = ps.reduce(function (s, p) { return s + p.x; }, 0) / ps.length, y = ps.reduce(function (s, p) { return s + p.y; }, 0) / ps.length;
        x = x + (L.cx - x) * 0.45; y = y + (L.cy - y) * 0.45;
        var o = outside(L, x, y, L.rq + 120 * u, ps); x = o.x; y = o.y;
        var bw = 250 * u, bh = 96 * u, x0 = x, y0 = y, all = boxes.concat(obst), top = 30 * u, bot = Hh - (bottomRows ? bottomRows * 100 * u + 40 * u : 40 * u);
        var free = function (cx2, cy2) {
          if (cx2 - bw / 2 < 20 * u || cx2 + bw / 2 > W - 20 * u || cy2 - bh / 2 < top || cy2 + bh / 2 > bot) return false;
          var ex = Math.max(Math.abs(cx2 - L.cx) - bw / 2, 0), ey = Math.max(Math.abs(cy2 - L.cy) - bh / 2, 0);
          if (ex * ex + ey * ey < (L.rq + 12 * u) * (L.rq + 12 * u)) return false;
          return !all.some(function (b) { return Math.abs(b.x - cx2) < (bw + b.w) / 2 && Math.abs(b.y - cy2) < (bh + b.h) / 2; });
        };
        /* look for the nearest free place on a widening spiral around the point between the sources */
        for (var k = 0; k < 160; k++) { var a2 = k * 0.7, d2 = k * 9 * u, cx3 = x0 + Math.cos(a2) * d2, cy3 = y0 + Math.sin(a2) * d2; if (free(cx3, cy3)) { x = cx3; y = cy3; break; } }
        boxes.push({ x: x, y: y, w: bw, h: bh });
        ctx.save(); ctx.strokeStyle = whoColor(it.by); ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5 * u; ctx.setLineDash([4 * u, 6 * u]);
        ps.forEach(function (p) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(p.x, p.y); ctx.stroke(); }); ctx.restore();
        card(ctx, it, x, y, bw, bh, u, F);
      });
      /* open questions and unlinked formulations along the bottom */
      var bottom = loose.concat(H.items.filter(function (it) { return it.area === 'open'; })).slice(0, 6);
      if (bottom.length) {
        var bw2 = (W - 100 * u) / Math.min(3, bottom.length) - 16 * u;
        bottom.forEach(function (it, i) { var col = i % 3, row = Math.floor(i / 3); card(ctx, it, W - 50 * u - bw2 / 2 - col * (bw2 + 16 * u), Hh - 70 * u - (Math.ceil(bottom.length / 3) - 1 - row) * 100 * u, bw2, 88 * u, u, F); });
      }
      /* who brought what */
      ctx.textAlign = 'right'; ctx.direction = 'rtl';
      var lx = W - 50 * u, ly = 116 * u;
      H.people.forEach(function (p, i) {
        ctx.beginPath(); ctx.arc(lx - 8 * u, ly + i * 28 * u, 8 * u, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill();
        ctx.fillStyle = '#1f3a5f'; ctx.font = '400 ' + 17 * u + 'px ' + F;
        ctx.fillText(lines(ctx, HV.personLabel(p), 220 * u, 1)[0], lx - 24 * u, ly + i * 28 * u);
      });
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8a96a3'; ctx.font = '400 ' + 15 * u + 'px ' + F; ctx.fillText(HV.PRINCIPLE, L.cx, Hh - 16 * u);
      return cv;
    });
  }
  function roundRect(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function card(ctx, it, x, y, bw, bh, u, F) {
    var col = whoColor(it.by);
    ctx.save(); ctx.fillStyle = '#FFFDF8'; ctx.strokeStyle = col; ctx.lineWidth = 3 * u;
    if (it.status === 'suggestion') ctx.setLineDash([8 * u, 6 * u]);
    roundRect(ctx, x - bw / 2, y - bh / 2, bw, bh, 14 * u); ctx.fill(); ctx.stroke(); ctx.restore();
    var type = it.area === 'create' ? HV.CREATE_TYPES[it.type] : it.area === 'open' ? HV.OPEN_TYPES[it.type] : it.area === 'notice' ? 'מה נעשה גלוי' : 'מה לקחנו';
    ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.fillStyle = '#9A4E2C'; ctx.font = '500 ' + 14 * u + 'px ' + F;
    ctx.fillText(type + ' · ' + whoLabel(it.by) + (it.status === 'suggestion' ? ' · הצעה' : '') + (it.diff ? ' · קולות שונים' : ''), x, y - bh / 2 + 18 * u);
    ctx.fillStyle = '#1f3a5f'; ctx.font = '500 ' + 17 * u + 'px ' + F;
    lines(ctx, it.text, bw - 24 * u, 3).forEach(function (l, k) { ctx.fillText(l, x, y - bh / 2 + 42 * u + k * 21 * u); });
  }

  /* ---------------------------------------------------------------- export, save */
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function exportImage(msg) {
    msg.textContent = 'מכין תמונה באיכות גבוהה…';
    var cv = document.createElement('canvas'); cv.width = 4800; cv.height = 3600;
    drawMap(cv).then(function () {
      cv.toBlob(function (b) {
        if (!b) { msg.textContent = 'לא הצלחתי להכין תמונה כאן.'; return; }
        HV.saveBlob(b, 'קציר-משותף-' + stamp() + '.png', 'הקציר המשותף').then(function (how) { msg.textContent = how === 'cancelled' ? '' : 'התמונה מוכנה (4800 × 3600).'; });
      }, 'image/png');
    }).catch(function () { msg.textContent = 'לא הצלחתי להכין תמונה כאן.'; });
  }
  function exportFile(msg) {
    var blob = new Blob([JSON.stringify(HV.harvestFile(H))], { type: 'application/json' });
    HV.saveBlob(blob, 'קציר-משותף-' + stamp() + '.json', 'קובץ קציר').then(function (how) {
      msg.textContent = how === 'cancelled' ? '' : 'קובץ הקציר מוכן. במפגש הבא פותחים אותו כאן ב"לפתוח קובץ קציר, ולהמשיך".';
    });
  }
  var saveT = null;
  function scheduleSave() { if (!UI.save) return; clearTimeout(saveT); saveT = setTimeout(saveNow, 500); }
  function saveNow() {
    if (!UI.save) return Promise.resolve();
    var rec = { savedAt: Date.now() + '-' + Math.random().toString(36).slice(2, 7), data: HV.harvestFile(H) };
    return HV.store.putVerified('harvest:' + H.invite.id, rec).then(function () {
      UI.saveMsg = 'נשמר במכשיר הזה, ' + new Date().toTimeString().slice(0, 5) + '.'; var m = $('#hv-save-msg'); if (m) m.textContent = UI.saveMsg;
    }).catch(function () { UI.save = false; UI.saveMsg = 'השמירה לא הצליחה בדפדפן הזה. הקציר נשאר בדף, ואפשר לייצא קובץ קציר.'; render(); });
  }
  function keepBlock() {
    var cb = h('input', { type: 'checkbox', id: 'hv-save-on' }); cb.checked = UI.save;
    cb.addEventListener('change', function () {
      if (cb.checked) { UI.save = true; UI.saveMsg = 'שומר…'; saveNow().then(render); }
      else { UI.save = false; clearTimeout(saveT); HV.store.del('harvest:' + H.invite.id).then(function () { UI.saveMsg = 'השמירה כבויה, ומה שנשמר נמחק מהמכשיר.'; render(); }).catch(function () { render(); }); }
    });
    var msg = h('span', { 'class': 'small', role: 'status' });
    return h('section', { 'class': 'hv-keep hv-noprint', 'aria-label': 'שמירה ויצוא' }, [
      h('p', { 'class': 'hv-privacy', text: 'שום דבר לא נשלח מהמכשיר שלך. אם תבחרו, הקציר יישמר רק במכשיר הזה, ותוכלו למחוק אותו בכל רגע.' }),
      h('div', { 'class': 'q-nav' }, [
        h('label', { 'class': 'hv-toggle', 'for': 'hv-save-on' }, [cb, h('span', { text: 'לשמור במכשיר הזה' })]),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () {
          clearTimeout(saveT); UI.save = false;
          HV.store.wipe('harvest:').then(function () { UI.saveMsg = 'כל הקצירים נמחקו מהמכשיר הזה. מה שעל המסך נשאר עד שתסגרו את הדף.'; UI.savedList = []; render(); })
            .catch(function () { UI.saveMsg = 'לא הצלחתי לגשת לזיכרון הדפדפן.'; render(); });
        } }, ['למחוק מהמכשיר']),
        h('span', { id: 'hv-save-msg', 'class': 'small', role: 'status', text: UI.saveMsg })]),
      h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn', onclick: function () { exportFile(msg); } }, ['קובץ קציר, להמשך']),
        h('button', { type: 'button', 'class': 'btn', 'aria-pressed': UI.proj ? 'true' : 'false', onclick: function () {
          UI.proj = !UI.proj;
          try { if (UI.proj && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); else if (!UI.proj && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
          render(); } }, [UI.proj ? 'לצאת ממצב הקרנה' : 'מצב הקרנה, לשיתוף מסך']), msg])]);
  }

  window.addEventListener('beforeprint', function () { if (H && UI.area !== 'record') { UI.area = 'record'; render(); } });
  start();
})();
