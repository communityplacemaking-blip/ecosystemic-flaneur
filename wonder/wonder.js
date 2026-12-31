/* מרחב הפליאה: אזור משחק וחשיפה לפליאה. הכול נשמר מקומית, שום דבר לא נשלח. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'ef-wonder-1';

  /* ---------- ההזמנות ---------- */
  var INV = [
    { d: 'none', t: 'ללכת בלי לאן', p: 'צאו בלי יעד. בכל צומת, פנו לכיוון שמשהו קטן קורא לכם: אור, צליל, ריח.', kid: 'הפעם הילד בוחר לאן פונים בכל צומת, והמבוגר הולך אחריו.' },
    { d: 'none', t: 'רשות להיקטע', p: 'צאו לסידור רגיל. אם משהו בדרך עוצר אתכם, תנו לו. הסידור יחכה.', tog: 'כל אחד מכם רשאי לעצור את שניכם פעם אחת. בלי להסביר למה.' },
    { d: 'none', t: 'ללכת קצת לאיבוד', p: 'פנו לרחוב שמעולם לא נכנסתם אליו. ועוד אחד. עד שאתם לא בטוחים איפה אתם.', kid: 'גרסה בטוחה: בתוך שכונה מוכרת, הילד מוביל, והמבוגר שותק.' },
    { d: 'feel', t: 'לשבת עד שהמקום זז', p: 'מצאו מקום לשבת. הישארו עשר דקות, גם כשמשעמם. שימו לב מה מתחיל לזוז רק אחרי שהשעמום עובר.' },
    { d: 'feel', t: 'להימשך אחרי צליל', p: 'עצמו עיניים לרגע. בחרו את הצליל הכי רחוק. לכו לקראתו.', kid: 'משחק: מי מוצא קודם צליל שאף אחד עוד לא שם לב אליו.' },
    { d: 'feel', t: 'האור שלי', p: 'חפשו את המקום שבו האור נופל הכי יפה עכשיו. עמדו בתוכו. מה הוא עושה לכם?' },
    { d: 'know', t: 'מה שכבר לא רואים', p: 'בחרו מקום שאתם עוברים בו כל יום. מצאו בו שלושה דברים שמעולם לא ראיתם.', kid: 'בלשי סימנים: מה הדבר הכי ישן שאפשר למצוא ברחוב הזה?' },
    { d: 'know', t: 'אותו מקום, שעה אחרת', p: 'חזרו למקום מוכר בשעה שבה אתם אף פעם לא שם. מי שם? מה השתנה?' },
    { d: 'know', t: 'שאלה בלי גוגל', p: 'הקשיבו לשאלה הראשונה שהמקום מעורר בכם. אל תחפשו. שאלו מישהו, או השאירו אותה פתוחה.' },
    { d: 'do', t: 'מבט שאול', p: 'בקשו ממישהו להראות לכם את הפינה האהובה עליו ברחוב. הסתכלו בה בעיניים שלו.', tog: 'כל אחד מראה לשני פינה אחת. בלי להסביר. רק להצביע.' },
    { d: 'do', t: 'להראות בלי להסביר', p: 'מצאו משהו שמפליא אתכם. הראו אותו למישהו בלי מילים, ותראו מה הוא רואה.' },
    { d: 'do', t: 'לשאול את מי ששם', p: 'שאלו מוכר, שומר או שכן ותיק: מה כאן השתנה הכי הרבה? הקשיבו עד הסוף.', kid: 'הילד שואל, המבוגר רק מקשיב.' },
    { d: 'do', t: 'מתנה למקום', p: 'השאירו למקום משהו קטן ולא מזיק: עלה מסודר, ציור בגיר, שורה על פתק. ולכו בלי לחכות שמישהו יראה.' }
  ];

  /* ---------- מצב ---------- */
  var state = { door: 'none', who: 'solo', last: -1, from: null };
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { items: [] }; } catch (e) { return { items: [] }; } }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  function add(item) { var db = load(); item.at = Date.now(); db.items.unshift(item); save(db); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  /* ---------- ניווט ---------- */
  var cur = 'home', after = 'home';
  function go(id) {
    stopAll();
    $$('.screen').forEach(function (s) { s.classList.toggle('on', s.id === 's-' + id); });
    cur = id; window.scrollTo(0, 0);
    if (id === 'mine') renderMine();
    if (id === 'jar') renderJar();
    if (id === 'compass') startCompass();
  }
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-go')); }); });

  /* ---------- דלתות ומי ---------- */
  function press(group, attr, val) {
    $$(group + ' .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute(attr) === val ? 'true' : 'false'); });
  }
  $$('#doors .chip').forEach(function (c) { c.addEventListener('click', function () {
    state.door = c.getAttribute('data-door'); press('#doors', 'data-door', state.door);
    $$('.tool').forEach(function (t) { var ds = t.getAttribute('data-doors'); t.classList.toggle('dim', state.door !== 'none' && ds.indexOf(state.door) < 0); });
  }); });
  $$('#who .chip').forEach(function (c) { c.addEventListener('click', function () { state.who = c.getAttribute('data-who'); press('#who', 'data-who', state.who); }); });

  /* ---------- הכדור וההזמנה ---------- */
  var DOORNAME = { none: 'בלי דלת', know: 'ידע', feel: 'הרגשה', do: 'עשייה' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function draw() {
    var pool = INV.map(function (x, i) { return i; }).filter(function (i) { return state.door === 'none' || INV[i].d === state.door; });
    if (state.door === 'none') pool = pool.filter(function (i) { return INV[i].d === 'none' || Math.random() < .45; });
    if (pool.length > 1) pool = pool.filter(function (i) { return i !== state.last; });
    var i = pool[Math.floor(Math.random() * pool.length)]; state.last = i;
    var x = INV[i], extra = '';
    if (state.who === 'kid' && x.kid) extra = x.kid; else if (state.who === 'together' && x.tog) extra = x.tog;
    else if (state.who === 'kid') extra = 'עם ילדים: תנו לילד להוביל, ולמבוגר להיות זה שמופתע.';
    else if (state.who === 'together') extra = 'יחד: לכו בלי מסלול מוסכם. כל פעם מישהו אחר נמשך, והשני מצטרף.';
    showCard('הזמנה · ' + DOORNAME[x.d], x.t, x.p, extra, null);
    state.current = x.t;
  }
  function showCard(k, title, body, extra, from) {
    $('#card').innerHTML = (from ? '<p class="from">' + esc(from) + '</p>' : '') + '<p class="k">' + esc(k) + '</p><h2>' + esc(title) + '</h2><p>' + esc(body) + '</p>' +
      (extra ? '<p style="margin-top:10px;font-size:.98rem">' + esc(extra) + '</p>' : '') +
      '<p class="perm">אם משהו אחר תופס אתכם, לכו אחריו. ההזמנה תחכה.</p>';
    var c = $('#card'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    go('card'); vib(30);
  }
  $('#orb').addEventListener('click', function () { var o = $('#orb'); o.classList.remove('shake'); void o.offsetWidth; o.classList.add('shake'); setTimeout(draw, reduce ? 0 : 450); });
  $('#another').addEventListener('click', draw);

  /* ניעור הטלפון */
  var lastShake = 0, motionOn = false;
  function onMotion(e) {
    var a = e.accelerationIncludingGravity; if (!a || cur !== 'home') return;
    var m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
    if (m > 32 && Date.now() - lastShake > 1500) { lastShake = Date.now(); $('#orb').click(); }
  }
  function enableMotion() {
    if (motionOn) return; motionOn = true;
    if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission().then(function (r) { if (r === 'granted') addEventListener('devicemotion', onMotion); }).catch(function () {});
    } else if (window.DeviceMotionEvent) addEventListener('devicemotion', onMotion);
  }
  document.addEventListener('touchend', enableMotion, { once: true });

  /* ---------- הכיס ---------- */
  var pkTimer = null, pkStart = 0;
  function pocket(from) {
    after = 'ret'; pkStart = Date.now(); $('#pocket').classList.add('on'); $('#pk-t').textContent = '';
    try { navigator.wakeLock && navigator.wakeLock.release && 0; } catch (e) {}
    clearInterval(pkTimer);
    pkTimer = setInterval(function () { var m = Math.floor((Date.now() - pkStart) / 60000); $('#pk-t').textContent = m ? 'עברו ' + m + ' דקות. אין לאן למהר.' : ''; }, 15000);
  }
  $$('[data-pocket]').forEach(function (b) { b.addEventListener('click', function () { pocket(); }); });
  $('#pk-back').addEventListener('click', function () { clearInterval(pkTimer); $('#pocket').classList.remove('on'); go('ret'); });

  /* ---------- החזרה וארבעת הגורלות ---------- */
  var dir = null;
  $$('.dir').forEach(function (d) { d.addEventListener('click', function () {
    dir = d.getAttribute('aria-pressed') === 'true' ? null : d.getAttribute('data-dir');
    $$('.dir').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-dir') === dir ? 'true' : 'false'); });
  }); });
  var DIRNAME = { world: 'העולם נפתח', me: 'אני נפתח', us: 'נפתח בינינו' };
  function retText() { return $('#ret-t').value.trim(); }
  $$('.fate').forEach(function (f) { f.addEventListener('click', function (ev) {
    var k = f.getAttribute('data-fate'); if (!k) return;
    var text = retText();
    if (k === 'keep') { add({ k: 'moment', inv: state.current || '', dir: dir, text: text }); toast('נשמר בצנצנת שלך'); reset(); go('mine'); }
    if (k === 'tell') {
      var msg = (text || 'יצאתי לשוטט וראיתי משהו.') + '\n\nממרחב הפליאה של המשוטט: ' + location.origin + location.pathname;
      if (navigator.share) navigator.share({ text: msg }).catch(function () {}); else copy(msg);
    }
    if (k === 'pass') { $('#pass-t').value = ''; go('pass'); }
  }); });
  function reset() { dir = null; $('#ret-t').value = ''; $$('.dir').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); }
  function copy(s) { (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { toast('הועתק. אפשר להדביק איפה שתרצו'); }, function () { toast('לא הצלחתי להעתיק כאן. נסו מהאתר עצמו.'); }); }

  /* ---------- הפליאה העוברת: ההזמנה נוסעת בתוך הקישור ---------- */
  function enc(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dec(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  $('#pass-go').addEventListener('click', function () {
    var t = $('#pass-t').value.trim().slice(0, 280); if (!t) { toast('כתבו קודם הזמנה קצרה'); return; }
    var url = location.origin + location.pathname + '#h=' + enc(t);
    add({ k: 'passed', text: t });
    var msg = 'השארתי לך הזמנה לפליאה:\n' + url;
    if (navigator.share) navigator.share({ text: msg }).catch(function () {}); else copy(url);
    toast('ההזמנה יצאה לדרך'); reset();
  });
  function arrived() {
    var m = location.hash.match(/#h=([\w-]+)/); if (!m) return false;
    try { var t = dec(m[1]).slice(0, 280); state.current = 'הזמנה שעברה אליך'; showCard('הפליאה העוברת', 'משוטט או משוטטת השאירו לך הזמנה', t, '', 'מישהו היה כאן לפניך.'); return true; } catch (e) { return false; }
  }

  /* ---------- המצפן המבולבל ---------- */
  var cmp = { on: false, target: Math.random() * 360, heading: null, raf: 0, shown: 0 };
  function onOrient(e) {
    var h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (h != null) cmp.heading = h;
  }
  function wakeCompass() {
    if (cmp.on) return; cmp.on = true;
    var ok = function () { addEventListener('deviceorientationabsolute', onOrient); addEventListener('deviceorientation', onOrient); };
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') ok(); }).catch(function () {}); else ok();
    $('#cmp-st').textContent = 'החץ מכוון לכיוון אמיתי בעולם. הוא לא יודע מה יש שם. גם אתם לא.';
    vib([20, 60, 20]);
  }
  function startCompass() {
    var c = $('#cmp'), x = c.getContext('2d'), W = c.width, t0 = performance.now();
    c.onclick = wakeCompass;
    (function frame(now) {
      if (cur !== 'compass') return;
      var t = (now - t0) / 1000;
      var want = cmp.heading == null ? cmp.target + Math.sin(t * .4) * 18 : cmp.target - cmp.heading;
      var dlt = ((want - cmp.shown + 540) % 360) - 180; cmp.shown += dlt * .08;
      x.clearRect(0, 0, W, W); var r = W / 2;
      x.save(); x.translate(r, r);
      for (var i = 0; i < 3; i++) { x.beginPath(); x.arc(0, 0, r * (.9 - i * .22) + Math.sin(t + i) * 4, 0, 7); x.strokeStyle = 'rgba(247,242,232,' + (.14 - i * .03) + ')'; x.lineWidth = 2; x.stroke(); }
      for (i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2 + t * .05; x.fillStyle = 'rgba(246,226,174,.35)'; x.beginPath(); x.arc(Math.cos(a) * r * .9, Math.sin(a) * r * .9, i % 6 ? 2 : 5, 0, 7); x.fill(); }
      x.rotate(cmp.shown * Math.PI / 180);
      var g = x.createLinearGradient(0, -r * .75, 0, r * .4); g.addColorStop(0, '#F6E2AE'); g.addColorStop(.5, '#D4A72C'); g.addColorStop(1, 'rgba(63,184,175,.2)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, -r * .75); x.lineTo(r * .11, r * .05); x.lineTo(0, -r * .03); x.lineTo(-r * .11, r * .05); x.closePath(); x.fill();
      x.fillStyle = 'rgba(63,184,175,.5)'; x.beginPath(); x.moveTo(0, r * .4); x.lineTo(r * .06, r * .05); x.lineTo(-r * .06, r * .05); x.closePath(); x.fill();
      x.restore(); x.beginPath(); x.arc(r, r, 10, 0, 7); x.fillStyle = '#F7F2E8'; x.fill();
      cmp.raf = requestAnimationFrame(frame);
    })(t0);
  }
  $('#spin').addEventListener('click', function () { wakeCompass(); cmp.target = (cmp.target + 90 + Math.random() * 180) % 360; vib(15); });
  $('#pulled').addEventListener('click', function () { state.current = 'המצפן המבולבל'; toast('עזבו את החץ. לכו אחרי מה שמשך.'); setTimeout(pocket, 900); });

  /* ---------- אוזן שנייה ---------- */
  var ear = { stream: null, ctx: null, raf: 0, timer: 0 };
  function stopEar() {
    cancelAnimationFrame(ear.raf); clearInterval(ear.timer);
    if (ear.stream) ear.stream.getTracks().forEach(function (t) { t.stop(); }); ear.stream = null;
    if (ear.ctx) { try { ear.ctx.close(); } catch (e) {} ear.ctx = null; }
  }
  $('#ear-go').addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { earNoMic(); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      ear.stream = s; var AC = window.AudioContext || window.webkitAudioContext; ear.ctx = new AC();
      var an = ear.ctx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .85; ear.ctx.createMediaStreamSource(s).connect(an);
      var buf = new Uint8Array(an.frequencyBinCount), c = $('#ear'), x = c.getContext('2d'), W = c.width, left = 30, hist = [];
      $('#ear-row').hidden = true; $('#ear-st').textContent = 'הקשיבו. נסו למצוא צליל שלא שמתם לב אליו קודם.';
      $('#ear-n').textContent = left;
      ear.timer = setInterval(function () { left--; $('#ear-n').textContent = left > 0 ? left : ''; if (left <= 0) earDone(); }, 1000);
      (function frame() {
        an.getByteFrequencyData(buf);
        var bands = 7, per = Math.floor(buf.length * .6 / bands), lv = [];
        for (var b = 0; b < bands; b++) { var sum = 0; for (var i = b * per; i < (b + 1) * per; i++) sum += buf[i]; lv.push(sum / per / 255); }
        hist.unshift(lv); if (hist.length > 40) hist.pop();
        x.fillStyle = 'rgba(10,21,40,.25)'; x.fillRect(0, 0, W, W);
        for (b = 0; b < bands; b++) {
          var R = W * (.08 + b * .055) + lv[b] * W * .06, hue = b < 3 ? '224,122,95' : b < 5 ? '212,167,44' : '63,184,175';
          x.beginPath(); for (var k = 0; k <= 64; k++) { var a = k / 64 * Math.PI * 2, wob = Math.sin(a * (3 + b) + performance.now() / 600) * lv[b] * W * .025; var rr = R + wob; k ? x.lineTo(W / 2 + Math.cos(a) * rr, W / 2 + Math.sin(a) * rr) : x.moveTo(W / 2 + Math.cos(a) * rr, W / 2 + Math.sin(a) * rr); }
          x.closePath(); x.strokeStyle = 'rgba(' + hue + ',' + (.25 + lv[b] * .9) + ')'; x.lineWidth = 2 + lv[b] * 8; x.stroke();
        }
        ear.raf = requestAnimationFrame(frame);
      })();
    }).catch(earNoMic);
  });
  function earNoMic() { $('#ear-st').textContent = 'אין גישה למיקרופון, וזה בסדר. עצמו עיניים לשלושים שניות וספרו כמה שכבות של צליל אתם שומעים.'; $('#ear-go').textContent = 'לנסות שוב'; }
  function earDone() {
    stopEar(); vib([40, 80, 40]); $('#ear-n').textContent = '';
    $('#ear-st').textContent = 'עכשיו בלי הטלפון. עצמו עיניים ושמעו שוב. מה מהטבעות אתם שומעים בעצמכם? ואיזה צליל לא הופיע בכלל?';
    var r = $('#ear-row'); r.hidden = false; r.innerHTML = '<button class="btn" data-pocket2 type="button">הטלפון לכיס</button>';
    r.querySelector('[data-pocket2]').onclick = function () { state.current = 'אוזן שנייה'; pocket(); r.innerHTML = '<button class="btn" id="ear-go2" type="button">להקשיב שוב</button>'; r.querySelector('#ear-go2').onclick = function () { r.innerHTML = ''; r.appendChild(earBtn); earBtn.click(); }; };
  }
  var earBtn = $('#ear-go');

  /* ---------- חלון בזמן ---------- */
  var vid = $('#vid'), old = $('#old'), camStream = null;
  function stopCam() { if (camStream) camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; vid.srcObject = null; $('#snap').hidden = true; }
  $('#pick').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    old.src = URL.createObjectURL(f); old.style.opacity = $('#fade').value / 100; $('#win-ph').hidden = true;
    if (!camStream) toast('עכשיו פתחו מצלמה, וחפשו את הקו שעדיין שם');
  });
  $('#fade').addEventListener('input', function () { old.style.opacity = this.value / 100; });
  $('#cam').addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('המצלמה לא זמינה כאן'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (s) {
      camStream = s; vid.srcObject = s; vid.play(); $('#win-ph').hidden = true; $('#snap').hidden = false;
    }).catch(function () { toast('אין גישה למצלמה. אפשר גם בעיניים: החזיקו את התמונה מול המקום.'); });
  });
  $('#snap').addEventListener('click', function () {
    var c = document.createElement('canvas'), w = vid.videoWidth || 900, h = vid.videoHeight || 1200; c.width = w; c.height = h;
    var x = c.getContext('2d'); x.drawImage(vid, 0, 0, w, h);
    if (old.src) { x.globalAlpha = old.style.opacity || .5; var s = Math.max(w / old.naturalWidth, h / old.naturalHeight); x.drawImage(old, (w - old.naturalWidth * s) / 2, (h - old.naturalHeight * s) / 2, old.naturalWidth * s, old.naturalHeight * s); }
    var a = document.createElement('a'); a.download = 'אז-ועכשיו.jpg'; a.href = c.toDataURL('image/jpeg', .9); a.click();
    add({ k: 'window', text: 'עמדתי בין אז לעכשיו' }); state.current = 'חלון בזמן';
    toast('נשמר אצלך. עכשיו שאלו מישהו: מה עוד היה כאן?');
  });

  /* ---------- צנצנת השאלות ---------- */
  var WEEK = 7 * 864e5;
  function renderJar() {
    var qs = load().items.filter(function (i) { return i.k === 'q'; });
    var g = $('#jar-fill'); g.innerHTML = '';
    qs.slice(0, 18).forEach(function (q, i) { var cx = 50 + (i * 37) % 50, cy = 168 - Math.floor(i / 3) * 12; g.insertAdjacentHTML('beforeend', '<rect x="' + cx + '" y="' + cy + '" width="22" height="9" rx="2" fill="#F6E2AE" opacity=".85" transform="rotate(' + ((i * 47) % 40 - 20) + ' ' + (cx + 11) + ' ' + (cy + 4) + ')"/>'); });
    $('#jar-st').textContent = qs.length ? 'בצנצנת ' + (qs.length === 1 ? 'שאלה אחת פתוחה' : qs.length + ' שאלות פתוחות') : '';
    var ripe = qs.filter(function (q) { return Date.now() - q.at > WEEK && !q.seen; })[0];
    $('#jar-back').innerHTML = ripe ? '<div class="back-q"><b>שאלה חזרה אליך מלפני ' + Math.round((Date.now() - ripe.at) / 864e5) + ' ימים</b><p style="margin-top:6px">' + esc(ripe.text) + '</p><div class="row"><button class="btn sm" data-r="open" type="button">עדיין פתוחה</button><button class="btn ghost sm" data-r="moved" type="button">היא השתנתה</button></div></div>' : '';
    $$('#jar-back [data-r]').forEach(function (b) { b.onclick = function () { var db = load(); db.items.forEach(function (i) { if (i.at === ripe.at) { i.seen = true; i.after = b.getAttribute('data-r'); } }); save(db); toast(b.getAttribute('data-r') === 'open' ? 'שאלה טובה נשארת פתוחה' : 'שאלה שמשתנה היא שאלה חיה'); renderJar(); }; });
  }
  $('#seal').addEventListener('click', function () {
    var t = $('#q').value.trim(); if (!t) { toast('השאלה עוד לא כתובה'); return; }
    var s = $('#slip'); s.textContent = t; s.classList.remove('drop'); void s.offsetWidth; s.classList.add('drop'); vib(25);
    add({ k: 'q', text: t }); $('#q').value = '';
    setTimeout(function () { renderJar(); toast('נסגר. אל תחפשו. היא תחזור בעוד שבוע.'); }, 1300);
  });

  /* ---------- הצנצנת שלי ---------- */
  var KIND = { moment: 'רגע של פליאה', q: 'שאלה פתוחה', passed: 'הזמנה שהעברתי', window: 'חלון בזמן' };
  function renderMine() {
    var items = load().items, ul = $('#mine');
    ul.innerHTML = items.length ? items.map(function (i) {
      var d = new Date(i.at);
      return '<li><small>' + KIND[i.k] + (i.dir ? ' · ' + DIRNAME[i.dir] : '') + (i.inv ? ' · ' + esc(i.inv) : '') + ' · ' + d.toLocaleDateString('he-IL') + '</small>' + (esc(i.text) || '<span style="color:var(--soft)">בלי מילים</span>') + '</li>';
    }).join('') : '<p class="empty">עוד ריקה. היא תתמלא מעצמה.</p>';
  }
  var wipeArm = 0;
  $('#wipe').addEventListener('click', function () {
    var b = $('#wipe');
    if (Date.now() - wipeArm > 4000) { wipeArm = Date.now(); b.textContent = 'בטוח? לגעת שוב כדי לרוקן'; setTimeout(function () { b.textContent = 'לרוקן את הצנצנת'; }, 4000); return; }
    save({ items: [] }); renderMine(); b.textContent = 'לרוקן את הצנצנת'; wipeArm = 0; toast('הצנצנת ריקה');
  });

  function stopAll() { stopEar(); stopCam(); cmp.on && 0; }

  /* ---------- השמיים: כוכבים שזזים עם הטלפון ונענים למגע ---------- */
  var sky = $('#sky'), sx = sky.getContext('2d'), stars = [], ripples = [], tilt = { x: 0, y: 0 };
  function size() { var d = Math.min(devicePixelRatio || 1, 2); sky.width = innerWidth * d; sky.height = innerHeight * d; sx.setTransform(d, 0, 0, d, 0, 0); }
  size(); addEventListener('resize', size);
  for (var i = 0; i < 110; i++) stars.push({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 6 });
  addEventListener('deviceorientation', function (e) { if (e.gamma != null) { tilt.x = Math.max(-30, Math.min(30, e.gamma)) / 30; tilt.y = Math.max(-30, Math.min(30, (e.beta || 45) - 45)) / 30; } });
  addEventListener('pointerdown', function (e) { ripples.push({ x: e.clientX, y: e.clientY, r: 0 }); });
  (function skyFrame(now) {
    var w = innerWidth, h = innerHeight; sx.clearRect(0, 0, w, h);
    stars.forEach(function (s) {
      var px = s.x * w + tilt.x * s.z * 24, py = s.y * h + tilt.y * s.z * 24, tw = .35 + .65 * Math.abs(Math.sin(now / 1800 + s.p));
      ripples.forEach(function (r) { var dx = px - r.x, dy = py - r.y, dd = Math.sqrt(dx * dx + dy * dy); if (Math.abs(dd - r.r) < 30) tw = 1; });
      sx.fillStyle = 'rgba(246,226,174,' + (tw * (.25 + s.z * .55)) + ')'; sx.beginPath(); sx.arc(px, py, .6 + s.z * 1.4, 0, 7); sx.fill();
    });
    ripples = ripples.filter(function (r) { r.r += 4; sx.strokeStyle = 'rgba(63,184,175,' + Math.max(0, .35 - r.r / 900) + ')'; sx.beginPath(); sx.arc(r.x, r.y, r.r, 0, 7); sx.stroke(); return r.r < 320; });
    if (!reduce) requestAnimationFrame(skyFrame);
  })(0);

  addEventListener('hashchange', arrived);
  if (!arrived()) go('home');
})();
