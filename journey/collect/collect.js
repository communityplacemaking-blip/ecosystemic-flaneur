/* The participant's collection space (07.12, creator's review): a tool of the shared harvest only, separate from the
   personal wanderer's companion. The reading question, a pocket, stops, and choosing what to bring to the harvest.
   Everything stays in this browser. Saving on this device is offered once, at the first trace, and is never on by itself. */
(function () {
  'use strict';
  var HV = window.EF_HV, h = HV.h;
  var app = document.getElementById('cl-app');
  var $ = function (s) { return document.querySelector(s); };
  if (!app) return;

  var INV = HV.inviteFromHash(location.hash);
  if (!INV) {
    app.appendChild(h('div', { 'class': 'hv-form' }, [
      h('p', { text: 'הקישור הזה לא כולל הזמנה לשוטטות משותפת, או שהוא נקטע בדרך.' }),
      h('p', { 'class': 'small', text: 'בקשו מקורא התהליך את קישור ההזמנה המלא, או סרקו שוב את קוד ה-QR.' }),
      h('p', {}, [h('a', { 'class': 'btn', href: '../' }, ['לצאת לשוטט לבד'])])]));
    return;
  }

  /* kinds: four at hand, four more behind "עוד". None of them is a category one must use. */
  var MAIN = ['צילום', 'קול', 'מילה', 'סיפור'];
  var MORE = ['תצפית', 'משהו ששמעתי', 'שאלה חדשה', 'אה אה!'];
  var PH = { 'מילה': 'מילה או משפט קצר', 'סיפור': 'מה קרה, את מי פגשתי', 'תצפית': 'מה ראיתי, ומה זה אומר לי',
    'משהו ששמעתי': 'מה שמעתי, אם אפשר במילים של מי שאמר', 'שאלה חדשה': 'איזו שאלה חדשה עלתה בדרך?', 'אה אה!': 'מה הבנתי פתאום? (לא חובה)' };
  var ICO = { 'צילום': '◉', 'קול': '♪', 'מילה': 'א', 'סיפור': '❝', 'סיפור או מפגש': '❝', 'תצפית': '◎', 'משהו ששמעתי': '“', 'שאלה חדשה': '?', 'אה אה!': '!' };
  var REC_MAX = 30;   // seconds; a voice trace stays light enough to send

  var S = { c: { invite: INV.invite, name: '', stops: ['תחנה 1'], at: 0, traces: [] },
    open: null, more: false, view: null, save: false, asked: false, saveMsg: '', share: {}, ending: false, dirty: false, sent: false, del: null };
  var KEY = 'collect:' + S.c.invite.id;
  function now5() { return new Date().toTimeString().slice(0, 5); }

  /* ---------------------------------------------------------------- saving on this device (opt-in) */
  var saveT = null;
  function changed() { S.dirty = true; S.sent = false; if (S.save) { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); } }
  function snapshot() {
    return { savedAt: Date.now() + '-' + Math.random().toString(36).slice(2, 7), invite: S.c.invite, name: S.c.name,
      stops: S.c.stops.slice(), at: S.c.at, traces: S.c.traces.map(function (t) { return { id: t.id, k: t.k, w: t.w, t: t.t, stop: t.stop, img: t.img || '', au: t.au || '' }; }) };
  }
  function restore(d) {
    S.c.name = typeof d.name === 'string' ? d.name : '';
    S.c.stops = Array.isArray(d.stops) && d.stops.length ? d.stops.map(function (x) { return HV.str(String(x), 60); }) : ['תחנה 1'];
    S.c.at = Math.min(Math.max(0, d.at | 0), S.c.stops.length - 1);
    S.c.traces = (Array.isArray(d.traces) ? d.traces : []).map(function (t) {
      var c = HV.cleanTrace(t); if (c) c.stop = c.stop || ''; return c; }).filter(Boolean);
  }
  function saveNow() {
    if (!S.save) return Promise.resolve();
    return HV.store.putVerified(KEY, snapshot()).then(function () {
      S.dirty = false; S.saveMsg = 'נשמר במכשיר הזה, ' + now5() + '.'; setMsg();
    }).catch(function () {
      S.save = false; S.saveMsg = 'השמירה לא הצליחה בדפדפן הזה (אולי גלישה פרטית או מקום מלא). הליקוט נשאר בדף בלבד, ואפשר ליצור ממנו קובץ בסוף.'; render();
    });
  }
  function setMsg() { var m = $('#save-msg'); if (m) m.textContent = S.saveMsg || ''; var c = $('.cl-count'); if (c) c.textContent = countText(); var st = $('.cl-saved'); if (st) { st.textContent = stateText(); st.classList.toggle('on', !!S.save && !S.dirty); } }
  /* "saved" is said only after the write was read back */
  function stateText() { return !S.save ? 'בדף הזה בלבד' : S.dirty ? 'שומר…' : 'נשמר במכשיר הזה'; }
  function turnOn() { S.dirty = true; S.save = true; S.asked = true; S.saveMsg = 'שומר…'; render(); saveNow().then(render); }
  function turnOff() {
    S.save = false; S.asked = true; clearTimeout(saveT);
    HV.store.del(KEY).then(function () { return HV.store.get(KEY); }).then(function (x) {
      S.saveMsg = x ? 'לא הצלחתי למחוק. נסו "למחוק מהמכשיר".' : 'השמירה כבויה, ומה שנשמר נמחק מהמכשיר. מה שעל המסך נשאר עד שתסגרו את הדף.'; render();
    }).catch(function () { S.saveMsg = 'השמירה כבויה.'; render(); });
  }
  /* nothing is lost without a warning: closing or reloading the page with traces that live only in the page asks first */
  window.addEventListener('beforeunload', function (e) {
    if (!S.c.traces.length || S.sent) return;
    if (S.save && !S.dirty) return;
    e.preventDefault(); e.returnValue = '';
  });

  /* ---------------------------------------------------------------- the pocket */
  function add(t) {
    t.id = HV.uid('t'); t.t = now5(); t.stop = S.c.stops[S.c.at] || '';
    S.c.traces.push(t); S.open = null; changed(); render();
    var c = $('.cl-count'); if (c) c.focus();
  }
  var REC = null;
  function photo(e) {
    var fl = e.target.files[0]; e.target.value = ''; if (!fl) return;
    var url = URL.createObjectURL(fl);
    HV.shrinkImage(url, 1400, 0.8).then(function (img) { URL.revokeObjectURL(url); if (img) add({ k: 'צילום', w: '', img: img }); else msg('לא הצלחתי לקרוא את הצילום.'); });
  }
  function msg(t) { var m = $('#cl-msg'); if (m) m.textContent = t; }
  function recToggle(btn) {
    if (REC) { try { REC.stop(); } catch (e) {} return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { msg('אי אפשר להקליט בדפדפן הזה. אפשר לכתוב מילה או סיפור.'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      var ch = [], mr = new MediaRecorder(st); REC = mr; btn.textContent = 'לעצור'; btn.classList.add('on'); msg('מקליט, עד ' + REC_MAX + ' שניות.');
      var cap = setTimeout(function () { try { mr.stop(); } catch (e) {} }, REC_MAX * 1000);
      mr.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
      mr.onstop = function () {
        clearTimeout(cap); st.getTracks().forEach(function (t) { t.stop(); }); REC = null; msg('');
        HV.blobToDataUrl(new Blob(ch, { type: mr.mimeType || 'audio/webm' })).then(function (d) {
          if (HV.safeAudio(d)) add({ k: 'קול', w: '', au: d }); else { msg('ההקלטה לא נשמרה. אפשר לנסות שוב, קצר יותר.'); render(); }
        });
      };
      mr.start();
    }).catch(function () { msg('לא ניתן אישור למיקרופון. אפשר לכתוב מילה או סיפור.'); });
  }
  function kindButton(k, big) {
    var on = S.open === k;
    return h('button', { type: 'button', 'class': (big ? 'cl-k big' : 'cl-k') + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-expanded': PH[k] ? (on ? 'true' : 'false') : null, onclick: function (e) {
      if (k === 'צילום') { $('#cl-file').click(); return; }
      if (k === 'קול') { recToggle(e.currentTarget); return; }
      S.open = on ? null : k; render(); var t = $('#cl-text'); if (t) t.focus();
    } }, [h('i', { 'aria-hidden': 'true', text: ICO[k] }), h('span', { text: k })]);
  }
  function here() { return S.c.traces.filter(function (t) { return t.stop === S.c.stops[S.c.at]; }).length; }
  /* the first screen: the stop, four actions at hand, a new stop, and everything else behind "עוד" */
  function pocket() {
    var box = h('section', { 'class': 'cl-pocket', 'aria-labelledby': 'cl-pocket-h' }, [
      h('h2', { id: 'cl-pocket-h', 'class': 'sr', text: 'הכיס' }),
      h('p', { 'class': 'cl-stop' }, [h('b', { text: S.c.stops[S.c.at] }), h('span', { 'class': 'small', text: here() ? here() + ' עקבות כאן' : 'עוד אין עקבות כאן' })]),
      h('div', { 'class': 'cl-kinds', role: 'group', 'aria-label': 'מה ללקט' }, MAIN.map(function (k) { return kindButton(k, true); })),
      h('div', { 'class': 'cl-row' }, [
        h('button', { type: 'button', 'class': 'btn cl-next', onclick: function () {
          S.c.stops.push('תחנה ' + (S.c.stops.length + 1)); S.c.at = S.c.stops.length - 1; S.open = null; changed(); render(); msg('תחנה חדשה: ' + S.c.stops[S.c.at]); } }, ['המשכתי ללכת · תחנה חדשה']),
        h('button', { type: 'button', 'class': 'btn cl-more-b', 'aria-expanded': S.more ? 'true' : 'false', onclick: function () { S.more = !S.more; if (!S.more && MORE.indexOf(S.open) >= 0) S.open = null; render(); } }, [S.more ? 'פחות' : 'עוד'])]),
      h('input', { type: 'file', id: 'cl-file', accept: 'image/*', capture: 'environment', hidden: true, onchange: photo })]);
    if (S.more) {
      var tab = function (v, label) { var on = S.view === v; return h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { S.view = on ? null : v; render(); var e = $('#cl-view'); if (e && !on) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, [label]); };
      box.appendChild(h('div', { 'class': 'cl-morebox' }, [
        h('div', { 'class': 'cl-kinds cl-more', role: 'group', 'aria-label': 'עוד סוגי עקבות, אם רוצים' }, MORE.map(function (k) { return kindButton(k, false); })),
        h('div', { 'class': 'chips', role: 'group', 'aria-label': 'עוד' }, [tab('all', 'כל העקבות (' + S.c.traces.length + ')'), tab('share', 'לבחור מה לשתף'), tab('save', 'פרטיות ושמירה')])]));
    }
    if (S.open) {
      var k = S.open, ta = h('textarea', { id: 'cl-text', 'class': 'ans small', rows: k === 'מילה' ? 1 : 3, placeholder: PH[k], 'aria-label': k, maxlength: HV.LIM.text });
      box.appendChild(h('div', { 'class': 'cl-note' }, [ta, h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn primary', onclick: function () { var v = ta.value.trim(); if (!v && k !== 'אה אה!') { ta.focus(); return; } add({ k: k, w: v }); } }, ['לשים בכיס']),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.open = null; render(); } }, ['ביטול'])])]));
    }
    box.appendChild(h('p', { id: 'cl-msg', 'class': 'small', role: 'status' }));
    return box;
  }
  /* the last three, small, so one sees that something was gathered */
  function recent() {
    var ts = S.c.traces.slice(-3).reverse();
    if (!ts.length) return h('p', { 'class': 'small quiet cl-hint', text: 'מה שעוצר אתכם בדרך. גם מה שנראה לא קשור עשוי להתברר כחשוב.' });
    return h('section', { 'class': 'cl-recent', 'aria-label': 'אחרון שנאסף' }, [h('p', { 'class': 'small quiet', text: 'אחרון שנאסף' }),
      h('div', { 'class': 'cl-thumbs' }, ts.map(function (t) {
        return h('div', { 'class': 'cl-th k-' + (t.img ? 'img' : t.au ? 'au' : 'w') }, [t.img ? h('img', { src: t.img, alt: 'צילום' }) : t.au ? h('span', { 'aria-label': 'הקלטה', text: '♪' }) : h('span', { text: (t.w || t.k).slice(0, 24) })]);
      })),
      h('p', { 'class': 'cl-count small', tabindex: '-1', text: countText() })]);
  }
  function countText() {
    var n = S.c.traces.length;
    return (n ? 'בכיס ' + n + ' · ' : '') + (S.save ? 'נשמר גם במכשיר הזה.' : 'בדף הזה בלבד, אלא אם תבחרו לשמור במכשיר.');
  }

  /* asked once, at the first trace: keep it on this device? (off unless chosen) */
  function askSave() {
    return h('section', { 'class': 'cl-ask', 'aria-labelledby': 'ask-h' }, [
      h('h2', { id: 'ask-h', text: 'לשמור את הליקוט במכשיר הזה?' }),
      h('p', { 'class': 'hv-privacy', text: HV.PRIVACY }),
      h('p', { 'class': 'small', text: 'בלי שמירה, הליקוט חי רק בדף הפתוח. אם הטלפון יסגור את הדפדפן בדרך, הוא עלול להיעלם.' }),
      h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn primary', onclick: turnOn }, ['כן, לשמור במכשיר הזה']),
        h('button', { type: 'button', 'class': 'btn', onclick: function () { S.asked = true; render(); } }, ['לא, רק בדף'])])]);
  }

  function list() {
    var ts = S.c.traces.slice().reverse();
    var box = h('section', { 'class': 'cl-list-w', 'aria-labelledby': 'cl-list-h' }, [
      h('h2', { id: 'cl-list-h', 'class': 'cl-sub', text: 'כל העקבות' })]);
    if (!ts.length) { box.appendChild(h('p', { 'class': 'small quiet', text: 'מה שעוצר אתכם בדרך. גם מה שנראה לא קשור עשוי להתברר כחשוב.' })); return box; }
    box.appendChild(h('ul', { 'class': 'sh-list cl-list' }, ts.map(function (t) {
      var armed = S.del === t.id;
      return h('li', {}, [h('div', { 'class': 'cl-tr' }, [
        t.img ? h('img', { src: t.img, alt: '' }) : h('i', { 'class': 'sh-ic', 'aria-hidden': 'true', text: ICO[t.k] || '✎' }),
        h('span', {}, [h('b', { text: t.k }), t.w ? ' ' + t.w : '', t.au ? h('audio', { controls: true, preload: 'none', src: t.au }) : null,
          h('small', { text: ' ' + t.t + (t.stop ? ' · ' + t.stop : '') })]),
        h('button', { type: 'button', 'class': 'linkish hv-del' + (armed ? ' armed' : ''), 'aria-label': armed ? 'לחיצה נוספת מוחקת' : 'להוציא מהכיס: ' + t.k, onclick: function () {
          if (!armed) { S.del = t.id; render(); return; }
          S.c.traces = S.c.traces.filter(function (x) { return x.id !== t.id; }); delete S.share[t.id]; S.del = null; changed(); render(); } },
          [armed ? 'למחוק?' : '×'])])]);
    })));
    return box;
  }

  function saveBlock() {
    var cb = h('input', { type: 'checkbox', id: 'save-on' }); cb.checked = !!S.save;
    cb.addEventListener('change', function () { if (cb.checked) turnOn(); else turnOff(); });
    var wipeB = h('button', { type: 'button', 'class': 'linkish', onclick: function () {
      clearTimeout(saveT); S.save = false; S.asked = true;
      HV.store.wipe('collect:').then(function () { S.saveMsg = 'כל הליקוטים נמחקו מהמכשיר הזה. מה שעל המסך נשאר עד שתסגרו את הדף.'; render(); })
        .catch(function () { S.saveMsg = 'במכשיר הזה לא נשמר ליקוט, או שלא הצלחתי לגשת לזיכרון הדפדפן.'; render(); });
    } }, ['למחוק מהמכשיר']);
    return h('section', { 'class': 'hv-save', 'aria-labelledby': 'save-h' }, [
      h('h2', { id: 'save-h', 'class': 'cl-sub', text: 'שמירה ופרטיות' }),
      h('p', { 'class': 'hv-privacy', text: HV.PRIVACY }),
      h('label', { 'class': 'hv-toggle', 'for': 'save-on' }, [cb, h('span', { text: 'לשמור במכשיר הזה' })]),
      h('details', { 'class': 'q-more' }, [h('summary', { text: 'מה זה אומר?' }),
        h('p', { 'class': 'small', text: 'כשהשמירה פועלת, הליקוט נשמר בזיכרון של הדפדפן הזה בלבד, ולא בשרת ולא בחשבון. אם תפתחו שוב את קישור ההזמנה באותו דפדפן, הליקוט יחזור. בגלישה פרטית, או אם ינוקו נתוני האתר בדפדפן, הוא יימחק. כיבוי השמירה מוחק את מה שנשמר.' })]),
      h('p', { 'class': 'q-nav' }, [wipeB, h('span', { id: 'save-msg', 'class': 'small', role: 'status', text: S.saveMsg || '' })])]);
  }

  /* ---------------------------------------------------------------- choosing what to bring to the harvest */
  function shareBlock() {
    var all = S.c.traces, chosen = all.filter(function (t) { return S.share[t.id]; });
    var box = h('section', { 'class': 'hv-share cl-share', id: 'cl-end', 'aria-labelledby': 'sh-h' }, [
      h('h2', { id: 'sh-h', text: 'להביא לקציר' }),
      h('p', { 'class': 'small', text: 'בוחרים מה מהליקוט שלך יגיע לקציר המשותף. שום עקבה לא מסומנת מראש. מה שלא תבחרו נשאר רק אצלך.' })]);
    if (!all.length) { box.appendChild(h('p', { 'class': 'small quiet', text: 'עוד אין עקבות בכיס.' })); return box; }
    var m = h('p', { 'class': 'small', role: 'status' });
    box.appendChild(h('p', { 'class': 'q-nav' }, [
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { all.forEach(function (t) { S.share[t.id] = true; }); render(); focusCount(); } }, ['לבחור הכול']),
      chosen.length ? h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.share = {}; render(); focusCount(); } }, ['לנקות את הבחירה']) : null,
      h('span', { 'class': 'small', id: 'sh-count', text: 'נבחרו ' + chosen.length + ' מתוך ' + all.length })]));
    box.appendChild(h('ul', { 'class': 'sh-list' }, all.map(function (t) {
      var cb = h('input', { type: 'checkbox', id: 'sh-' + t.id, 'aria-label': 'לשתף: ' + t.k + (t.w ? ', ' + t.w : '') });
      cb.checked = !!S.share[t.id];
      cb.addEventListener('change', function () { if (cb.checked) S.share[t.id] = true; else delete S.share[t.id]; render(); var c = $('#sh-' + t.id); if (c) c.focus(); });
      return h('li', { 'class': S.share[t.id] ? 'on' : '' }, [h('label', { 'for': 'sh-' + t.id }, [cb,
        t.img ? h('img', { src: t.img, alt: '' }) : h('i', { 'class': 'sh-ic', 'aria-hidden': 'true', text: ICO[t.k] || '✎' }),
        h('span', {}, [h('b', { text: t.k }), t.w ? ' ' + t.w : '', t.au ? h('small', { text: ' · הקלטה' }) : null, h('small', { text: ' ' + t.t + (t.stop ? ' · ' + t.stop : '') })])])]);
    })));
    var nm = h('input', { type: 'text', id: 'sh-name', 'class': 'ans small', maxlength: 60, placeholder: 'שם או כינוי, לא חובה', autocomplete: 'off' });
    nm.value = S.c.name;
    nm.addEventListener('input', function () { S.c.name = nm.value; changed(); });
    box.appendChild(h('label', { 'class': 'inv-l', 'for': 'sh-name', text: 'איך תופיעו בקציר?' }));
    box.appendChild(nm);
    box.appendChild(h('p', { 'class': 'small quiet', text: 'בלי שם תופיעו כ"משוטט/ת" ומספר.' }));
    var go = h('button', { type: 'button', 'class': 'btn primary', disabled: !chosen.length, onclick: function () { makeFile(chosen, m, go); } }, ['ליצור קובץ עקבות']);
    box.appendChild(h('div', { 'class': 'q-nav' }, [go]));
    box.appendChild(m);
    box.appendChild(h('p', { 'class': 'small quiet', text: 'את הקובץ שולחים לקורא התהליך בעצמכם, בוואטסאפ, במייל או בכל דרך אחרת. האתר לא שולח אותו לשום מקום.' }));
    return box;
  }
  function focusCount() { var c = $('#sh-count'); if (c) { c.setAttribute('tabindex', '-1'); c.focus(); } }
  function makeFile(chosen, m, btn) {
    btn.disabled = true; m.textContent = 'מכין את הקובץ…';
    var F = HV.makeTraceFile({ invite: S.c.invite, name: S.c.name, traces: chosen });
    var blob = new Blob([JSON.stringify(F)], { type: 'application/json' });
    var name = HV.fileName('עקבות-' + (S.c.name || 'משוטט')) + '.json', mb = (blob.size / 1048576).toFixed(1);
    HV.saveBlob(blob, name, 'עקבות לקציר').then(function (how) {
      if (how !== 'cancelled') S.sent = true;
      m.textContent = how === 'cancelled' ? 'השליחה בוטלה. אפשר לנסות שוב.' :
        'הקובץ מוכן: ' + F.traces.length + ' עקבות, ' + mb + ' מגה. ' + (how === 'shared' ? 'נשלח דרך חלון השיתוף שבחרתם.' : 'הוא ירד למכשיר (בתיקיית ההורדות). משם שולחים אותו לקורא התהליך.');
    }).catch(function () { m.textContent = 'לא הצלחתי להכין את הקובץ בדפדפן הזה.'; })
      .then(function () { btn.disabled = false; });
  }

  /* ---------------------------------------------------------------- the page */
  function render() {
    var y = window.scrollY, act = document.activeElement && document.activeElement.id;
    app.innerHTML = '';
    var state = h('p', { 'class': 'cl-saved' + (S.save && !S.dirty ? ' on' : ''), role: 'status', text: stateText() });
    app.appendChild(HV.topBar(S.c.invite, { kicker: HV.TERM, extra: state }));
    app.appendChild(pocket());
    if (S.c.traces.length && !S.asked && !S.save) app.appendChild(askSave());
    app.appendChild(recent());
    if (S.c.traces.length && S.view !== 'share') app.appendChild(h('p', { 'class': 'cl-end-b' }, [h('button', { type: 'button', 'class': 'linkish', onclick: function () {
      S.view = 'share'; render(); var e = $('#sh-h'); if (e) { e.setAttribute('tabindex', '-1'); e.focus(); e.scrollIntoView({ block: 'start' }); } } }, ['סיימתי לשוטט: לבחור מה להביא לקציר'])]));
    var view = S.view === 'all' ? list() : S.view === 'share' ? shareBlock() : S.view === 'save' ? saveBlock() : null;
    if (view) { view.id = view.id || 'cl-view'; app.appendChild(h('div', { id: 'cl-view' }, [view])); }
    var wb = $('.wb'); if (wb) document.documentElement.style.setProperty('--hdr', wb.offsetHeight + 'px');
    window.scrollTo(0, y);
    if (act) { var el = document.getElementById(act); if (el && el !== document.activeElement && /^(sh-|save-on|cl-text)/.test(act)) try { el.focus({ preventScroll: true }); } catch (e) {} }
  }

  document.title = 'מרחב הליקוט | המשוטט · The Ecosystemic Flâneur';
  render();
  /* a collection saved earlier on this device, for this invitation, comes back */
  HV.store.get(KEY).then(function (d) {
    if (!d) return;
    restore(d); S.save = true; S.asked = true; S.dirty = false; S.saveMsg = 'הליקוט ששמרתם במכשיר הזה חזר.'; render();
  }).catch(function () {});
})();
