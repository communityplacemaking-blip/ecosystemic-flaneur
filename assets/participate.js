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
      var k = (checked(f, 'kind')[0]) || 'discovery', pub = on(f, 'publish'), first = val(f, 'story').split(/[.!?\n]/)[0].slice(0, 60);
      return { subject: 'מתנה מהשוטטות' + (first ? ': ' + first : ''), lines: ['שלום,', '', 'סוג המתנה: ' + KIND[k], '', val(f, 'story'), '',
        val(f, 'place') ? 'איפה: ' + val(f, 'place') : null, val(f, 'name') ? 'שם לתצוגה: ' + val(f, 'name') : null, '',
        'פרסום: ' + (pub ? 'אפשר לפרסם בגלריה' + (val(f, 'name') ? ', עם השם שכתבתי' : ', בלי שם') + (val(f, 'place') ? ', עם המקום' : '') : 'רק לצוות, בלי פרסום'),
        pub ? 'שיתוף ברשתות של המשוטט: ' + (on(f, 'social') ? 'כן' : 'לא') : null] };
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
        [].slice.call(f.querySelectorAll('.bad')).forEach(function (e) { e.classList.remove('bad'); });
    miss.forEach(function (e) { (e.closest('.pt-f') || e).classList.add('bad'); });
    return miss;
  }
  var NEED = { stay: 'חסרה כתובת אימייל תקינה.', idea: 'חסר הרעיון עצמו, וכדאי לבדוק שכתובת האימייל תקינה.', gift: 'חסר הגילוי עצמו: משפט או שניים מספיקים.' };

  panels.forEach(function (f) {
    var path = f.getAttribute('data-path'), msg = f.querySelector('[data-msg]'), pre = f.querySelector('[data-draft]');
    function draft() { var d = DRAFT[path](f); var t = text(d); if (pre) pre.textContent = 'אל: ' + C.to + '\nנושא: ' + d.subject + '\n\n' + t; return { d: d, t: t }; }
    function sync() {
      if (path === 'gift') {
        var ph = f.elements.image && f.elements.image.files[0], pl = f.querySelector('[data-photo-l]'), pn = f.querySelector('[data-if-photo]');
        if (pl) { if (ph) pl.textContent = ph.name; else pl.innerHTML = 'להוסיף תמונה <em>לא חובה</em>'; } if (pn) pn.hidden = !ph;
        var s = f.querySelector('[data-if-publish]'); s.hidden = !on(f, 'publish'); if (!on(f, 'publish')) f.elements.social.checked = false;
      }
      draft();
    }
    f.addEventListener('input', sync); f.addEventListener('change', sync); sync();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = check(f, path);
      if (miss.length) { msg.textContent = NEED[path]; msg.className = 'pt-msg warn'; miss[0].focus(); return; }
      if (path === 'stay' && window.EF_GIFTS) {   // straight to the list of updates
        var sb = f.querySelector('button[type=submit]');
        if (val(f, 'website')) { joined(); return; }
        sb.disabled = true; msg.className = 'pt-msg'; msg.textContent = 'מצרפים…';
        window.EF_GIFTS.join(val(f, 'email'), val(f, 'first')).then(joined, function () {
          sb.disabled = false; msg.className = 'pt-msg warn';
          msg.textContent = 'משהו לא הצליח בהצטרפות. אפשר לנסות שוב בעוד רגע, או לכתוב לנו אל ' + C.to + '.';
        });
        function joined() { sb.disabled = false; f.reset(); sync(); msg.className = 'pt-msg ok'; msg.textContent = 'תודה! הצטרפת לעדכונים. נכתוב מדי פעם, לא יותר.'; }
        return;
      }
      if (path === 'gift' && window.EF_GIFTS) {   // straight to the site, waiting for approval
        var btn = f.querySelector('button[type=submit]'), file = f.elements.image && f.elements.image.files[0];
        if (val(f, 'website')) { done(); return; }   // a bot filled the hidden field
        btn.disabled = true; msg.className = 'pt-msg'; msg.textContent = file ? 'שולחים את המתנה ואת התמונה…' : 'שולחים את המתנה…';
        window.EF_GIFTS.send({ kind: (checked(f, 'kind')[0]) || 'discovery', text: val(f, 'story'), place: val(f, 'place') || null,
          name: val(f, 'name') || null, publish: on(f, 'publish'), social: on(f, 'publish') && on(f, 'social') }, file)
          .then(done, function () {
            btn.disabled = false; msg.className = 'pt-msg warn';
            msg.textContent = 'משהו לא הצליח בשליחה. אפשר לנסות שוב בעוד רגע, או לכתוב לנו אל ' + C.to + '.';
          });
        function done() {
          btn.disabled = false; f.reset(); sync();
          var l = f.querySelector('[data-photo-l]'); if (l) l.innerHTML = 'להוסיף תמונה <em>לא חובה</em>';
          msg.className = 'pt-msg ok';
          msg.textContent = 'תודה! המתנה הגיעה אלינו. נקרא אותה, ואם סימנת פרסום, היא תעלה לגלריה אחרי אישור.';
        }
        return;
      }
      var r = draft();
      location.href = 'mailto:' + C.to + '?subject=' + encodeURIComponent(r.d.subject) + '&body=' + encodeURIComponent(r.t);
      msg.className = 'pt-msg ok';
      msg.textContent = 'תודה! ההודעה נפתחה בתוכנת המייל, והיא תישלח בלחיצה על "שליחה" שם.' + (path === 'gift' ? ' יש תמונה? זה הרגע לצרף אותה.' : '') +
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
