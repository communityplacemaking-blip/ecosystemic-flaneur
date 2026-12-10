/* Gifts straight to the site (09.12): the gift form sends to the project's Supabase, and the gallery reads approved gifts.
   Nothing is public until the team approves it on /gifts/admin/. A photo is resized in the browser to at most 1600px and
   re-encoded as JPEG, which also drops its hidden metadata (camera, time, GPS location), before it is uploaded.
   With no Supabase address in window.EF_PARTICIPATE, this file does nothing and the forms keep sending by mail. */
(function () {
  var C = window.EF_PARTICIPATE || {};
  if (!C.sb_url || !C.sb_key) return;
  var URL0 = C.sb_url.replace(/\/+$/, '');
  function hdr(extra) {
    var h = { apikey: C.sb_key };
    if (/^eyJ/.test(C.sb_key)) h.Authorization = 'Bearer ' + C.sb_key;   // a legacy anon key is also a JWT
    for (var k in extra) h[k] = extra[k];
    return h;
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }

  /* a photo: at most 1600px, JPEG, no metadata */
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? ok(b) : no(new Error('image')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(u); no(new Error('image')); };
      img.src = u;
    });
  }

  function send(row, file) {
    var up = file ? shrink(file).then(function (blob) {
      var path = uuid() + '.jpg';
      return fetch(URL0 + '/storage/v1/object/gift-uploads/' + path, { method: 'POST', headers: hdr({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }), body: blob })
        .then(function (r) { if (!r.ok) throw new Error('upload ' + r.status); return path; });
    }) : Promise.resolve(null);
    return up.then(function (path) {
      if (path) row.upload_path = path;
      return fetch(URL0 + '/rest/v1/gifts', { method: 'POST', headers: hdr({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(row) });
    }).then(function (r) { if (!r.ok) throw new Error('send ' + r.status); });
  }

  /* the gallery: approved gifts, newest first, the same card for every gift */
  var KIND = { discovery: 'גילוי אישי', invitation: 'הזמנה לגלות' };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function card(g) {
    var a = el('article', 'gf-card in'); a.setAttribute('data-kind', g.kind);
    if (g.image_path) {
      var f = el('figure'), i = el('img'); i.loading = 'lazy'; i.alt = g.title || g.text.slice(0, 80);
      i.src = URL0 + '/storage/v1/object/public/gift-images/' + encodeURIComponent(g.image_path); f.appendChild(i); a.appendChild(f);
    }
    var d = el('div', 'gf-in');
    d.appendChild(el('span', 'gf-kind gf-' + g.kind, KIND[g.kind] || ''));
    if (g.title) d.appendChild(el('h3', '', g.title));
    d.appendChild(el('p', '', g.text));
    var meta = [g.name, g.place].filter(Boolean).join(' · ');
    if (meta) d.appendChild(el('p', 'gf-meta', meta));
    a.appendChild(d);
    return a;
  }
  function gallery() {
    var sec = document.querySelector('#gallery .wrap');
    if (!sec) return;
    fetch(URL0 + '/rest/v1/gallery?select=*&order=approved_at.desc', { headers: hdr({}) })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (gs) {
        if (!gs || !gs.length) return;
        var grid = sec.querySelector('.gf-grid');
        if (!grid) {
          var empty = sec.querySelector('.gf-empty'), btn = empty ? empty.querySelector('.btns') : null;
          grid = el('div', 'gf-grid');
          if (empty) { empty.parentNode.insertBefore(grid, empty); if (btn) { btn.className = 'gf-more btns'; grid.parentNode.insertBefore(btn, grid.nextSibling); } empty.remove(); }
          else sec.insertBefore(grid, sec.firstChild);
        }
        gs.forEach(function (g) { grid.appendChild(card(g)); });
        var kinds = {}; [].slice.call(grid.children).forEach(function (c) { kinds[c.getAttribute('data-kind')] = 1; });
        if (Object.keys(kinds).length > 1 && !sec.querySelector('.gf-filter')) {
          var fl = el('div', 'gf-filter'); fl.setAttribute('role', 'group'); fl.setAttribute('aria-label', 'להציג');
          [['', 'הכול'], ['discovery', KIND.discovery], ['invitation', KIND.invitation]].forEach(function (x, i) {
            var b = el('button', '', x[1]); b.type = 'button'; b.setAttribute('data-f', x[0]); b.setAttribute('aria-pressed', i ? 'false' : 'true');
            b.addEventListener('click', function () {
              [].slice.call(fl.children).forEach(function (y) { y.setAttribute('aria-pressed', y === b ? 'true' : 'false'); });
              [].slice.call(grid.children).forEach(function (c) { c.hidden = !!x[0] && c.getAttribute('data-kind') !== x[0]; });
            });
            fl.appendChild(b);
          });
          sec.insertBefore(fl, grid);
        }
      }).catch(function () {});
  }

  // "להישאר בקשר": the address goes straight to the list. An address already on it counts as joined (409).
  function join(email, first) {
    return fetch(URL0 + '/rest/v1/subscribers', { method: 'POST', headers: hdr({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify({ email: email, first_name: first || null }) })
      .then(function (r) { if (!r.ok && r.status !== 409) throw new Error('join ' + r.status); });
  }

  window.EF_GIFTS = { send: send, gallery: gallery, join: join };
  document.documentElement.classList.add('gifts-live');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gallery); else gallery();
})();
