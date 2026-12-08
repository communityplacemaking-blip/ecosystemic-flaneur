/* The Ecosystemic Flâneur: a gentle typo check for the journey's answers (08.12).
   Local, deterministic, no network and no AI. It never changes the person's words by itself:
   it only asks "did you mean …?", and the person decides.

   The words it knows: a general Hebrew word list and the site's own words (both in journey/he-words.js, built by
   journey/tools/build_words.py), plus a short list of places and place words below. A word it does not know, of four letters or more,
   that is very close to a word it does know, gets a suggestion. "Close" is a typing distance that is
   kind to the common Hebrew slips: a neighbouring key, a doubled letter, a missing or extra ו/י (full or
   defective spelling), a final letter form (ם/מ), two letters that sound the same (כ/ק, ט/ת, א/ע, ס/ש, ח/כ, ב/ו).

   EF_SPELL.check(text, keep)  -> [{ word, at, options:[…] }]   keep: words the person chose to keep as they are
   EF_SPELL.apply(text, at, word, option) -> text with that one word replaced */
(function (root) {
  var S = {};

  /* Places and place words. Not content: only spellings, so a place name is recognized and can be suggested. */
  var PLACES = [
    'צפון', 'דרום', 'מזרח', 'מערב', 'מרכז', 'צפוני', 'דרומי', 'מזרחי', 'מערבי', 'מרכזי', 'הצפון', 'הדרום', 'המרכז',
    'עיר', 'העיר', 'שכונה', 'השכונה', 'שכונת', 'רחוב', 'הרחוב', 'רחובות', 'סמטה', 'סמטאות', 'שדרה', 'שדרות', 'כיכר', 'הכיכר',
    'שוק', 'השוק', 'פארק', 'הפארק', 'גינה', 'הגינה', 'גינת', 'חוף', 'החוף', 'הים', 'נמל', 'הנמל', 'טיילת', 'תחנה', 'התחנה',
    'תחנת', 'מרכזית', 'קניון', 'מדרחוב', 'גבעה', 'נחל', 'הנחל', 'יער', 'היער', 'שדה', 'כפר', 'מושב', 'קיבוץ', 'מושבה',
    'רובע', 'הרובע', 'העתיקה', 'עתיקה', 'שער', 'חומה', 'גשר', 'בית ספר', 'ספרייה', 'מתנ"ס', 'קהילה', 'הקהילה',
    'תל אביב', 'תל-אביב', 'יפו', 'ירושלים', 'חיפה', 'באר שבע', 'גבעתיים', 'רמת גן', 'בני ברק', 'חולון', 'בת ים',
    'ראשון לציון', 'פתח תקווה', 'הרצליה', 'רעננה', 'כפר סבא', 'הוד השרון', 'רמת השרון', 'נתניה', 'חדרה', 'רחובות', 'נס ציונה',
    'אשדוד', 'אשקלון', 'מודיעין', 'לוד', 'רמלה', 'יבנה', 'קריית גת', 'שדרות', 'נתיבות', 'אופקים', 'דימונה', 'ירוחם',
    'מצפה רמון', 'אילת', 'ערד', 'עכו', 'נהריה', 'כרמיאל', 'צפת', 'טבריה', 'נצרת', 'עפולה', 'בית שאן', 'קריית שמונה',
    'זכרון יעקב', 'קיסריה', 'יקנעם', 'נשר', 'טירת כרמל', 'קריית אתא', 'קריית ביאליק', 'קריית מוצקין', 'קריית ים',
    'אום אל פחם', 'רהט', 'שפרעם', 'טייבה', 'בית שמש', 'מעלה אדומים', 'אריאל', 'הגליל', 'הנגב', 'הכרמל', 'השרון', 'הגולן',
    'פלורנטין', 'נווה צדק', 'כרם התימנים', 'שפירא', 'נווה שאנן', 'התקווה', 'עג\'מי', 'הדר', 'הדר הכרמל', 'ואדי ניסנאס',
    'נחלאות', 'מחנה יהודה', 'המושבה הגרמנית', 'קטמון', 'בקעה', 'רחביה', 'עין כרם', 'אלנבי', 'דיזנגוף', 'רוטשילד',
    'בוגרשוב', 'שינקין', 'הכרמל', 'לבונטין', 'הירקון', 'יהודה הלוי', 'אבן גבירול', 'ארלוזורוב', 'ויצמן', 'כצנלסון', 'סירקין'
  ];

  var FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  function base(w) { return w.replace(/[ךםןףץ]/g, function (c) { return FINAL[c]; }); }
  function clean(w) { return String(w).replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '').replace(/[^א-ת]/g, ''); }

  /* Hebrew keyboard (SI-1452): which keys are neighbours. A final letter shares its base letter's comparison. */
  var ROWS = [['/', "'", 'ק', 'ר', 'א', 'ט', 'ו', 'ן', 'ם', 'פ'], ['ש', 'ד', 'ג', 'כ', 'ע', 'י', 'ח', 'ל', 'ך', 'ף'], ['ז', 'ס', 'ב', 'ה', 'נ', 'מ', 'צ', 'ת', 'ץ']];
  var POS = {};
  ROWS.forEach(function (row, y) { row.forEach(function (c, x) { var b = base(c); (POS[b] = POS[b] || []).push([x + y * 0.3, y]); }); });
  var NEAR = {};
  Object.keys(POS).forEach(function (a) {
    Object.keys(POS).forEach(function (b) {
      if (a === b) return;
      POS[a].forEach(function (p) { POS[b].forEach(function (q) { if (Math.abs(p[1] - q[1]) <= 1 && Math.abs(p[0] - q[0]) <= 1.05) NEAR[a + b] = 1; }); });
    });
  });
  ['כק', 'טת', 'אע', 'סש', 'חכ', 'בו', 'בכ', 'כפ'].forEach(function (p) { NEAR[p] = 1; NEAR[p[1] + p[0]] = 1; });   // same sound
  function sub(a, b) { return a === b ? 0 : NEAR[a + b] ? 0.5 : 1; }
  function indel(w, i) {   // removing w[i]: cheap when it doubles a neighbour, or is a vowel letter (full/defective spelling)
    var c = w[i];
    return c === w[i - 1] || c === w[i + 1] || c === 'ו' || c === 'י' ? 0.5 : 1;
  }

  /* Weighted optimal string alignment distance, on base letters. Stops early above max. */
  function dist(a, b, max) {
    var n = a.length, m = b.length, d = [], i, j;
    if (Math.abs(n - m) > 2) return 99;
    for (i = 0; i <= n; i++) { d[i] = [i === 0 ? 0 : d[i - 1][0] + indel(a, i - 1)]; }
    for (j = 1; j <= m; j++) d[0][j] = d[0][j - 1] + indel(b, j - 1);
    for (i = 1; i <= n; i++) {
      var low = 99;
      for (j = 1; j <= m; j++) {
        var v = Math.min(d[i - 1][j] + indel(a, i - 1), d[i][j - 1] + indel(b, j - 1), d[i - 1][j - 1] + sub(a[i - 1], b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && a[i - 1] !== a[i - 2]) v = Math.min(v, d[i - 2][j - 2] + 0.75);
        d[i][j] = v; if (v < low) low = v;
      }
      if (low > max) return 99;
    }
    return d[n][m];
  }
  S.dist = function (a, b) { return dist(base(clean(a)), base(clean(b)), 99); };

  /* how far a word may be from a suggestion: a general word must be very close; a place or a word of the site's own
   texts (the words the journey can work with) may be a little further */
  function allowed(len, from) { return len < 4 ? 0 : (len <= 7 ? 1 : 1.5) + (from ? 0.5 : 0); }

  /* ---------- the words it knows ---------- */
  var ONE = /^[הובלמשכ](?=[א-ת]{3,})/;
  function stripped(c) {   // the word without one or two leading particles, and with/without a plural ending
    var out = [], r = c;
    for (var k = 0; k < 2 && ONE.test(r); k++) { r = r.slice(1); out.push({ p: c.slice(0, c.length - r.length), w: r }); }
    return out;
  }
  var KNOWN = null, CANDS = null;
  function build() {
    if (KNOWN) return;
    KNOWN = {}; var freq = {}, shown = {}, src = {};
    function add(raw, weight, from) {   // from: 0 the general word list, 1 the site's own texts, 2 places
      var c = clean(raw); if (c.length < 2) return;
      var b = base(c);
      KNOWN[b] = 1;
      if (c.length < 3 || (from === 0 && c.length < 4)) return;   // short words of the general list are often names
      freq[b] = (freq[b] || 0) + weight; if (!shown[b]) shown[b] = c; src[b] = Math.max(src[b] || 0, from);
    }
    // the general Hebrew word list: every word is known; the 20,000 most frequent may also be suggested
    String(root.EF_HEWORDS || '').split(' ').forEach(function (w, i) {
      if (i < 20000) add(w, 2 * (1 - i / 20000), 0); else KNOWN[base(w)] = 1;
    });
    // the site's own words (pages, library, catalogs): known, and preferred as suggestions
    String(root.EF_SITEWORDS || '').split(' ').forEach(function (w, i) { add(w, 3 + 2 * Math.max(0, 1 - i / 3000), 1); });
    PLACES.forEach(function (p) {
      p.split(/[\s\-]+/).forEach(function (w) { add(w, 50, 2); });
      var joined = clean(p);   // "תלאביב" meets "תל אביב"
      if (/[\s\-]/.test(p) && !freq[base(joined)]) { freq[base(joined)] = 50; src[base(joined)] = 2; JOIN[base(joined)] = p; }
    });
        CANDS = Object.keys(freq).map(function (b) { return { b: b, w: JOIN[b] || shown[b], f: freq[b], s: src[b] }; });
  }
  var JOIN = {};
  function known(c) {
    if (KNOWN[base(c)] || KNOWN[base('ה' + c)]) return true;   // the site writes ההדהוד, a person writes הדהוד
    if (c.length > 4 && /(ים|ות)$/.test(c) && KNOWN[base(c.slice(0, -2))]) return true;   // a plural the list lacks: ספסלים
    return stripped(c).some(function (s) { return KNOWN[base(s.w)]; });
  }

  /* best spellings for one word: the whole word first, then without a leading particle (the particle stays) */
  /* A place or a word from the site's own texts is preferred over a general word at a similar distance:
     those are the words the journey can do something with. */
  var BONUS = [0, 0.15, 0.3];
  function suggest(c) {
    var tries = [{ p: '', w: c }].concat(stripped(c).filter(function (s) { return s.w.length >= 4; }));
    var found = [];
    tries.forEach(function (t) {
      var b = base(t.w), pre = t.p ? 0.35 : 0;   // reading a letter as a particle is a guess: the whole word comes first
      CANDS.forEach(function (x) {
        if (Math.abs(x.b.length - b.length) > 2 || x.b[0] !== b[0] && x.b[1] !== b[1]) return;   // a typo rarely touches both first letters
        var max = allowed(t.w.length, x.s), d = dist(b, x.b, max);
        if (d > max + 0.001) return;
        found.push({ w: t.p + x.w, sc: d + pre - BONUS[x.s] + (x.b[0] !== b[0] ? 0.5 : 0), f: x.f });   // the first letter is rarely the slip
      });
    });
    found.sort(function (a, b) { return a.sc - b.sc || b.f - a.f || (a.w < b.w ? -1 : a.w > b.w ? 1 : 0); });
    var seen = {}, out = [];
    found.forEach(function (o) {
      if (seen[o.w] || o.w === c || out.length >= 2) return;
      if (out.length && o.sc > found[0].sc + 0.1) return;   // a second option only when it is about as likely
      seen[o.w] = 1; out.push(o.w);
    });
    return out;
  }

  /* ---------- the public part ---------- */
  /* Without the word list every ordinary word would look unknown, so nothing is suggested until it has loaded. */
  S.ready = function () { return !!root.EF_HEWORDS; };
  S.check = function (text, keep) {
    if (!S.ready()) return [];
    build();
    var res = [], re = /[א-ת\u0591-\u05BD\u05BF-\u05C7'"׳״]+/g, m, k = {};
    (keep || []).forEach(function (w) { k[clean(w)] = 1; });
    text = String(text || '');
    while ((m = re.exec(text))) {
      var raw = m[0], c = clean(raw);
      if (/['"׳״]/.test(raw)) continue;   // ג'קרנדה, מתנ"ס: foreign words and acronyms are left alone
      if (c.length < 4 || k[c] || known(c)) continue;
      var opts = suggest(c);
      if (opts.length) res.push({ word: raw, at: m.index, options: opts });
    }
    return res;
  };
  /* while the person is still typing, the last word is left alone until a space or punctuation follows it */
  S.checkTyping = function (text, keep) {
    text = String(text || '');
    var cut = /[א-ת\u0591-\u05BD\u05BF-\u05C7'"׳״]+$/.exec(text);
    return S.check(cut ? text.slice(0, cut.index) : text, keep);
  };
  S.apply = function (text, at, word, option) {
    text = String(text || '');
    if (text.substr(at, word.length) !== word) { at = text.indexOf(word); if (at < 0) return text; }
    return text.slice(0, at) + option + text.slice(at + word.length);
  };
  S.reset = function () { KNOWN = null; CANDS = null; JOIN = {}; };

  /* In the page, the word list (about 400 KB compressed) is fetched after the page has loaded, so it never slows the start. */
  var me = typeof document !== 'undefined' && document.currentScript;
  if (me && !root.EF_HEWORDS) {
    var load = function () {
      var sc = document.createElement('script');
      sc.src = me.src.replace(/spell\.js(\?.*)?$/, 'he-words.js');
      sc.async = true;
      sc.onload = function () { S.reset(); document.dispatchEvent(new Event('ef-spell-ready')); };
      document.head.appendChild(sc);
    };
    if (document.readyState === 'complete') setTimeout(load, 300); else root.addEventListener('load', function () { setTimeout(load, 300); });
  }

  root.EF_SPELL = S;
  if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
