/* The participation gateway and the gifts gallery (09.12).
   The site has no server: each form drafts a short message and opens it in the visitor's own mail program,
   addressed to the site's contact address, or copies it. Nothing is stored and nothing is sent from here. */
(function () {
  var C = window.EF_PARTICIPATE || {};

  /* ---------- the gateway: one path open at a time, chosen from the three doors or the address (#stay, #idea, #gift) */
  var panels = [].slice.call(document.querySelectorAll('.pt-panel'));
  var doors = [].slice.call(document.querySelectorAll('.pt-door'));
  function open(id, scroll) {
    var hit = panels.some(function (p) { return p.id === id; });
    panels.forEach(function (p) { p.hidden = hit && p.id !== id; p.classList.toggle('on', p.id === id); });
    doors.forEach(function (d) { d.setAttribute('aria-current', d.getAttribute('data-path') === id ? 'true' : 'false'); });
    if (hit && scroll) {
      var p = document.getElementById(id);
      p.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var f = p.querySelector('input:not([type=radio]):not([type=checkbox]),textarea');
      if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 500);
    }
  }
  if (panels.length) {
    document.documentElement.classList.add('pt-js');
    doors.forEach(function (d) {
      d.addEventListener('click', function (e) {
        e.preventDefault();
        var id = d.getAttribute('data-path');
        if (history.replaceState) history.replaceState(null, '', '#' + id);
        open(id, true);
      });
    });
    var h = location.hash.slice(1);
    panels.forEach(function (p) { p.hidden = true; });
    if (h) open(h, true);
    window.addEventListener('hashchange', function () { open(location.hash.slice(1), true); });
  }

  /* ---------- drafting the message */
  function val(f, n) { var e = f.elements[n]; return e && e.value ? String(e.value).trim() : ''; }
  function checked(f, n) { return [].slice.call(f.querySelectorAll('input[name="' + n + '"]:checked')).map(function (e) { return e.value; }); }
  function on(f, n) { var e = f.elements[n]; return !!(e && e.checked); }
  var KIND = { discovery: 'גילוי אישי', invitation: 'הזמנה לגלות' };
  var CONSENT = { 'private': 'לשלוח רק לצוות, בלי פרסום', named: 'אפשר לפרסם בגלריה, עם השם שבחרתי', anon: 'אפשר לפרסם בגלריה, בלי שם' };

  var DRAFT = {
    stay: function (f) {
      return { subject: 'להישאר בקשר עם המשוטט', lines: ['שלום,', '', 'אשמח להישאר בקשר ולהתעדכן מדי פעם במפגשים, בסדנאות, ברעיונות ובהזדמנויות לשוטט יחד.', '',
        'אימייל: ' + val(f, 'email'), val(f, 'first') ? 'שם פרטי: ' + val(f, 'first') : null] };
    },
    idea: function (f) {
      var about = checked(f, 'about');
      return { subject: 'רעיון לשוטטות', lines: ['שלום,', '', about.length ? 'על מה: ' + about.join(', ') : null, 'הרעיון:', val(f, 'idea'),
        val(f, 'next') ? '\nמה הייתי רוצה שיקרה בהמשך:\n' + val(f, 'next') : null, '',
        val(f, 'name') ? 'שם: ' + val(f, 'name') : null, val(f, 'email') ? 'אימייל: ' + val(f, 'email') : null] };
    },
    gift: function (f) {
      var k = (checked(f, 'kind')[0]) || 'discovery', c = (checked(f, 'consent')[0]) || 'private', pub = c !== 'private';
      var place = val(f, 'place');
      return { subject: 'מתנה מהשוטטות: ' + (val(f, 'title') || KIND[k]), lines: ['שלום,', '', 'סוג המתנה: ' + KIND[k], 'כותרת: ' + val(f, 'title'), '',
        (k === 'invitation' ? 'מה מחכה שם לגילוי:' : 'מה גיליתי:'), val(f, 'story'),
        val(f, 'meaning') ? '\nמה הפך את הרגע הזה למשמעותי או מפתיע:\n' + val(f, 'meaning') : null, '',
        place ? 'איפה: ' + place + (on(f, 'place_ok') && pub ? ' (אפשר להזכיר את המקום בגלריה)' : ' (לא להזכיר את המקום בפרסום)') : null,
        on(f, 'photo') ? 'תמונה: מצורפת למייל הזה' : null,
        val(f, 'name') ? 'שם לתצוגה: ' + val(f, 'name') : null, val(f, 'email') ? 'אימייל: ' + val(f, 'email') : null, '',
        'הסכמה: ' + CONSENT[c], pub ? 'שיתוף ברשתות של המשוטט: ' + (on(f, 'social') ? 'כן, ככרטיס עם קישור לגלריה' : 'לא') : null] };
    }
  };
  function text(d) { return d.lines.filter(function (l) { return l !== null; }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }

  function check(f, path) {
    var miss = [].slice.call(f.querySelectorAll('[required]')).filter(function (e) {
      if (e.type === 'radio') return !f.querySelector('input[name="' + e.name + '"]:checked');
      return !String(e.value || '').trim();
    });
    var em = f.elements.email;
    if (em && em.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) miss.unshift(em);
    if (path === 'gift' && (checked(f, 'consent')[0]) === 'named' && !val(f, 'name')) miss.push(f.elements.name);
    [].slice.call(f.querySelectorAll('.bad')).forEach(function (e) { e.classList.remove('bad'); });
    miss.forEach(function (e) { (e.closest('.pt-f') || e).classList.add('bad'); });
    return miss;
  }
  var NEED = { stay: 'חסרה כתובת אימייל תקינה.', idea: 'חסר הרעיון עצמו, וכדאי לבדוק שכתובת האימייל תקינה.', gift: 'חסרים כותרת או סיפור הגילוי. בפרסום עם שם, צריך גם שם לתצוגה.' };

  panels.forEach(function (f) {
    var path = f.getAttribute('data-path'), msg = f.querySelector('[data-msg]'), pre = f.querySelector('[data-draft]');
    function draft() { var d = DRAFT[path](f); var t = text(d); if (pre) pre.textContent = 'אל: ' + C.to + '\nנושא: ' + d.subject + '\n\n' + t; return { d: d, t: t }; }
    function sync() {
      if (path === 'gift') {
        var k = (checked(f, 'kind')[0]) || 'discovery', pub = ((checked(f, 'consent')[0]) || 'private') !== 'private';
        f.querySelector('[data-k-discovery]').hidden = k !== 'discovery';
        f.querySelector('[data-k-invitation]').hidden = k !== 'invitation';
        f.querySelector('[data-if-place]').hidden = !val(f, 'place') || !pub;
        f.querySelector('[data-if-photo]').hidden = !on(f, 'photo');
        var s = f.querySelector('[data-if-publish]'); s.hidden = !pub; if (!pub) f.elements.social.checked = false;
      }
      draft();
    }
    f.addEventListener('input', sync); f.addEventListener('change', sync); sync();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = check(f, path);
      if (miss.length) { msg.textContent = NEED[path]; msg.className = 'pt-msg warn'; miss[0].focus(); return; }
      var r = draft();
      location.href = 'mailto:' + C.to + '?subject=' + encodeURIComponent(r.d.subject) + '&body=' + encodeURIComponent(r.t);
      msg.className = 'pt-msg ok';
      msg.textContent = 'תודה! ההודעה נפתחה בתוכנת המייל, והיא תישלח בלחיצה על "שליחה" שם.' + (path === 'gift' && on(f, 'photo') ? ' זה הרגע לצרף את התמונה.' : '') +
        ' אם שום דבר לא נפתח, אפשר להעתיק את הנוסח ולשלוח אותו אל ' + C.to + '.';
    });
    f.querySelector('[data-copy]').addEventListener('click', function () {
      var r = draft(), all = 'נושא: ' + r.d.subject + '\n\n' + r.t;
      function ok() { msg.className = 'pt-msg ok'; msg.textContent = 'הנוסח הועתק. אפשר להדביק אותו במייל אל ' + C.to + '.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(ok, function () { fb(all); ok(); }); else { fb(all); ok(); }
    });
  });
  function fb(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }

  /* ---------- the gallery: show all gifts, or only one kind */
  var bs = [].slice.call(document.querySelectorAll('.gf-filter button'));
  bs.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-f');
      bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      [].slice.call(document.querySelectorAll('.gf-card')).forEach(function (c) { c.hidden = !!k && c.getAttribute('data-kind') !== k; });
    });
  });
})();
