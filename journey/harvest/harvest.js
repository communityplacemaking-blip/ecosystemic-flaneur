/* The facilitator's harvest space, Harvest 2.0 (07.12, the creator's approved architecture).
   The group meets its traces on one wall: they move freely, gather into named islands, and lines mark a connection,
   a recurring pattern, a tension, a contradiction or a surprise. Participants answer one another's traces with short
   echoes, each person writing their own. Six open harvest questions ("שאלות הקציר"), unnumbered and in any order, and a
   small compass of the seven movements for the facilitator: a reference, never a sequence, and nothing is classified by it. The final map holds several discoveries side by side, the traces that stayed on their own, and what
   remains open. The group makes the meaning: nothing here interprets, sorts, ranks or connects by itself.
   Everything runs in this browser. Files are opened locally; nothing is sent. Local saving is opt-in. */
(function () {
  'use strict';
  var HV = window.EF_HV, h = HV && HV.h;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $('#hv-app');
  if (!app || !HV) return;

  var H = null;
  var UI = { view: 'wall', side: null, sel: [], rel: null, focus: null, speaker: 'group', echoBy: null, echoKind: 'touched', relKind: 'connection',
    cap: null, ctype: {}, links: [], moves: [], compass: false, intro: true, tip: '', tour: null, draft: {}, qOpen: false, proj: false, zoom: 0, scroll: null, save: false, saveMsg: '', fileMsgs: [], savedList: null, toast: '' };
  var GROUP_C = '#C8963E', FACIL_C = '#8A96A3';
  var ISLAND_C = ['#6E7B4F', '#B5653F', '#4F6D8C', '#C8963E', '#6B4E3A', '#7A5C8E', '#3F7F78', '#A0526B'];
  var REL_STYLE = { connection: ['#14304D', '', 2], pattern: ['#5E6B3F', '', 3], tension: ['#B5653F', '10 7', 2.5], contradiction: ['#8E3B22', '16 5 3 5', 2.5], surprise: ['#4F6D8C', '2 6', 3] };
  var CAPTURE = {
    notice: ['+ תגלית', 'מה נעשה גלוי', HV.NOTICE_TYPES, 'insight'],
    question: ['+ שאלה', 'שאלה פתוחה', null, 'question'],
    disagreement: ['+ מחלוקת', 'מחלוקת', null, 'disagreement'],
    growing: ['+ משהו שמתחיל לצמוח', 'מה מתחיל לצמוח', { possibility: 'אפשרות', action: 'משהו שנרצה לעשות', question: 'שאלה חדשה' }, 'possibility']
  };
  var phoneMq = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false };
  function isPhone() { return !!phoneMq.matches; }
  if (phoneMq.addEventListener) phoneMq.addEventListener('change', function () { if (H) render(); });

  /* ---------------------------------------------------------------- helpers */
  function person(pid) { return H.people.filter(function (p) { return p.id === pid; })[0]; }
  function traceById(id) { return H.traces.filter(function (t) { return t.id === id; })[0]; }
  function islandById(id) { return H.threads.filter(function (t) { return t.id === id; })[0]; }
  function islandColor(th) { var i = H.threads.indexOf(th); return ISLAND_C[(i < 0 ? 0 : i) % ISLAND_C.length]; }
  function whoLabel(by) { if (by === 'group') return 'הקבוצה'; if (by === 'facil') return 'קורא התהליך'; var p = person(String(by).slice(2)); return p ? HV.personLabel(p) : 'הקבוצה'; }
  function whoColor(by) { if (by === 'group') return GROUP_C; if (by === 'facil') return FACIL_C; var p = person(String(by).slice(2)); return p ? p.color : GROUP_C; }
  function statusLabel(x) { return x.status === 'suggestion' ? 'הצעה' : x.status === 'ours' ? 'שלנו' : 'קול של ' + whoLabel(x.by); }
  function shortText(t, n) { t = String(t || ''); n = n || 60; return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function traceLabel(t) { return t.w ? shortText(t.w, 40) : t.k; }
  function echoesOf(tid) { return H.echoes.filter(function (e) { return e.tid === tid; }); }
  function islandsOf(tid) { return H.threads.filter(function (th) { return th.ids.indexOf(tid) > -1; }); }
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
  function kindOf(t) {
    if (t.img) return 'img';
    if (t.au) return 'au';
    if (t.k === 'שאלה חדשה') return 'q';
    if (t.k === 'מילה' && t.w && t.w.length <= 22) return 'word';
    if (/^(סיפור|סיפור או מפגש|משהו ששמעתי|מילה ששמעתי)$/.test(t.k)) return 'story';
    return 'note';
  }
  function moveNames(ks) { return HV.okMoves(ks).map(function (k) { return HV.SEVEN.filter(function (m) { return m.k === k; })[0].name; }); }
  /* optional: a contribution may touch none, one or several of the seven movements. Nothing is chosen by default. */
  function moveChips(cur, onToggle) {
    return h('div', { 'class': 'chips hv-mvchips', role: 'group', 'aria-label': 'תנועות (לא חובה)' }, HV.SEVEN.map(function (m) {
      var on = cur.indexOf(m.k) > -1;
      return h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { onToggle(m.k); } }, [m.name]);
    }));
  }
  function flip(arr, k) { var i = arr.indexOf(k); if (i > -1) arr.splice(i, 1); else arr.push(k); return arr; }
  /* the six harvest questions: open prompts, unnumbered, none chosen until the facilitator opens one */
  function harvestQs(cls) {
    var box = h('div', { 'class': 'hv-hq ' + (cls || '') }, [h('p', { 'class': 'hv-rail-k', text: 'שאלות הקציר' }),
      h('p', { 'class': 'small quiet hv-hq-note', text: 'שאלות פתוחות, בכל סדר ולפי הצורך. לא שלבים.' })]);
    HV.HQ.forEach(function (q) {
      var on = H.q === q.k;
      box.appendChild(h('button', { type: 'button', 'class': 'hv-mv' + (on ? ' on' : ''), 'aria-expanded': on ? 'true' : 'false', onclick: function () { H.q = on ? '' : q.k; changed(); } }, [h('span', { text: q.name })]));
      if (on) box.appendChild(h('div', { 'class': 'hv-qs' }, [h('ul', {}, q.qs.map(function (x) { return h('li', { text: x }); })),
        h('p', { 'class': 'small quiet', text: 'לא חובה. המנחה בוחר אם ומתי לשאול.' })]));
    });
    return box;
  }
  /* the compass of the seven movements: an optional reference for the facilitator, folded by default */
  function compass() {
    var d = h('details', { 'class': 'hv-compass', open: UI.compass ? true : null }, [h('summary', { text: 'מצפן שבע התנועות, למנחה' })]);
    d.addEventListener('toggle', function () { UI.compass = d.open; });
    d.appendChild(h('p', { 'class': 'small', text: 'שפת הגישה, לא ניווט ולא רצף. אין חובה להשתמש בו, ואין חובה לשייך שום דבר לתנועה.' }));
    d.appendChild(h('p', { 'class': 'small hv-cmp-w', text: 'השוטטות ממשיכה גם בקציר: עכשיו בין עקבות, נקודות מבט ומשמעויות שמתהוות.' }));
    d.appendChild(h('ul', { 'class': 'hv-cmp' }, HV.SEVEN.map(function (m) {
      return h('li', { 'class': 'cmp-' + m.k }, [h('b', { text: m.name }), h('span', { 'class': 'small', text: ' ' + m.line }),
        m.qs.length ? h('ul', { 'class': 'hv-cmp-q small' }, m.qs.map(function (x) { return h('li', { text: x }); })) : null]);
    })));
    d.appendChild(h('p', { 'class': 'small quiet', text: 'השאלות כאן אופציונליות, ואינן שלב חובה.' }));
    return d;
  }
  function setSel(ids) { if (ids.length) UI.tip = ''; UI.sel = ids; UI.rel = null; if (UI.side !== 'capture') UI.side = ids.length ? 'sel' : (UI.side === 'sel' ? null : UI.side); }
  function toggleSel(id) { var i = UI.sel.indexOf(id), s = UI.sel.slice(); if (i > -1) s.splice(i, 1); else s.push(id); setSel(s); }
  function announce(t) { UI.toast = t; var m = $('#hv-toast'); if (m) m.textContent = t; }


  /* ---------------------------------------------------------------- first time: what the wall is, the three actions, how they meet (07.12)
     Short words, no stages. Nothing here is required, nothing is classified, and nothing is stored: the intro returns on
     every new visit until the facilitator closes it. */
  var FLOW = ['עקבות אישיות', 'הדים', 'איים וקווים', 'תגליות ושאלות חדשות', 'הקציר המשותף'];
  var REL_HELP = {
    connection: 'יש ביניהן קשר, בלי לקבוע איזה בדיוק.',
    pattern: 'אותו דבר חוזר אצל כמה אנשים.',
    tension: 'הן מושכות לכיוונים שונים, ושתיהן נכונות.',
    contradiction: 'אחת סותרת את השנייה.',
    surprise: 'קשר שלא ציפינו לו.'
  };
  function flowRow() {
    var ol = h('ol', { 'class': 'hv-flow7', 'aria-label': 'איך הפעולות נפגשות' });
    FLOW.forEach(function (f, i) { ol.appendChild(h('li', {}, [h('span', { text: f })])); });
    return h('div', { 'class': 'hv-flowbox' }, [ol, h('p', { 'class': 'small quiet', text: 'זה לא סדר חובה. אפשר לעבור בין הפעולות בחופשיות, לחזור אחורה, או לדלג.' })]);
  }
  function relSample(k) {
    var s = REL_STYLE[k];
    var svg = svgEl('svg', { width: 54, height: 12, viewBox: '0 0 54 12', 'aria-hidden': 'true', 'class': 'hv-rs' });
    svg.appendChild(svgEl('line', { x1: 2, y1: 6, x2: 52, y2: 6, stroke: s[0], 'stroke-width': s[2], 'stroke-dasharray': s[1] || 'none', 'stroke-linecap': 'round' }));
    return svg;
  }
  function actionCards(compact) {
    var isl = h('section', { 'class': 'hv-act a-isl' }, [h('p', { 'class': 'hv-act-k' }, [h('i', { 'class': 'sw-isl', 'aria-hidden': 'true' }), 'איים']),
      h('p', { text: 'מקבצים עקבות שהקבוצה רואה ביניהן משהו משותף.' }),
      compact ? null : h('p', { 'class': 'small', text: 'בוחרים שתיים או יותר, כותבים שם במילים של הקבוצה, ולוחצים "לקבץ לאי". על הקיר נוצר צל רך עם השם.' })]);
    var rel = h('section', { 'class': 'hv-act a-rel' }, [h('p', { 'class': 'hv-act-k' }, [relSample('connection'), 'קווים']),
      h('p', { text: 'מראים קשר בין שתי עקבות, או בין עקבה לאי, או בין שני איים.' }),
      compact ? null : h('ul', { 'class': 'hv-rk small' }, Object.keys(HV.REL_KINDS).map(function (k) {
        return h('li', {}, [relSample(k), h('b', { text: HV.REL_KINDS[k] }), h('span', { text: ' ' + REL_HELP[k] })]);
      }))]);
    var ech = h('section', { 'class': 'hv-act a-ech' }, [h('p', { 'class': 'hv-act-k' }, [h('i', { 'class': 'sw-ech', 'aria-hidden': 'true', text: '1' }), 'הדים']),
      h('p', { text: 'תגובה אישית לעקבה של מישהו אחר. כל אחד כותב בעצמו.' }),
      compact ? null : h('p', { 'class': 'small', text: Object.keys(HV.ECHO_KINDS).map(function (k) { return HV.ECHO_KINDS[k]; }).join(' · ') })]);
    return h('div', { 'class': 'hv-acts3' }, [isl, rel, ech]);
  }
  function helpPanel() {
    var box = h('div', { 'class': 'hv-help' }, [h('h2', { 'class': 'hv-sub', text: 'איך זה עובד' }),
      h('p', { 'class': 'small', text: 'כל כרטיס על הקיר הוא עקבה שמשתתף הביא. שלוש פעולות עוזרות לקבוצה לראות מה עולה מהעקבות:' }),
      actionCards(false),
      h('h3', { 'class': 'hv-mini', text: 'איך הן נפגשות' }), flowRow(),
      h('p', { 'class': 'small' }, [h('b', { text: 'בכל רגע ' }), 'אפשר להוסיף תגלית, שאלה, מחלוקת או משהו שמתחיל לצמוח, בכפתורים שמתחת לקיר.']),
      h('h3', { 'class': 'hv-mini', text: 'במפה הסופית' }),
      h('ul', { 'class': 'small hv-maphelp' }, [
        h('li', { text: 'בטבעת החיצונית: העקבות שהבאנו, בצבע של מי שהביא.' }),
        h('li', { text: 'באמצע: האיים והקווים, כל קו בסגנון שלו.' }),
        h('li', { text: 'בפנים: התגליות, כולן באותו גודל. אין אחת מרכזית.' }),
        h('li', { text: 'בתיבה נפרדת: עקבות שנשארו בפני עצמן. וגם "מה נשאר פתוח": שאלות, מחלוקות וקולות שונים.' }),
        h('li', { text: 'ההדים מופיעים ברשומה הכתובה שמתחת למפה, תחת "מה אנחנו שומעים".' })]),
      h('p', { 'class': 'small hv-method', text: 'לא כל עקבה צריכה להיות באי, לא כל עקבה צריכה הד, ולא כל קו צריך להוביל למסקנה. הקבוצה יוצרת את המשמעות. הכלי רק עוזר לראות קשרים.' }),
      h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: startTour }, ['סיור מודרך על קיר לדוגמה'])])]);
    return box;
  }
  function introCard() {
    var phone = isPhone();
    return h('section', { 'class': 'hv-intro', 'aria-labelledby': 'hv-intro-h' }, [
      h('h2', { id: 'hv-intro-h', 'class': 'hv-sub', text: phone ? 'העקבות של הקבוצה' : 'זה קיר העקבות' }),
      h('p', { text: phone ? 'כל שורה היא עקבה שמשתתף הביא. נוגעים בעקבה כדי לקרוא אותה ולכתוב הד. את האיים והקווים יוצרים במחשב או בטאבלט.'
        : 'כל כרטיס הוא עקבה שמשתתף הביא. נוגעים בעקבה כדי לפתוח אותה ולכתוב הד. בוחרים שתיים או יותר כדי לקבץ לאי או למתוח קו.' }),
      phone ? null : actionCards(true),
      h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn primary', onclick: function () { UI.intro = false; render(); } }, ['הבנתי, להתחיל']),
        h('button', { type: 'button', 'class': 'btn', onclick: startTour }, ['סיור מודרך קצר']),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.intro = false; UI.side = 'help'; UI.view = 'wall'; render(); } }, ['איך זה עובד?'])])]);
  }
  /* after an action: what happened, and what one may do next. Visible, short, and it goes away on its own next step. */
  function tip(t) { UI.tip = t; announce(t); }
  function tipBar() {
    if (!UI.tip) return null;
    return h('div', { 'class': 'hv-tip', role: 'status' }, [h('p', { text: UI.tip }),
      h('button', { type: 'button', 'class': 'hv-tip-x', 'aria-label': 'לסגור', onclick: function () { UI.tip = ''; render(); } }, ['×'])]);
  }
  function legendRow() {
    return h('div', { 'class': 'hv-key small', 'aria-label': 'מקרא' }, [
      h('span', {}, [h('i', { 'class': 'sw-isl', 'aria-hidden': 'true' }), 'אי']),
      h('span', {}, [relSample('connection'), 'קו']),
      h('span', {}, [relSample('tension'), 'קו של מתח']),
      h('span', {}, [h('i', { 'class': 'sw-ech', 'aria-hidden': 'true', text: '1' }), 'הדים לעקבה']),
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.side = UI.side === 'help' ? null : 'help'; render(); } }, ['מה כל דבר אומר?'])]);
  }

  /* the walkthrough: a small example wall, set aside the real harvest and brought back at the end. "Show me" does the step. */
  var DEMO = [
    ['דנה', [['מילה', 'ספסל'], ['סיפור', 'שכנה הביאה לנו עוגה'], ['שאלה חדשה', 'מי עוד לא כאן?']]],
    ['יוסי', [['מילה', 'שקט'], ['סיפור', 'פה כולם מכירים את כולם']]],
    ['נועה', [['תצפית', 'ילדים משחקים ליד הספסל']]]
  ];
  function demoHarvest() {
    var D = HV.newHarvest({ q: 'כיצד נוכל להרגיש בבית ברחוב שלנו?' });
    DEMO.forEach(function (p) { HV.addTraceFile(D, HV.makeTraceFile({ invite: D.invite, name: p[0], traces: p[1].map(function (x) { return { k: x[0], w: x[1] }; }) })); });
    return D;
  }
  function dt(w) { return H.traces.filter(function (t) { return t.w === w; })[0]; }
  var TOUR = [
    { h: 'עקבות על קיר', p: 'זה קיר לדוגמה, עם שש עקבות של שלושה משתתפים. כל צבע הוא משתתף אחר. העקבות מסודרות בלי שום מיון, ואפשר לגרור אותן.' },
    { h: 'בוחרים עקבות', p: 'נוגעים בעקבה כדי לבחור אותה. בוחרים שתיים: "ספסל" ו"ילדים משחקים ליד הספסל".', show: 'לבחור אותן',
      act: function () { setSel([dt('ספסל').id, dt('ילדים משחקים ליד הספסל').id]); } },
    { h: 'יוצרים אי', p: 'כשהקבוצה רואה ביניהן משהו משותף, נותנים שם במילים שלה ולוחצים "לקבץ לאי". נוצר צל רך עם השם.', show: 'לקבץ לאי',
      act: function () { var th = HV.addThread(H, [dt('ספסל').id, dt('ילדים משחקים ליד הספסל').id], 'הספסל כמקום מפגש', [], 'group'); setSel([th.id]); } },
    { h: 'מותחים קו', p: 'בוחרים שתי עקבות, בוחרים סוג קשר ולוחצים "למתוח קו". כאן: "שקט" ו"פה כולם מכירים את כולם" מושכות לכיוונים שונים, ולכן זה קו של מתח, מקווקו.', show: 'למתוח קו',
      act: function () { setSel([]); HV.addRelation(H, dt('שקט').id, dt('פה כולם מכירים את כולם').id, 'tension', 'שקט מול היכרות', 'group'); } },
    { h: 'מוסיפים הד', p: 'פותחים עקבה של מישהו אחר. מי שרוצה להגיב בוחר את שמו, בוחר סוג הד וכותב. כאן יוסי מגיב לעוגה של דנה.', show: 'להוסיף הד',
      act: function () { var t = dt('שכנה הביאה לנו עוגה'); HV.addEcho(H, t.id, 'surprised', 'שמישהי עוד אופה לשכנים', 'p:' + H.people[1].id); UI.focus = t.id; } },
    { h: 'מתעדים תגלית', p: 'בכל רגע אפשר ללחוץ "+ תגלית" ולכתוב מה נעשה גלוי. היא נשמרת ב"מה נוצר".', show: 'להוסיף תגלית',
      act: function () { UI.focus = null; HV.addItem(H, 'notice', 'insight', 'הספסל הוא הכיכר של הרחוב', 'group', [dt('ספסל').id]); UI.side = 'made'; } },
    { h: 'רואים את המפה', p: 'בלשונית "המפה והרשומה" הכול נפגש: העקבות בחוץ, האי והקו באמצע, והתגלית בפנים. "מי עוד לא כאן?" נשארת בפני עצמה, וזה בסדר.', show: 'לפתוח את המפה',
      act: function () { UI.side = null; UI.view = 'map'; } },
    { h: 'זהו', p: 'לא כל עקבה צריכה אי או הד, ולא כל קו צריך להוביל למסקנה. הקבוצה יוצרת את המשמעות. בסיום הסיור הקיר שלכם חוזר בדיוק כמו שהיה.' }
  ];
  function startTour() {
    if (UI.tour) return;
    UI.tour = { i: 0, saved: H, view: UI.view, side: UI.side, save: UI.save };
    UI.save = false; UI.intro = false; UI.tip = ''; UI.focus = null; UI.sel = []; UI.side = null; UI.view = 'wall'; UI.zoom = 0; UI.scroll = null;
    H = demoHarvest(); render();
  }
  function endTour() {
    var T = UI.tour; if (!T) return;
    H = T.saved; UI.save = T.save; UI.view = H.traces.length ? T.view : 'wall'; UI.side = null; UI.sel = []; UI.focus = null; UI.tip = ''; UI.zoom = 0; UI.scroll = null;
    UI.tour = null; render();
  }
  function tourCard() {
    var T = UI.tour, s = TOUR[T.i], last = T.i === TOUR.length - 1;
    var next = function () { if (s.act && !T.done) s.act(); T.done = false; T.i++; render(); };
    return h('div', { 'class': 'hv-tour', role: 'dialog', 'aria-labelledby': 'hv-tour-h' }, [
      h('p', { 'class': 'small quiet', text: 'סיור מודרך · ' + (T.i + 1) + ' מתוך ' + TOUR.length + ' · על קיר לדוגמה' }),
      h('h2', { id: 'hv-tour-h', 'class': 'hv-sub', text: s.h }), h('p', { text: s.p }),
      h('div', { 'class': 'q-nav' }, [
        s.act && !T.done ? h('button', { type: 'button', 'class': 'btn primary', onclick: function () { s.act(); T.done = true; render(); } }, [s.show]) : null,
        last ? h('button', { type: 'button', 'class': 'btn primary', onclick: endTour }, ['לסיים ולחזור לקיר שלי'])
          : h('button', { type: 'button', 'class': 'btn' + (s.act && !T.done ? '' : ' primary'), onclick: next }, ['הבא']),
        last ? null : h('button', { type: 'button', 'class': 'linkish', onclick: endTour }, ['לדלג על הסיור'])])]);
  }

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
    var keepY = window.scrollY, act = document.activeElement && document.activeElement.id;
    rememberScroll();
    app.innerHTML = '';
    [].slice.call(document.querySelectorAll('body > .hv-echo')).forEach(function (e) { e.remove(); });
    [].slice.call(document.querySelectorAll('body > .hv-tour')).forEach(function (e) { e.remove(); });
    if (UI.tour) document.body.appendChild(tourCard());
    document.body.classList.toggle('hv-touring', !!UI.tour);
    var has = H.traces.length > 0;
    document.body.classList.toggle('hv-proj', UI.proj);
    document.body.classList.toggle('hv-active', has);
    app.appendChild(topArea(has));
    if (!has) { app.appendChild(startPanel()); window.scrollTo(0, keepY); return; }
    if (UI.view === 'map') app.appendChild(mapView());
    else app.appendChild(isPhone() ? phoneView() : stage());
    if (UI.focus && traceById(UI.focus)) document.body.appendChild(echoView());   /* above the site header */
    document.body.classList.toggle('hv-echoing', !!(UI.focus && traceById(UI.focus)));
    app.appendChild(h('p', { id: 'hv-toast', 'class': 'sr', role: 'status', 'aria-live': 'polite', text: UI.toast || '' }));
    if (UI.view === 'wall' && !isPhone()) requestAnimationFrame(afterWall);
    window.scrollTo(0, keepY);
    if (act) { var el = document.getElementById(act); if (el && el !== document.activeElement) try { el.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* the top: the reading question kept small, and the few things one needs */
  function topArea(has) {
    var inv = H.invite;
    var saved = h('button', { type: 'button', 'class': 'hv-savedot' + (UI.save ? ' on' : ''), onclick: function () { UI.side = UI.side === 'keep' ? null : 'keep'; if (UI.view === 'map') UI.view = 'wall'; render(); } },
      [UI.save ? 'נשמר במכשיר הזה' : 'לא נשמר במכשיר']);
    var bar = inv.q ? HV.topBar(inv, { kicker: HV.TERM + ' של הקבוצה', extra: has ? saved : null })
      : h('div', { 'class': 'hv-bar' }, [h('p', { 'class': 'hv-bar-k', text: HV.TERM }), h('p', { 'class': 'hv-bar-q quiet', text: 'עוד לא נכתבה. אפשר לכתוב אותה בהזמנה, או לפתוח קובץ עקבות שכולל אותה.' })]);
    if (!has) return bar;
    var tab = function (v, label) { var on = UI.view === v; return h('button', { type: 'button', 'class': 'hv-tab' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.view = v; UI.focus = null; render(); } }, [label]); };
    var side = function (s, label) { var on = UI.side === s; return h('button', { type: 'button', 'class': 'hv-tool' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.side = on ? null : s; if (UI.view === 'map') UI.view = 'wall'; render(); } }, [label]); };
    var made = H.items.length;
    var tools = h('div', { 'class': 'hv-tools', role: 'toolbar', 'aria-label': 'כלי הקציר' }, [
      h('div', { 'class': 'hv-tabs' }, [tab('wall', 'קיר העקבות'), tab('map', 'המפה והרשומה')]),
      h('div', { 'class': 'hv-tools-r' }, [side('made', 'מה נוצר' + (made ? ' (' + made + ')' : '')), side('setup', 'משתתפים והזמנה'), side('keep', 'שמירה וקבצים'), side('help', 'איך זה עובד?'),
        h('button', { type: 'button', 'class': 'hv-tool', 'aria-pressed': UI.proj ? 'true' : 'false', onclick: toggleProj }, [UI.proj ? 'לצאת ממצב הקרנה' : 'מצב הקרנה'])])]);
    return h('div', { 'class': 'hv-head' }, [bar, tools]);
  }
  function toggleProj() {
    UI.proj = !UI.proj;
    try { if (UI.proj && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); else if (!UI.proj && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    UI.zoom = 0; render();
  }
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && UI.proj) { UI.proj = false; UI.zoom = 0; render(); } });

  /* ---------------------------------------------------------------- before the traces arrive: invite, open files */
  function startPanel() {
    var box = h('div', { 'class': 'hv-start' });
    box.appendChild(h('ol', { 'class': 'hv-flow small' }, [
      h('li', { text: 'יוצרים כאן הזמנה עם שאלת הקריאה, ושולחים את הקישור או מציגים קוד QR.' }),
      h('li', { text: 'כל משתתף אוסף עקבות בטלפון שלו. הן נשארות אצלו בלבד.' }),
      h('li', { text: 'בסוף ההליכה כל אחד בוחר מה לשתף, ושולח לכם קובץ עקבות בעצמו.' }),
      h('li', { text: 'פותחים כאן את הקבצים, והקבוצה עובדת יחד על מסך אחד.' })]));
    box.appendChild(h('p', { 'class': 'hv-tourcta' }, [h('span', { 'class': 'small', text: 'פעם ראשונה כאן? ' }), h('button', { type: 'button', 'class': 'btn', onclick: startTour }, ['סיור מודרך קצר על קיר לדוגמה'])]));
    box.appendChild(filesBlock(true));
    box.appendChild(inviteBlock());
    return box;
  }
  function filesBlock(first) {
    var box = h('section', { 'class': 'hv-files', 'aria-labelledby': 'hv-files-h' }, [h('h2', { id: 'hv-files-h', 'class': 'hv-sub', text: first ? 'לפתוח את הקציר' : 'עוד קבצים' })]);
    if (first) box.appendChild(h('p', { 'class': 'small', text: 'כל משתתף שולח לכם קובץ עקבות אחד. פותחים כאן את כל הקבצים בבת אחת. הם נקראים בתוך הדפדפן הזה בלבד, ולא עולים לשום מקום.' }));
    var fin = h('input', { type: 'file', accept: '.json,application/json', multiple: true, hidden: true, id: 'hv-files', onchange: function (e) { openFiles([].slice.call(e.target.files || []), 'traces'); fin.value = ''; } });
    var hin = h('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'hv-hfile', onchange: function (e) { openFiles([].slice.call(e.target.files || []).slice(0, 1), 'harvest'); hin.value = ''; } });
    box.appendChild(h('div', { 'class': 'q-nav' }, [fin, hin,
      h('button', { type: 'button', 'class': 'btn primary', onclick: function () { fin.click(); } }, ['לפתוח קבצי עקבות']),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { hin.click(); } }, ['לפתוח קובץ קציר, ולהמשיך'])]));
    if (UI.fileMsgs.length) box.appendChild(h('ul', { 'class': 'hv-msgs', role: 'status' }, UI.fileMsgs.map(function (m) { return h('li', { 'class': m.bad ? 'bad' : '', text: m.text }); })));
    if (first && UI.savedList && UI.savedList.length) {
      box.appendChild(h('p', { 'class': 'small', text: 'קצירים שנשמרו במכשיר הזה:' }));
      box.appendChild(h('ul', { 'class': 'hv-saved' }, UI.savedList.map(function (x) {
        var d = x.v.data || {}, q = (d.invite && d.invite.q) || 'קציר בלי שאלת קריאה';
        return h('li', {}, [h('button', { type: 'button', 'class': 'linkish', onclick: function () {
          try { H = HV.parseHarvestFile(d); UI.save = true; UI.saveMsg = 'הקציר שנשמר במכשיר הזה נפתח.'; UI.zoom = 0; render(); } catch (e) { UI.fileMsgs = [{ bad: true, text: e.message }]; render(); }
        } }, [shortText(q, 90)])]);
      })));
    }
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
          H = NH; setSel([]); UI.focus = null; UI.zoom = 0;
          UI.fileMsgs.push({ text: 'נפתח קובץ קציר: ' + NH.people.length + ' משתתפים, ' + NH.traces.length + ' עקבות, ' + NH.threads.length + ' איים.' });
          return;
        }
        if (kind === 'harvest') throw new Error('זה לא קובץ קציר. קובצי עקבות פותחים בכפתור "לפתוח קבצי עקבות".');
        var F = HV.parseTraceFile(o), r = HV.addTraceFile(H, F);
        if (!r.added) UI.fileMsgs.push({ bad: true, text: f.name + ': ' + r.reason });
        else { UI.zoom = 0; UI.fileMsgs.push({ text: HV.personLabel(r.person) + ': ' + F.traces.length + ' עקבות.' + (r.differentInvite ? ' (נאסף עם ' + HV.TERM + ' אחרת: "' + shortText(F.invite.q, 60) + '")' : '') }); }
      }).catch(function (e) {
        UI.fileMsgs.push({ bad: true, text: f.name + ': ' + (e instanceof SyntaxError ? 'זה לא קובץ עקבות או קציר שהאתר מכיר.' : e.message || 'לא הצלחתי לקרוא את הקובץ.') });
      });
    });
    chain.then(function () { announce(UI.fileMsgs.map(function (m) { return m.text; }).join(' ')); changed(); });
  }

  /* the invitation: the reading question, and if wished the value and the intention. It travels in the link's fragment. */
  function pageUrl(rel) { var u = new URL(rel || '', location.href); u.hash = ''; u.search = ''; return u.href; }
  var qrLib = null;
  function loadQR() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (qrLib) return qrLib;
    qrLib = new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = pageUrl('../vendor/qrcode.js');   // a local file of this site, no outside service
      sc.onload = function () { window.qrcode ? ok(window.qrcode) : no(new Error('qr')); }; sc.onerror = function () { qrLib = null; no(new Error('qr')); };
      document.head.appendChild(sc);
    });
    return qrLib;
  }
  function drawQR(cv, text) {
    return loadQR().then(function (qrcode) {
      var q = qrcode(0, 'M'); q.addData(text); q.make();
      var n = q.getModuleCount(), quiet = 4, px = Math.max(3, Math.floor(720 / (n + quiet * 2)));
      cv.width = cv.height = px * (n + quiet * 2);
      var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#0F2D4A';
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect((k + quiet) * px, (r + quiet) * px, px, px);
      return cv;
    });
  }
  function inviteBlock() {
    var inv = H.invite;
    var box = h('section', { 'class': 'inv-g', id: 'invite', 'aria-labelledby': 'inv-h' }, [
      h('h2', { id: 'inv-h', 'class': 'hv-sub', text: 'להזמין את הקבוצה' }),
      h('p', { 'class': 'small', text: 'כך יראו המשתתפים את נקודת המוצא של הקבוצה, בראש מרחב הליקוט שלהם.' })]);
    var res = h('div', { 'class': 'inv-res' });
    var msg = h('p', { 'class': 'small', role: 'status' });
    [['q', HV.TERM, 'כיצד נוכל… או קריאה', 2], ['val', 'הערך המכוון (לא חובה)', 'הערך, במילה או במשפט', 1], ['int', 'הכוונה (לא חובה)', 'הכוונה של התהליך', 2]].forEach(function (f) {
      var id = 'inv-' + f[0], ta = h('textarea', { id: id, 'class': 'ans small', rows: f[3], placeholder: f[2], maxlength: 600 });
      ta.value = inv[f[0]] || '';
      ta.addEventListener('input', function () { inv[f[0]] = HV.str(ta.value, 600); res.innerHTML = ''; });
      ta.addEventListener('change', function () { inv[f[0]] = HV.str(ta.value, 600).trim(); scheduleSave(); });
      box.appendChild(h('label', { 'class': 'inv-l', 'for': id, text: f[1] })); box.appendChild(ta);
    });
    function make() {
      if (!(inv.q || '').trim()) { msg.textContent = 'כדי להזמין צריך ' + HV.TERM + '.'; return; }
      msg.textContent = '';
      var code = HV.encodeInvite(inv), url = pageUrl('../collect/') + '#invite=' + code;
      if (location.hash !== '#harvest=' + code) try { history.replaceState(null, '', '#harvest=' + code); } catch (e) {}
      res.innerHTML = '';
      var link = h('input', { type: 'text', 'class': 'ans small inv-link', readonly: true, value: url, 'aria-label': 'קישור ההזמנה', dir: 'ltr' });
      var cmsg = h('span', { 'class': 'small', role: 'status' });
      var cv = h('canvas', { 'class': 'inv-qr', width: 10, height: 10, role: 'img', 'aria-label': 'קוד QR של קישור ההזמנה' });
      res.appendChild(link);
      res.appendChild(h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn', onclick: function () {
          var done = function () { cmsg.textContent = 'הקישור הועתק.'; };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { link.select(); cmsg.textContent = 'סמנו והעתיקו את הקישור.'; });
          else { link.select(); cmsg.textContent = 'סמנו והעתיקו את הקישור.'; } } }, ['להעתיק']),
        navigator.share ? h('button', { type: 'button', 'class': 'btn', onclick: function () { navigator.share({ title: 'הזמנה לשוטטות משותפת', text: HV.TERM + ': ' + inv.q.trim(), url: url }).catch(function () {}); } }, ['לשתף']) : null,
        cmsg]));
      res.appendChild(h('details', { 'class': 'inv-qrbox' }, [h('summary', { text: 'להציג קוד QR, למפגש פנים אל פנים' }), cv]));
      drawQR(cv, url).catch(function () { cv.replaceWith(h('p', { 'class': 'small', text: 'לא הצלחתי ליצור קוד QR בדפדפן הזה. אפשר לשתף את הקישור.' })); });
      res.appendChild(h('p', { 'class': 'small quiet', text: 'הקישור כולל רק את הטקסטים האלה, בחלק שאחרי הסימן #. הדפדפן לא שולח את החלק הזה לשום שרת. צילומים ועקבות לא עוברים בקישור.' }));
    }
    box.appendChild(h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: make }, ['ליצור קישור הזמנה']), msg]));
    box.appendChild(res);
    return box;
  }

  /* ---------------------------------------------------------------- the stage: movements, the wall, the side panel */
  function stage() {
    var st = h('div', { 'class': 'hv-stage' });
    if (UI.intro && !UI.tour) st.appendChild(introCard());
    var tb = tipBar(); if (tb) st.appendChild(tb);
    st.appendChild(rail());
    st.appendChild(wallBox());
    var sp = sidePanel();
    if (sp) st.appendChild(sp);
    st.classList.toggle('with-side', !!sp);
    return st;
  }
  function rail() {
    var r = h('nav', { 'class': 'hv-rail', 'aria-label': 'שאלות הקציר ומצפן התנועות' });
    r.appendChild(harvestQs());
    r.appendChild(compass());
    if (H.people.length) r.appendChild(h('ul', { 'class': 'hv-legend', 'aria-label': 'מי הביא מה' }, H.people.map(function (p) {
      var n = H.traces.filter(function (t) { return t.pid === p.id; }).length;
      return colorize(h('li', {}, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), HV.personLabel(p) + ' · ' + n]), p.color);
    })));
    return r;
  }

  /* the wall: a sheet the traces lie on. It scrolls and zooms; a trace moves by dragging, or by the arrow keys. */
  var WALL = HV.WALL;
  function wallBox() {
    var wrap = h('div', { 'class': 'hv-wallwrap' });
    var scroller = h('div', { 'class': 'hv-scroll', id: 'hv-scroll', dir: 'ltr' });
    var sizer = h('div', { 'class': 'hv-sizer' });
    var wall = h('div', { 'class': 'hv-wall', id: 'hv-wall', role: 'group', 'aria-label': 'קיר העקבות. גוררים עקבה כדי להזיז אותה. נגיעה בוחרת אותה.' });
    wall.addEventListener('click', function (e) { if (e.target === wall) { setSel([]); render(); } });
    wall.appendChild(svgEl('svg', { 'class': 'hv-svg', id: 'hv-svg', width: WALL.w, height: WALL.h, 'aria-hidden': 'true' }));
    H.traces.forEach(function (t) { wall.appendChild(traceEl(t)); });
    sizer.appendChild(wall); scroller.appendChild(sizer); wrap.appendChild(scroller);
    scroller.addEventListener('scroll', rememberScroll, { passive: true });
    wrap.appendChild(h('div', { 'class': 'hv-zoom', role: 'group', 'aria-label': 'זום' }, [
      h('button', { type: 'button', 'aria-label': 'להגדיל', onclick: function () { setZoom(UI.zoom * 1.2); } }, ['+']),
      h('button', { type: 'button', 'aria-label': 'להקטין', onclick: function () { setZoom(UI.zoom / 1.2); } }, ['−']),
      h('button', { type: 'button', onclick: function () { UI.zoom = 0; UI.scroll = null; render(); } }, ['להתאים למסך'])]));
    wrap.appendChild(captureBar());
    wrap.appendChild(legendRow());
    return wrap;
  }
  function svgEl(tag, attrs) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function traceEl(t) {
    var p = person(t.pid), kd = kindOf(t), sel = UI.sel.indexOf(t.id) > -1, ne = echoesOf(t.id).length;
    var body = [];
    if (kd === 'img') body.push(h('img', { src: t.img, alt: t.w ? 'צילום: ' + t.w : 'צילום מהדרך', draggable: 'false' }), t.w ? h('span', { 'class': 'tc-cap', text: shortText(t.w, 80) }) : null);
    else if (kd === 'au') body.push(h('span', { 'class': 'tc-disc', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i'), h('i')]), h('span', { 'class': 'tc-cap', text: t.w ? shortText(t.w, 60) : 'קול' }));
    else if (kd === 'q') body.push(h('span', { 'class': 'tc-qc', text: shortText(t.w || t.k, 70) }));
    else if (kd === 'word') body.push(h('span', { 'class': 'tc-big', text: t.w }));
    else if (kd === 'story') body.push(h('span', { 'class': 'tc-quote', text: '״' + shortText(t.w, 140) + '״' }));
    else body.push(h('span', { 'class': 'tc-kk', text: t.k }), t.w ? h('span', { 'class': 'tc-tx', text: shortText(t.w, 120) }) : null);
    body.push(h('span', { 'class': 'tc-who' }, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), (p ? HV.personLabel(p) : '') + (ne ? ' · ' + ne + (ne === 1 ? ' הד' : ' הדים') : '')]));
    var el = colorize(h('button', { type: 'button', id: 'tr-' + t.id, 'class': 'hv-tr k-' + kd + (sel ? ' sel' : ''), 'aria-pressed': sel ? 'true' : 'false', dir: 'rtl',
      'aria-label': (p ? HV.personLabel(p) + ', ' : '') + t.k + (t.w ? ': ' + t.w : '') + (ne ? ', ' + ne + ' הדים' : '') }, body), p ? p.color : GROUP_C);
    el.style.left = t.x + 'px'; el.style.top = t.y + 'px';
    dragable(el, t);
    return el;
  }
  function dragable(el, t) {
    var st = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      st = { sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y, moved: false, id: e.pointerId };
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) return;
      var z = UI.zoom || 1, dx = (e.clientX - st.sx) / z, dy = (e.clientY - st.sy) / z;
      if (!st.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      st.moved = true; el.classList.add('drag');
      t.x = Math.max(0, Math.min(WALL.w, st.ox + dx)); t.y = Math.max(0, Math.min(WALL.h, st.oy + dy));
      el.style.left = t.x + 'px'; el.style.top = t.y + 'px';
      frameSvg();
    });
    var end = function (e) {
      if (!st || e.pointerId !== st.id) return;
      var moved = st.moved; st = null; el.classList.remove('drag');
      if (moved) { HV.setPos(H, t.id, t.x, t.y); el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; scheduleSave(); drawSvg(); el.dataset.dragged = '1'; }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', function () {
      if (el.dataset.dragged) { delete el.dataset.dragged; return; }
      toggleSel(t.id); render();
    });
    el.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!d) return;
      e.preventDefault(); HV.setPos(H, t.id, t.x + d[0], t.y + d[1]); el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; drawSvg(); scheduleSave();
    });
  }
  var svgPending = false;
  function frameSvg() { if (svgPending) return; svgPending = true; requestAnimationFrame(function () { svgPending = false; drawSvg(); }); }

  /* islands are drawn as soft shapes around their traces; lines join traces or islands */
  function boxOf(id) {
    var el = document.getElementById('tr-' + id), t = traceById(id);
    if (!el || !t) return null;
    return { x: t.x, y: t.y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (pts.length < 3) return pts;
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    pts.slice().reverse().forEach(function (p) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function smoothPath(ps) {
    var n = ps.length; if (!n) return '';
    var d = 'M' + ps[0][0].toFixed(1) + ' ' + ps[0][1].toFixed(1);
    for (var i = 0; i < n; i++) {
      var p0 = ps[(i - 1 + n) % n], p1 = ps[i], p2 = ps[(i + 1) % n], p3 = ps[(i + 2) % n];
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d + 'Z';
  }
  function islandShape(th) {
    var pad = 26, pts = [];
    th.ids.forEach(function (id) {
      var b = boxOf(id); if (!b) return;
      var x0 = b.x - b.w / 2 - pad, x1 = b.x + b.w / 2 + pad, y0 = b.y - b.h / 2 - pad - 18, y1 = b.y + b.h / 2 + pad;
      pts.push([x0, y0], [x1, y0], [x1, y1], [x0, y1], [b.x, y0 - 8], [b.x, y1 + 8], [x0 - 8, b.y], [x1 + 8, b.y]);
    });
    if (!pts.length) return null;
    var hp = hull(pts), cx = 0, cy = 0;
    hp.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= hp.length; cy /= hp.length;
    var top = hp.reduce(function (m, p) { return p[1] < m[1] ? p : m; }, hp[0]);
    return { d: smoothPath(hp), cx: cx, cy: cy, top: top[1], tx: hp.filter(function (p) { return p[1] < top[1] + 30; }).reduce(function (s, p, i, a) { return s + p[0] / a.length; }, 0) };
  }
  function endPoint(id, shapes) {
    if (shapes[id]) return { x: shapes[id].cx, y: shapes[id].cy };
    var t = traceById(id); return t ? { x: t.x, y: t.y } : null;
  }
  function drawSvg() {
    var svg = $('#hv-svg'), wall = $('#hv-wall'); if (!svg || !wall) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    [].slice.call(wall.querySelectorAll('.hv-isl-l,.hv-rel-l')).forEach(function (e) { e.remove(); });
    var shapes = {};
    H.threads.forEach(function (th) {
      var s = islandShape(th); if (!s) return; shapes[th.id] = s;
      var col = islandColor(th), sel = UI.sel.indexOf(th.id) > -1;
      svg.appendChild(svgEl('path', { d: s.d, fill: col, 'fill-opacity': sel ? 0.2 : 0.12, stroke: col, 'stroke-opacity': sel ? 0.9 : 0.55, 'stroke-width': sel ? 3 : 1.6 }));
      var lab = colorize(h('button', { type: 'button', 'class': 'hv-isl-l' + (sel ? ' sel' : ''), 'aria-pressed': sel ? 'true' : 'false', dir: 'rtl',
        onclick: function () { toggleSel(th.id); render(); } }, [h('b', { text: th.name || 'אי בלי שם' }),
        th.marks.length ? h('small', { text: th.marks.map(function (m) { return HV.MARKS[m]; }).join(' · ') }) : null]), col);
      lab.style.left = s.tx + 'px'; lab.style.top = s.top + 'px';
      wall.appendChild(lab);
    });
    H.relations.forEach(function (r) {
      var a = endPoint(r.a, shapes), b = endPoint(r.b, shapes); if (!a || !b) return;
      var stl = REL_STYLE[r.kind] || REL_STYLE.connection, on = UI.rel === r.id;
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = -(b.y - a.y), ny = b.x - a.x, nl = Math.sqrt(nx * nx + ny * ny) || 1, bend = Math.min(60, nl * 0.12);
      var cx = mx + nx / nl * bend, cy = my + ny / nl * bend;
      svg.appendChild(svgEl('path', { d: 'M' + a.x + ' ' + a.y + ' Q' + cx + ' ' + cy + ' ' + b.x + ' ' + b.y, fill: 'none', stroke: stl[0], 'stroke-width': on ? stl[2] + 2 : stl[2], 'stroke-dasharray': stl[1], 'stroke-linecap': 'round', 'stroke-opacity': 0.85 }));
      var lab = h('button', { type: 'button', 'class': 'hv-rel-l k-' + r.kind + (on ? ' sel' : ''), dir: 'rtl', 'aria-pressed': on ? 'true' : 'false',
        onclick: function () { UI.rel = on ? null : r.id; UI.sel = []; UI.side = on ? null : 'rel'; render(); } }, [HV.REL_KINDS[r.kind] + (r.text ? ' · ' + shortText(r.text, 40) : '')]);
      lab.style.left = (mx + (cx - mx) / 2) + 'px'; lab.style.top = (my + (cy - my) / 2) + 'px';
      wall.appendChild(lab);
    });
  }
  function setZoom(z) {
    var sc = $('#hv-scroll'); if (!sc) return;
    var old = UI.zoom || 1, cx = (sc.scrollLeft + sc.clientWidth / 2) / old, cy = (sc.scrollTop + sc.clientHeight / 2) / old;
    UI.zoom = Math.max(0.25, Math.min(1.6, z));
    applyZoom();
    sc.scrollLeft = cx * UI.zoom - sc.clientWidth / 2; sc.scrollTop = cy * UI.zoom - sc.clientHeight / 2; rememberScroll();
  }
  function applyZoom() {
    var wall = $('#hv-wall'), sizer = $('.hv-sizer'); if (!wall || !sizer) return;
    wall.style.transform = 'scale(' + UI.zoom + ')';
    sizer.style.width = WALL.w * UI.zoom + 'px'; sizer.style.height = WALL.h * UI.zoom + 'px';
  }
  function rememberScroll() { var sc = $('#hv-scroll'); if (sc && sc.dataset.ready && UI.zoom) UI.scroll = { l: sc.scrollLeft, t: sc.scrollTop }; }
  /* first view: the traces fill the screen */
  function fitZoom() {
    var sc = $('#hv-scroll'); if (!sc || !H.traces.length) return;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    H.traces.forEach(function (t) { var b = boxOf(t.id) || { x: t.x, y: t.y, w: 200, h: 160 }; x0 = Math.min(x0, b.x - b.w / 2); x1 = Math.max(x1, b.x + b.w / 2); y0 = Math.min(y0, b.y - b.h / 2 - 30); y1 = Math.max(y1, b.y + b.h / 2); });
    var pad = 60, w = x1 - x0 + pad * 2, hh = y1 - y0 + pad * 2 + 70;
    UI.zoom = Math.max(0.3, Math.min(1.1, Math.min(sc.clientWidth / w, sc.clientHeight / hh)));
    applyZoom();
    sc.scrollLeft = (x0 - pad) * UI.zoom - Math.max(0, (sc.clientWidth - w * UI.zoom) / 2);
    sc.scrollTop = (y0 - pad) * UI.zoom - Math.max(0, (sc.clientHeight - hh * UI.zoom) / 2);
    rememberScroll();
  }
  function afterWall() {
    if (!$('#hv-wall')) return;
    var sc = $('#hv-scroll');
    if (!UI.zoom) { UI.zoom = 1; applyZoom(); drawSvg(); sc.dataset.ready = '1'; fitZoom(); }
    else { applyZoom(); drawSvg(); if (UI.scroll) { sc.scrollLeft = UI.scroll.l; sc.scrollTop = UI.scroll.t; } sc.dataset.ready = '1'; }
  }

  /* "בכל רגע": an insight, a question, a disagreement or something growing, in any movement */
  function captureBar() {
    return h('div', { 'class': 'hv-cap', role: 'group', 'aria-label': 'בכל רגע אפשר להוסיף' }, [h('span', { 'class': 'small', text: 'בכל רגע:' })].concat(Object.keys(CAPTURE).map(function (k) {
      var on = UI.cap === k && UI.side === 'capture';
      return h('button', { type: 'button', 'class': 'hv-cap-b k-' + k + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () {
        if (on) { UI.side = UI.sel.length ? 'sel' : null; UI.cap = null; render(); return; }
        UI.cap = k; UI.side = 'capture'; UI.links = UI.sel.slice(); render(); var f = $('#cap-t'); if (f) f.focus(); } }, [CAPTURE[k][0]]);
    })));
  }

  /* ---------------------------------------------------------------- the side panel */
  function sidePanel() {
    var s = UI.side, inner = null;
    if (s === 'sel' && UI.sel.length) inner = selPanel();
    else if (s === 'capture' && UI.cap) inner = capturePanel();
    else if (s === 'rel' && UI.rel) inner = relPanel();
    else if (s === 'made') inner = madePanel();
    else if (s === 'setup') inner = setupPanel();
    else if (s === 'keep') inner = keepPanel();
    else if (s === 'help') inner = helpPanel();
    if (!inner) return null;
    return h('aside', { 'class': 'hv-side', 'aria-label': 'פרטים' }, [h('button', { type: 'button', 'class': 'hv-side-x', 'aria-label': 'לסגור', onclick: function () { if (s === 'sel') setSel([]); UI.side = null; UI.cap = null; UI.rel = null; render(); } }, ['×']), inner]);
  }
  function speakerBar(withFacil) {
    var opts = [['group', 'הקבוצה']].concat(H.people.map(function (p) { return ['p:' + p.id, HV.personLabel(p)]; }));
    if (withFacil) opts.push(['facil', 'קורא התהליך (הצעה)']);
    if (!opts.some(function (o) { return o[0] === UI.speaker; })) UI.speaker = 'group';
    var row = h('div', { 'class': 'hv-speak', role: 'group', 'aria-label': 'מי מנסח' }, [h('span', { 'class': 'small', text: 'מי מנסח:' })]);
    opts.forEach(function (o) {
      var on = UI.speaker === o[0];
      row.appendChild(colorize(h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.speaker = o[0]; render(); } }, [o[1]]), whoColor(o[0])));
    });
    if (UI.speaker === 'facil') row.appendChild(h('p', { 'class': 'small quiet', text: 'מה שקורא התהליך מנסח נשאר מסומן "הצעה", עד שהקבוצה מאשרת אותו.' }));
    return row;
  }
  function chipFor(id, onclick, on) {
    var t = traceById(id), th = islandById(id);
    if (th) return colorize(h(onclick ? 'button' : 'span', { type: onclick ? 'button' : null, 'class': 'hv-chip isl' + (on ? ' on' : ''), 'aria-pressed': onclick ? (on ? 'true' : 'false') : null, onclick: onclick }, ['◌ ' + (th.name || 'אי בלי שם')]), islandColor(th));
    if (!t) return null;
    var p = person(t.pid);
    var kids = [t.img ? h('img', { src: t.img, alt: '' }) : h('i', { 'class': 'k', 'aria-hidden': 'true', text: t.k.slice(0, 1) }), h('span', { text: traceLabel(t) })];
    return colorize(h(onclick ? 'button' : 'span', { type: onclick ? 'button' : null, 'class': 'hv-chip' + (on ? ' on' : ''), 'aria-pressed': onclick ? (on ? 'true' : 'false') : null, onclick: onclick, 'aria-label': onclick ? (p ? HV.personLabel(p) + ': ' : '') + t.k + ' ' + (t.w || '') : null }, kids), p ? p.color : GROUP_C);
  }
  function traceBody(t, big) {
    var p = person(t.pid);
    return colorize(h('article', { 'class': 'hv-trace' + (big ? ' big' : '') }, [
      h('p', { 'class': 'hv-who' }, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), h('b', { text: p ? HV.personLabel(p) : '' }), h('span', { text: ' · ' + t.k + (t.stop ? ' · ' + t.stop : '') + (t.t ? ' · ' + t.t : '') })]),
      t.img ? h('img', { src: t.img, alt: t.w ? 'צילום: ' + t.w : 'צילום מהדרך' }) : null,
      t.au ? h('audio', { controls: true, preload: 'none', src: t.au }) : null,
      t.w ? h('p', { 'class': 'hv-tw', text: t.w }) : null]), p ? p.color : GROUP_C);
  }
  function selPanel() {
    var ids = UI.sel.filter(function (id) { return traceById(id) || islandById(id); });
    if (!ids.length) return null;
    var trs = ids.filter(traceById), isl = ids.filter(islandById);
    var box = h('div', { 'class': 'hv-selp' }, [h('h2', { 'class': 'hv-sub', text: ids.length === 1 ? (isl.length ? 'אי' : 'עקבה') : 'נבחרו ' + ids.length })]);
    var hint = ids.length === 1 && trs.length ? 'אפשר לפתוח אותה ולכתוב הד, או לבחור עוד עקבה כדי לקבץ לאי או למתוח קו.'
      : ids.length === 1 ? 'אפשר לתת לאי שם וסימן, או לבחור עוד עקבה או אי כדי למתוח קו.'
      : ids.length === 2 ? 'שתיים נבחרו: אפשר' + (trs.length === 2 ? ' לקבץ אותן לאי, או' : '') + ' למתוח ביניהן קו.'
      : 'אפשר לקבץ אותן לאי. קו נמתח בין שתיים בדיוק.';
    box.appendChild(h('p', { 'class': 'small hv-hint', text: hint }));
    if (ids.length > 1) box.appendChild(h('div', { 'class': 'hv-board small' }, ids.map(function (id) { return chipFor(id, function () { toggleSel(id); render(); }, true); })));
    if (trs.length === 1 && ids.length === 1) {
      var t = traceById(trs[0]);
      box.appendChild(traceBody(t));
      var ne = echoesOf(t.id).length;
      box.appendChild(h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: function () { openEcho(t.id); } }, [ne ? 'לפתוח, ' + ne + (ne === 1 ? ' הד' : ' הדים') : 'לפתוח ולהדהד'])]));
      var mine = islandsOf(t.id);
      if (mine.length) box.appendChild(h('p', { 'class': 'small' }, ['באי: '].concat(mine.map(function (th) {
        return h('span', { 'class': 'hv-inline' }, [h('b', { text: th.name || 'אי בלי שם' }), ' ', h('button', { type: 'button', 'class': 'linkish', onclick: function () { HV.islandDrop(H, th.id, t.id); changed(); } }, ['להוציא מהאי'])]);
      }))));
      var others = H.threads.filter(function (th) { return th.ids.indexOf(t.id) < 0; });
      if (others.length) box.appendChild(h('div', { 'class': 'chips', role: 'group', 'aria-label': 'להוסיף לאי' }, [h('span', { 'class': 'small', text: 'להוסיף לאי: ' })].concat(others.map(function (th) {
        return colorize(h('button', { type: 'button', 'class': 'opt', onclick: function () { HV.islandAdd(H, th.id, t.id); changed(); } }, [th.name || 'אי בלי שם']), islandColor(th));
      }))));
    }
    if (isl.length === 1 && ids.length === 1) {
      var th = islandById(isl[0]);
      var nm = h('input', { type: 'text', 'class': 'ans small', id: 'isl-name', maxlength: 300, placeholder: 'שם לאי, במילים של הקבוצה', 'aria-label': 'שם האי' });
      nm.value = th.name; nm.addEventListener('change', function () { th.name = HV.str(nm.value, 300).trim(); changed(); });
      box.appendChild(nm);
      box.appendChild(h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סימנים, אם רוצים' }, Object.keys(HV.MARKS).map(function (m) {
        var on = th.marks.indexOf(m) > -1;
        return h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () {
          if (on) th.marks = th.marks.filter(function (x) { return x !== m; }); else th.marks.push(m); changed(); } }, [HV.MARKS[m]]);
      })));
      box.appendChild(h('p', { 'class': 'small', text: th.ids.length + ' עקבות · קבצה: ' + whoLabel(th.by) }));
      box.appendChild(h('div', { 'class': 'hv-board small' }, th.ids.map(function (id) { return chipFor(id); })));
      box.appendChild(twoTap('לפרק את האי', 'לפרק? העקבות נשארות על הקיר. לגעת שוב', function () { HV.remove(H, th.id); setSel([]); changed(); }));
    }
    if (isl.length === 1 && trs.length && ids.length > 1) {
      var th2 = islandById(isl[0]), out = trs.filter(function (id) { return th2.ids.indexOf(id) < 0; });
      if (out.length) box.appendChild(h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn', onclick: function () { out.forEach(function (id) { HV.islandAdd(H, th2.id, id); }); setSel([th2.id]); changed(); } }, ['להוסיף ' + (out.length === 1 ? 'את העקבה' : 'את ' + out.length + ' העקבות') + ' לאי "' + shortText(th2.name || 'בלי שם', 30) + '"'])]));
    }
    if (trs.length >= 2 && !isl.length) {
      var nm2 = drafted(h('input', { type: 'text', 'class': 'ans small', id: 'new-isl', maxlength: 300, placeholder: 'מה מחבר ביניהן? שם במילים של הקבוצה', 'aria-label': 'שם לאי החדש' }), 'isl');
      box.appendChild(h('div', { 'class': 'hv-form' }, [h('h3', { 'class': 'hv-mini', text: 'לקבץ לאי חדש' }), nm2,
        h('button', { type: 'button', 'class': 'btn primary', onclick: function () {
          var th3 = HV.addThread(H, trs, nm2.value, [], UI.speaker);
          if (th3) { clearDraft('isl'); setSel([th3.id]); tip('נוצר אי' + (th3.name ? ' "' + th3.name + '"' : '') + '. הצל הרך מסביב לעקבות הוא האי. אפשר לתת לו סימן, להוסיף אליו עקבות, או למתוח ממנו קו.'); changed(); } } }, ['לקבץ לאי'])]));
    }
    if (ids.length === 2) {
      var txt = drafted(h('input', { type: 'text', 'class': 'ans small', id: 'rel-t', maxlength: 300, placeholder: 'במילים קצרות, אם רוצים', 'aria-label': 'מה הקו אומר' }), 'rel');
      box.appendChild(h('div', { 'class': 'hv-form' }, [h('h3', { 'class': 'hv-mini', text: 'למתוח קו ביניהן' }),
        h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סוג הקשר' }, Object.keys(HV.REL_KINDS).map(function (k) {
          var on = UI.relKind === k;
          return h('button', { type: 'button', 'class': 'opt rk-' + k + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.relKind = k; render(); } }, [HV.REL_KINDS[k]]);
        })), txt,
        h('button', { type: 'button', 'class': 'btn', onclick: function () {
          var r = HV.addRelation(H, ids[0], ids[1], UI.relKind, txt.value, UI.speaker);
          if (r) { clearDraft('rel'); setSel([]); tip('נמתח קו: ' + HV.REL_KINDS[r.kind] + '. נגיעה בתווית שעל הקו פותחת אותו. קו לא חייב להוביל למסקנה, ואם עולה משהו חדש אפשר להוסיף תגלית.'); changed(); } } }, ['למתוח קו']),
        h('p', { 'class': 'small quiet', text: 'לא כל קשר הוא הרמוניה. גם מתח וסתירה נשמרים כמו שהם.' })]));
    }
    if (ids.length > 1 || isl.length) box.appendChild(speakerBar(false));
    box.appendChild(h('p', {}, [h('button', { type: 'button', 'class': 'linkish', onclick: function () { setSel([]); render(); } }, ['לנקות את הבחירה'])]));
    return box;
  }
  function relPanel() {
    var r = H.relations.filter(function (x) { return x.id === UI.rel; })[0]; if (!r) return null;
    return h('div', { 'class': 'hv-selp' }, [h('h2', { 'class': 'hv-sub', text: 'קו: ' + HV.REL_KINDS[r.kind] }),
      r.text ? h('p', { text: r.text }) : null,
      h('div', { 'class': 'hv-board small' }, [chipFor(r.a), h('span', { 'aria-hidden': 'true', text: '⟷' }), chipFor(r.b)]),
      h('p', { 'class': 'small', text: 'מתח: ' + whoLabel(r.by) }),
      twoTap('למחוק את הקו', 'למחוק? רק לתיקון טעות. לגעת שוב', function () { HV.remove(H, r.id); UI.rel = null; UI.side = null; changed(); })]);
  }
  function capturePanel() {
    var c = CAPTURE[UI.cap], k = UI.cap;
    var area = k === 'notice' ? 'notice' : k === 'growing' ? 'create' : 'open';
    var types = c[2], cur = UI.ctype[k] || c[3];
    var box = h('div', { 'class': 'hv-capp' }, [h('h2', { 'class': 'hv-sub', text: c[1] })]);
    if (types) box.appendChild(h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סוג' }, Object.keys(types).map(function (t) {
      var on = cur === t;
      return h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.ctype[k] = t; render(); } }, [types[t]]);
    })));
    box.appendChild(speakerBar(true));
    var ta = drafted(h('textarea', { 'class': 'ans', id: 'cap-t', rows: 3, maxlength: HV.LIM.text, placeholder: 'במילים של מי שמנסח', 'aria-label': c[1] }), 'cap:' + k);
    box.appendChild(ta);
    var tog = function (id) { var i = UI.links.indexOf(id); if (i > -1) UI.links.splice(i, 1); else UI.links.push(id); render(); };
    var d = h('details', { 'class': 'hv-linker', open: UI.links.length ? true : null }, [h('summary', { text: 'נולד מתוך (לא חובה)' + (UI.links.length ? ': ' + UI.links.length : '') })]);
    if (H.threads.length) d.appendChild(h('div', { 'class': 'hv-board small' }, H.threads.map(function (th) { return chipFor(th.id, function () { tog(th.id); }, UI.links.indexOf(th.id) > -1); })));
    d.appendChild(h('div', { 'class': 'hv-board small' }, ordered().map(function (t) { return chipFor(t.id, function () { tog(t.id); }, UI.links.indexOf(t.id) > -1); })));
    box.appendChild(d);
    box.appendChild(h('details', { 'class': 'hv-linker hv-mvpick', open: UI.moves.length ? true : null }, [h('summary', { text: 'נוגע בתנועות (לא חובה)' + (UI.moves.length ? ': ' + moveNames(UI.moves).join(', ') : '') }),
      h('p', { 'class': 'small quiet', text: 'אפשר לבחור כמה, או אף אחת. תגלית יכולה לצמוח מכמה תנועות יחד.' }),
      moveChips(UI.moves, function (k) { flip(UI.moves, k); render(); })]));
    box.appendChild(h('button', { type: 'button', 'class': 'btn primary', onclick: function () {
      var type = k === 'question' ? 'question' : k === 'disagreement' ? 'disagreement' : cur;
      var it = HV.addItem(H, area, type, ta.value, UI.speaker, UI.links, UI.moves);
      if (it) { clearDraft('cap:' + k); UI.links = []; UI.moves = []; announce('נוסף: ' + shortText(it.text, 40)); changed(); var f = $('#cap-t'); if (f) f.focus(); }
      else ta.focus();
    } }, ['להוסיף (' + whoLabel(UI.speaker) + ')']));
    var mine = H.items.filter(function (it) { return it.area === area && (k === 'question' ? it.type !== 'disagreement' : k === 'disagreement' ? it.type === 'disagreement' : true); });
    if (mine.length) box.appendChild(h('ul', { 'class': 'hv-items' }, mine.slice(-3).reverse().map(function (it) { return itemView(it); })));
    return box;
  }

  /* what the group made: discoveries, what begins to grow, what remains open. Side by side, none above another. */
  function itemTypeLabel(it) { return it.area === 'create' ? HV.CREATE_TYPES[it.type] : it.area === 'open' ? HV.OPEN_TYPES[it.type] : it.area === 'notice' ? HV.NOTICE_TYPES[it.type] || 'תגלית' : 'מה לקחנו'; }
  function voiceForm(it) {
    var ta = drafted(h('textarea', { 'class': 'ans small', rows: 2, placeholder: 'גרסה אחרת, במילים של מי שמציע אותה', 'aria-label': 'קול אחר' }), 'v:' + it.id);
    return h('div', { 'class': 'hv-voice-f' }, [ta, h('div', { 'class': 'q-nav' }, [
      h('button', { type: 'button', 'class': 'btn', onclick: function () { if (HV.addVoice(H, it.id, ta.value, UI.speaker)) { UI.voiceFor = null; clearDraft('v:' + it.id); changed(); } } }, ['להוסיף את הקול (' + whoLabel(UI.speaker) + ')']),
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.voiceFor = null; render(); } }, ['ביטול'])])]);
  }
  function itemView(it, opts) {
    opts = opts || {};
    var li = colorize(h('li', { 'class': 'hv-item st-' + it.status + (it.diff ? ' diff' : '') }, [
      h('p', { 'class': 'hv-item-h' }, [h('span', { 'class': 'hv-type', text: itemTypeLabel(it) }), h('span', { 'class': 'hv-by', text: whoLabel(it.by) }),
        h('span', { 'class': 'hv-st', text: statusLabel(it) }), it.diff ? h('span', { 'class': 'hv-st diff', text: 'קולות שונים' }) : null,
        it.moves && it.moves.length ? h('span', { 'class': 'hv-mvtag', text: moveNames(it.moves).join(' · ') }) : null]),
      h('p', { 'class': 'hv-item-t', text: it.text }),
      it.links.length ? h('p', { 'class': 'hv-links' }, [h('span', { 'class': 'small quiet', text: 'נולד מתוך: ' })].concat(it.links.map(function (id) { return chipFor(id); }))) : null]), whoColor(it.by));
    if (it.voices.length) li.appendChild(h('ul', { 'class': 'hv-voices', 'aria-label': 'קולות נוספים' }, it.voices.map(function (v) {
      return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(v.by) }), h('span', { text: ' ' + v.text })]), whoColor(v.by));
    })));
    if (opts.readonly) return li;
    li.appendChild(h('div', { 'class': 'hv-acts' }, [
      it.status === 'suggestion' ? h('button', { type: 'button', 'class': 'btn small', onclick: function () { HV.accept(H, it.id); changed(); } }, ['הקבוצה מאשרת: שלנו']) : null,
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { UI.voiceFor = it.id; render(); } }, ['להוסיף קול אחר']),
      h('button', { type: 'button', 'class': 'linkish', 'aria-pressed': it.diff ? 'true' : 'false', onclick: function () { HV.markDiff(H, it.id, !it.diff); changed(); } }, [it.diff ? 'לא לסמן כקולות שונים' : 'לסמן: קולות שונים']),
      twoTap('למחוק', 'למחוק? רק לתיקון טעות, לא כדי ליישב מחלוקת. לגעת שוב', function () { HV.remove(H, it.id); changed(); })]));
    var mp = h('details', { 'class': 'hv-mvpick small', open: UI.mvOpen === it.id ? true : null }, [h('summary', { text: 'תנועות (לא חובה)' }),
      moveChips(it.moves || [], function (k) { UI.mvOpen = it.id; it.moves = HV.okMoves(flip((it.moves || []).slice(), k)); changed(); })]);
    mp.addEventListener('toggle', function () { if (mp.open) UI.mvOpen = it.id; else if (UI.mvOpen === it.id) UI.mvOpen = null; });
    li.appendChild(mp);
    if (UI.voiceFor === it.id) li.appendChild(voiceForm(it));
    return li;
  }
  function madePanel() {
    var box = h('div', { 'class': 'hv-made' }, [h('h2', { 'class': 'hv-sub', text: 'מה נוצר' }), h('p', { 'class': 'small quiet', text: HV.PRINCIPLE })]);
    var groups = [['מה נעשה גלוי', function (it) { return it.area === 'notice' || it.area === 'take'; }], ['מה מתחיל לצמוח', function (it) { return it.area === 'create'; }], ['מה נשאר פתוח', function (it) { return it.area === 'open'; }]];
    var any = false;
    groups.forEach(function (g) {
      var its = H.items.filter(g[1]); if (!its.length) return; any = true;
      box.appendChild(h('h3', { 'class': 'hv-mini', text: g[0] + ' (' + its.length + ')' }));
      box.appendChild(h('ul', { 'class': 'hv-items' }, its.map(function (it) { return itemView(it); })));
    });
    if (!any) box.appendChild(h('p', { 'class': 'small', text: 'עוד לא נוסף דבר. בתחתית הקיר, "בכל רגע", אפשר להוסיף תגלית, שאלה, מחלוקת או משהו שמתחיל לצמוח.' }));
    else box.appendChild(speakerBar(true));
    return box;
  }
  function setupPanel() {
    var box = h('div', { 'class': 'hv-setup' }, [h('h2', { 'class': 'hv-sub', text: 'משתתפים · ' + H.people.length + ' · עקבות · ' + H.traces.length })]);
    box.appendChild(h('ul', { 'class': 'hv-people' }, H.people.map(function (p) {
      var n = H.traces.filter(function (t) { return t.pid === p.id; }).length;
      return colorize(h('li', {}, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), h('b', { text: HV.personLabel(p) }), h('span', { 'class': 'small', text: ' · ' + n + ' עקבות ' }),
        twoTap('להסיר', 'להסיר את כל העקבות וההדים שלו? לגעת שוב', function () { HV.removePerson(H, p.id); setSel([]); changed(); })]), p.color);
    })));
    box.appendChild(filesBlock(false));
    box.appendChild(inviteBlock());
    return box;
  }
  function keepPanel() {
    var cb = h('input', { type: 'checkbox', id: 'hv-save-on' }); cb.checked = UI.save;
    cb.addEventListener('change', function () {
      if (cb.checked) { UI.save = true; UI.saveMsg = 'שומר…'; render(); saveNow().then(render); }
      else { UI.save = false; clearTimeout(saveT); HV.store.del('harvest:' + H.invite.id).then(function () { UI.saveMsg = 'השמירה כבויה, ומה שנשמר נמחק מהמכשיר.'; render(); }).catch(function () { render(); }); }
    });
    var msg = h('p', { 'class': 'small', role: 'status' });
    return h('div', { 'class': 'hv-keep' }, [h('h2', { 'class': 'hv-sub', text: 'שמירה וקבצים' }),
      h('p', { 'class': 'hv-privacy', text: 'שום דבר לא נשלח מהמכשיר שלך. אם תבחרו, הקציר יישמר רק במכשיר הזה, ותוכלו למחוק אותו בכל רגע.' }),
      h('label', { 'class': 'hv-toggle', 'for': 'hv-save-on' }, [cb, h('span', { text: 'לשמור במכשיר הזה' })]),
      h('p', { id: 'hv-save-msg', 'class': 'small', role: 'status', text: UI.saveMsg }),
      h('p', { 'class': 'small', text: 'לגיבוי, ולהמשך במפגש הבא, כדאי לשמור גם קובץ קציר. נתוני הדפדפן יכולים להימחק.' }),
      h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: function () { exportFile(msg); } }, ['לשמור קובץ קציר']),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () {
          clearTimeout(saveT); UI.save = false;
          HV.store.wipe('harvest:').then(function () { UI.saveMsg = 'כל הקצירים נמחקו מהמכשיר הזה. מה שעל המסך נשאר עד שתסגרו את הדף.'; render(); })
            .catch(function () { UI.saveMsg = 'לא הצלחתי לגשת לזיכרון הדפדפן.'; render(); });
        } }, ['למחוק מהמכשיר'])]), msg]);
  }

  /* ---------------------------------------------------------------- echoes: one trace, large; each person writes their own */
  function openEcho(id) { UI.focus = id; var t = traceById(id); if (UI.echoBy && t && UI.echoBy === 'p:' + t.pid) UI.echoBy = null; render(); var f = $('#echo-h'); if (f) f.focus(); }
  function echoView() {
    var list = ordered(), t = traceById(UI.focus), i = list.indexOf(t), author = person(t.pid);
    if (UI.echoBy && !HV.canEcho(H, t.id, UI.echoBy)) UI.echoBy = null;
    var es = echoesOf(t.id);
    var go = function (d) { var n = list[(i + d + list.length) % list.length]; openEcho(n.id); };
    var cards = h('ul', { 'class': 'hv-echoes', 'aria-label': 'ההדים' }, es.map(function (e) {
      return colorize(h('li', {}, [h('p', { 'class': 'hv-ek', text: HV.ECHO_KINDS[e.kind] }), h('p', { 'class': 'hv-et', text: e.text }),
        h('p', { 'class': 'hv-who' }, [h('i', { 'class': 'dot', 'aria-hidden': 'true' }), whoLabel(e.by)]),
        twoTap('למחוק', 'רק לתיקון טעות, בהסכמת מי שכתב. לגעת שוב', function () { HV.remove(H, e.id); changed(); })]), whoColor(e.by));
    }));
    var people = H.people.filter(function (p) { return p.id !== t.pid; });
    var form = h('div', { 'class': 'hv-echo-f' }, [h('h3', { 'class': 'hv-sub', text: 'להוסיף הד' }),
      h('p', { 'class': 'small', text: 'הד הוא מה שקרה למקשיב. הוא לא פרשנות של דברי האחר, לא דירוג ולא הצבעה.' }),
      h('p', { 'class': 'hv-mini', text: 'מי כותב עכשיו? כל אחד בוחר את שמו וכותב בעצמו.' })]);
    if (!people.length) form.appendChild(h('p', { 'class': 'small', text: 'כדי להדהד צריך עוד משתתף, מלבד מי שהביא את העקבה.' }));
    else {
      form.appendChild(h('div', { 'class': 'chips', role: 'group', 'aria-label': 'מי כותב' }, people.map(function (p) {
        var on = UI.echoBy === 'p:' + p.id;
        return colorize(h('button', { type: 'button', 'class': 'opt who' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.echoBy = on ? null : 'p:' + p.id; render(); } }, [HV.personLabel(p)]), p.color);
      })));
      form.appendChild(h('p', { 'class': 'small quiet', text: (author ? HV.personLabel(author) : 'מי') + ' הביא את העקבה, ולכן לא מופיע כאן. אין חובה להגיב לכל עקבה.' }));
      form.appendChild(h('div', { 'class': 'hv-ekinds', role: 'group', 'aria-label': 'סוג ההד' }, Object.keys(HV.ECHO_KINDS).map(function (k) {
        var on = UI.echoKind === k;
        return h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () { UI.echoKind = k; render(); } }, [HV.ECHO_KINDS[k]]);
      })));
      var ta = drafted(h('textarea', { id: 'echo-t', 'class': 'ans', rows: 2, maxlength: HV.LIM.echo, placeholder: 'במילה או במשפט קצר', 'aria-label': 'ההד' }), 'echo:' + t.id);
      form.appendChild(ta);
      var em = h('p', { 'class': 'small', role: 'status' });
      form.appendChild(h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: function () {
        if (!UI.echoBy) { em.textContent = 'קודם בוחרים מי כותב.'; return; }
        var e = HV.addEcho(H, t.id, UI.echoKind, ta.value, UI.echoBy);
        if (!e) { em.textContent = 'כותבים מילה או משפט קצר.'; ta.focus(); return; }
        clearDraft('echo:' + t.id); UI.echoBy = null; tip('נוסף הד של ' + whoLabel(e.by) + '. הוא מופיע ליד העקבה. אפשר שמישהו נוסף יגיב, לעבור לעקבה הבאה, או לחזור לקיר.'); changed();
      } }, ['להוסיף הד']), em]));
    }
    form.appendChild(h('p', { 'class': 'small quiet', text: 'הד נכתב רק בידי מי שאמר אותו. המנחה לא כותב בשם אף אחד.' }));
    var ov = h('div', { 'class': 'hv-echo', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'echo-h' }, [
      h('div', { 'class': 'hv-echo-top' }, [h('h2', { id: 'echo-h', tabindex: '-1', 'class': 'hv-sub', text: 'עקבה ' + (i + 1) + ' מתוך ' + list.length }),
        h('button', { type: 'button', 'class': 'btn', onclick: function () { UI.focus = null; render(); var b = document.getElementById('tr-' + t.id); if (b) b.focus(); } }, [isPhone() ? 'חזרה' : 'חזרה לקיר'])]),
      tipBar(),
      h('div', { 'class': 'hv-echo-in' }, [h('div', { 'class': 'hv-echo-c' }, [traceBody(t, true), es.length ? cards : h('p', { 'class': 'small quiet', text: 'עוד אין הדים לעקבה הזאת.' })]), form]),
      h('div', { 'class': 'q-nav hv-echo-nav' }, [h('button', { type: 'button', 'class': 'btn', onclick: function () { go(-1); } }, ['→ העקבה הקודמת']),
        h('button', { type: 'button', 'class': 'btn primary', onclick: function () { go(1); } }, ['העקבה הבאה ←'])])]);
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') { UI.focus = null; render(); } });
    return ov;
  }

  /* ---------------------------------------------------------------- the phone: islands as a list, traces open to their echoes */
  function phoneView() {
    var box = h('div', { 'class': 'hv-phone' });
    if (UI.intro && !UI.tour) box.appendChild(introCard());
    var tbp = tipBar(); if (tbp) box.appendChild(tbp);
    box.appendChild(h('p', {}, [h('button', { type: 'button', 'class': 'linkish hv-ph-help', 'aria-expanded': UI.side === 'help' ? 'true' : 'false', onclick: function () { UI.side = UI.side === 'help' ? null : 'help'; render(); } }, [UI.side === 'help' ? 'לסגור את ההסבר' : 'איך זה עובד?'])]));
    if (UI.side === 'help') { var hp = sidePanel(); if (hp) box.appendChild(hp); }
    box.appendChild(h('details', { 'class': 'hv-ph-mv' }, [h('summary', { text: 'שאלות הקציר' }), harvestQs('ph')]));
    box.appendChild(compass());
    var card = function (t) {
      var p = person(t.pid), ne = echoesOf(t.id).length;
      return colorize(h('li', {}, [h('button', { type: 'button', 'class': 'hv-ph-tr', onclick: function () { openEcho(t.id); } }, [
        t.img ? h('img', { src: t.img, alt: '' }) : h('i', { 'class': 'k', 'aria-hidden': 'true', text: t.au ? '♪' : t.k.slice(0, 1) }),
        h('span', {}, [h('b', { text: t.w ? shortText(t.w, 80) : t.k }), h('small', { text: (p ? HV.personLabel(p) : '') + ' · ' + t.k + (ne ? ' · ' + ne + ' הדים' : '') })])])]), p ? p.color : GROUP_C);
    };
    H.threads.forEach(function (th) {
      box.appendChild(colorize(h('section', { 'class': 'hv-ph-isl' }, [h('h2', { 'class': 'hv-sub', text: th.name || 'אי בלי שם' }),
        th.marks.length ? h('p', { 'class': 'small', text: th.marks.map(function (m) { return HV.MARKS[m]; }).join(' · ') }) : null,
        h('ul', { 'class': 'hv-ph-list' }, th.ids.map(traceById).filter(Boolean).map(card))]), islandColor(th)));
    });
    var al = H.threads.length ? H.traces.filter(function (t) { return !islandsOf(t.id).length; }) : ordered();
    if (al.length) box.appendChild(h('section', { 'class': 'hv-ph-isl alone' }, [h('h2', { 'class': 'hv-sub', text: H.threads.length ? 'עקבות שלא באף אי' : 'כל העקבות' }),
      h('ul', { 'class': 'hv-ph-list' }, al.map(card))]));
    if (H.relations.length) box.appendChild(h('section', { 'class': 'hv-ph-isl' }, [h('h2', { 'class': 'hv-sub', text: 'קווים' }),
      h('ul', { 'class': 'hv-ph-rel' }, H.relations.map(function (r) { return h('li', {}, [h('b', { text: HV.REL_KINDS[r.kind] + ': ' }), chipFor(r.a), ' ⟷ ', chipFor(r.b), r.text ? h('span', { 'class': 'small', text: ' · ' + r.text }) : null]); }))]));
    box.appendChild(h('p', { 'class': 'small quiet', text: 'בטלפון רואים את העקבות לפי איים, פותחים עקבה וקוראים את ההדים. הקיר המלא, עם גרירה ואיים, פתוח במחשב ובטאבלט.' }));
    var sp = UI.side === 'help' ? null : sidePanel(); if (sp) box.appendChild(sp);
    box.appendChild(captureBar());
    return box;
  }

  /* ---------------------------------------------------------------- the map and the written record */
  function mapView() {
    var box = h('section', { 'class': 'hv-record', id: 'hv-record' });
    var img = h('img', { 'class': 'hv-map', alt: 'מפת הקציר: מה הבאנו בשכבה החיצונית, החוטים באמצע, מה נעשה גלוי בפנים, ובצד מה שנשאר פתוח' });
    var mapMsg = h('p', { 'class': 'small quiet', role: 'status', text: 'מצייר את המפה…' });
    box.appendChild(h('details', { 'class': 'hv-howmap hv-noprint', open: true }, [h('summary', { text: 'איך לקרוא את המפה' }),
      h('ul', { 'class': 'small' }, [h('li', { text: 'בחוץ: העקבות שהבאנו, בצבע של מי שהביא.' }), h('li', { text: 'באמצע: האיים והקווים שהקבוצה יצרה.' }),
        h('li', { text: 'בפנים: התגליות, כולן באותו גודל.' }), h('li', { text: 'בצד: עקבות שנשארו בפני עצמן, ומה שנשאר פתוח.' }),
        h('li', { text: 'ההדים מופיעים ברשומה הכתובה שמתחת למפה.' })])]));
    box.appendChild(h('div', { 'class': 'hv-map-w' }, [img, mapMsg]));
    var cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1100;
    drawMap(cv).then(function () { img.src = cv.toDataURL('image/png'); mapMsg.textContent = ''; }).catch(function () { mapMsg.textContent = 'לא הצלחתי לצייר את המפה בדפדפן הזה.'; });
    var msg = h('p', { 'class': 'small', role: 'status' });
    box.appendChild(h('div', { 'class': 'q-nav hv-exp hv-noprint' }, [
      h('button', { type: 'button', 'class': 'btn primary', onclick: function () { exportImage(msg); } }, ['תמונה באיכות גבוהה']),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { exportFile(msg); } }, ['קובץ קציר, להמשך']),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { window.print(); } }, ['הדפסה או PDF'])]));
    box.appendChild(msg);
    box.appendChild(h('p', { 'class': 'small quiet hv-noprint', text: 'המפה מסדרת רק את מה שהקבוצה יצרה. היא לא בוחרת, לא מסכמת ולא מדרגת. בהדפסה בוחרים "שמירה כ־PDF" כדי לקבל קובץ PDF.' }));
    box.appendChild(writtenRecord());
    return box;
  }
  function writtenRecord() {
    var box = h('div', { 'class': 'hv-rec' }, [h('h2', { 'class': 'hv-rec-t', text: 'הקציר המשותף' })]);
    if (H.invite.q) box.appendChild(h('p', { 'class': 'hv-rec-q', text: H.invite.q }));
    HV.recordSections(H).forEach(function (s) {
      var sec = h('section', { 'class': 'hv-rec-s' }, [h('h3', { text: s.title })]), ul = h('ul', {});
      s.entries.forEach(function (e) {
        if (e.kind === 'person') ul.appendChild(colorize(h('li', { 'class': 'hv-rec-p' }, [h('b', { text: HV.personLabel(e.person) }), h('span', { 'class': 'small', text: ' · ' + e.traces.length + ' עקבות' }),
          h('ul', { 'class': 'hv-rec-tr' }, e.traces.map(function (t) { return h('li', {}, [t.img ? h('img', { src: t.img, alt: '' }) : null, h('span', { text: t.k + (t.w ? ': ' + t.w : '') })]); }))]), e.person.color));
        else if (e.kind === 'echoes') ul.appendChild(h('li', { 'class': 'hv-rec-e' }, [h('b', { text: traceLabel(e.trace) }), h('span', { 'class': 'small', text: ' · ' + whoLabel('p:' + e.trace.pid) }),
          h('ul', {}, e.echoes.map(function (x) { return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(x.by) }), ' ' + HV.ECHO_KINDS[x.kind] + ' ' + x.text]), whoColor(x.by)); }))]));
        else if (e.kind === 'thread') ul.appendChild(h('li', { 'class': 'hv-rec-th' }, [h('b', { text: '◌ ' + (e.thread.name || 'אי בלי שם') }),
          e.thread.marks.length ? h('span', { 'class': 'small', text: ' · ' + e.thread.marks.map(function (m) { return HV.MARKS[m]; }).join(', ') }) : null,
          h('div', { 'class': 'hv-board small' }, e.thread.ids.map(function (id) { return chipFor(id); }))]));
        else if (e.kind === 'relation') ul.appendChild(h('li', { 'class': 'hv-rec-th' }, [h('b', { text: HV.REL_KINDS[e.relation.kind] + ': ' }), chipFor(e.relation.a), ' ⟷ ', chipFor(e.relation.b),
          e.relation.text ? h('span', { 'class': 'small', text: ' · ' + e.relation.text }) : null]));
        else if (e.kind === 'alone') ul.appendChild(h('li', { 'class': 'hv-rec-th' }, [h('b', { text: 'עקבות שנשארו בפני עצמן' }), h('div', { 'class': 'hv-board small' }, e.traces.map(function (t) { return chipFor(t.id); }))]));
        else if (e.kind === 'item') ul.appendChild(itemView(e.item, { readonly: true }));
        else if (e.kind === 'voices') ul.appendChild(colorize(h('li', { 'class': 'hv-rec-v' }, [h('b', { text: 'קולות שונים: ' }), e.item.text,
          h('ul', {}, e.item.voices.map(function (v) { return colorize(h('li', {}, [h('span', { 'class': 'hv-by', text: whoLabel(v.by) }), ' ' + v.text]), whoColor(v.by)); }))]), whoColor(e.item.by)));
      });
      sec.appendChild(ul); box.appendChild(sec);
    });
    if (H.people.length) box.appendChild(h('p', { 'class': 'hv-rec-legend' }, H.people.map(function (p) { return colorize(h('span', {}, [h('i', { 'class': 'dot' }), HV.personLabel(p)]), p.color); })));
    return box;
  }

  /* the map is drawn on a canvas (1600 × 1100 on screen, 4800 × 3300 for the image).
     Three layers: outside what we brought, in the middle the islands and lines, inside what became visible. Several
     discoveries stand side by side, all the same size. Traces that stayed on their own keep their place. What remains
     open has its own area. */
  var INK = '#14304D', PAPER = '#FBF8F2', MUTED = '#6B4E3A';
  function loadImg(src) { return new Promise(function (ok) { if (!src) { ok(null); return; } var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function lines(ctx, t, maxW, max) {
    var w = String(t || '').split(/\s+/), L = [], c = '';
    w.forEach(function (x) { var n = (c + ' ' + x).trim(); if (ctx.measureText(n).width > maxW && c) { L.push(c); c = x; } else c = n; });
    if (c) L.push(c);
    if (max && L.length > max) { L = L.slice(0, max); L[max - 1] = L[max - 1].replace(/\s*\S*$/, '') + '…'; }
    return L;
  }
  function roundRect(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function mapLayout(W, Hh, u) {
    var openItems = H.items.filter(function (it) { return it.area === 'open' || it.diff; });
    var openW = openItems.length ? 400 * u : 0;
    var conn = H.threads.length || H.relations.length;
    var al = conn ? HV.alone(H) : [];
    var aloneW = al.length ? 250 * u : 0;
    var x0 = openW ? openW + 40 * u : 40 * u, x1 = W - 40 * u - aloneW, cx = x0 + (x1 - x0) / 2, cy = Hh * 0.53;
    var rx = Math.min((x1 - x0 - 120 * u) / 2, 600 * u), ry = Math.min(Hh * 0.38, 420 * u);
    var aloneIds = {}; al.forEach(function (t) { aloneIds[t.id] = 1; });
    /* the ring: traces of each island next to each other, then the traces joined only by lines */
    var ring = [], seen = {};
    H.threads.forEach(function (th) { th.ids.forEach(function (id) { if (!seen[id] && traceById(id)) { seen[id] = 1; ring.push(traceById(id)); } }); });
    ordered().forEach(function (t) { if (!seen[t.id] && !aloneIds[t.id]) { seen[t.id] = 1; ring.push(t); } });
    var pos = {}, n = ring.length;
    ring.forEach(function (t, i) { var a = -Math.PI / 2 + ((i + 0.5) / Math.max(1, n)) * Math.PI * 2; pos[t.id] = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, a: a }; });
    /* islands sit on the middle ring, at the mean direction of their traces */
    H.threads.forEach(function (th) {
      var sx = 0, sy = 0, k = 0;
      th.ids.forEach(function (id) { var p = pos[id]; if (p) { sx += Math.cos(p.a); sy += Math.sin(p.a); k++; } });
      if (!k) return;
      var a = Math.atan2(sy, sx); pos[th.id] = { x: cx + Math.cos(a) * rx * 0.8, y: cy + Math.sin(a) * ry * 0.8, a: a };
    });
    spread(H.threads.map(function (th) { return pos[th.id]; }).filter(Boolean), cx, cy, rx * 0.8, ry * 0.8, 0.42);
    /* discoveries: several centres, all the same size */
    var disc = H.items.filter(function (it) { return it.area === 'notice' || it.area === 'take'; });
    var nd = disc.length, R = (nd <= 1 ? 105 : nd <= 3 ? 88 : nd <= 5 ? 72 : 60) * u, rr = nd <= 1 ? 0 : nd === 2 ? R * 1.15 : R * 1.35 + (nd > 4 ? 20 * u : 0);
    disc.forEach(function (it, i) { var a = -Math.PI / 2 + (i / Math.max(1, nd)) * Math.PI * 2 + (nd === 2 ? Math.PI / 2 : 0); pos[it.id] = { x: cx + Math.cos(a) * rr * (rx / ry), y: cy + Math.sin(a) * rr, r: R }; });
    /* what begins to grow: around the discoveries, toward what it came from */
    var grow = H.items.filter(function (it) { return it.area === 'create'; });
    grow.forEach(function (it, i) {
      var ps = it.links.map(function (id) { return pos[id]; }).filter(Boolean), a;
      if (ps.length) { var sx = 0, sy = 0; ps.forEach(function (p) { sx += p.x - cx; sy += p.y - cy; }); a = Math.atan2(sy, sx); }
      else a = Math.PI / 2 + (i - (grow.length - 1) / 2) * 0.5;
      pos[it.id] = { x: cx + Math.cos(a) * rx * 0.4, y: cy + Math.sin(a) * ry * 0.48, a: a };
    });
    spread(grow.map(function (it) { return pos[it.id]; }), cx, cy, rx * 0.4, ry * 0.48, 0.5);
    return { cx: cx, cy: cy, rx: rx, ry: ry, pos: pos, ring: ring, alone: al, disc: disc, grow: grow, openItems: openItems, openW: openW, x0: x0 };
  }
  /* keep points on an ellipse at least `gap` radians apart, so labels do not sit on each other */
  function spread(ps, cx, cy, rx, ry, gap) {
    if (ps.length < 2) return;
    ps.sort(function (a, b) { return a.a - b.a; });
    for (var it = 0; it < 30; it++) {
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i], q = ps[(i + 1) % ps.length], d = q.a - p.a; if (i === ps.length - 1) d += Math.PI * 2;
        if (d < gap) { var m = (gap - d) / 2; p.a -= m; q.a += m; }
      }
    }
    ps.forEach(function (p) { p.x = cx + Math.cos(p.a) * rx; p.y = cy + Math.sin(p.a) * ry; });
  }
  function drawMap(cv) {
    var W = cv.width, Hh = cv.height, u = W / 1600, ctx = cv.getContext('2d'), F = 'Heebo, Arial, sans-serif', FS = '"Frank Ruhl Libre", Georgia, serif';
    var L = mapLayout(W, Hh, u);
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return ready.then(function () { return Promise.all(L.ring.concat(L.alone).map(function (t) { return loadImg(t.img); })); }).then(function (imgs) {
      var imgOf = {}; L.ring.concat(L.alone).forEach(function (t, i) { imgOf[t.id] = imgs[i]; });
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, Hh);
      ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
      /* title */
      ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = '700 ' + 30 * u + 'px ' + F;
      ctx.fillText(lines(ctx, H.invite.q || 'הקציר המשותף', W - 400 * u, 1)[0], W - 40 * u, 44 * u);
      ctx.fillStyle = MUTED; ctx.font = '400 ' + 16 * u + 'px ' + F;
      ctx.fillText('הקציר המשותף · ' + new Date().toLocaleDateString('he-IL') + ' · ' + H.people.length + ' משתתפים, ' + H.traces.length + ' עקבות', W - 40 * u, 78 * u);
      /* the layers */
      ctx.save(); ctx.strokeStyle = '#E3D8C4'; ctx.lineWidth = 1.5 * u;
      ctx.beginPath(); ctx.ellipse(L.cx, L.cy, L.rx, L.ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([3 * u, 5 * u]); ctx.beginPath(); ctx.ellipse(L.cx, L.cy, L.rx * 0.66, L.ry * 0.66, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      var P = L.pos;
      /* trace → island lines */
      H.threads.forEach(function (th) {
        var c = P[th.id]; if (!c) return; var col = islandColor(th);
        th.ids.forEach(function (id) { var p = P[id]; if (!p) return; curve(ctx, p.x, p.y, c.x, c.y, col, 2 * u, null, 0.85); });
      });
      /* relations */
      H.relations.forEach(function (r) {
        var a = P[r.a], b = P[r.b]; if (!a || !b) return; var s = REL_STYLE[r.kind];
        curve(ctx, a.x, a.y, b.x, b.y, s[0], s[2] * u, s[1] ? s[1].split(' ').map(function (v) { return v * u; }) : null, 0.85, 0.25);
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        ctx.font = '500 ' + 13 * u + 'px ' + F; var lt = HV.REL_KINDS[r.kind], tw = ctx.measureText(lt).width + 16 * u;
        ctx.fillStyle = PAPER; roundRect(ctx, mx - tw / 2, my - 11 * u, tw, 22 * u, 11 * u); ctx.fill();
        ctx.strokeStyle = s[0]; ctx.lineWidth = 1 * u; ctx.stroke(); ctx.fillStyle = s[0]; ctx.textAlign = 'center'; ctx.fillText(lt, mx, my + u);
      });
      /* discovery ← sources */
      L.disc.concat(L.grow).forEach(function (it) {
        var c = P[it.id]; if (!c) return;
        it.links.forEach(function (id) { var p = P[id]; if (p) curve(ctx, c.x, c.y, p.x, p.y, INK, 1.2 * u, null, 0.55); });
      });
      /* islands */
      H.threads.forEach(function (th) {
        var c = P[th.id]; if (!c) return; var col = islandColor(th);
        var label = (th.name || 'אי בלי שם') + (th.marks.length ? ' · ' + th.marks.map(function (m) { return HV.MARKS[m]; }).join(' · ') : '');
        ctx.font = '500 ' + 16 * u + 'px ' + F; label = lines(ctx, label, 260 * u, 1)[0];
        var tw = ctx.measureText(label).width + 28 * u;
        ctx.fillStyle = PAPER; roundRect(ctx, c.x - tw / 2, c.y - 17 * u, tw, 34 * u, 17 * u); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 1.8 * u; ctx.stroke(); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(label, c.x, c.y + u);
      });
      /* traces */
      L.ring.forEach(function (t) { traceMark(ctx, t, P[t.id].x, P[t.id].y, imgOf[t.id], u, F, FS, P[t.id].y > L.cy); });
      /* what begins to grow */
      L.grow.forEach(function (it) {
        var c = P[it.id]; ctx.font = '400 ' + 14 * u + 'px ' + F; var t = lines(ctx, it.text, 200 * u, 1)[0], tw = ctx.measureText(t).width + 40 * u;
        ctx.fillStyle = '#EEF0E4'; roundRect(ctx, c.x - tw / 2, c.y - 15 * u, tw, 30 * u, 15 * u); ctx.fill();
        if (it.status === 'suggestion') { ctx.save(); ctx.setLineDash([5 * u, 4 * u]); ctx.strokeStyle = '#6E7B4F'; ctx.lineWidth = 1 * u; ctx.stroke(); ctx.restore(); }
        leaf(ctx, c.x + tw / 2 - 16 * u, c.y, 7 * u);
        ctx.fillStyle = '#4E5A33'; ctx.textAlign = 'center'; ctx.fillText(t, c.x - 6 * u, c.y + u);
      });
      /* discoveries: same size, none above another */
      L.disc.forEach(function (it) {
        var c = P[it.id], R = c.r;
        ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
        if (it.status === 'suggestion') { ctx.save(); ctx.setLineDash([6 * u, 5 * u]); ctx.strokeStyle = '#C8963E'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(c.x, c.y, R + 5 * u, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        ctx.textAlign = 'center';
        ctx.fillStyle = it.type === 'tension' ? '#E8A27F' : '#C8963E'; ctx.font = '500 ' + 11 * u + 'px ' + F;
        ctx.fillText(it.area === 'take' ? 'מה לקחנו' : HV.NOTICE_TYPES[it.type] || 'תגלית', c.x, c.y - R * 0.62);
        var fs = Math.max(12, Math.min(17, R / 5.2)) * u; ctx.fillStyle = PAPER; ctx.font = '400 ' + fs + 'px ' + FS;
        var ls = lines(ctx, it.text, R * 1.55, R > 80 * u ? 4 : 3);
        ls.forEach(function (l, k) { ctx.fillText(l, c.x, c.y - (ls.length - 1) * fs * 0.62 + k * fs * 1.24 - 4 * u); });
        ctx.fillStyle = '#E9DFCC'; ctx.font = '400 ' + 10.5 * u + 'px ' + F;
        ctx.fillText(whoLabel(it.by) + (it.status === 'suggestion' ? ' · הצעה' : '') + (it.links.length ? ' · נולד מ־' + it.links.length : ''), c.x, c.y + R * 0.66);
      });
      /* traces that stayed on their own */
      if (L.alone.length) {
        var bw = 210 * u, cols = Math.min(2, L.alone.length), rows = Math.ceil(Math.min(L.alone.length, 6) / 2), bx = W - 30 * u - bw, by = 108 * u, bh = 40 * u + rows * 100 * u;
        ctx.save(); ctx.setLineDash([2 * u, 4 * u]); ctx.strokeStyle = '#B9AA8F'; ctx.lineWidth = 1.5 * u; roundRect(ctx, bx, by, bw, bh, 16 * u); ctx.stroke(); ctx.restore();
        ctx.fillStyle = MUTED; ctx.font = '400 ' + 13 * u + 'px ' + F; ctx.textAlign = 'center'; ctx.fillText('עקבות שנשארו בפני עצמן', bx + bw / 2, by + 20 * u);
        L.alone.slice(0, 6).forEach(function (t, i) { var c2 = i % cols, r2 = Math.floor(i / cols); traceMark(ctx, t, bx + bw - (c2 + 0.5) * (bw / cols), by + 74 * u + r2 * 100 * u, imgOf[t.id], u * 0.8, F, FS, true); });
        if (L.alone.length > 6) { ctx.fillStyle = MUTED; ctx.font = '400 ' + 12 * u + 'px ' + F; ctx.fillText('ועוד ' + (L.alone.length - 6), bx + bw / 2, by + bh - 8 * u); }
      }
      /* what remains open */
      if (L.openW) openZone(ctx, L, u, F, Hh);
      /* legend */
      ctx.textAlign = 'right'; ctx.font = '400 ' + 13 * u + 'px ' + F;
      var lx = W - 40 * u, ly = Hh - 26 * u;
      H.people.forEach(function (p) {
        var nm = HV.personLabel(p), tw = ctx.measureText(nm).width;
        ctx.beginPath(); ctx.arc(lx - 6 * u, ly, 6 * u, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill();
        ctx.fillStyle = INK; ctx.fillText(nm, lx - 16 * u, ly + u); lx -= tw + 40 * u;
      });
      ctx.textAlign = 'center'; ctx.fillStyle = '#8A96A3'; ctx.font = '400 ' + 13 * u + 'px ' + F; ctx.fillText(HV.PRINCIPLE, L.x0 + (W - L.x0) / 2 - 100 * u, Hh - 26 * u);
      return cv;
    });
  }
  function curve(ctx, x1, y1, x2, y2, col, lw, dash, alpha, bend) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1), ny = x2 - x1, b = bend || 0.12;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha || 1; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx + nx * b, my + ny * b, x2, y2); ctx.stroke(); ctx.restore();
  }
  function leaf(ctx, x, y, r) { ctx.save(); ctx.fillStyle = '#6E7B4F'; ctx.beginPath(); ctx.moveTo(x - r, y + r); ctx.bezierCurveTo(x - r, y - r * 0.4, x, y - r, x + r, y - r); ctx.bezierCurveTo(x + r, y + r * 0.2, x + r * 0.2, y + r, x - r, y + r); ctx.fill(); ctx.restore(); }
  function traceMark(ctx, t, x, y, im, u, F, FS, below) {
    var p = person(t.pid), col = p ? p.color : GROUP_C, kd = kindOf(t), top = y;
    ctx.textAlign = 'center';
    if (im) {
      var w = 70 * u, hh = 54 * u;
      ctx.save(); ctx.shadowColor = 'rgba(20,48,77,.25)'; ctx.shadowBlur = 6 * u; ctx.shadowOffsetY = 2 * u; ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2 - 4 * u, y - hh / 2 - 4 * u, w + 8 * u, hh + 8 * u); ctx.restore();
      var s = Math.max(w / im.width, hh / im.height); ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2, y - hh / 2, w, hh); ctx.clip();
      ctx.drawImage(im, x - im.width * s / 2, y - im.height * s / 2, im.width * s, im.height * s); ctx.restore(); top = y + hh / 2 + 4 * u;
    } else if (kd === 'au') {
      ctx.beginPath(); ctx.arc(x, y, 22 * u, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.fillStyle = '#C8963E'; [10, 20, 14, 24].forEach(function (hh2, i) { ctx.fillRect(x - 9 * u + i * 5 * u, y - hh2 / 2 * u, 2 * u, hh2 * u); }); top = y + 22 * u;
    } else if (kd === 'q') {
      ctx.save(); ctx.setLineDash([4 * u, 3 * u]); ctx.strokeStyle = '#8E4A2C'; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.arc(x, y, 30 * u, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      ctx.fillStyle = INK; ctx.font = '400 ' + 11 * u + 'px ' + F; var ql = lines(ctx, t.w || t.k, 50 * u, 3); ql.forEach(function (l, k) { ctx.fillText(l, x, y - (ql.length - 1) * 6.5 * u + k * 13 * u); }); top = y + 30 * u;
    } else if (kd === 'word') {
      ctx.fillStyle = INK; ctx.font = '700 ' + 24 * u + 'px ' + F; ctx.fillText(t.w, x, y); top = y + 14 * u;
    } else {
      ctx.fillStyle = INK; ctx.font = (kd === 'story' ? '400 ' + 14 * u + 'px ' + FS : '400 ' + 13 * u + 'px ' + F);
      var tl = lines(ctx, kd === 'story' ? '״' + (t.w || '') + '״' : (t.w || t.k), 150 * u, 2); tl.forEach(function (l, k) { ctx.fillText(l, x, y - (tl.length - 1) * 8 * u + k * 17 * u); }); top = y + tl.length * 8.5 * u;
    }
    ctx.font = '400 ' + 11 * u + 'px ' + F; var nm = p ? shortText(HV.personLabel(p), 18) : '', ne = echoesOf(t.id).length;
    var lab = nm + (ne ? ' · ' + ne + ' הדים' : '');
    ctx.fillStyle = INK; ctx.fillText(lab, x - 6 * u, top + 12 * u);
    var tw = ctx.measureText(lab).width; ctx.beginPath(); ctx.arc(x + tw / 2 + 2 * u, top + 12 * u, 4 * u, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  }
  function openZone(ctx, L, u, F, Hh) {
    var x = 30 * u, y = 108 * u, w = L.openW - 20 * u, hh = Hh - y - 60 * u;
    ctx.save(); ctx.fillStyle = '#F8F1E6'; roundRect(ctx, x, y, w, hh, 22 * u); ctx.fill(); ctx.setLineDash([7 * u, 5 * u]); ctx.strokeStyle = '#8E4A2C'; ctx.lineWidth = 2 * u; ctx.stroke(); ctx.restore();
    ctx.textAlign = 'right'; var rx = x + w - 22 * u, cy = y + 34 * u;
    ctx.fillStyle = '#8E4A2C'; ctx.font = '700 ' + 22 * u + 'px ' + F; ctx.fillText('מה נשאר פתוח', rx, cy); cy += 28 * u;
    ctx.fillStyle = MUTED; ctx.font = '400 ' + 13 * u + 'px ' + F; ctx.fillText(HV.PRINCIPLE, rx, cy); cy += 34 * u;
    L.openItems.forEach(function (it) {
      if (cy > y + hh - 40 * u) return;
      var kind = it.area === 'open' ? HV.OPEN_TYPES[it.type] : 'קולות שונים';
      ctx.fillStyle = '#8E4A2C'; ctx.font = '500 ' + 12 * u + 'px ' + F; ctx.fillText(kind + ' · ' + whoLabel(it.by), rx, cy); cy += 22 * u;
      ctx.fillStyle = INK; ctx.font = '500 ' + 16 * u + 'px ' + F;
      lines(ctx, it.text, w - 44 * u, 3).forEach(function (l) { ctx.fillText(l, rx, cy); cy += 22 * u; });
      it.voices.slice(0, 3).forEach(function (v) {
        if (cy > y + hh - 30 * u) return;
        ctx.fillStyle = whoColor(v.by); ctx.font = '500 ' + 12 * u + 'px ' + F; ctx.fillText(whoLabel(v.by) + ':', rx, cy);
        var off = ctx.measureText(whoLabel(v.by) + ': ').width;
        ctx.fillStyle = INK; ctx.font = '400 ' + 13 * u + 'px ' + F; ctx.fillText(lines(ctx, v.text, w - 60 * u - off, 1)[0], rx - off, cy); cy += 20 * u;
      });
      cy += 14 * u;
    });
  }

  /* ---------------------------------------------------------------- export, save */
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function exportImage(msg) {
    msg.textContent = 'מכין תמונה באיכות גבוהה…';
    var cv = document.createElement('canvas'); cv.width = 4800; cv.height = 3300;
    drawMap(cv).then(function () {
      cv.toBlob(function (b) {
        if (!b) { msg.textContent = 'לא הצלחתי להכין תמונה כאן.'; return; }
        HV.saveBlob(b, 'קציר-משותף-' + stamp() + '.png', 'הקציר המשותף').then(function (how) { msg.textContent = how === 'cancelled' ? '' : 'התמונה מוכנה (4800 × 3300).'; });
      }, 'image/png');
    }).catch(function () { msg.textContent = 'לא הצלחתי להכין תמונה כאן.'; });
  }
  function exportFile(msg) {
    var blob = new Blob([JSON.stringify(HV.harvestFile(H))], { type: 'application/json' });
    HV.saveBlob(blob, 'קציר-משותף-' + stamp() + '.json', 'קובץ קציר').then(function (how) {
      if (how !== 'cancelled') UI.exported = H.updated;
      msg.textContent = how === 'cancelled' ? '' : 'קובץ הקציר מוכן. במפגש הבא פותחים אותו כאן ב"לפתוח קובץ קציר, ולהמשיך".';
    });
  }
  var saveT = null;
  function scheduleSave() { if (!UI.save) return; clearTimeout(saveT); saveT = setTimeout(saveNow, 500); }
  function saveNow() {
    if (!UI.save) return Promise.resolve();
    var rec = { savedAt: Date.now() + '-' + Math.random().toString(36).slice(2, 7), data: HV.harvestFile(H) };
    return HV.store.putVerified('harvest:' + H.invite.id, rec).then(function () {
      UI.saveMsg = 'נשמר במכשיר הזה, ' + new Date().toTimeString().slice(0, 5) + '.'; UI.savedAt = H.updated;
      var m = $('#hv-save-msg'); if (m) m.textContent = UI.saveMsg;
    }).catch(function () { UI.save = false; UI.saveMsg = 'השמירה לא הצליחה בדפדפן הזה. הקציר נשאר בדף, ואפשר לשמור קובץ קציר.'; render(); });
  }
  /* closing the page with work that lives only in the page asks first */
  window.addEventListener('beforeunload', function (e) {
    if (!H || !H.traces.length) return;
    if ((UI.save && UI.savedAt === H.updated) || UI.exported === H.updated) return;
    e.preventDefault(); e.returnValue = '';
  });
  window.addEventListener('beforeprint', function () { if (H && H.traces.length && UI.view !== 'map') { UI.view = 'map'; UI.focus = null; render(); } });
  window.addEventListener('resize', function () { if (H && UI.view === 'wall' && !isPhone()) drawSvg(); });
  start();
})();
