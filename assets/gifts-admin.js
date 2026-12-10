/* /gifts/admin/: the team reads the gifts that arrived and decides (09.12).
   Sign-in is by a one-time link sent to an admin's email (Supabase). Only an email listed in gift_admins can read or change gifts.
   Approve = the photo is copied from the private bucket to the public one, and the gift shows in the gallery.
   Nothing here can publish a gift whose sender did not allow publication. */
(function () {
  var C = window.EF_PARTICIPATE || {}, app = document.getElementById('ga-app');
  if (!app) return;
  if (!C.sb_url || !C.sb_key) { app.textContent = 'החיבור למאגר המתנות עדיין לא הוגדר.'; return; }
  var U = C.sb_url.replace(/\/+$/, ''), KEY = 'ef-gifts-admin', S = null;
  var KIND = { discovery: 'גילוי אישי', invitation: 'הזמנה לגלות' };

  // the link from the email returns here with the session in the address fragment
  var hp = new URLSearchParams(location.hash.slice(1));
  if (hp.get('access_token')) {
    S = { token: hp.get('access_token'), until: Date.now() + (+hp.get('expires_in') || 3600) * 1000 };
    try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    history.replaceState(null, '', location.pathname);
  } else { try { S = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {} }
  if (S && S.until < Date.now()) S = null;

  function h(extra, json) {
    var o = { apikey: C.sb_key, Authorization: 'Bearer ' + (S ? S.token : C.sb_key) };
    if (json) o['Content-Type'] = 'application/json';
    for (var k in extra) o[k] = extra[k];
    return o;
  }
  function api(path, opt) {
    opt = opt || {};
    return fetch(U + path, { method: opt.method || 'GET', headers: h(opt.headers, opt.body !== undefined), body: opt.body === undefined ? undefined : JSON.stringify(opt.body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.status === 204 ? null : r.text().then(function (t) { return t ? JSON.parse(t) : null; }); });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(t, cls, fn) { var b = el('button', 'btn ' + (cls || ''), t); b.type = 'button'; b.addEventListener('click', fn); return b; }

  function login() {
    app.innerHTML = '';
    var f = el('form', 'ga-login card');
    f.appendChild(el('h2', '', 'כניסה לצוות'));
    f.appendChild(el('p', 'pt-note', 'נשלח קישור כניסה חד־פעמי לכתובת המייל. רק כתובת שמוגדרת כמנהלת יכולה לראות ולאשר מתנות.'));
    var i = el('input'); i.type = 'email'; i.required = true; i.placeholder = 'כתובת המייל'; i.autocomplete = 'email'; f.appendChild(i);
    var b = el('button', 'btn go', 'לשלוח קישור כניסה'); b.type = 'submit'; f.appendChild(b);
    var m = el('p', 'pt-msg'); f.appendChild(m);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!i.value.trim()) return;
      b.disabled = true;
      fetch(U + '/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', headers: { apikey: C.sb_key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: i.value.trim(), create_user: true }) })
        .then(function (r) { if (!r.ok) throw 0; m.className = 'pt-msg ok'; m.textContent = 'נשלח. פותחים את הקישור מהמייל, במכשיר הזה, וחוזרים לכאן מחוברים.'; },
              function () { throw 0; })
        .catch(function () { b.disabled = false; m.className = 'pt-msg warn'; m.textContent = 'השליחה לא הצליחה. כדאי לנסות שוב בעוד רגע.'; });
    });
    app.appendChild(f);
  }

  function load() {
    app.innerHTML = '';
    var bar = el('div', 'ga-bar');
    var tabs = [['pending', 'ממתינות'], ['approved', 'בגלריה'], ['rejected', 'בארכיון'], ['subs', 'להישאר בקשר']], cur = location.hash.slice(1) || 'pending';
    if (!tabs.some(function (t) { return t[0] === cur; })) cur = 'pending';
    tabs.forEach(function (t) { var b = button(t[1], t[0] === cur ? 'go' : '', function () { location.hash = t[0]; load(); }); bar.appendChild(b); });
    bar.appendChild(button('יציאה', 'ga-out', function () { try { sessionStorage.removeItem(KEY); } catch (e) {} S = null; login(); }));
    app.appendChild(bar);
    var list = el('div', 'ga-list'); app.appendChild(list);
    list.appendChild(el('p', 'pt-note', 'טוענים…'));
    if (cur === 'subs') { subs(list); return; }
    api('/rest/v1/gifts?select=*&status=eq.' + cur + '&order=created_at.desc').then(function (gs) {
      list.innerHTML = '';
      if (!gs.length) { list.appendChild(el('p', 'pt-note', cur === 'pending' ? 'אין מתנות שממתינות עכשיו.' : 'אין כאן מתנות.')); return; }
      gs.forEach(function (g) { list.appendChild(item(g)); });
    }, function (e) {
      list.innerHTML = '';
      list.appendChild(el('p', 'pt-msg warn', String(e.message) === '401' ? 'הכניסה פגה. צריך להיכנס שוב.' : 'אין הרשאה לראות מתנות, או שהחיבור נכשל. רק כתובת שמוגדרת כמנהלת יכולה לראות כאן.'));
      if (String(e.message) === '401') { S = null; setTimeout(login, 1200); }
    });
  }

  function item(g) {
    var a = el('article', 'ga-item card');
    var top = el('p', 'ga-top', KIND[g.kind] + ' · ' + new Date(g.created_at).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }) +
      ' · ' + (g.publish ? 'אפשר לפרסם' : 'רק לצוות, בלי פרסום') + (g.publish ? (g.social ? ' · גם ברשתות' : ' · לא ברשתות') : ''));
    a.appendChild(top);
    var path = g.image_path || g.upload_path;
    if (path) {
      var img = el('img', 'ga-img'); img.alt = ''; a.appendChild(img);
      if (g.image_path) img.src = U + '/storage/v1/object/public/gift-images/' + encodeURIComponent(g.image_path);
      else api('/storage/v1/object/sign/gift-uploads/' + encodeURIComponent(g.upload_path), { method: 'POST', body: { expiresIn: 3600 } })
        .then(function (r) { img.src = U + '/storage/v1' + r.signedURL; }, function () { img.remove(); });
    }
    a.appendChild(el('p', 'ga-text', g.text));
    if (g.place || g.name) a.appendChild(el('p', 'pt-note', [g.name ? 'שם: ' + g.name : '', g.place ? 'מקום: ' + g.place : ''].filter(Boolean).join(' · ')));
    var acts = el('div', 'ga-acts btns'), m = el('p', 'pt-msg');
    function fail() { m.className = 'pt-msg warn'; m.textContent = 'הפעולה לא הצליחה. כדאי לנסות שוב.'; }
    if (g.status === 'pending' && g.publish) {
      var t = el('input', 'ga-title'); t.placeholder = 'כותרת קצרה (לא חובה)'; t.maxLength = 90; a.appendChild(t);
      var sn = check(a, 'להציג את השם', !!g.name, !g.name), sp = check(a, 'להציג את המקום', !!g.place, !g.place);
      acts.appendChild(button('לאשר ולפרסם בגלריה', 'go', function () {
        var copy = g.upload_path ? api('/storage/v1/object/copy', { method: 'POST', body: { bucketId: 'gift-uploads', sourceKey: g.upload_path, destinationBucket: 'gift-images', destinationKey: g.upload_path } }) : Promise.resolve();
        copy.then(function () {
          return api('/rest/v1/gifts?id=eq.' + g.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: {
            status: 'approved', approved_at: new Date().toISOString(), title: t.value.trim() || null, show_name: sn.checked, show_place: sp.checked, image_path: g.upload_path || null } });
        }).then(load, fail);
      }));
    }
    if (g.status === 'pending') acts.appendChild(button(g.publish ? 'לא לפרסם (לארכיון)' : 'קראתי (לארכיון)', '', function () { setStatus(g, 'rejected').then(load, fail); }));
    if (g.status === 'approved') acts.appendChild(button('להוריד מהגלריה', '', function () {
      (g.image_path ? api('/storage/v1/object/gift-images', { method: 'DELETE', body: { prefixes: [g.image_path] } }) : Promise.resolve())
        .then(function () { return api('/rest/v1/gifts?id=eq.' + g.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: 'rejected', image_path: null } }); })
        .then(load, fail);
    }));
    if (g.status === 'rejected') acts.appendChild(button('להחזיר להמתנה', '', function () { setStatus(g, 'pending').then(load, fail); }));
    acts.appendChild(button('למחוק לגמרי', 'ga-del', function () {
      if (acts.getAttribute('data-sure') !== '1') { acts.setAttribute('data-sure', '1'); m.className = 'pt-msg warn'; m.textContent = 'למחוק את המתנה ואת התמונה שלה לגמרי? לחיצה נוספת מוחקת.'; return; }
      var ps = [];
      if (g.upload_path) ps.push(api('/storage/v1/object/gift-uploads', { method: 'DELETE', body: { prefixes: [g.upload_path] } }));
      if (g.image_path) ps.push(api('/storage/v1/object/gift-images', { method: 'DELETE', body: { prefixes: [g.image_path] } }));
      Promise.all(ps).then(function () { return api('/rest/v1/gifts?id=eq.' + g.id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); }).then(load, fail);
    }));
    a.appendChild(acts); a.appendChild(m);
    return a;
  }
  // the people who asked for updates: copy the addresses, save them as a file, remove someone who asked to stop
  function subs(list) {
    api('/rest/v1/subscribers?select=*&order=created_at.desc').then(function (rs) {
      list.innerHTML = '';
      if (!rs.length) { list.appendChild(el('p', 'pt-note', 'עדיין אין כאן אף אחד.')); return; }
      var head = el('div', 'ga-item card');
      head.appendChild(el('p', 'ga-top', rs.length === 1 ? 'אדם אחד ביקש עדכונים' : rs.length + ' אנשים ביקשו עדכונים'));
      var hm = el('p', 'pt-msg'), acts = el('div', 'ga-acts btns');
      acts.appendChild(button('להעתיק את כל הכתובות', 'go', function () {
        var t = rs.map(function (r) { return r.email; }).join(', ');
        function ok() { hm.className = 'pt-msg ok'; hm.textContent = 'הכתובות הועתקו. כדאי להדביק אותן בשדה "עותק מוסתר" (BCC), כדי שאיש לא יראה את הכתובות של האחרים.'; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { hm.textContent = t; }); else hm.textContent = t;
      }));
      acts.appendChild(button('לשמור כקובץ', '', function () {
        var csv = '\ufeffemail,first_name,joined\n' + rs.map(function (r) {
          return [r.email, r.first_name || '', r.created_at.slice(0, 10)].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'stay-in-touch.csv';
        document.body.appendChild(a); a.click(); a.remove();
      }));
      head.appendChild(acts); head.appendChild(hm); list.appendChild(head);
      rs.forEach(function (r) {
        var row = el('div', 'ga-item ga-sub card');
        row.appendChild(el('p', 'ga-text', r.email));
        row.appendChild(el('p', 'pt-note', [r.first_name, 'הצטרפו ב־' + new Date(r.created_at).toLocaleDateString('he-IL')].filter(Boolean).join(' · ')));
        var ra = el('div', 'ga-acts btns'), m = el('p', 'pt-msg');
        ra.appendChild(button('להסיר מהרשימה', 'ga-del', function () {
          if (ra.getAttribute('data-sure') !== '1') { ra.setAttribute('data-sure', '1'); m.className = 'pt-msg warn'; m.textContent = 'להסיר את הכתובת? לחיצה נוספת מסירה.'; return; }
          api('/rest/v1/subscribers?id=eq.' + r.id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(load, function () { m.className = 'pt-msg warn'; m.textContent = 'ההסרה לא הצליחה. כדאי לנסות שוב.'; });
        }));
        row.appendChild(ra); row.appendChild(m); list.appendChild(row);
      });
    }, function (e) {
      list.innerHTML = '';
      list.appendChild(el('p', 'pt-msg warn', String(e.message) === '401' ? 'הכניסה פגה. צריך להיכנס שוב.' : 'אין הרשאה לראות את הרשימה, או שהטבלה עדיין לא הוגדרה ב־Supabase.'));
      if (String(e.message) === '401') { S = null; setTimeout(login, 1200); }
    });
  }

  function check(parent, label, on, off) {
    var l = el('label', 'pt-check'), i = el('input'); i.type = 'checkbox'; i.checked = on; i.disabled = off;
    l.appendChild(i); l.appendChild(el('span', '', label)); parent.appendChild(l); return i;
  }
  function setStatus(g, s) { return api('/rest/v1/gifts?id=eq.' + g.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: s } }); }

  addEventListener('hashchange', function () { if (/access_token=/.test(location.hash)) location.reload(); });
  S ? load() : login();
})();
