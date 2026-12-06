/* An app installed before 8.11 still opens at /journey/?source=app (its old start page): send it to the home page, with the figure. */
if (/[?&]source=app\b/.test(location.search)) location.replace('/?source=app');
/* The adaptive mechanism prototype: the conversation.
   One question at a time. Answers stay in this page's memory only: nothing is stored or sent. */
(function () {
  var K = window.EF_K, E = window.EF_E, IDEAS = window.IDEAS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  /* The intention is always a "how" question (creator's ruling 31.10). The step shows the stem "כיצד אוכל" and
     keeps only the person's continuation, so the engine reads their words without the stem. */
  var STEM = 'כיצד אוכל';
  function howQ(t) {
    t = (t || '').trim().replace(/[.\s]+$/, '');
    if (!t) return '';
    if (!/^(כיצד|איך)[\s]/.test(t)) t = STEM + ' ' + t;
    return /\?$/.test(t) ? t : t + '?';
  }

  var S = {
    step: 'mode', back: [], ret: null, path: null, level: null, mode: null, intro: 0,
    a: { place: '', placeType: '', magic: '', challenge: '', curiosity: '', value: '', minutes: 45, boundaries: '',
      gvalue: '', call: '', people: '', groupSize: '', forces: '', purposes: [], purpose: '', done: '', meetings: 2, meetingMinutes: 90 },
    themes: null, journey: null, fruits: [], swaps: {}, flowAt: null
  };

  var panel = $('#panel'), trail = $('#trail'), out = $('#out'), center = $('#f-center');
  /* a plain progress bar above the question replaces the large circle (creator 19.11: the circle was unclear) */
  var prog = h('div', { 'class': 'prog', id: 'prog' });
  trail.parentNode.insertBefore(prog, trail);
  var field = new window.EF_Field($('#field'));

  /* -------- the steps -------- */
  /* 06.12 (creator's brief): one entrance, three ways to begin. The value question of the five-stage page lives here now,
     after the "how" question and before time and boundaries. */
  var SOLO = ['place', 'magic', 'challenge', 'curiosity', 'value', 'conditions'];
  var GROUP = ['place', 'magic', 'challenge', 'people', 'forces', 'done', 'gvalue', 'purpose', 'gcall', 'gconditions'];
  function flow() {
    // 06.12: the entrance is one screen with three ways to begin. No readiness-path screen and no level screen:
    // the level is set quietly by the form (personal l2, participatory l3) and stays one tap away on the summary.
    // The introduction to the Wanderer is an optional side screen, reached from the entrance.
    var f = ['mode'];
    f = f.concat(S.mode === 'group' ? GROUP : SOLO);
    f.push('reflect');
    return f;
  }
  var RING = { path: 0, intro: 0, level: 0, mode: 0, place: 1, magic: 1, challenge: 1, people: 1, forces: 1,
    curiosity: 2, value: 2, purpose: 2, done: 2, gvalue: 2, gcall: 2, conditions: 3, gconditions: 3, reflect: 3 };
  var SHORT = { path: 'מאיפה מתחילים', intro: 'להכיר את המשוטט', level: 'דרגת השוטטות', mode: 'שלוש דרכים להתחיל',
    place: 'המקום', magic: 'הקסם', challenge: 'האתגר', curiosity: 'מה מושך', value: 'הערך', conditions: 'התנאים',
    people: 'האנשים', forces: 'הכוחות והקשרים', purpose: 'הכוונה', done: 'מה כבר נעשה', gvalue: 'הערך המכוון', gcall: 'שאלת הקריאה', gconditions: 'התנאים', reflect: 'מה הבנתי' };

  function guide(text) {
    // guidance adapts to the level: always for l1, on touch for l2, never in the way for l3–l4
    if (!text) return null;
    if (S.level === 'l1') return h('p', { 'class': 'q-help' }, [text]);
    if (S.level === 'l2') return h('details', { 'class': 'q-more' }, [h('summary', { text: 'דוגמה' }), h('p', { text: text })]);
    return null;
  }

  function ask(o) {
    // o: {q, sub, key, area, example, chips:[{v,t}], chipKey, multi, skip}
    var box = h('div', { 'class': 'q' });
    // 05.12: no kicker on the questions. The progress line above already names the step.
    box.appendChild(h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: o.q }));
    if (o.sub) box.appendChild(h('p', { 'class': 'q-sub', text: o.sub }));
    if (o.note) box.appendChild(h('p', { 'class': 'q-sub q-note', text: o.note }));
    var g = guide(o.example); if (g) box.appendChild(g);
    if (o.chips) {
      var row = h('div', { 'class': 'chips', role: 'group', 'aria-label': o.q });
      o.chips.forEach(function (c) {
        var cur = S.a[o.chipKey];
        var on = o.multi ? cur.indexOf(c.v) > -1 : String(cur) === String(c.v);
        row.appendChild(h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
          onclick: function () {
            if (o.multi) { var i = S.a[o.chipKey].indexOf(c.v); if (i > -1) S.a[o.chipKey].splice(i, 1); else S.a[o.chipKey].push(c.v); }
            else S.a[o.chipKey] = c.v;
            if (o.chipKey === 'placeType' || o.chipKey === 'minutes' || o.chipKey === 'meetings') field.set(o.chipKey, RING[S.step], String(c.v));
            render();
          } }, [c.t]));
      });
      box.appendChild(row);
    }
    if (o.chips2) box.appendChild(o.chips2);
    var input = null;
    if (o.key) {
      input = h(o.area ? 'textarea' : 'input', { id: 'ans', 'class': 'ans', rows: o.area ? 3 : null, type: o.area ? null : 'text',
        'aria-labelledby': 'q-t', placeholder: o.ph || 'במילים שלכם…', autocomplete: 'off' });
      input.value = S.a[o.key] || '';
      input.addEventListener('input', function () { S.a[o.key] = input.value; });
      if (!o.area) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); next(); } });
      if (o.stem) {
        input.setAttribute('aria-label', o.q + ' ' + o.stem);
        input.removeAttribute('aria-labelledby');
        box.appendChild(h('div', { 'class': 'stemmed' }, [h('span', { 'class': 'stem', 'aria-hidden': 'true', text: o.stem }), input]));
      } else box.appendChild(input);
      if (o.key2) {
        var i2 = h('input', { 'class': 'ans small', type: 'text', placeholder: o.ph2, 'aria-label': o.ph2, autocomplete: 'off' });
        i2.value = S.a[o.key2] || ''; i2.addEventListener('input', function () { S.a[o.key2] = i2.value; });
        box.appendChild(i2);
      }
    }
    var nav = h('div', { 'class': 'q-nav' });
    nav.appendChild(h('button', { type: 'button', 'class': 'btn primary', onclick: next }, [S.ret ? 'חזרה לסיכום' : 'המשך']));
    if (o.skip !== false) nav.appendChild(h('button', { type: 'button', 'class': 'linkish', onclick: function () { if (o.key) S.a[o.key] = ''; next(); } }, [o.skipLabel || 'עוד לא יודעים, לדלג']));
    // 05.12: earlier choices are reached by stepping back, not by chips on every screen
    if (S.back.length && !S.ret) nav.appendChild(h('button', { type: 'button', 'class': 'linkish', onclick: back }, ['אחורה']));
    box.appendChild(nav);
    return box;
  }

  var STEPS = {
    path: function () {
      var box = h('div', { 'class': 'q' }, [
        h('p', { 'class': 'q-k', text: 'מאיפה מתחילים' }),
        h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: 'מאיפה תרצו להתחיל?' }),
        h('p', { 'class': 'q-sub', text: 'אלה לא דרגות ולא מבחן. אפשר להחליף מסלול בכל רגע, בלי לאבד תשובות.' })
      ]);
      var list = h('div', { 'class': 'paths' });
      K.PATHS.forEach(function (p, i) {
        list.appendChild(h('button', { type: 'button', 'class': 'path p' + i + (S.path === p.id ? ' on' : ''), 'aria-pressed': S.path === p.id ? 'true' : 'false',
          onclick: function () {
            S.path = p.id; S.levelSuggested = p.level; if (!S.levelChosen) S.level = p.level;
            field.set('path', 0, p.id);
            next();
          } }, [h('b', { text: p.label }), h('span', { text: p.say })]));
      });
      box.appendChild(list);
      return box;
    },
    intro: function () {
      var parts = [
        { k: '1 · מיהו המשוטט', t: 'להניח את המפה',
          body: [h('p', { text: 'אנחנו לא הולכים לאיבוד רק כדי לאבד את הדרך. אנחנו משחררים לזמן מה את הצורך לדעת, לשלוט ולתכנן הכול מראש, כדי לפגוש את מה שלא יכולנו לצפות.' }),
            h('p', { 'class': 'quiet', text: 'יוצאים מא׳ אל ב׳, ומה שמשמעותי הוא לעיתים ג׳. השוטטות יוצרת תנאים לגלות את ג׳. זו לא הבטחה, וזה גם לא ויתור על תכנון.' })],
          img: ['../img/getting-lost.jpg', 'הדמות ההולכת של ליאל על שביל מתפתל בעיר מצוירת'] },
        { k: '2 · היסודות', t: 'חלק מרשת חיה',
          body: [h('p', { text: 'אנחנו לא יחידים נפרדים בעולם של חפצים נפרדים ומשאבים בלי סוף. אנחנו חלק מרשת חיה של קשרים: תלויים בה, תורמים לה, ומושפעים מהתנאים שמקיימים אותה.' }),
            h('p', { 'class': 'quiet', text: 'בתמונת EGO האדם עומד בראש פירמידה. בתמונת ECO הוא חלק מרשת החיים: תלוי בה, ומשפיע עליה. השוטטות היא דרך לשהות לזמן מה בין כאוס לסדר, ולשים לב למה שמתחיל לצמוח.' })],
          img: ['../img/ego-eco.jpg', 'EGO: האדם בראש פירמידה. ECO: האדם אחד ממעגל של יצורים קשורים'] },
        { k: '3 · חמש התובנות', t: 'חמש תובנות לחיים',
          body: [h('ul', { 'class': 'ins' }, K.INSIGHTS.map(function (x) { return h('li', { 'class': x.mid ? 'mid' : '' }, [h('b', { text: x.n }), h('span', { text: x.d })]); })),
            h('p', { 'class': 'quiet small', text: 'אלה לא צווים. הם כיוונים לקשב, לשיקול דעת ולפעולה. במרכז, מידת האמצע.' })] }
      ];
      var p = parts[S.intro];
      var box = h('div', { 'class': 'q intro' }, [
        h('p', { 'class': 'q-k', text: 'להכיר את המשוטט · ' + p.k }),
        h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: p.t })
      ]);
      if (p.img) box.appendChild(h('img', { src: p.img[0], alt: p.img[1], 'class': 'intro-img', loading: 'lazy' }));
      p.body.forEach(function (b) { box.appendChild(b); });
      var dots = h('div', { 'class': 'intro-dots', 'aria-hidden': 'true' }, parts.map(function (_, i) { return h('i', { 'class': i === S.intro ? 'on' : '' }); }));
      var nav = h('div', { 'class': 'q-nav' });
      if (S.intro < 2) nav.appendChild(h('button', { type: 'button', 'class': 'btn primary', onclick: function () { S.intro++; render(); } }, ['הלאה']));
      else nav.appendChild(h('button', { type: 'button', 'class': 'btn primary', onclick: function () { S.introSeen = true; go(S.mode ? 'place' : 'mode'); } }, ['מוכנים? יוצאים למסע']));
      if (S.intro > 0) nav.appendChild(h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.intro--; render(); } }, ['אחורה']));
      else nav.appendChild(h('button', { type: 'button', 'class': 'linkish', onclick: function () { go('mode'); } }, ['חזרה לשלוש הדרכים']));
      nav.appendChild(h('a', { 'class': 'linkish', href: '../method/' }, ['לעמוד הגישה']));
      box.appendChild(dots); box.appendChild(nav);
      return box;
    },
    level: function () {
      var sug = S.levelSuggested || 'l2';
      var box = h('div', { 'class': 'q' }, [
        h('p', { 'class': 'q-k', text: 'דרגת השוטטות' }),
        h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: 'באיזו דרגה תרצו לשוטט היום?' }),
        h('p', { 'class': 'q-sub', text: 'הדרגה משנה את עומק המסע, לא את הגישה. היא בוחרת כמה תחנות יהיו, כמה הכוונה תקבלו ואילו שאלות ילוו אתכם. מי שמנוסה יכול לבחור היום דרגה פשוטה.' })
      ]);
      var list = h('div', { 'class': 'levels' });
      K.LEVELS.forEach(function (l, i) {
        var on = S.level === l.id;
        list.appendChild(h('button', { type: 'button', 'class': 'lvl' + (on ? ' on' : '') + (l.id === sug && !S.level ? ' sug' : ''), 'aria-pressed': on ? 'true' : 'false',
          onclick: function () { S.level = l.id; S.levelChosen = true; field.set('level', 0, l.id); next(); } }, [
          h('span', { 'class': 'lvl-rings', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(function (k) { return h('i', { 'class': k <= i ? 'on' : '' }); })),
          h('b', { text: l.name }),
          l.id === sug ? h('em', { text: 'מוצע לפי המסלול' }) : null,
          h('dl', {}, [
            h('div', {}, [h('dt', { text: 'המסע' }), h('dd', { text: l.practice })]),
            h('div', {}, [h('dt', { text: 'הכוונה' }), h('dd', { text: l.guidance })]),
            h('div', {}, [h('dt', { text: 'השאלה' }), h('dd', { text: l.depthQ })])
          ])
        ]));
      });
      box.appendChild(list);
      return box;
    },
    mode: function () {
      /* 06.12 (creator's brief): "לצאת לשוטט" is the one entrance. Three ways to begin, not three methods:
         a first taste of ten minutes, and the two forms of the approach, personal and participatory. */
      var box = h('div', { 'class': 'q q-door' }, [
        h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: 'איך תרצו להתחיל?' }),
        h('p', { 'class': 'q-sub', text: 'שלוש דרכים להתחיל, לא שלוש שיטות. שבע התנועות מלוות את כולן.' })
      ]);
      var ECO = { solo: 'האקוסיסטם העירוני', group: 'האקוסיסטם הקהילתי' };
      var NEXT = { solo: 'בוחרים מקום, מנסחים שאלה וערך, ויוצאים לשוטט.',
        group: 'מכינים את המקום, האנשים והכוונה, ומקבלים תהליך של מפגש אחד או כמה.' };
      var WHO = { solo: 'דיאלוג עם המקום ועם רשת החיים שבו', group: 'דיאלוג עם אנשים, קבוצות וקהילות' };
      var list = h('div', { 'class': 'modes2 modes3' });
      list.appendChild(h('a', { 'class': 'mode-b m-try', href: '../try/' }, [
        h('small', { 'class': 'eco', text: 'טעימה ראשונה' }),
        h('b', { text: '10 דקות' }),
        h('small', { 'class': 'who', text: 'לכל אחד, עכשיו, בלי הכנה' }),
        h('span', { 'class': 'next', text: 'מחדדים קשב, מנסחים שאלה ומלקטים מהמרחב.' })
      ]));
      K.MODES.forEach(function (m) {
        var on = S.mode === m.id;
        list.appendChild(h('button', { type: 'button', 'class': 'mode-b m-' + m.id + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
          onclick: function () {
            S.mode = m.id; field.set('mode', 0, m.id);
            if (!S.levelChosen) S.level = m.id === 'group' ? 'l3' : 'l2';
            next();
          } }, [
          h('small', { 'class': 'eco', text: ECO[m.id] }),
          h('b', { text: m.name }),
          h('small', { 'class': 'who', text: WHO[m.id] }),
          h('span', { 'class': 'next', text: NEXT[m.id] })
        ]));
      });
      box.appendChild(list);
      box.appendChild(h('p', { 'class': 'q-alt small' }, [
        h('button', { type: 'button', 'class': 'linkish', onclick: function () { go('intro'); } }, ['רוצים להכיר את המשוטט קודם?'])]));
      return box;
    },
    value: function () {
      /* from the five-stage page (06.12): value gives direction without deciding where the wandering will lead */
      return ask({ q: 'על מה חשוב לך לשמור, גם אם השוטטות תיקח אותך למקומות לא צפויים?', kicker: 'הערך',
        sub: 'הערך נותן כיוון לשוטטות, בלי לקבוע מראש מה יתגלה. אליו חוזרים בסוף הדרך.',
        note: 'אם עדיין לא ברור מה חשוב לך, אפשר לצאת גם בלי להגדיר זאת. לפעמים הערך מתגלה או מתבהר תוך כדי השוטטות.',
        skipLabel: 'עוד לא ברור, אפשר להמשיך בלי להגדיר',
        key: 'value', area: true, example: 'למשל: סקרנות, כבוד למקום ולאנשים בו, הקשבה, הנאה.' });
    },
    gvalue: function () {
      /* 06.12 (creator): the participatory process also starts from a guiding value, and from it an outgoing question or call */
      return ask({ q: 'איזה ערך מכוון את התהליך?', kicker: 'הערך המכוון',
        sub: 'קודם הערך: הוא נותן כיוון לתהליך, בלי לקבוע מראש מה יתגלה. ממנו נגזרות הכוונה ושאלת הקריאה.',
        note: 'אם עדיין לא ברור מה חשוב לנו, אפשר לצאת גם בלי להגדיר זאת. לפעמים הערך מתגלה או מתבהר תוך כדי השוטטות.',
        skipLabel: 'עוד לא ברור, אפשר להמשיך בלי להגדיר',
        key: 'gvalue', ph: 'הערך, במילה או במשפט',
        example: 'למשל: שייכות, הקשבה, אמון, אכפתיות למקום.' });
    },
    gcall: function () {
      /* 06.12 (creator): value, then intention, then an outgoing question or call */
      return ask({ q: 'עם איזו שאלה או קריאה יוצאים לשוטט יחד?', kicker: 'שאלת הקריאה',
        sub: 'מתוך מה שכבר ידוע לכם — הערך או הכוונה — מנסחים שאלה פתוחה או קריאה, שאיתה הקבוצה יוצאת לשוטט.',
        key: 'call', ph: 'כיצד נוכל… או קריאה',
        example: 'למשל: כיצד נוכל להרגיש בבית ברחוב שלנו? או: בואו נגלה מי עוד גר כאן.' });
    },
    place: function () {
      var g = S.mode === 'group';
      return ask({ q: g ? 'איזה מקום או קהילה התהליך יפגוש?' : 'איזה מקום תרצו לפגוש?',
        kicker: g ? 'הכנה עם המנחה · המקום או הקהילה' : null,
        key: 'place', ph: 'למשל: השכונה שלי, הגינה ליד בית הספר, הרחוב הראשי',
        example: 'אפשר לכתוב שם של מקום, או משפט קצר עליו.',
        chips: K.PLACES.map(function (p) { return { v: p.id, t: p.name }; }), chipKey: 'placeType' });
    },
    magic: function () {
      return ask({ q: S.mode === 'group' ? 'מה הקסם של המקום או הקהילה?' : 'מה הקסם של המקום?', kicker: S.mode === 'group' ? 'הכנה עם המנחה · הסיפור והזהות' : 'סיפור המקום',
        sub: 'לפני שמחפשים בעיה או משימה, מכירים במקום כשלם.', key: 'magic', area: true,
        example: 'מה אתם אוהבים שם? מה מיוחד בו, גם אם זה קטן?' });
    },
    challenge: function () {
      return ask({ q: S.mode === 'group' ? 'מה האתגר של המקום או הקהילה?' : 'מה האתגר של המקום?', kicker: S.mode === 'group' ? 'הכנה עם המנחה · האתגרים והמתחים' : 'סיפור המקום',
        key: 'challenge', area: true, example: 'מה קשה שם, מה חסר, מה נמצא במתח?' });
    },
    curiosity: function () {
      return ask({ q: 'איזו שאלה תיקחו איתכם לדרך?', kicker: 'הכוונה',
        sub: 'הכוונה של המסע היא שאלה שמתחילה ב"כיצד". מה מושך אתכם שם, ומה תרצו לגלות? המשיכו את המשפט במילים שלכם.',
        key: 'curiosity', area: true, stem: STEM, ph: 'לגלות…',
        example: 'למשל: כיצד אוכל לגלות היכן נוצרים חיבורים בין אנשים בשכונה?' });
    },
    conditions: function () {
      return ask({ q: 'כמה זמן יש, ואיזה גבול חשוב לכבד?', kicker: 'התנאים',
        chips: [{ v: 20, t: 'כ-20 דקות' }, { v: 45, t: 'כ-45 דקות' }, { v: 90, t: 'שעה וחצי' }, { v: 150, t: 'יותר משעתיים' }], chipKey: 'minutes',
        key: 'boundaries', ph: 'גבול שחשוב לכבד, אם יש (למשל: לא מצלמים אנשים בלי רשות)',
        example: 'גבולות הם חלק מהערך. המשוטט יציג אותם בכרטיס המסע.' });
    },
    people: function () {
      return ask({ q: 'מי האנשים והקבוצות שישתתפו?', kicker: 'הכנה עם המנחה · האנשים והקבוצות', key: 'people', area: true,
        chips: [{ v: 'small', t: 'עד 10' }, { v: 'mid', t: '10 עד 25' }, { v: 'large', t: 'יותר מ-25' }], chipKey: 'groupSize',
        example: 'מי הם, מה מחבר ביניהם, ומי עוד לא בחדר.' });
    },
    forces: function () {
      return ask({ q: 'אילו כוחות וקשרים כבר פועלים שם?', kicker: 'הכנה עם המנחה · הכוחות והקשרים', key: 'forces', area: true,
        example: 'ארגונים, יוזמות, אנשי מפתח, קשרים בין קבוצות.' });
    },
    purpose: function () {
      return ask({ q: 'עם איזו כוונה נכנסים לתהליך?', kicker: 'הכנה עם המנחה · הכוונה', key: 'purpose', area: true,
        sub: 'נכנסים עם כוונה, והמטרה מתגבשת רק אחרי התהליך. הכוונה נותנת כיוון לתהליך, בלי לסגור את החקירה או לקבוע מראש מה יתגלה. אפשר לסמן גם כיוונים מרכזיים, ולפיהם ייבחרו כלים ממאגר הכלים המשתתפים.',
        chips: K.PURPOSES.map(function (p, i) { return { v: i, t: p }; }), chipKey: 'purposes', multi: true });
    },
    done: function () {
      return ask({ q: 'מה כבר נעשה עד עכשיו?', kicker: 'הכנה עם המנחה · העבודה שכבר נעשתה', key: 'done', area: true,
        example: 'מפגשים קודמים, מיפוי, תוכניות, מה למדתם.' });
    },
    gconditions: function () {
      var row = h('div', { 'class': 'chips', role: 'group', 'aria-label': 'אורך מפגש' });
      [60, 90, 120, 180].forEach(function (v) {
        var on = Number(S.a.meetingMinutes) === v;
        row.appendChild(h('button', { type: 'button', 'class': 'opt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
          onclick: function () { S.a.meetingMinutes = v; render(); } }, [v === 60 ? 'שעה' : v === 90 ? 'שעה וחצי' : v === 120 ? 'שעתיים' : 'שלוש שעות']));
      });
      return ask({ q: 'כמה מפגשים, ואיזה גבול חשוב לכבד?', kicker: 'התנאים',
        chips: [1, 2, 3, 4].map(function (n) { return { v: n, t: n === 1 ? 'מפגש אחד' : n + ' מפגשים' }; }), chipKey: 'meetings',
        chips2: h('div', { 'class': 'sub-chips' }, [h('span', { 'class': 'quiet small', text: 'אורך כל מפגש:' }), row]),
        key: 'boundaries', ph: 'גבול שחשוב לכבד, אם יש', skip: false });
    },
    reflect: function () { return reflect(); }
  };

  /* -------- reflect: the mechanism listens and says what it understood -------- */
  function reflect() {
    var u = E.understand(S.a);
    if (!S.themes) S.themes = u.themes.map(function (t) { return t.id; });
    var box = h('div', { 'class': 'q reflect' }, [
      h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: 'הנה מה ששמעתי. נכון?' }),
      h('p', { 'class': 'q-sub', text: 'אפשר לתקן כל דבר, להוסיף או להוריד נושא. המשוטט לא מוסיף ידע על המקום משלו.' })
    ]);
    var lv = byId(K.LEVELS, S.level), md = byId(K.MODES, S.mode), pt = byId(K.PLACES, S.a.placeType);
    var rows = [
      ['המקום', [S.a.place, pt && pt.name].filter(Boolean).join(' · '), 'place'],
      ['הקסם', S.a.magic, 'magic'], ['האתגר', S.a.challenge, 'challenge']
    ];
    if (S.mode === 'group') {
      rows.push(['האנשים', S.a.people, 'people'], ['הכוחות והקשרים', S.a.forces, 'forces'],
        ['מה כבר נעשה', S.a.done, 'done'],
        ['הערך המכוון', S.a.gvalue, 'gvalue'],
        ['הכוונה', [S.a.purpose].concat(S.a.purposes.map(function (i) { return K.PURPOSES[i]; })).filter(Boolean).join(' · '), 'purpose'],
        ['שאלת הקריאה', S.a.call, 'gcall'],
        ['תנאים', S.a.meetings + ' מפגשים, ' + S.a.meetingMinutes + ' דקות כל אחד' + (S.a.boundaries ? ' · גבול: ' + S.a.boundaries : ''), 'gconditions']);
    } else {
      rows.push(['הכוונה', howQ(S.a.curiosity), 'curiosity'], ['הערך', S.a.value, 'value'],
        ['תנאים', 'כ-' + S.a.minutes + ' דקות' + (S.a.boundaries ? ' · גבול: ' + S.a.boundaries : ''), 'conditions']);
    }
    var dl = h('dl', { 'class': 'heard' });
    rows.forEach(function (r) {
      dl.appendChild(h('div', {}, [h('dt', { text: r[0] }), h('dd', {}, [r[1] ? h('q', { text: r[1] }) : h('span', { 'class': 'quiet', text: 'לא נאמר' })]),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.ret = 'reflect'; go(r[2]); } }, ['לתקן'])]));
    });
    box.appendChild(dl);
    var th = h('div', { 'class': 'themes' }, [h('p', { 'class': 'small', text: 'נושאים שזיהיתי במילים שלכם:' })]);
    var row = h('div', { 'class': 'chips' });
    K.THEMES.forEach(function (t) {
      var on = S.themes.indexOf(t.id) > -1, f = u.themes.filter(function (x) { return x.id === t.id; })[0];
      row.appendChild(h('button', { type: 'button', 'class': 'opt theme' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
        title: f ? 'בגלל המילה "' + f.because + '"' : 'להוסיף',
        onclick: function () { var i = S.themes.indexOf(t.id); if (i > -1) S.themes.splice(i, 1); else S.themes.push(t.id); render(); } },
        [t.name, f && on ? h('small', { text: ' · "' + f.because + '"' }) : null]));
    });
    th.appendChild(row);
    box.appendChild(th);
    box.appendChild(h('div', { 'class': 'q-nav' }, [
      h('button', { type: 'button', 'class': 'btn primary', onclick: build }, ['זה נכון. בנו את המסע']),
      h('button', { type: 'button', 'class': 'linkish', onclick: back }, ['אחורה'])
    ]));
    return box;
  }

  /* -------- build: compose and show the journey -------- */
  function build() {
    S.a.themes = S.themes.slice();
    S.journey = E.compose({ level: S.level, mode: S.mode }, S.a, IDEAS);
    S.swaps = {}; S.flowAt = null; S.stepAt = 0;
    S.step = 'journey';
    var n = S.mode === 'group' ? S.journey.meetings.length : S.journey.stations.length;
    field.emerge(n, JSON.stringify(S.a));
    render();
    out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  function stationCard(st, idx, key) {
    var sw = S.swaps[key];
    var cur = sw != null ? (sw === -1 ? { rec: st.rec, why: st.why } : st.alts[sw]) : { rec: st.rec, why: st.why };
    var r = cur.rec, lv = S.level;
    var card = h('article', { 'class': 'stn' }, [
      h('div', { 'class': 'stn-h' }, [h('span', { 'class': 'stn-n', text: idx }), null,
        h('span', { 'class': 'stn-min', text: r.min ? 'כ-' + r.min + ' דקות' : '' })]),
      h('h4', { text: r.name }),
      h('p', { 'class': 'inv', text: r.invite || '' }),
      S.mode !== 'group' && K.STOPS[st.role] ? h('p', { 'class': 'stop-at' }, [h('b', { text: 'איפה לעצור: ' }), K.STOPS[st.role]]) : null
    ]);
    if (r.note && (S.mode === 'group' || lv === 'l1')) card.appendChild(h('p', { 'class': 'note' }, [h('b', { text: S.mode === 'group' ? 'למנחה: ' : 'טיפ: ' }), r.note]));
    if (r.border && S.mode === 'group') card.appendChild(h('p', { 'class': 'small' }, [h('span', { 'class': 'verify', text: 'שיוך למאגר בבדיקה' })]));
    /* 05.12 (creator): we are the source of knowledge and propose the process. No "why here", no swapping. */
    return card;
  }

  function band() {
    var g = S.mode === 'group';
    return h('div', { 'class': 'band7' }, [
      h('ol', {}, K.MOVES.map(function (m, i) {
        var ex = g ? K.MOVES_GROUP[i] : null;
        return h('li', { 'class': i === 6 ? 'cel' : '' }, [h('b', { text: m }), g ? h('span', { 'class': ex ? '' : 'tbd', text: ex || 'טרם נוסח' }) : null]);
      })),
      h('p', { 'class': 'small quiet', text: 'שבע התנועות הן השדרה של כל מסע. הן חוצות אותו כולו, ואינן ממופות אחת לאחת לתחנות' + (g ? ' או למפגשים.' : '.') })
    ]);
  }

  function rerender() { if (S.collect) renderCollect(); else renderJourney(); }
  function renderJourney() {
    var J = S.journey; out.innerHTML = ''; out.hidden = false;
    var lv = J.level, g = J.mode === 'group';
    var head = h('header', { 'class': 'j-head' }, [
      h('p', { 'class': 'kicker', text: (g ? 'שוטטות בדיאלוג משתתף' : 'מסע שוטטות אישי') + ' · אב-טיפוס' }),
      h('h2', { id: 'j-t', tabindex: '-1', text: 'מסע שוטטות' + (J.place ? ': ' + J.place : '') }),
      h('div', { 'class': 'j-meta' }, [
        h('span', { text: g ? J.meetings.length + ' מפגשים' : 'כ-' + J.minutes + ' דקות מתוך ' + J.budget }),
        J.placeName ? h('span', { text: J.placeName }) : null
      ])
    ]);
    out.appendChild(head);
    var story = h('div', { 'class': 'j-story' });
    if (!g && J.intention) story.appendChild(h('div', { 'class': 'intent' }, [
      h('span', { 'class': 'intent-k', text: 'שאלת הכוונה' }), h('p', { 'class': 'intent-q', text: howQ(J.intention) })]));
    if (false) story.appendChild(h('dl', { 'class': 'mc' }, [
      h('p', { 'class': 'mc-k', text: 'סיפור המקום, במילים שלכם' }),
      J.magic ? h('div', { 'class': 'mc-i magic' }, [h('dt', { text: 'הקסם' }), h('dd', { text: J.magic })]) : null,
      J.challenge ? h('div', { 'class': 'mc-i challenge' }, [h('dt', { text: 'האתגר' }), h('dd', { text: J.challenge })]) : null]));
    if (!g && S.a.value) story.appendChild(h('p', { 'class': 'bound value' }, [h('b', { text: 'הערך שיוצאים איתו: ' }), S.a.value]));
    if (g && S.a.gvalue) story.appendChild(h('p', { 'class': 'bound value' }, [h('b', { text: 'הערך המכוון: ' }), S.a.gvalue]));
    var gInt = g ? [S.a.purpose].concat(S.a.purposes.map(function (i) { return K.PURPOSES[i]; })).filter(Boolean).join(' · ') : '';
    if (gInt) story.appendChild(h('p', { 'class': 'bound value' }, [h('b', { text: 'הכוונה: ' }), gInt]));
    if (g && S.a.call) story.appendChild(h('div', { 'class': 'intent' }, [
      h('span', { 'class': 'intent-k', text: 'שאלת הקריאה' }), h('p', { 'class': 'intent-q', text: S.a.call })]));
    if (J.boundaries) story.appendChild(h('p', { 'class': 'bound' }, [h('b', { text: 'גבול שחשוב לכבד: ' }), J.boundaries]));
    out.appendChild(story);

    if (!g) {
      var fb = viewBlock(J);
      if (fb) out.appendChild(fb);
      var more = h('details', { 'class': 'j-list' }, [h('summary', { text: 'המסע כרשימה' })]);
      if (J.lenses && J.lenses.offered.length) more.appendChild(lensBlock(J.lenses));
      var list = h('div', { 'class': 'stations' });
      J.stations.forEach(function (st, i) { list.appendChild(stationCard(st, i + 1, 's' + i)); });
      if (!J.stations.length) list.appendChild(h('p', { text: 'לא מצאתי רעיון שמתאים לזמן ולמקום שתיארתם. אפשר להאריך את הזמן או לבחור מקום אחר.' }));
      more.appendChild(list);
      more.appendChild(toolBlock(J));
      if (!fb) more.open = true;
      out.appendChild(more);
    } else {
      var gfb = viewBlock(J);
      if (gfb) out.appendChild(gfb);
      out.appendChild(h('div', { 'class': 'prep' }, [
        h('b', { text: 'הכנה עם המנחה' }),
        h('p', { 'class': 'small', text: 'הנושאים: ' + K.PREP.join(', ') + '. מה שכתבתם מופיע כאן במילים שלכם, ונשאר בדף הזה בלבד.' }),
        h('dl', {}, [['האנשים', S.a.people], ['הכוחות והקשרים', S.a.forces], ['מה כבר נעשה', S.a.done]]
          .filter(function (x) { return x[1]; }).map(function (x) { return h('div', {}, [h('dt', { text: x[0] }), h('dd', {}, [h('q', { text: x[1] })])]); }))
      ]));
      if (J.frame) out.appendChild(h('div', { 'class': 'prep frame' }, [
        h('b', { text: 'מסגרת אפשרית לתהליך כולו: ' + J.frame.name }),
        h('p', { 'class': 'small', text: J.frame.essence }),
        h('p', { 'class': 'small' }, [h('b', { text: 'היקף: ' }), [J.frame.scale, J.frame.time].filter(Boolean).join(' · ') + '. זה תהליך שלם ולא כלי למפגש אחד, ולכן הוא לא משובץ באף מפגש. אם בוחרים בו, הוא מעצב את כל התהליך.']),
        h('p', { 'class': 'small' }, [h('a', { href: '../' + J.frame.href, target: '_blank', rel: 'noopener', text: 'לקרוא על התהליך המלא' })])
      ]));
      var ms = h('div', { 'class': 'meetings' });
      J.meetings.forEach(function (m, mi) {
        var mt = h('section', { 'class': 'meet' + (m.closing ? ' closing' : '') }, [h('h3', { text: 'מפגש ' + m.n + (m.closing ? ': רפלקציה וחגיגה' : '') }), h('span', { 'class': 'quiet small', text: m.minutes + ' דקות' })]);
        m.ideas.forEach(function (st, i) { mt.appendChild(stationCard(st, m.n + '.' + (i + 1), 'm' + mi + 'i' + i)); });
        var pur = m.tool.purposes.map(function (i) { return K.PURPOSES[i]; });
        var tf = m.tool.found, t0 = tf[0];
        mt.appendChild(h('article', { 'class': 'stn tool' }, [
          h('div', { 'class': 'stn-h' }, [h('span', { 'class': 'stn-role', text: m.closing ? 'סיום רפלקטיבי וחגיגי' : 'כלי השתתפותי' }),
            t0 && t0.time ? h('span', { 'class': 'stn-min', text: t0.time }) : (!m.closing && pur.length ? h('span', { 'class': 'stn-min', text: 'לפי הכוונה: ' + pur.join(', ') }) : null)]),
          h('h4', { text: t0 ? t0.name : 'כלי למפגש' }),
          h('p', { 'class': 'inv', text: t0 ? t0.essence : (m.tool.avail != null && m.tool.avail < 15 ? 'הרעיונות של המפגש ממלאים את רוב הזמן שלו, ולא נשאר מקום לכלי נוסף.' : 'לא מצאתי כלי שמתאים גם לכוונה או למילים שכתבתם וגם לזמן שנשאר במפגש. אפשר לבחור כלי מהקטלוג, או להשתמש בכלי שאתם מכירים.') }),
          t0 && t0.discover ? h('p', { 'class': 'note' }, [h('b', { text: 'מה הוא יכול לעזור לגלות: ' }), t0.discover]) : null,
          h('p', { 'class': 'tool-go' }, [
            t0 ? h('a', { 'class': 'more', href: '../' + t0.href, target: '_blank', rel: 'noopener', text: 'לפתוח את הכלי המלא' }) : null,
          ])
        ]));
        ms.appendChild(mt);
        if (m.harvestAfter) ms.appendChild(h('div', { 'class': 'harvest' }, [h('b', { text: 'קציר משותף' }),
          h('span', { text: 'מה עובר מהמפגש הזה לבא אחריו. עקבה אישית נכנסת לקציר רק אם מי שיצר אותה בחר לשתף.' })]));
      });
      out.appendChild(ms);
      out.appendChild(toolBlock(J));
      out.appendChild(h('p', { 'class': 'small quiet', text: 'הקציר המשותף נאסף בלי שרת: כל משתתף בוחר אילו עקבות לשתף, ושולח את הקובץ בעצמו. גם הביטוי של ערך ושחרור בתהליך משתתף עוד פתוח.' }));
      out.appendChild(inviteBlock());
    }

    /* 05.12 (creator): the end is the harvest. One insight in your words, then the flow leaves as an image to share. */
    var galV = S.view === 'gallery';
    var ins = h('textarea', { 'class': 'ans', rows: 2, id: 'j-ins', placeholder: galV ? 'מה הקולאז\' מספר? תובנה, או הפלואו של הדרך במילים' : (J.depthQ || 'מה גילית?'), 'aria-label': 'מה גילית בדרך?' });
    ins.value = S.insight || ''; ins.addEventListener('input', function () { S.insight = ins.value; });
    var shareMsg = h('p', { 'class': 'small quiet', role: 'status' });
    var end = h('div', { 'class': 'j-end', id: 'j-end' }, [
      h('p', { 'class': 'j-sec end-k', text: 'סיום השוטטות' }),
      h('h3', { text: 'בסוף הדרך: מה גילית?' }),
      /* celebration (06.12): recognition and gratitude, and a return to the value with an understanding that may have changed */
      h('p', { 'class': 'small cel-q', text: 'ורגע של חגיגה: על מה אני מודה מהדרך הזו?' + (!g && S.a.value ? ' ומה השתנה ביחס לערך שיצאתי איתו, "' + S.a.value + '"?' : '') + (g && S.a.gvalue ? ' ומה השתנה ביחס לערך שהכווין אותנו, "' + S.a.gvalue + '"?' : '') }),
      /* 06.12 (creator): value may also emerge on the way; asked only when none was written, never assumed */
      (!g && !S.a.value) ? h('p', { 'class': 'small cel-q', text: 'האם במהלך השוטטות התבהר משהו שחשוב לך?' }) : null,
      (g && !S.a.gvalue) ? h('p', { 'class': 'small cel-q', text: 'האם במהלך השוטטות התבהר משהו שחשוב לנו?' }) : null,
      ins,
      h('button', { type: 'button', 'class': 'btn primary', onclick: function () { if (galV) shareCollage(shareMsg); else shareFlow(shareMsg); } }, [galV ? 'לשתף את הקולאז\' כתמונה' : 'לשתף את הפלואו כתמונה']), shareMsg
    ]);
    if (false) end.appendChild(h('p', { 'class': 'small' }, ['ועוד שאלה לחזרה: מה השתנה בסיפור שלכם על הקסם והאתגר? ', h('span', { 'class': 'verify', text: 'הצעה' })]));
    out.appendChild(end);

    var act = h('div', { 'class': 'j-act' }, [
      h('button', { type: 'button', 'class': 'linkish', onclick: restart }, ['להתחיל מחדש'])
    ]);
    out.appendChild(act);
  }

  /* The lenses come before setting out (creator 27.11). A lens is an open invitation, a quality of experience from which a
     route may emerge. The matching stays soft: no word of the person is quoted back, only "from what you wrote, perhaps...".
     Where the lens comes from in the method is kept apart from external echoes. */
  function lensCard(l, i, soft) {
    return h('article', { 'class': 'lens-c' }, [
      h('h4', { text: l.name }),
      h('p', { 'class': 'lens-p', text: l.practice }),
      l.try ? h('p', { 'class': 'lens-t' }, [h('b', { text: 'אם תרצו: ' }), l.try]) : null,
      /* Depth stays behind a tap (creator 27.11: "the tool short and clear, most content behind the scenes"). */
    ]);
  }
  function lensBlock(L) {
    var one = L.offered.length === 1;
    var box = h('section', { 'class': 'lenses', 'aria-labelledby': 'ln-h' }, [
      h('h3', { id: 'ln-h', text: 'עדשה לדרך' }),
    ].concat(L.offered.slice(0, 1).map(function (l, i) { return lensCard(l, i, l.because && l.because.length); })));
    return box;
  }

  /* Tools from the two catalogs that may serve this journey (16.11). Offered only when the person's own words point to them. */
  function toolBlock(J) {
    var g = J.mode === 'group', list = J.tools || [];
    /* No tool is also an answer: the journey itself is enough. Then only a quiet way to the catalogs remains, no empty heading. */
    var box = h('section', list.length ? { 'class': 'j-tools', 'aria-labelledby': 'jt-h' } : { 'class': 'j-tools none' },
      list.length ? [h('h3', { id: 'jt-h', text: 'כלים שיכולים לשרת את הרגע' })] : []);
    list.forEach(function (t) {
      box.appendChild(h('article', { 'class': 'stn jt' }, [
        h('div', { 'class': 'stn-h' }, [h('span', { 'class': 'stn-role', text: t.collection === 'toolbox' ? 'ארגז הכלים של המשוטט' : 'כלי השתתפותי' })]),
        h('h4', {}, [t.name, t.subtitle ? h('small', { text: ' · ' + t.subtitle }) : null]),
        t.discover ? h('p', { 'class': 'note' }, [h('b', { text: 'מה הוא יכול לעזור לגלות: ' }), t.discover]) : null,
        t.focus && t.focus.length ? h('p', { 'class': 'small' }, [h('b', { text: 'אפשר להתחיל מ: ' }), t.focus.join(', ')]) : null,
        h('p', {}, [h('a', { 'class': 'more', href: '../' + t.href, target: '_blank', rel: 'noopener', text: 'לפתוח את הכלי המלא' })])
      ]));
    });
    return box;
  }

  function whyShape(l, n) {
    return {
      l1: 'בדרגת מתנסה המסע הוא תרגול אחד קצר, עם הסבר קצר. מספיק לצאת.',
      l2: 'בדרגת משוטט מתחיל המסע הוא ' + n + ' תרגולים ברצף, ובכל אחד אפשר להחליף רעיון.',
      l3: 'בדרגת משוטט מיומן המסע משלב ' + n + ' תחנות ועדשות, עם מעט הכוונה.',
      l4: 'בדרגת משוטט אקוסיסטמי מרכיבים את המסע בדרך: בכל תחנה יש כמה רעיונות, ואתם בוחרים.'
    }[l];
  }


  /* -------- the wandering flow (05.12, creator): our illustration in a white tone, a path of points on it.
     Each point is one tool of this journey; a tap opens it full screen. On the walk, a pocket capture (photo, voice,
     word) lands on the point you are at. Everything stays in this page's memory only, like the rest of the journey. -------- */
  var GROUNDS = [[/מגוון|זהות|שייכ|תרבו|חגיג|קהיל|שכונ|יחד|ביחד/, 'mosaic'], [/אהב|זוג|יחסים|אבא|אמא|הור|ילד|משפח|שותפ|חבר|קשר/, 'bridge']];
  function groundFor(J) {
    var t = [J.intention, S.a.curiosity, S.a.purpose, S.a.magic].join(' ');
    for (var i = 0; i < GROUNDS.length; i++) if (GROUNDS[i][0].test(t)) return GROUNDS[i][1];
    return J.mode === 'group' ? 'mosaic' : 'crossroads';
  }
  function flowPoints(J) {
    if (S.collect) return S.collect.stops.map(function (n, i) { return { kind: 'stop', name: n, role: '', idx: i + 1 }; });
    var P = [];
    if (J.lenses && J.lenses.offered.length) P.push({ kind: 'lens', name: J.lenses.offered[0].name, role: 'עדשה לדרך', lens: J.lenses.offered[0] });
    if (J.mode === 'group') J.meetings.forEach(function (m, mi) {
      m.ideas.forEach(function (st, i) { P.push({ kind: 'st', st: st, key: 'm' + mi + 'i' + i, idx: m.n + '.' + (i + 1), role: 'מפגש ' + m.n }); });
      if (m.tool.found[0]) P.push({ kind: 'tool', t: m.tool.found[0], role: 'מפגש ' + m.n + ' · כלי השתתפותי' });
    });
    else J.stations.forEach(function (st, i) { P.push({ kind: 'st', st: st, key: 's' + i, idx: i + 1, role: '' }); });
    if (J.mode !== 'group' && J.tools && J.tools[0]) P.push({ kind: 'tool', t: J.tools[0], role: 'ועוד כלי' });
    P.forEach(function (p) { if (p.kind === 'st') { var sw = S.swaps[p.key], c = sw != null && sw !== -1 ? p.st.alts[sw] : p.st; p.name = c.rec.name; } if (p.kind === 'tool') p.name = p.t.name; });
    return P;
  }
  var FCOL = { 'קול': '#b5533c', 'צילום': '#3FB7A8', 'אה אה!': '#E3A857', 'וואלה!': '#3FB7A8', 'מילה': '#d9c48f', 'תצפית': '#c9b98a', 'סיפור או מפגש': '#E07A5F', 'משהו ששמעתי': '#8FA9E0', 'שאלה חדשה': '#B98AD6' },
    FICO = { 'קול': '♪', 'אה אה!': '!', 'וואלה!': '✦', 'סיפור או מפגש': '❝', 'משהו ששמעתי': '“', 'שאלה חדשה': '?' };
  /* the hat of the route (de Bono, behind the scenes): read from the wanderer's own words; it colours the aha and wow moments */
  /* 06.12 (creator): no choice for the wanderer. The ground is laid by the temperature of the question:
     hot words (feeling) red, risk and weight black, play and invention green, hope and fulfilment yellow,
     order and decision blue; a question with no temperature stays white, open and observing. */
  var HATS = [[/מרגיש|רגש|אהב|כאב|געגוע|לב |לבי|כועס|עצב|שמח|פוחד|בודד|מתרגש|נפש/, 'red'], [/חסם|חסמים|סיכון|סכנ|פחד|חשש|מכשול|קשה|תקוע|ביקורת|נכשל/, 'black'],
    [/ליצור|יצירה|חדש|רעיון|לקפוץ|להמציא|לשחק|לדמיין|להפתיע|לגלות/, 'green'], [/לממש|חלום|הזדמנות|צמיחה|לפרוח|תקווה|חזון|להצליח|לשגשג|אופטימ/, 'yellow'],
    [/לתכנן|תהליך|להחליט|סדר|צעד|כיוון|לבחור|מבנה|שלבים|לארגן/, 'blue']];
  var HVEIL = { white: '#fdfbf6', red: '#fcefe9', black: '#f5f4f1', yellow: '#fdf6e2', green: '#eef9f4', blue: '#eef4fb' };
  var HACC = { white: '#9a8d70', red: '#c0603f', black: '#2f3a4a', yellow: '#c9962b', green: '#2f8f83', blue: '#3d6a9a' };
  function hatFor(J) { var t = [J.intention, S.a.curiosity, S.a.purpose, S.a.magic, S.a.challenge].join(' '); for (var i = 0; i < HATS.length; i++) if (HATS[i][0].test(t)) return HATS[i][1]; return 'white'; }
  var AHA = '<symbol id="wf-aha" viewBox="0 0 64 44"><ellipse cx="32" cy="22" rx="17" ry="15" fill="#e7b544" opacity=".45"/><g fill="#9fc4bb" opacity=".55"><path d="M24 21C17 11 8 11 3 15C8 16 11 18 12 20C7 20 4 23 3 26C8 25 11 25 13 26C10 27 8 29 8 32C13 30 18 28 24 26Z"/><path d="M40 21C47 11 56 11 61 15C56 16 53 18 52 20C57 20 60 23 61 26C56 25 53 25 51 26C54 27 56 29 56 32C51 30 46 28 40 26Z"/></g><g fill="none" stroke="#1b2f4a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 21C17 11 8 11 3 15C8 16 11 18 12 20C7 20 4 23 3 26C8 25 11 25 13 26C10 27 8 29 8 32C13 30 18 28 24 26"/><path d="M40 21C47 11 56 11 61 15C56 16 53 18 52 20C57 20 60 23 61 26C56 25 53 25 51 26C54 27 56 29 56 32C51 30 46 28 40 26"/><path d="M12 20l9 3M13 26l9 0M52 20l-9 3M51 26l-9 0"/><path d="M26 27C21 22 22 11 32 10C42 11 43 22 38 27L37 32H27Z" fill="#fbf3df"/><path d="M28 35h8M29 38h6M29 25l3-5 3 5"/></g><g stroke="#e7a23a" stroke-width="1.6" stroke-linecap="round"><path d="M32 3v3M22 6l2 2M42 6l-2 2"/></g></symbol>';
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, kids) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (kids || []).forEach(function (c) { if (c) e.appendChild(c); }); return e; }
  function wrapTxt(t, n) { var w = String(t).split(/\s+/), L = [], c = ''; w.forEach(function (x) { if ((c + ' ' + x).trim().length > n && c) { L.push(c); c = x; } else c = (c + ' ' + x).trim(); }); if (c) L.push(c); return L.slice(0, 3); }
  function flowSvg(J, P) {
    var SEG = 300, W = 600, H = SEG * P.length + 130, g = groundFor(J);
    var svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, direction: 'rtl', 'class': 'wf-svg', role: 'img', 'aria-label': 'פלואו השוטטות: ' + P.map(function (p) { return p.name; }).join(', ') });
    var defs = sv('defs', {}, [sv('filter', { id: 'wf-wc' }, [sv('feTurbulence', { type: 'fractalNoise', baseFrequency: '.04', numOctaves: '2', seed: '3' }), sv('feDisplacementMap', { 'in': 'SourceGraphic', scale: '10' })])]);
    svg.appendChild(defs); defs.insertAdjacentHTML('beforeend', AHA);
    var hc = HACC[hatFor(J)];
    for (var y = 0, k = 0; y < H; y += 380, k++) {
      var im = sv('image', { href: '../img/journey/g-' + g + '-' + hatFor(J) + '.jpg', x: 0, y: y, width: W, height: 400, preserveAspectRatio: 'xMidYMid slice', 'class': 'wf-img' });
      if (k % 2) im.setAttribute('transform', 'translate(' + W + ' 0) scale(-1 1)');
      svg.appendChild(im);
    }
    svg.appendChild(sv('rect', { width: W, height: H, fill: HVEIL[hatFor(J)], opacity: '.6', 'class': 'wf-veil' }));
    var pts = P.map(function (p, i) { return { x: i % 2 ? 170 : 430, y: 120 + SEG * i }; });
    var d = 'M300 20'; pts.forEach(function (q, i) { var pr = i ? pts[i - 1] : { x: 300, y: 20 }; d += ' C' + pr.x + ' ' + (pr.y + SEG * .5) + ' ' + q.x + ' ' + (q.y - SEG * .5) + ' ' + q.x + ' ' + q.y; });
    var last = pts[pts.length - 1]; d += ' C' + last.x + ' ' + (last.y + 120) + ' 300 ' + (H - 80) + ' 300 ' + (H - 20);
    svg.appendChild(sv('path', { d: d, fill: 'none', stroke: '#1f3a5f', 'stroke-width': '3', 'stroke-dasharray': '2 11', 'stroke-linecap': 'round', opacity: '.7' }));
    P.forEach(function (p, i) {
      var q = pts[i], here = S.flowAt === i, side = i % 2 ? 1 : -1, lx = q.x + side * 0;
      var gEl = sv('g', { 'class': 'wf-pt', tabindex: '0', role: 'button', 'data-i': i, 'aria-label': 'לפתוח: ' + p.name });
      gEl.appendChild(sv('ellipse', { cx: q.x, cy: q.y + 62, rx: 150, ry: 52, fill: p.kind === 'lens' ? '#cfe9e4' : p.kind === 'tool' ? '#f3e2b8' : '#f6eedc', opacity: '.92', filter: 'url(#wf-wc)' }));
      gEl.appendChild(sv('circle', { cx: q.x, cy: q.y, r: here ? 26 : 22, fill: here ? '#b5533c' : '#1f3a5f', stroke: '#fdfbf6', 'stroke-width': '4' }));
      var num = sv('text', { x: q.x, y: q.y + 7, 'text-anchor': 'middle', 'class': 'wf-n' }); num.textContent = p.kind === 'lens' ? '◎' : (i + (P[0].kind === 'lens' ? 0 : 1)); gEl.appendChild(num);
      var rl = sv('text', { x: lx, y: q.y + 44, 'text-anchor': 'middle', 'class': 'wf-role' }); rl.textContent = p.role; gEl.appendChild(rl);
      wrapTxt(p.name, 22).forEach(function (ln, j) { var t = sv('text', { x: lx, y: q.y + 72 + j * 26, 'text-anchor': 'middle', 'class': 'wf-name' }); t.textContent = ln; gEl.appendChild(t); });
      svg.appendChild(gEl);
      /* fruits gathered at this point sit around it */
      S.fruits.filter(function (f) { return f.at === i; }).forEach(function (f, j) {
        /* a fruit sits where it was gathered; the wanderer can drag it anywhere, pinch it, or tap to open it (05.12) */
        if (f.x == null) { f.x = (q.x > 300 ? 140 : 460) + (j % 2 ? 30 : 0); f.y = q.y - 40 + j * 84; }
        var fi = S.fruits.indexOf(f), sc = f.s || 1, R = f.img ? 30 : 20;
        var fg = sv('g', { 'class': 'wf-fr', 'data-f': fi, tabindex: '0', role: 'button', 'aria-label': (f.k + ' ' + (f.w || '')).trim() + '. לגרור כדי להזיז, לגעת כדי לפתוח', transform: 'translate(' + f.x + ' ' + f.y + ') scale(' + sc + ')' });
        if (f.k === 'אה אה!' || f.k === 'וואלה!') {
          var ml = wrapTxt(f.w || f.k, 16), mh = 30 + ml.length * 24;
          fg.appendChild(sv('rect', { x: -95, y: -mh / 2, width: 190, height: mh, rx: 16, fill: hc, 'fill-opacity': '.13', stroke: hc, 'stroke-opacity': '.65', 'stroke-width': '2' }));
          fg.appendChild(sv('use', { href: '#wf-aha', x: 46, y: -mh / 2 - 26, width: 64, height: 44 }));
          ml.forEach(function (ln, k) { var mt = sv('text', { y: -mh / 2 + 34 + k * 24, 'text-anchor': 'middle', 'class': 'wf-mo', fill: hc }); mt.textContent = ln; fg.appendChild(mt); });
          svg.appendChild(fg); return;
        }
        fg.appendChild(sv('circle', { r: R + 2, fill: FCOL[f.k] || '#E3A857', opacity: '.95' }));
        if (f.img) { var cid = 'wfc' + fi; defs.appendChild(sv('clipPath', { id: cid }, [sv('circle', { r: R })])); fg.appendChild(sv('image', { href: f.img, x: -R, y: -R, width: 2 * R, height: 2 * R, 'clip-path': 'url(#' + cid + ')', preserveAspectRatio: 'xMidYMid slice' })); }
        else { var ic = sv('text', { y: 6, 'text-anchor': 'middle', 'class': 'wf-ic' }); ic.textContent = FICO[f.k] || '✎'; fg.appendChild(ic); }
        if (f.w) wrapTxt(f.w, 20).forEach(function (ln, k) { var wt = sv('text', { y: R + 20 + k * 19, 'text-anchor': 'middle', 'class': 'wf-fw' }); wt.textContent = ln; fg.appendChild(wt); });
        svg.appendChild(fg);
      });
    });
    svg.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.wf-pt'); if (t) openPoint(+t.getAttribute('data-i')); });
    var ptrs = {}, drag = null;
    function svgPt(e) { var m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m); }
    function place(el, f) { el.setAttribute('transform', 'translate(' + f.x + ' ' + f.y + ') scale(' + (f.s || 1) + ')'); }
    svg.addEventListener('pointerdown', function (e) {
      var t = e.target.closest && e.target.closest('.wf-fr'); if (!t) return;
      var f = S.fruits[+t.getAttribute('data-f')]; if (!f) return;
      e.preventDefault(); try { t.setPointerCapture(e.pointerId); } catch (er) {}
      ptrs[e.pointerId] = svgPt(e);
      var ids = Object.keys(ptrs);
      if (ids.length === 1) { var p0 = ptrs[ids[0]]; drag = { el: t, f: f, dx: f.x - p0.x, dy: f.y - p0.y, moved: false, sx: e.clientX, sy: e.clientY }; }
      else if (drag && ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; drag.d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; drag.s0 = f.s || 1; drag.moved = true; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag || !ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = svgPt(e); var ids = Object.keys(ptrs), f = drag.f;
      if (ids.length >= 2 && drag.d0) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; f.s = Math.max(.6, Math.min(4, drag.s0 * Math.hypot(a.x - b.x, a.y - b.y) / drag.d0)); }
      else { if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) drag.moved = true; if (drag.moved) { var p = ptrs[e.pointerId]; f.x = Math.max(20, Math.min(W - 20, p.x + drag.dx)); f.y = Math.max(20, Math.min(H - 20, p.y + drag.dy)); } }
      place(drag.el, f);
    });
    function up(e) { if (!ptrs[e.pointerId]) return; delete ptrs[e.pointerId];
      if (drag && !Object.keys(ptrs).length) { var d = drag; drag = null; if (!d.moved) openFruit(S.fruits.indexOf(d.f)); } else if (drag && Object.keys(ptrs).length === 1) { var k = Object.keys(ptrs)[0], p = ptrs[k]; drag.dx = drag.f.x - p.x; drag.dy = drag.f.y - p.y; drag.d0 = null; } }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('keydown', function (e) { var t = e.target.closest && e.target.closest('.wf-fr'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openFruit(+t.getAttribute('data-f')); } });
    svg.addEventListener('keydown', function (e) { var t = e.target.closest && e.target.closest('.wf-pt'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPoint(+t.getAttribute('data-i')); } });
    return svg;
  }
  function openPoint(i) {
    var P = flowPoints(S.journey), p = P[i]; if (!p) return;
    var prev = document.activeElement;
    var body = p.kind === 'stop' ? stopCard(p) : p.kind === 'lens' ? lensCard(p.lens, 0, false) : p.kind === 'st' ? stationCard(p.st, p.idx, p.key) : toolCard(p.t);
    var dlg = h('div', { 'class': 'wf-full', role: 'dialog', 'aria-modal': 'true', 'aria-label': p.name }, [
      h('div', { 'class': 'wf-full-in' }, [
        body,
        h('div', { 'class': 'wf-full-act' }, [
          h('button', { type: 'button', 'class': 'btn primary', onclick: function () { S.flowAt = i; close(); } }, ['אני כאן עכשיו']),
          h('button', { type: 'button', 'class': 'btn', onclick: close }, ['לסגור'])])])]);
    function close() { dlg.remove(); document.removeEventListener('keydown', esc); rerender(); var f = $('.wf'); if (f) f.scrollIntoView({ block: 'nearest' }); if (prev && prev.focus) try { prev.focus(); } catch (e) {} }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    document.body.appendChild(dlg); dlg.querySelector('button').focus();
  }
  function openFruit(fi) {
    var f = S.fruits[fi]; if (!f) return;
    var prev = document.activeElement;
    var ta = h('textarea', { 'class': 'ans', rows: 2, placeholder: 'מילה או משפט', 'aria-label': 'מה כתוב ליד הפרי' }); ta.value = f.w || '';
    ta.addEventListener('input', function () { f.w = ta.value; });
    var size = function (d) { f.s = Math.max(.6, Math.min(4, (f.s || 1) * d)); };
    var dlg = h('div', { 'class': 'wf-full', role: 'dialog', 'aria-modal': 'true', 'aria-label': f.k }, [
      h('div', { 'class': 'wf-full-in' }, [
        f.big || f.img ? h('img', { src: f.big || f.img, alt: '', 'class': 'wf-big' }) : null,
        f.au ? h('audio', { controls: true, src: f.au }) : null, ta,
        h('div', { 'class': 'wf-full-act' }, [
          h('button', { type: 'button', 'class': 'btn', onclick: function () { size(1.4); } }, ['להגדיל על האיור']),
          h('button', { type: 'button', 'class': 'btn', onclick: function () { size(1 / 1.4); } }, ['להקטין']),
          h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.fruits.splice(fi, 1); close(); } }, ['להסיר'])]),
        h('div', { 'class': 'wf-full-act' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: close }, ['חזרה לפלואו'])])])]);
    function close() { dlg.remove(); document.removeEventListener('keydown', esc); rerender(); var w = $('.wf-paper'); if (w) w.scrollIntoView({ block: 'nearest' }); if (prev && prev.focus) try { prev.focus(); } catch (er) {} }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    document.body.appendChild(dlg); dlg.querySelector('button, textarea').focus();
  }
  /* the flow as one image: the illustration, the path, the tools, what was gathered, the question and the insight */
  function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function canvasLines(ctx, t, maxW) { var w = String(t).split(/\s+/), L = [], c = ''; w.forEach(function (x) { var n = (c + ' ' + x).trim(); if (ctx.measureText(n).width > maxW && c) { L.push(c); c = x; } else c = n; }); if (c) L.push(c); return L; }
  function shareFlow(msg) {
    var svg = $('.wf-svg'); if (!svg && S.journey) { var P0 = flowPoints(S.journey); if (P0.length) svg = flowSvg(S.journey, P0); } if (!svg) return;
    msg.textContent = 'מכין תמונה…';
    var vb = svg.viewBox.baseVal, K2 = 1.8, Wc = vb.width * K2, top = 230, bottomPad = 60;
    var cl = svg.cloneNode(true), bgs = [].slice.call(cl.querySelectorAll('.wf-img')), bgInfo = bgs.map(function (im) { return { href: im.getAttribute('href'), y: +im.getAttribute('y'), flip: !!im.getAttribute('transform') }; });
    bgs.forEach(function (im) { im.remove(); });
    var veil = cl.querySelector('rect'); if (veil) veil.remove();
    cl.setAttribute('width', vb.width); cl.setAttribute('height', vb.height);
    var st = document.createElementNS(NS, 'style'); st.textContent = '.wf-n{font:700 22px sans-serif;fill:#fdfbf6}.wf-role{font:500 17px sans-serif;fill:#6a6352}.wf-name{font:700 23px sans-serif;fill:#1f3a5f}.wf-ic{font:700 20px sans-serif;fill:#fff}.wf-fw{font:500 15px sans-serif;fill:#1f3a5f;paint-order:stroke;stroke:#fdfbf6;stroke-width:4px}.wf-mo{font:700 19px sans-serif}';
    cl.insertBefore(st, cl.firstChild);
    var xml = new XMLSerializer().serializeToString(cl), url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    var ctx, cv = document.createElement('canvas'), q = (S.mode === 'group' && S.a.call) ? S.a.call.trim() : howQ(S.journey.intention || S.a.curiosity || S.a.purpose || ''), insight = (S.insight || '').trim();
    cv.width = Wc; var tmp = cv.getContext('2d'); tmp.font = '700 44px Heebo, sans-serif';
    var qL = q ? canvasLines(tmp, q, Wc - 120) : [], iL = []; tmp.font = '500 40px Heebo, sans-serif'; if (insight) iL = canvasLines(tmp, insight, Wc - 120);
    top = 90 + qL.length * 56 + 30; var bottom = insight ? 110 + iL.length * 52 + bottomPad : bottomPad + 40;
    cv.height = top + vb.height * K2 + bottom; ctx = cv.getContext('2d');
    ctx.fillStyle = '#0F2D4A'; ctx.fillRect(0, 0, cv.width, cv.height);
    Promise.all([loadImg(url)].concat(bgInfo.map(function (b) { return loadImg(b.href); }))).then(function (imgs) {
      var fg = imgs[0];
      ctx.save(); ctx.beginPath(); ctx.rect(30, top, Wc - 60, vb.height * K2); ctx.clip();
      ctx.fillStyle = '#fdfbf6'; ctx.fillRect(0, top, Wc, vb.height * K2);
      bgInfo.forEach(function (b, i) { var im = imgs[i + 1], y = top + b.y * K2, h2 = 400 * K2, r = Math.max(Wc / im.width, h2 / im.height), w2 = im.width * r, hh = im.height * r;
        ctx.save(); ctx.filter = 'saturate(.5)'; if (b.flip) { ctx.translate(Wc, 0); ctx.scale(-1, 1); } ctx.drawImage(im, (Wc - w2) / 2, y + (h2 - hh) / 2, w2, hh); ctx.restore(); });
      ctx.globalAlpha = .6; ctx.fillStyle = HVEIL[hatFor(S.journey)]; ctx.fillRect(0, top, Wc, vb.height * K2); ctx.globalAlpha = 1;
      ctx.drawImage(fg, 0, top, Wc, vb.height * K2); ctx.restore();
      ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = '#E3A857'; ctx.font = '500 30px Heebo, sans-serif'; ctx.fillText('הפלואו של השוטטות שלי', Wc - 60, 60);
      ctx.fillStyle = '#F7F2E8'; ctx.font = '700 44px Heebo, sans-serif'; qL.forEach(function (l, i) { ctx.fillText(l, Wc - 60, 120 + i * 56); });
      var y0 = top + vb.height * K2 + 70;
      if (insight) { ctx.fillStyle = '#E3A857'; ctx.font = '500 30px Heebo, sans-serif'; ctx.fillText('מה גיליתי', Wc - 60, y0); ctx.fillStyle = '#F7F2E8'; ctx.font = '500 40px Heebo, sans-serif'; iL.forEach(function (l, i) { ctx.fillText(l, Wc - 60, y0 + 56 + i * 52); }); }
      ctx.textAlign = 'left'; ctx.direction = 'ltr'; ctx.fillStyle = '#8fa3b8'; ctx.font = '400 26px Heebo, sans-serif'; ctx.fillText('ecosystemicflaneur.com', 60, cv.height - 28);
      cv.toBlob(function (blob) {
        var file = new File([blob], 'flow-shotetut.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'הפלואו של השוטטות שלי' }).then(function () { msg.textContent = ''; }).catch(function () { msg.textContent = ''; });
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'flow-shotetut.png'; document.body.appendChild(a); a.click(); a.remove();
          msg.textContent = 'התמונה ירדה למכשיר. משם אפשר לשלוח אותה.';
        }
      }, 'image/png');
    }).catch(function () { msg.textContent = 'לא הצלחתי להכין תמונה כאן. אפשר לצלם את המסך.'; });
  }
  function toolCard(t) {
    return h('article', { 'class': 'stn jt' }, [
      h('h4', {}, [t.name, t.subtitle ? h('small', { text: ' · ' + t.subtitle }) : null]),
      t.essence ? h('p', { 'class': 'inv', text: t.essence }) : null,
      t.discover ? h('p', { 'class': 'note' }, [h('b', { text: 'מה הוא יכול לעזור לגלות: ' }), t.discover]) : null,
      h('p', {}, [h('a', { 'class': 'more', href: '../' + t.href, target: '_blank', rel: 'noopener', text: 'לפתוח את הכלי המלא' })])]);
  }
  var REC = null;
  function tid() { return window.EF_HV ? EF_HV.uid('t') : 't' + Math.random().toString(36).slice(2, 10); }
  function pocketAdd(f) { f.id = f.id || tid(); f.at = S.flowAt == null ? 0 : S.flowAt; f.t = new Date().toTimeString().slice(0, 5); S.fruits.push(f); rerender(); var c = $('.wf-count'); if (c) c.focus(); }
  function pocket() {
    var file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: function (e) {
      var fl = e.target.files[0]; if (!fl) return; var img = new Image(), url = URL.createObjectURL(fl);
      img.onload = function () { var mk = function (px) { var k = Math.min(1, px / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .75); }; var sm = mk(240), bg = mk(1100); URL.revokeObjectURL(url); pocketAdd({ k: 'צילום', img: sm, big: bg, w: '' }); };
      img.src = url; } });
    var word = h('input', { type: 'text', 'class': 'ans small', placeholder: 'מילה או משפט', 'aria-label': 'מילה לליקוט', autocomplete: 'off', hidden: !S.wordOpen,
      onkeydown: function (e) { if (e.key === 'Enter' && word.value.trim()) { S.wordOpen = false; pocketAdd({ k: 'מילה', w: word.value.trim() }); } } });
    /* the written observation comes from the five-stage page's trace journal (06.12): what I saw, and what it says to me */
    var obs = h('div', { 'class': 'wf-obs', hidden: !S.obsOpen }, [
      h('textarea', { 'class': 'ans small', rows: 3, placeholder: 'מה ראיתי, ומה זה אומר לי', 'aria-label': 'תצפית לליקוט' }),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { var v = obs.querySelector('textarea').value.trim(); if (!v) return; S.obsOpen = false; pocketAdd({ k: 'תצפית', w: v }); } }, ['לשים בכיס'])]);
    /* 06.12 (creator's decision): three more kinds of trace, optional prompts and not categories */
    var NOTE_PH = { 'סיפור או מפגש': 'מה קרה, את מי פגשתי', 'משהו ששמעתי': 'מה שמעתי, אם אפשר במילים של מי שאמר', 'שאלה חדשה': 'איזו שאלה חדשה עלתה בדרך?' };
    var note = h('div', { 'class': 'wf-obs wf-note', hidden: !S.noteOpen }, [
      h('textarea', { 'class': 'ans small', rows: 3, placeholder: NOTE_PH[S.noteOpen] || '', 'aria-label': S.noteOpen || 'עקבה' }),
      h('button', { type: 'button', 'class': 'btn', onclick: function () { var v = note.querySelector('textarea').value.trim(); if (!v) return; var k = S.noteOpen; S.noteOpen = null; pocketAdd({ k: k, w: v }); } }, ['לשים בכיס'])]);
    var more = h('div', { 'class': 'wf-btns wf-more', role: 'group', 'aria-label': 'עוד סוגי עקבות, אם רוצים' }, [h('span', { 'class': 'small quiet', text: 'ועוד, אם רוצים:' })].concat(
      Object.keys(NOTE_PH).map(function (k) { return h('button', { type: 'button', 'aria-pressed': S.noteOpen === k ? 'true' : 'false', onclick: function () { S.noteOpen = S.noteOpen === k ? null : k; rerender(); var t = $('.wf-note textarea'); if (t) t.focus(); } }, [k]); })));
    var msg = h('p', { 'class': 'small wf-msg', role: 'status' });
    function recToggle() {
      if (REC) { try { REC.stop(); } catch (e) {} return; }
      if (!(navigator.mediaDevices && window.MediaRecorder)) { msg.textContent = 'הדפדפן הזה לא מאפשר הקלטה. אפשר לכתוב מילה.'; return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        var ch = [], mr = new MediaRecorder(st); REC = mr; recB.textContent = 'לעצור'; recB.classList.add('on'); msg.textContent = 'מקליט, עד 20 שניות.';
        var cap = setTimeout(function () { try { mr.stop(); } catch (e) {} }, 20000);
        mr.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
        mr.onstop = function () { clearTimeout(cap); st.getTracks().forEach(function (t) { t.stop(); }); REC = null;
          var bl = new Blob(ch, { type: mr.mimeType || 'audio/webm' }), fr = { k: 'קול', au: URL.createObjectURL(bl), w: '' };
          /* the recording is also kept as data, so it can be saved on this device (if chosen) or put in a trace file */
          if (window.EF_HV) EF_HV.blobToDataUrl(bl).then(function (d) { fr.auData = d; if (S.collect) scheduleSave(); });
          pocketAdd(fr); };
        mr.start();
      }).catch(function () { msg.textContent = 'לא ניתן אישור למיקרופון. אפשר לכתוב מילה.'; });
    }
    var recB = h('button', { type: 'button', onclick: recToggle }, ['קול']);
    var P = flowPoints(S.journey), at = S.flowAt == null ? 0 : S.flowAt;
    return h('div', { 'class': 'wf-pocket' }, [
      h('p', { 'class': 'wf-here' }, ['ליקוט כיס · ', h('b', { text: 'אני ליד: ' + (P[at] ? P[at].name : 'תחילת הדרך') })]),
      h('div', { 'class': 'wf-btns' }, [
        h('button', { type: 'button', onclick: function () { file.click(); } }, ['צילום']), recB,
        h('button', { type: 'button', onclick: function () { S.wordOpen = !S.wordOpen; word.hidden = !S.wordOpen; if (S.wordOpen) word.focus(); } }, ['מילה']),
        h('button', { type: 'button', onclick: function () { S.obsOpen = !S.obsOpen; obs.hidden = !S.obsOpen; if (S.obsOpen) obs.querySelector('textarea').focus(); } }, ['תצפית']),
        h('button', { type: 'button', 'class': 'aha', style: 'border-color:' + HACC[hatFor(S.journey)] + ';color:#F7F2E8;background:' + HACC[hatFor(S.journey)] + '55', onclick: function () { pocketAdd({ k: 'אה אה!', w: '' }); } }, ['אה אה!']),
        h('button', { type: 'button', 'class': 'wow', style: 'border-color:' + HACC[hatFor(S.journey)] + ';color:#F7F2E8;background:' + HACC[hatFor(S.journey)] + '55', onclick: function () { pocketAdd({ k: 'וואלה!', w: '' }); } }, ['וואלה!'])]),
      more, word, obs, note, file, msg,
      h('p', { 'class': 'small quiet wf-count', tabindex: '-1', text: (S.fruits.length ? 'בכיס ' + S.fruits.length + ' · ' : '') + (S.collect ? (S.save ? 'נשמר גם במכשיר הזה.' : 'בדף הזה בלבד, אלא אם תבחרו לשמור במכשיר.') : 'נשמר בדף הזה בלבד.') })]);
  }
  /* zoom the illustration inside its own frame: + / − and free panning in every direction (06.12) */
  var ZS = [1, 1.5, 2, 3];
  function zoomPaper(svg) {
    var z = S.zoom || 1;
    var zin = h('div', { 'class': 'wf-zin', style: 'width:' + z * 100 + '%' }, [svg]);
    var sc = h('div', { 'class': 'wf-scroll' + (z > 1 ? ' on' : '') }, [zin]);
    sc.addEventListener('scroll', function () { S.zpos = [sc.scrollLeft / (zin.offsetWidth || 1), sc.scrollTop / (zin.offsetHeight || 1)]; }, { passive: true });
    function set(nz) {
      var cx = (sc.scrollLeft + sc.clientWidth / 2) / (zin.offsetWidth || 1), cy = (sc.scrollTop + sc.clientHeight / 2) / (zin.offsetHeight || 1);
      S.zoom = nz; zin.style.width = nz * 100 + '%'; sc.classList.toggle('on', nz > 1);
      sc.scrollLeft = cx * zin.offsetWidth - sc.clientWidth / 2; sc.scrollTop = cy * zin.offsetHeight - sc.clientHeight / 2;
      minus.disabled = nz <= ZS[0]; plus.disabled = nz >= ZS[ZS.length - 1];
    }
    function step(d) { var i = ZS.indexOf(S.zoom || 1); set(ZS[Math.max(0, Math.min(ZS.length - 1, (i < 0 ? 0 : i) + d))]); }
    var plus = h('button', { type: 'button', 'aria-label': 'להגדיל את האיור', onclick: function () { step(1); } }, ['+']);
    var minus = h('button', { type: 'button', 'aria-label': 'להקטין את האיור', onclick: function () { step(-1); } }, ['−']);
    minus.disabled = z <= ZS[0]; plus.disabled = z >= ZS[ZS.length - 1];
    if (z > 1 && S.zpos) requestAnimationFrame(function () { sc.scrollLeft = S.zpos[0] * zin.offsetWidth; sc.scrollTop = S.zpos[1] * zin.offsetHeight; });
    return h('div', { 'class': 'wf-zwrap' }, [h('div', { 'class': 'wf-zoom' }, [plus, minus]), h('div', { 'class': 'wf-paper' }, [sc])]);
  }

  /* 06.12 (creator): one entrance and one set of questions, two ways to receive the route. The illustrated flow with the
     pocket, or the five-stage page's way: one station at a time, with a trace journal. Same journey, same harvest. */
  function viewBlock(J) {
    var P = flowPoints(J);
    if (!P.length) return null;
    var v = S.view || 'flow';
    /* 06.12 (creator): the choice reads as three clear ways to document the same route, not as three methods */
    var OPTS = [['flow', 'על האיור, עם הכיס', 'כותבים, מצלמים ומקליטים על האיור של המסלול, ובסוף משתפים הכול כתמונה אחת.'],
      ['gallery', 'גלריית צילומים וקולאז\'', 'מצלמים לאורך הדרך. בסוף נוצר קולאז\', וממנו מנסחים תובנה.'],
      ['steps', 'צעד אחר צעד, עם יומן עקבות', 'נקודה אחת בכל פעם, ויומן קצר לכל נקודה.']];
    var sw = h('div', { 'class': 'view-cards', role: 'group', 'aria-labelledby': 'view-h' }, OPTS.map(function (o) {
      return h('button', { type: 'button', 'class': 'view-c' + (v === o[0] ? ' on' : ''), 'aria-pressed': v === o[0] ? 'true' : 'false',
        onclick: function () { S.view = o[0]; rerender(); var w = $('.view-wrap'); if (w) w.scrollIntoView({ block: 'start' }); } }, [h('b', { text: o[1] }), h('span', { text: o[2] })]); }));
    var box = h('div', { 'class': 'view-wrap' }, [
      h('h3', { id: 'view-h', 'class': 'j-sec', text: 'איך לתעד את הדרך?' }),
      h('p', { 'class': 'small quiet view-note', text: 'אותו מסלול. בוחרים רק איך לתעד אותו.' }), sw,
      S.collect ? null : h('p', { 'class': 'small view-note', text: 'העקבות נשארות בזיכרון הדף כל עוד הוא פתוח. אם תסגרו או תטענו מחדש את הדף, הן עלולות להיעלם.' })]);
    box.appendChild(v === 'steps' ? stepsBlock(J, P) : v === 'gallery' ? galleryBlock(J, P) : flowBlock(J));
    box.appendChild(h('p', { 'class': 'to-end' }, [h('button', { type: 'button', 'class': 'btn', onclick: toEnd }, ['סיימתי לשוטט ↓'])]));
    return box;
  }
  function toEnd() { var e = $('#j-end'); if (e) { e.scrollIntoView({ block: 'start', behavior: 'smooth' }); var t = $('#j-ins'); if (t) setTimeout(function () { t.focus({ preventScroll: true }); }, 400); }
  }
  /* 06.12 (creator): a second way of collecting. A photo gallery along the way; at the end a collage is made from it,
     and from the collage the wanderer words an insight or a flow. Everything is processed here, in the browser:
     no photo leaves the device. The collage reads as a wandering journal: one main photo, the others in varied sizes,
     optional words, calm paper, and a faint line of traces that joins them in the order they were met. */
  var GAL_MAX = 2400, GAL_THUMB = 360;
  function galleryBlock(J, P) {
    S.gallery = S.gallery || [];
    var file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: function (e) {
      var files = [].slice.call(e.target.files || []), left = files.length;
      files.forEach(function (fl) {
        var img = new Image(), url = URL.createObjectURL(fl);
        img.onload = function () {
          var mk = function (px, q) { var k = Math.min(1, px / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
          S.gallery.push({ id: tid(), img: mk(GAL_THUMB, .8), big: mk(GAL_MAX, .9), w: img.width, h: img.height, cap: '', t: new Date().toTimeString().slice(0, 5) });
          URL.revokeObjectURL(url); if (--left === 0) rerender(); };
        img.onerror = function () { URL.revokeObjectURL(url); if (--left === 0) rerender(); };
        img.src = url; }); } });
    var box = h('section', { 'class': 'gal', 'aria-labelledby': 'gal-h' }, [
      h('h3', { id: 'gal-h', 'class': 'j-sec', text: 'גלריית השוטטות' }),
      h('p', { 'class': 'small', text: 'מצלמים לאורך הדרך. בסוף נוצר מהצילומים קולאז\', ומתוכו מנסחים תובנה או פלואו.' }),
      h('p', { 'class': 'small quiet gal-route' }, [h('b', { text: 'הדרך: ' }), P.map(function (p) { return p.name; }).join(' · ')]),
      file, h('button', { type: 'button', 'class': 'btn gal-add', onclick: function () { file.click(); } }, ['להוסיף צילום'])]);
    var cv = null;
    var redraw = function () { if (cv) drawCollage(cv); };
    var move = function (i, d) { var j = i + d; if (j < 0 || j >= S.gallery.length) return; var x = S.gallery[i]; S.gallery[i] = S.gallery[j]; S.gallery[j] = x; rerender(); };
    if (S.gallery.length) {
      box.appendChild(h('p', { 'class': 'small quiet', text: 'הצילום הראשון הוא המרכזי בקולאז\'. אפשר לבחור צילום אחר עם ★, לשנות סדר, ולהוסיף מילה לכל צילום.' }));
      box.appendChild(h('ol', { 'class': 'gal-grid' }, S.gallery.map(function (g, i) {
        var cap = h('input', { type: 'text', 'class': 'gal-cap', maxlength: 40, placeholder: 'מילה, אם רוצים', 'aria-label': 'מילה לצילום ' + (i + 1), autocomplete: 'off' });
        cap.value = g.cap || ''; cap.addEventListener('input', function () { g.cap = cap.value; clearTimeout(S.capT); S.capT = setTimeout(redraw, 300); });
        return h('li', { 'class': i === 0 ? 'main' : '' }, [
          h('img', { src: g.img, alt: 'צילום ' + (i + 1) + ' מהדרך' + (i === 0 ? ', הצילום המרכזי' : '') }),
          h('div', { 'class': 'gal-tools' }, [
            h('button', { type: 'button', 'aria-label': 'לבחור כצילום המרכזי', 'aria-pressed': i === 0 ? 'true' : 'false', onclick: function () { if (!i) return; S.gallery.unshift(S.gallery.splice(i, 1)[0]); rerender(); } }, ['★']),
            h('button', { type: 'button', 'aria-label': 'להקדים', disabled: i === 0, onclick: function () { move(i, -1); } }, ['→']),
            h('button', { type: 'button', 'aria-label': 'לאחר', disabled: i === S.gallery.length - 1, onclick: function () { move(i, 1); } }, ['←']),
            h('button', { type: 'button', 'aria-label': 'להסיר את צילום ' + (i + 1), onclick: function () { S.gallery.splice(i, 1); rerender(); } }, ['×'])]),
          cap]); })));
      cv = h('canvas', { 'class': 'gal-cv', width: 1200, height: 900, role: 'img', 'aria-label': 'קולאז\' מצילומי הדרך' });
      var hiMsg = h('span', { 'class': 'small quiet', role: 'status' });
      box.appendChild(h('div', { 'class': 'gal-col' }, [h('p', { 'class': 'small quiet', text: 'הקולאז\' מהדרך.' }), cv,
        h('p', { 'class': 'gal-acts' }, [
          h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.cSeed = (S.cSeed || 1) + 1; redraw(); } }, ['קומפוזיציה אחרת']),
          h('button', { type: 'button', 'class': 'linkish', onclick: function () { downloadCollage(hiMsg); } }, ['להוריד את הקולאז\' באיכות גבוהה']), hiMsg])]));
      drawCollage(cv);
    }
    return box;
  }
  /* layout in units of a 4:3 page. The first photo is the main one; the rest find their places beside it, in varied sizes. */
  function collageLayout(n, seed) {
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (var z = 0; z < 5; z++) rnd();
    var W = 4, H = 3, m = .16, g = .1, R = [];
    if (n === 1) return { rnd: rnd, rects: [[m * 3, m, W - m * 6, H - m * 2]] };
    var flip = rnd() < .5, mw = n === 2 ? (W - 2 * m - g) * .58 : (W - 2 * m - g) * .54;
    var mx = flip ? m : W - m - mw;  /* RTL first: the main photo usually sits on the right */
    R.push([mx, m, mw, H - 2 * m]);
    var sx = flip ? m + mw + g : m, sw = W - 2 * m - g - mw, k = n - 1, y = m, hh = H - 2 * m;
    if (k === 1) { R.push([sx, m + hh * .18, sw, hh * .64]); return { rnd: rnd, rects: R }; }
    /* one larger secondary photo on top, the others in a row or two below it */
    var big = k >= 3 ? hh * .46 : (hh - g) / 2;
    R.push([sx, y, sw, big]); y += big + g; k--;
    var rows = k <= 3 ? 1 : 2, per = Math.ceil(k / rows), rh = (H - m - y - g * (rows - 1)) / rows;
    for (var r = 0; r < rows; r++) {
      var cnt = Math.min(per, k - r * per), cw = (sw - g * (cnt - 1)) / cnt;
      for (var c = 0; c < cnt; c++) R.push([sx + c * (cw + g), y + r * (rh + g), cw, rh]);
    }
    return { rnd: rnd, rects: R };
  }
  function drawCollage(cv) {
    var list = S.gallery || [], n = Math.min(list.length, 13), W = cv.width, H = cv.height, u = W / 4, ctx = cv.getContext('2d');
    ctx.fillStyle = '#F3EEE4'; ctx.fillRect(0, 0, W, H);
    if (!n) return Promise.resolve(cv);
    var L = collageLayout(n, S.cSeed || 1), rects = L.rects, rnd = L.rnd;
    return Promise.all(list.slice(0, n).map(function (g) { return loadImg(g.big || g.img); })).then(function (imgs) {
      /* a faint line of traces joins the photos in the order they were met */
      ctx.save(); ctx.strokeStyle = 'rgba(180,140,60,.45)'; ctx.lineWidth = u * .008; ctx.setLineDash([u * .02, u * .03]); ctx.beginPath();
      rects.forEach(function (r, i) { var x = (r[0] + r[2] / 2) * u, y = (r[1] + r[3] / 2) * u; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke(); ctx.restore();
      imgs.forEach(function (im, i) {
        var r = rects[i], cap = (list[i].cap || '').trim(), capH = cap ? u * (i ? .1 : .13) : 0, pad = u * (i ? .022 : .03);
        var bw = r[2] * u, bh = r[3] * u, iw = bw - pad * 2, ih = bh - pad * 2 - capH;
        var s2 = Math.max(iw / im.width, ih / im.height), sw2 = iw / s2, sh2 = ih / s2, sx = (im.width - sw2) / 2, sy = (im.height - sh2) / 2;
        ctx.save(); ctx.translate((r[0] + r[2] / 2) * u, (r[1] + r[3] / 2) * u); ctx.rotate((rnd() - .5) * (i ? .05 : .02));
        ctx.shadowColor = 'rgba(15,45,74,.18)'; ctx.shadowBlur = u * .03; ctx.shadowOffsetY = u * .008;
        ctx.fillStyle = '#FFFDF8'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.shadowColor = 'transparent';
        ctx.drawImage(im, sx, sy, sw2, sh2, -bw / 2 + pad, -bh / 2 + pad, iw, ih);
        if (cap) { ctx.fillStyle = '#1f3a5f'; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = '400 ' + Math.round(u * (i ? .05 : .065)) + 'px Heebo, sans-serif'; ctx.fillText(cap, 0, bh / 2 - pad / 2 - capH / 2, iw); }
        ctx.restore();
      });
      return cv;
    });
  }
  function canvasOut(cv, name, title, msg) {
    cv.toBlob(function (blob) {
      var file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: title }).then(function () { msg.textContent = ''; }).catch(function () { msg.textContent = ''; });
      else { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); msg.textContent = 'התמונה ירדה למכשיר. משם אפשר לשלוח או להדפיס אותה.'; }
    }, 'image/png');
  }
  /* the collage alone, 3600 × 2700 pixels: enough for sharing and for a print of about 30 × 23 cm at 300 dpi */
  function downloadCollage(msg) {
    if (!S.gallery || !S.gallery.length) return;
    msg.textContent = 'מכין תמונה באיכות גבוהה…';
    var col = document.createElement('canvas'); col.width = 3600; col.height = 2700;
    drawCollage(col).then(function () { canvasOut(col, 'collage-shotetut.png', 'הקולאז\' של השוטטות שלי', msg); })
      .catch(function () { msg.textContent = 'לא הצלחתי להכין תמונה כאן. אפשר לצלם את המסך.'; });
  }
  function shareCollage(msg) {
    if (!S.gallery || !S.gallery.length) { msg.textContent = 'צריך לפחות צילום אחד כדי ליצור קולאז\'.'; return; }
    msg.textContent = 'מכין תמונה…';
    var Wc = 2400, k = 2, col = document.createElement('canvas'); col.width = Wc; col.height = Wc * 3 / 4;
    drawCollage(col).then(function () {
      var cv = document.createElement('canvas'), tmp = cv.getContext('2d'), insight = (S.insight || '').trim(),
        q = (S.mode === 'group' && S.a.call) ? S.a.call.trim() : howQ(S.journey.intention || S.a.curiosity || S.a.purpose || '');
      tmp.font = '700 ' + 44 * k + 'px Heebo, sans-serif'; var qL = q ? canvasLines(tmp, q, Wc - 120 * k) : [];
      tmp.font = '500 ' + 40 * k + 'px Heebo, sans-serif'; var iL = insight ? canvasLines(tmp, insight, Wc - 120 * k) : [];
      var top = (90 + qL.length * 56 + 30) * k; cv.width = Wc; cv.height = top + col.height + (insight ? (110 + iL.length * 52 + 60) * k : 100 * k);
      var ctx = cv.getContext('2d'); ctx.fillStyle = '#0F2D4A'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(col, 0, top);
      ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = '#E3A857'; ctx.font = '500 ' + 30 * k + 'px Heebo, sans-serif'; ctx.fillText('הקולאז\' של השוטטות שלי', Wc - 60 * k, 60 * k);
      ctx.fillStyle = '#F7F2E8'; ctx.font = '700 ' + 44 * k + 'px Heebo, sans-serif'; qL.forEach(function (l, i) { ctx.fillText(l, Wc - 60 * k, (120 + i * 56) * k); });
      if (insight) { var y0 = top + col.height + 70 * k; ctx.fillStyle = '#E3A857'; ctx.font = '500 ' + 30 * k + 'px Heebo, sans-serif'; ctx.fillText('מה גיליתי', Wc - 60 * k, y0); ctx.fillStyle = '#F7F2E8'; ctx.font = '500 ' + 40 * k + 'px Heebo, sans-serif'; iL.forEach(function (l, i) { ctx.fillText(l, Wc - 60 * k, y0 + (56 + i * 52) * k); }); }
      ctx.textAlign = 'left'; ctx.direction = 'ltr'; ctx.fillStyle = '#8fa3b8'; ctx.font = '400 ' + 26 * k + 'px Heebo, sans-serif'; ctx.fillText('ecosystemicflaneur.com', 60 * k, cv.height - 28 * k);
      canvasOut(cv, 'collage-shotetut.png', 'הקולאז\' של השוטטות שלי', msg);
    }).catch(function () { msg.textContent = 'לא הצלחתי להכין תמונה כאן. אפשר לצלם את המסך.'; });
  }
  var JOURNAL = ['תצפית', 'פרשנות שלי', 'משהו ששמעתי', 'סיפור או מפגש', 'שאלה חדשה'];
  function stepsBlock(J, P) {
    var i = Math.min(S.stepAt || 0, P.length - 1), pt = P[i];
    var card = h('article', { 'class': 'stn wst-card' }, [
      h('div', { 'class': 'stn-h' }, [h('span', { 'class': 'stn-n', text: (i + 1) + ' / ' + P.length }), h('span', { 'class': 'stn-role', text: pt.role || '' })]),
      h('h4', { text: pt.name })]);
    if (pt.kind === 'st') {
      var sw = S.swaps[pt.key], c = sw != null && sw !== -1 ? pt.st.alts[sw] : pt.st;
      card.appendChild(h('p', { 'class': 'inv', text: c.rec.invite || '' }));
      if (S.mode !== 'group' && K.STOPS[pt.st.role]) card.appendChild(h('p', { 'class': 'stop-at' }, [h('b', { text: 'איפה לעצור: ' }), K.STOPS[pt.st.role]]));
      if (c.rec.note && (S.mode === 'group' || S.level === 'l1')) card.appendChild(h('p', { 'class': 'note' }, [h('b', { text: S.mode === 'group' ? 'למנחה: ' : 'טיפ: ' }), c.rec.note]));
    } else if (pt.kind === 'lens') {
      card.appendChild(h('p', { 'class': 'inv', text: pt.lens.practice }));
      if (pt.lens.try) card.appendChild(h('p', { 'class': 'lens-t' }, [h('b', { text: 'אם תרצו: ' }), pt.lens.try]));
    } else if (pt.kind === 'stop') {
      card.appendChild(h('p', { 'class': 'inv', text: STOP_INV }));
    } else if (pt.kind === 'tool') {
      card.appendChild(h('p', { 'class': 'inv', text: pt.t.essence || '' }));
      card.appendChild(h('p', {}, [h('a', { 'class': 'more', href: '../' + pt.t.href, target: '_blank', rel: 'noopener', text: 'לפתוח את הכלי המלא' })]));
    }
    var kind = S.jKind || JOURNAL[0];
    var ta = h('textarea', { 'class': 'ans small', rows: 2, placeholder: 'מה עלה כאן?', 'aria-label': 'רשומה ביומן העקבות' });
    var jr = h('div', { 'class': 'wst-journal' }, [
      h('b', { text: 'יומן עקבות' }),
      h('div', { 'class': 'chips', role: 'group', 'aria-label': 'סוג הרשומה' }, JOURNAL.map(function (k) {
        return h('button', { type: 'button', 'class': 'opt' + (k === kind ? ' on' : ''), 'aria-pressed': k === kind ? 'true' : 'false', onclick: function () { S.jKind = k; rerender(); } }, [k]); })),
      ta,
      h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn', onclick: function () { var v = ta.value.trim(); if (!v) return; S.fruits.push({ id: tid(), k: kind, w: v, at: i, t: new Date().toTimeString().slice(0, 5) }); rerender(); } }, ['להוסיף']),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.fruits.push({ id: tid(), k: 'אה אה!', w: ta.value.trim(), at: i, t: new Date().toTimeString().slice(0, 5) }); rerender(); } }, ['אה אה!']),
        h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.fruits.push({ id: tid(), k: 'וואלה!', w: ta.value.trim(), at: i, t: new Date().toTimeString().slice(0, 5) }); rerender(); } }, ['וואלה!'])])]);
    var here = S.fruits.filter(function (f) { return f.at === i; });
    if (here.length) jr.appendChild(h('ul', { 'class': 'fr-list' }, here.map(function (f) { return h('li', {}, [h('b', { text: f.k }), ' ', f.w || '', f.au ? h('audio', { controls: true, preload: 'none', src: f.au }) : null, h('small', { text: ' ' + f.t })]); })));
    jr.appendChild(h('p', { 'class': 'small quiet', text: S.collect ? 'אותו ליקוט מופיע גם על האיור ובכיס.' : 'נשמר בדף הזה בלבד. אותו ליקוט מופיע גם על האיור.' }));
    var nav = h('div', { 'class': 'wst-nav' }, [
      h('button', { type: 'button', 'class': 'btn', disabled: i === 0, onclick: function () { S.stepAt = i - 1; rerender(); var t = $('.wst-card h4'); if (t) t.scrollIntoView({ block: 'center' }); } }, ['→ הנקודה הקודמת']),
      S.collect ? h('button', { type: 'button', 'class': 'btn', onclick: function () { newStop(); S.stepAt = S.collect.stops.length - 1; rerender(); } }, ['עצירה חדשה +']) : null,
      i === P.length - 1 ? h('button', { type: 'button', 'class': 'btn primary', onclick: toEnd }, ['לסיום הדרך ↓'])
        : h('button', { type: 'button', 'class': 'btn primary', onclick: function () { S.stepAt = i + 1; rerender(); var t = $('.wst-card h4'); if (t) t.scrollIntoView({ block: 'center' }); } }, ['הנקודה הבאה ←'])]);
    return h('section', { 'class': 'wst', 'aria-labelledby': 'wst-h' }, [
      h('h3', { id: 'wst-h', 'class': 'j-sec', text: 'צעד אחר צעד' }),
      h('p', { 'class': 'small', text: 'נקודה אחת בכל פעם. אפשר לרשום ביומן העקבות מה עלה בכל נקודה.' }),
      card, jr, nav]);
  }
  function flowBlock(J) {
    var P = flowPoints(J);
    if (!P.length) return null;
    var box = h('section', { 'class': 'wf', 'aria-labelledby': 'wf-h' }, [
      h('h3', { id: 'wf-h', 'class': 'j-sec', text: 'פלואו השוטטות' }),
      h('p', { 'class': 'small', text: 'נוגעים בנקודה כדי לפתוח את הכלי.' }),
      zoomPaper(flowSvg(J, P)), pocket()]);
    if (S.collect) box.insertBefore(h('p', { 'class': 'wf-stop-add' }, [h('button', { type: 'button', 'class': 'btn', onclick: function () { newStop(); S.flowAt = S.collect.stops.length - 1; rerender(); } }, ['עצירה חדשה +']),
      h('span', { 'class': 'small quiet', text: ' כשעוצרים במקום חדש, מוסיפים עצירה. מה שתלקטו יישב לידה.' })]), box.children[2]);
    if (S.fruits.some(function (f) { return f.au || f.w; })) box.appendChild(h('ul', { 'class': 'fr-list wf-list' }, S.fruits.map(function (f) {
      return h('li', {}, [h('b', { text: f.k }), ' ', f.w || '', f.au ? h('audio', { controls: true, preload: 'none', src: f.au }) : null, h('small', { text: ' ' + f.t + ' · ' + (P[f.at] ? P[f.at].name : '') })]); })));
    return box;
  }

  function fruits() {
    var box = h('div', { 'class': 'fruits' }, [
      h('div', { 'class': 'fr-h' }, [h('b', { text: 'פירות שוטטות' }), h('span', { 'class': 'small quiet', text: 'רגע של אה אה! או של וואלה! נגיעה אחת קוטפת אותו. אפשר להוסיף מילה, ואפשר שלא. בדרגה הזו: ' + byId(K.LEVELS, S.level).fruit + '.' })])
    ]);
    var inp = h('input', { type: 'text', 'class': 'ans small', placeholder: 'מילה אחת, אם רוצים', 'aria-label': 'מילה לפרי', autocomplete: 'off' });
    var addF = function (kind) { S.fruits.push({ id: tid(), k: kind, w: inp.value.trim(), t: new Date().toTimeString().slice(0, 5) }); inp.value = ''; rerender(); };
    box.appendChild(h('div', { 'class': 'fr-row' }, [
      h('button', { type: 'button', 'class': 'fruit-b', onclick: function () { addF('אה אה!'); } }, ['אה אה!']),
      h('button', { type: 'button', 'class': 'fruit-b w', onclick: function () { addF('וואלה!'); } }, ['וואלה!']), inp]));
    if (S.fruits.length) box.appendChild(h('ul', { 'class': 'fr-list' }, S.fruits.map(function (f) { return h('li', {}, [h('b', { text: f.k }), ' ', f.w || '', h('small', { text: ' ' + f.t })]); })));
    box.appendChild(h('p', { 'class': 'small quiet', text: 'הפירות נשארים בדף הזה בלבד, עד שתסגרו אותו.' }));
    return box;
  }

  window.addEventListener('beforeprint', function () { document.querySelectorAll('.j-list').forEach(function (d) { d.open = true; }); });

  /* ======================================================================================================
     The shared harvest, the participant's side and the facilitator's invitation (06.12, creator's brief and decisions).
     The process facilitator invites the group with one link. Value, intention and the reading question travel inside
     the link, after the # sign, which a browser never sends to a server. The participant opens it straight into a
     personal collection space that reuses the three ways of documenting. At the end they choose, trace by trace,
     what to bring to the harvest (nothing is chosen in advance) and send one file by hand. The site sends nothing.
     ====================================================================================================== */
  var HV = window.EF_HV;
  var STOP_INV = 'מה עוצר אותך כאן? אפשר ללקט צילום, מילה, קול, סיפור, משהו ששמעת או שאלה חדשה. גם מה שנראה לא קשור עשוי להתברר כחשוב.';
  function stopCard(p) {
    return h('article', { 'class': 'stn' }, [h('h4', { text: p.name }), h('p', { 'class': 'inv', text: STOP_INV })]);
  }
  function newStop() { S.collect.stops.push('עצירה ' + (S.collect.stops.length + 1)); }

  /* ---- the facilitator: invite the group ---- */
  function loadQR() {
    return new Promise(function (ok, no) {
      if (window.qrcode) { ok(window.qrcode); return; }
      var sc = document.createElement('script'); sc.src = '../journey/vendor/qrcode.js';   // a local file of this site, no outside service
      sc.onload = function () { window.qrcode ? ok(window.qrcode) : no(new Error('qr')); }; sc.onerror = no;
      document.head.appendChild(sc);
    });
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
  function pageBase(rel) { var u = new URL(rel || '', location.href); u.hash = ''; u.search = ''; return u.href; }
  function inviteBlock() {
    if (!HV) return null;
    var gInt = [S.a.purpose].concat(S.a.purposes.map(function (i) { return K.PURPOSES[i]; })).filter(Boolean).join(' · ');
    if (!S.inv) S.inv = { id: HV.uid('i'), q: S.a.call || '', val: S.a.gvalue || '', int: gInt };
    var box = h('section', { 'class': 'inv-g', id: 'invite', 'aria-labelledby': 'inv-h' }, [
      h('h3', { id: 'inv-h', 'class': 'j-sec', text: 'להזמין את הקבוצה' }),
      h('p', { 'class': 'small', text: 'כך יראו המשתתפים את נקודת המוצא של הקבוצה, בראש מרחב הליקוט שלהם. אפשר לתקן לפני ששולחים.' })]);
    var fields = [['q', HV.TERM, 'כיצד נוכל… או קריאה', 2], ['val', 'הערך המכוון', 'הערך, במילה או במשפט', 1], ['int', 'הכוונה', 'הכוונה של התהליך', 2]];
    var res = h('div', { 'class': 'inv-res', hidden: !S.invUrl });
    var msg = h('p', { 'class': 'small', role: 'status' });
    fields.forEach(function (f) {
      var id = 'inv-' + f[0], ta = h('textarea', { id: id, 'class': 'ans small', rows: f[3], placeholder: f[2] });
      ta.value = S.inv[f[0]] || '';
      ta.addEventListener('input', function () { S.inv[f[0]] = ta.value; if (S.invUrl) { S.invUrl = null; res.hidden = true; } prev.textContent = (S.inv.q || '').trim(); });
      box.appendChild(h('label', { 'class': 'inv-l', 'for': id, text: f[1] })); box.appendChild(ta);
    });
    var prev = h('p', { 'class': 'hv-bar-q', text: (S.inv.q || '').trim() });
    box.appendChild(h('div', { 'class': 'inv-prev', 'aria-label': 'תצוגה של ההזמנה' }, [h('p', { 'class': 'hv-bar-k', text: 'אנחנו יוצאים לשוטט עם השאלה:' }), prev]));
    function make() {
      if (!(S.inv.q || '').trim()) { msg.textContent = 'כדי להזמין צריך ' + HV.TERM + '.'; return; }
      msg.textContent = '';
      var code = HV.encodeInvite(S.inv);
      S.invUrl = pageBase() + '#invite=' + code;
      S.harvUrl = pageBase('harvest/') + '#harvest=' + code;
      fill(); res.hidden = false;
    }
    function fill() {
      res.innerHTML = '';
      if (!S.invUrl) return;
      var link = h('input', { type: 'text', 'class': 'ans small inv-link', readonly: true, value: S.invUrl, 'aria-label': 'קישור ההזמנה', dir: 'ltr' });
      var cmsg = h('span', { 'class': 'small', role: 'status' });
      var cv = h('canvas', { 'class': 'inv-qr', width: 10, height: 10, role: 'img', 'aria-label': 'קוד QR של קישור ההזמנה' });
      res.appendChild(link);
      res.appendChild(h('div', { 'class': 'q-nav' }, [
        h('button', { type: 'button', 'class': 'btn', onclick: function () {
          var done = function () { cmsg.textContent = 'הקישור הועתק.'; };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(S.invUrl).then(done, function () { link.select(); cmsg.textContent = 'סמנו והעתיקו את הקישור.'; });
          else { link.select(); cmsg.textContent = 'סמנו והעתיקו את הקישור.'; } } }, ['להעתיק']),
        navigator.share ? h('button', { type: 'button', 'class': 'btn', onclick: function () { navigator.share({ title: 'הזמנה לשוטטות משותפת', text: 'אנחנו יוצאים לשוטט עם השאלה: ' + S.inv.q.trim(), url: S.invUrl }).catch(function () {}); } }, ['לשתף']) : null,
        cmsg]));
      res.appendChild(h('details', { 'class': 'inv-qrbox' }, [h('summary', { text: 'להציג קוד QR, למפגש פנים אל פנים' }), cv]));
      drawQR(cv, S.invUrl).catch(function () { cv.replaceWith(h('p', { 'class': 'small', text: 'לא הצלחתי ליצור קוד QR בדפדפן הזה. אפשר לשתף את הקישור.' })); });
      res.appendChild(h('p', { 'class': 'small quiet', text: 'הקישור כולל רק את שלושת הטקסטים האלה, בחלק שאחרי הסימן #. הדפדפן לא שולח את החלק הזה לשום שרת. צילומים ועקבות לא עוברים בקישור.' }));
      res.appendChild(h('p', {}, [h('a', { 'class': 'btn primary', href: S.harvUrl }, ['לפתוח את מרחב הקציר']),
        h('span', { 'class': 'small quiet', text: ' שם תפתחו את קובצי העקבות שהמשתתפים ישלחו.' })]));
    }
    box.appendChild(h('div', { 'class': 'q-nav' }, [h('button', { type: 'button', 'class': 'btn primary', onclick: make }, ['ליצור קישור הזמנה']), msg]));
    box.appendChild(res); fill();
    return box;
  }

  /* ---- the participant: the personal collection space ---- */
  var SAVE_KEY = function () { return 'collect:' + S.collect.invite.id; };
  function startCollect(inv) {
    S.collect = { invite: inv, name: '', stops: ['תחילת הדרך'] };
    S.mode = 'group'; S.level = 'l3'; S.view = S.view || 'flow'; S.share = {}; S.save = false; S.flowAt = 0;
    S.journey = { mode: 'group', level: 'l3', intention: inv.q, stations: [], meetings: [], tools: [], lenses: null };
    document.body.classList.add('collecting');
    var hero = $('.jr-hero'); if (hero) {
      var k = hero.querySelector('.kick'), t = hero.querySelector('h1'), l = hero.querySelector('.lead');
      if (k) k.textContent = 'שוטטות משתתפת'; if (t) t.textContent = 'מרחב הליקוט שלי';
      if (l) l.textContent = 'כל אחד משוטט בדרך שלו, עם השאלה של הקבוצה. מלקטים מה שעוצר אתכם, ובסוף בוחרים מה להביא לקציר המשותף.';
    }
    var stg = panel.closest('section'); if (stg) stg.hidden = true;
    var hint = $('#field-hint'); if (hint) hint.hidden = true;
    document.title = 'מרחב הליקוט | המשוטט · The Ecosystemic Flâneur';
    out.addEventListener('input', function () { if (S.collect) scheduleSave(); });
    renderCollect();
    /* a collection saved earlier on this device, for this invitation, comes back */
    HV.store.get(SAVE_KEY()).then(function (d) {
      if (!d) return;
      restore(d); S.save = true; S.saveMsg = 'הליקוט ששמרתם במכשיר הזה חזר.'; renderCollect();
    }).catch(function () {});
  }
  function snapshot() {
    return { savedAt: Date.now() + '-' + Math.random().toString(36).slice(2, 7), invite: S.collect.invite, name: S.collect.name, stops: S.collect.stops.slice(),
      view: S.view, flowAt: S.flowAt,
      fruits: S.fruits.map(function (f) { return { id: f.id, k: f.k, w: f.w || '', t: f.t, at: f.at, img: f.img || '', big: f.big || '', au: f.auData || '', x: f.x, y: f.y, s: f.s }; }),
      gallery: (S.gallery || []).map(function (g) { return { id: g.id, img: g.img, big: g.big, w: g.w, h: g.h, cap: g.cap || '', t: g.t }; }) };
  }
  function restore(d) {
    S.collect.name = d.name || ''; S.collect.stops = Array.isArray(d.stops) && d.stops.length ? d.stops : ['תחילת הדרך'];
    S.view = d.view || S.view; S.flowAt = d.flowAt || 0;
    S.fruits = (d.fruits || []).map(function (f) { var o = { id: f.id || tid(), k: f.k, w: f.w, t: f.t, at: f.at || 0, img: f.img, big: f.big, x: f.x, y: f.y, s: f.s };
      if (f.au) { o.auData = f.au; o.au = f.au; } return o; });
    S.gallery = (d.gallery || []).map(function (g) { g.id = g.id || tid(); return g; });
  }
  var saveT = null;
  function scheduleSave() {
    if (!S.collect || !S.save) return;
    clearTimeout(saveT); saveT = setTimeout(saveNow, 500);
  }
  function saveNow() {
    if (!S.collect || !S.save) return Promise.resolve();
    var snap = snapshot();
    return HV.store.putVerified(SAVE_KEY(), snap).then(function () {
      S.saveMsg = 'נשמר במכשיר הזה, ' + new Date().toTimeString().slice(0, 5) + '.'; setSaveMsg();
    }).catch(function () {
      S.save = false; S.saveMsg = 'השמירה לא הצליחה בדפדפן הזה (אולי גלישה פרטית או מקום מלא). הליקוט נשאר בדף בלבד, ואפשר לייצא אותו בסוף.'; renderCollect();
    });
  }
  function setSaveMsg() { var m = $('#save-msg'); if (m) m.textContent = S.saveMsg || ''; }
  function saveBlock() {
    var cb = h('input', { type: 'checkbox', id: 'save-on' }); cb.checked = !!S.save;
    cb.addEventListener('change', function () {
      if (cb.checked) { S.save = true; S.saveMsg = 'שומר…'; setSaveMsg(); saveNow().then(function () { rerender(); }); }
      else { S.save = false; HV.store.del(SAVE_KEY()).then(function () { return HV.store.get(SAVE_KEY()); }).then(function (x) {
        S.saveMsg = x ? 'לא הצלחתי למחוק. נסו "למחוק מהמכשיר".' : 'השמירה כבויה, ומה שנשמר נמחק מהמכשיר. מה שעל המסך נשאר עד שתסגרו את הדף.'; rerender(); })
        .catch(function () { S.saveMsg = 'השמירה כבויה.'; rerender(); }); }
    });
    var wipeB = h('button', { type: 'button', 'class': 'linkish', onclick: function () {
      clearTimeout(saveT); S.save = false;
      HV.store.wipe('collect:').then(function () { S.saveMsg = 'כל הליקוטים נמחקו מהמכשיר הזה. מה שעל המסך נשאר עד שתסגרו את הדף.'; rerender(); })
        .catch(function () { S.saveMsg = 'במכשיר הזה לא נשמר ליקוט, או שלא הצלחתי לגשת לזיכרון הדפדפן.'; rerender(); });
    } }, ['למחוק מהמכשיר']);
    return h('section', { 'class': 'hv-save', 'aria-labelledby': 'save-h' }, [
      h('h3', { id: 'save-h', 'class': 'sr', text: 'שמירה במכשיר' }),
      h('p', { 'class': 'hv-privacy', text: HV.PRIVACY }),
      h('label', { 'class': 'hv-toggle', 'for': 'save-on' }, [cb, h('span', { text: 'לשמור במכשיר הזה' })]),
      h('details', { 'class': 'q-more' }, [h('summary', { text: 'מה זה אומר?' }),
        h('p', { 'class': 'small', text: 'כשהשמירה פועלת, הליקוט נשמר בזיכרון של הדפדפן הזה בלבד, ולא בשרת ולא בחשבון. אם תפתחו שוב את קישור ההזמנה באותו דפדפן, הליקוט יחזור. בגלישה פרטית, או אם ינוקו נתוני האתר בדפדפן, הוא יימחק. כיבוי השמירה מוחק את מה שנשמר.' }),
        h('p', { 'class': 'small', text: 'בלי שמירה, הליקוט חי בדף הפתוח בלבד. בכל מקרה אפשר ליצור בסוף קובץ עקבות ולשמור אותו.' })]),
      h('p', { 'class': 'q-nav' }, [wipeB, h('span', { id: 'save-msg', 'class': 'small', role: 'status', text: S.saveMsg || '' })])]);
  }
  /* every trace of this collection, in the order it was gathered: the pocket and journal, then the gallery */
  function allTraces() {
    var stops = S.collect.stops;
    var a = S.fruits.map(function (f) { f.id = f.id || tid(); return { id: f.id, k: f.k, w: f.w || '', t: f.t, stop: stops[f.at] || '', thumb: f.img, img: f.big || f.img, au: f.auData || '' }; });
    (S.gallery || []).forEach(function (g) { g.id = g.id || tid(); a.push({ id: g.id, k: 'צילום', w: g.cap || '', t: g.t, stop: '', thumb: g.img, img: g.big || g.img, au: '' }); });
    return a;
  }
  function shareBlock() {
    var list = allTraces(), chosen = list.filter(function (t) { return S.share[t.id]; });
    var box = h('section', { 'class': 'j-end hv-share', id: 'j-end', 'aria-labelledby': 'sh-h' }, [
      h('p', { 'class': 'j-sec end-k', text: 'סיום השוטטות' }),
      h('h3', { id: 'sh-h', text: 'להביא לקציר' }),
      h('p', { 'class': 'small', text: 'בוחרים מה מהליקוט שלך יגיע לקציר המשותף. שום עקבה לא מסומנת מראש. מה שלא תבחרו נשאר רק אצלך.' })]);
    if (!list.length) { box.appendChild(h('p', { 'class': 'small quiet', text: 'עוד אין עקבות בליקוט.' })); return box; }
    var msg = h('p', { 'class': 'small', role: 'status' });
    box.appendChild(h('p', { 'class': 'q-nav' }, [
      h('button', { type: 'button', 'class': 'linkish', onclick: function () { list.forEach(function (t) { S.share[t.id] = true; }); rerender(); focusShare(); } }, ['לבחור הכול']),
      chosen.length ? h('button', { type: 'button', 'class': 'linkish', onclick: function () { S.share = {}; rerender(); focusShare(); } }, ['לנקות את הבחירה']) : null,
      h('span', { 'class': 'small', id: 'sh-count', text: 'נבחרו ' + chosen.length + ' מתוך ' + list.length })]));
    box.appendChild(h('ul', { 'class': 'sh-list' }, list.map(function (t) {
      var cb = h('input', { type: 'checkbox', id: 'sh-' + t.id, 'aria-label': 'לשתף: ' + t.k + (t.w ? ', ' + t.w : '') });
      cb.checked = !!S.share[t.id];
      cb.addEventListener('change', function () { if (cb.checked) S.share[t.id] = true; else delete S.share[t.id]; rerender(); var c = $('#sh-' + t.id); if (c) c.focus(); });
      return h('li', { 'class': S.share[t.id] ? 'on' : '' }, [h('label', { 'for': 'sh-' + t.id }, [cb,
        t.thumb ? h('img', { src: t.thumb, alt: '' }) : h('i', { 'class': 'sh-ic', 'aria-hidden': 'true', text: FICO[t.k] || '✎' }),
        h('span', {}, [h('b', { text: t.k }), t.w ? ' ' + t.w : '', t.au ? h('small', { text: ' · הקלטה' }) : null, h('small', { text: ' ' + (t.t || '') + (t.stop ? ' · ' + t.stop : '') })])])]);
    })));
    var nm = h('input', { type: 'text', id: 'sh-name', 'class': 'ans small', maxlength: 60, placeholder: 'שם או כינוי, לא חובה', autocomplete: 'off' });
    nm.value = S.collect.name || '';
    nm.addEventListener('input', function () { S.collect.name = nm.value; });
    box.appendChild(h('label', { 'class': 'inv-l', 'for': 'sh-name', text: 'איך תופיעו בקציר?' }));
    box.appendChild(nm);
    box.appendChild(h('p', { 'class': 'small quiet', text: 'בלי שם תופיעו כ"משוטט/ת" ומספר.' }));
    var go = h('button', { type: 'button', 'class': 'btn primary', disabled: !chosen.length, onclick: function () { makeFile(chosen, msg, go); } }, ['ליצור קובץ עקבות']);
    box.appendChild(h('div', { 'class': 'q-nav' }, [go]));
    box.appendChild(msg);
    box.appendChild(h('p', { 'class': 'small quiet', text: 'את הקובץ שולחים לקורא התהליך בעצמכם, בוואטסאפ, במייל או בכל דרך אחרת. האתר לא שולח אותו לשום מקום.' }));
    return box;
  }
  function focusShare() { var c = $('#sh-count'); if (c) { c.setAttribute('tabindex', '-1'); c.focus(); } }
  function makeFile(chosen, msg, btn) {
    btn.disabled = true; msg.textContent = 'מכין את הקובץ…';
    Promise.all(chosen.map(function (t) {
      return HV.shrinkImage(t.img, 1400, 0.8).then(function (img) { return { id: t.id, k: t.k, w: t.w, t: t.t, stop: t.stop, img: img, au: t.au }; });
    })).then(function (traces) {
      var F = HV.makeTraceFile({ invite: S.collect.invite, name: S.collect.name, traces: traces });
      var blob = new Blob([JSON.stringify(F)], { type: 'application/json' });
      var name = HV.fileName('עקבות-' + (S.collect.name || 'משוטט')) + '.json';
      var mb = (blob.size / 1048576).toFixed(1);
      return HV.saveBlob(blob, name, 'עקבות לקציר').then(function (how) {
        msg.textContent = how === 'cancelled' ? 'השליחה בוטלה. אפשר לנסות שוב.' :
          'הקובץ מוכן: ' + F.traces.length + ' עקבות, ' + mb + ' מגה. ' + (how === 'shared' ? 'נשלח דרך חלון השיתוף שבחרתם.' : 'הוא ירד למכשיר (בתיקיית ההורדות). משם שולחים אותו לקורא התהליך.');
      });
    }).catch(function () { msg.textContent = 'לא הצלחתי להכין את הקובץ בדפדפן הזה.'; })
      .then(function () { btn.disabled = false; });
  }
  function renderCollect() {
    var inv = S.collect.invite;
    out.innerHTML = ''; out.hidden = false;
    var bar = HV.topBar(inv);
    out.appendChild(bar);
    out.appendChild(h('p', { 'class': 'hv-once small', text: 'השאלה נותנת כיוון, אבל לא מגבילה. גם מה שנראה לא קשור עשוי להתברר כחשוב.' }));
    out.appendChild(saveBlock());
    var vb = viewBlock(S.journey); if (vb) out.appendChild(vb);
    out.appendChild(shareBlock());
    var wb = $('.wb'); if (wb) document.documentElement.style.setProperty('--hdr', wb.offsetHeight + 'px');
    scheduleSave();
  }

  /* -------- navigation -------- */
  function next() {
    var f = flow();
    if (S.step === 'level' && !S.level) return;
    if (S.step === 'level' && !S.ret) { go(f[firstAsk(f)]); return; }
    if (S.ret) { var r = S.ret; S.ret = null; go(r); return; }
    var i = f.indexOf(S.step);
    if (S.step !== 'intro' && STEP_KEY[S.step]) field.set(S.step, RING[S.step], STEP_KEY[S.step]());
    go(f[Math.min(i + 1, f.length - 1)]);
  }
  function firstAsk(f) { return f.indexOf('place'); }
  var STEP_KEY = {
    place: function () { return S.a.place; }, magic: function () { return S.a.magic; }, challenge: function () { return S.a.challenge; },
    curiosity: function () { return S.a.curiosity; }, value: function () { return S.a.value; }, conditions: function () { return S.a.minutes + S.a.boundaries; },
    people: function () { return S.a.people + S.a.groupSize; }, forces: function () { return S.a.forces; },
    purpose: function () { return S.a.purpose + S.a.purposes.join(); }, done: function () { return S.a.done; }, gvalue: function () { return S.a.gvalue; }, gcall: function () { return S.a.call; },
    gconditions: function () { return S.a.meetings + '·' + S.a.meetingMinutes + S.a.boundaries; }
  };
  function go(step) {
    if (S.step !== step) S.back.push(S.step);
    S.step = step; if (step === 'intro') S.intro = 0;
    if (step !== 'journey') { out.hidden = true; field.emerge(0); }
    render(true);
  }
  function back() { var p = S.back.pop(); if (p) { S.step = p; render(true); } }
  function restart() {
    S.step = 'mode'; S.back = []; S.ret = null; S.path = null; S.level = null; S.levelChosen = false; S.mode = null; S.themes = null; S.journey = null; S.fruits = []; S.flowAt = null; S.insight = ''; S.zoom = 1; S.zpos = null;
    Object.keys(S.a).forEach(function (k) { S.a[k] = Array.isArray(S.a[k]) ? [] : (k === 'minutes' ? 45 : k === 'meetings' ? 2 : k === 'meetingMinutes' ? 90 : ''); });
    field.reset(); out.hidden = true; render(true);
  }

  function renderTrail() {
    // 05.12 (creator): a step shows only what it needs. Choices already made are not repeated on every question;
    // they appear once, on the summary step, where they can be changed. "חזרה" still goes back at any time.
    trail.innerHTML = '';
    var items = [];
    if (S.step === 'reflect' || S.step === 'journey') {
      if (S.mode) items.push(['שביל', byId(K.MODES, S.mode).name, 'mode']);
      /* 06.12 (creator): the level stays an internal setting, never a label given to the wanderer */
    }
    items.forEach(function (it) {
      trail.appendChild(h('button', { type: 'button', 'class': 'tr', onclick: function () { if (S.step === 'journey' || S.step === 'reflect') S.ret = 'reflect'; go(it[2]); } },
        [h('small', { text: it[0] }), it[1]]));
    });
    trail.hidden = !items.length;
    // the word-field invitation belongs to the threshold, before a path is chosen
    var hint = $('#field-hint'); if (hint) hint.hidden = S.step !== 'mode';
  }

  /* 05.12: one quiet line and one thin bar. The count covers only the questions of the chosen path
     (the entrance steps are not counted), no phase labels. */
  function renderProg() {
    prog.innerHTML = '';
    if (S.step === 'journey') { prog.hidden = true; return; }
    prog.hidden = false;
    var f = flow(), qs = f.filter(function (st) { return st !== 'mode' && st !== 'intro'; });
    var i = qs.indexOf(S.step);
    if (i < 0) {  /* the entrance: no count yet, the length depends on the path */
      prog.appendChild(h('p', { 'class': 'prog-t' }, [h('b', { text: SHORT[S.step] })]));
      return;
    }
    prog.appendChild(h('p', { 'class': 'prog-t' }, [h('b', { text: SHORT[S.step] }), h('span', { text: ' · ' + (i + 1) + ' מתוך ' + qs.length })]));
    var bar = h('div', { 'class': 'prog-bar', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(qs.length),
      'aria-valuenow': String(i + 1), 'aria-label': 'ההתקדמות בשאלות' });
    bar.appendChild(h('i', { style: 'width:' + Math.round((i + 1) / qs.length * 100) + '%' }));
    prog.appendChild(bar);
  }

  function render(focus) {
    var step = S.step === 'journey' ? 'reflect' : S.step;
    panel.innerHTML = '';
    if (S.step === 'journey') {
      panel.appendChild(h('div', { 'class': 'q done' }, [
        h('p', { 'class': 'q-k', text: 'המסע התהווה' }),
        h('h2', { 'class': 'q-t', id: 'q-t', tabindex: '-1', text: 'המסע שלכם מוכן, כאן למטה.' }),
        h('p', { 'class': 'q-sub', text: 'הוא נבנה מהתשובות שלכם ומהרעיונות שנבחרו. אותן תשובות יבנו אותו מסע.' }),
        h('div', { 'class': 'q-nav' }, [h('a', { 'class': 'btn primary', href: '#out' }, ['למסע']),
          h('button', { type: 'button', 'class': 'linkish', onclick: function () { go('reflect'); } }, ['לתקן תשובות'])])
      ]));
      rerender();
    } else panel.appendChild(STEPS[step]());
    field.focus(RING[step]);
    center.querySelector('b').textContent = S.step === 'journey' ? 'המסע' : SHORT[step];
    var qs = flow().filter(function (st) { return st !== 'mode' && st !== 'intro'; }), i = qs.indexOf(step);
    center.querySelector('span').textContent = i < 0 ? '' : (i + 1) + ' / ' + qs.length;
    renderTrail(); renderProg();
    if (focus) {
      var t = $('#q-t'); if (t) t.focus({ preventScroll: true });
      // on a phone the field sits above the question: bring the question back into view
      if (S.step !== 'journey' && window.innerWidth < 900) {
        var top = panel.getBoundingClientRect().top;
        if (top < 60 || top > window.innerHeight * .55) $('.talk').scrollIntoView({ block: 'start' });
      }
    }
  }

  /* an invitation link opens straight into the personal collection space, without the journey's questions */
  var INV = window.EF_HV && EF_HV.inviteFromHash(location.hash);
  if (INV && INV.role === 'invite') { startCollect(INV.invite); return; }
  var DOOR = { '#personal': 'solo', '#participatory': 'group' }[location.hash];
  if (DOOR) { S.mode = DOOR; S.level = DOOR === 'group' ? 'l3' : 'l2'; field.set('mode', 0, DOOR); S.back = ['mode']; S.step = 'place'; }
  render();
})();
