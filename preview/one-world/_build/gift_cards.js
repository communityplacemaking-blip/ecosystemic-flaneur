/* Share cards for the gifts gallery (09.12): one Instagram-sized image (1080×1350) per published gift whose sender
   also agreed to the Wanderer's social networks ("social": true in _source/gifts/gifts.json).
   The card carries the gift and the gallery's address, so it leads back to the site. Nothing is posted anywhere:
   the images are written to img/gifts/share/<id>.png, for a person to upload by hand.

   Run from the repository root (Playwright's Chromium):
       node preview/one-world/_build/gift_cards.js [gifts.json] [out-dir]
*/
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const SRC = process.argv[2] || path.join(ROOT, '_source', 'gifts', 'gifts.json');
const OUT = process.argv[3] || path.join(ROOT, 'img', 'gifts', 'share');
const KINDS = { discovery: 'גילוי אישי', invitation: 'הזמנה לגלות' };
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dataUrl = f => 'data:image/' + (f.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');

function card(g) {
  const fig = path.join(ROOT, 'img', 'flaneur-figure.png');
  const photo = g.image ? path.join(ROOT, 'img', 'gifts', g.image) : null;
  const meta = [g.name, g.place].filter(Boolean).map(esc).join(' · ');
  const long = (g.text || '').length > (photo ? 220 : 420);
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;font-family:Heebo,sans-serif;color:#F7F2E8;background:#0A1E33;overflow:hidden;position:relative}
.sky{position:absolute;inset:0;background:radial-gradient(60% 40% at 80% 6%,rgba(212,167,44,.20),transparent 70%),radial-gradient(70% 50% at 10% 100%,rgba(109,184,175,.10),transparent 70%)}
.st{position:absolute;border-radius:50%;background:#F7F2E8}
.in{position:absolute;inset:72px 76px 70px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:400;color:#E6C056;letter-spacing:.02em}
.top i{width:14px;height:14px;border-radius:50%;background:#D4A72C;box-shadow:0 0 18px #D4A72C}
.kind{align-self:flex-start;margin-top:36px;font-size:28px;padding:6px 22px;border-radius:999px;border:2px solid ${'#E6C056'};color:#E6C056}
.kind.invitation{border-color:#6DB8AF;color:#6DB8AF}
.ph{margin-top:30px;height:470px;border-radius:26px;overflow:hidden;border:1px solid rgba(247,242,232,.18)}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
h1.t{font-weight:300;font-size:${(g.text||'').length > 160 ? 44 : 56}px;line-height:1.45}
h1{margin-top:${photo ? 34 : 0}px;font-weight:500;font-size:${photo ? 62 : 78}px;line-height:1.18}
p{margin-top:26px;font-weight:300;font-size:${long ? 32 : 38}px;line-height:1.6;color:rgba(247,242,232,.88);display:-webkit-box;-webkit-line-clamp:${photo ? 4 : 8};-webkit-box-orient:vertical;overflow:hidden}
.meta{margin-top:22px;font-size:28px;color:rgba(247,242,232,.6)}
.foot{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;border-top:1.5px dashed rgba(212,167,44,.55);padding-top:30px}
.foot b{display:block;font-weight:400;font-size:34px}
.foot span{display:block;font-size:27px;color:#E6C056;margin-top:6px;direction:ltr;text-align:right}
.moon{width:150px;height:150px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,#FFF3D2 0%,#E6C056 45%,rgba(212,167,44,.0) 72%)}.moon img{height:118px}
.mid{flex:1;display:flex;flex-direction:column;justify-content:${photo ? 'flex-start' : 'center'}}
</style></head><body><div class="sky"></div>
${Array.from({ length: 70 }, (_, i) => { const r = (i * 7919) % 1000 / 1000, q = (i * 104729) % 1000 / 1000; return `<i class="st" style="left:${(r * 1080).toFixed(0)}px;top:${(q * 1350).toFixed(0)}px;width:${1 + (i % 3)}px;height:${1 + (i % 3)}px;opacity:${(.25 + (i % 5) / 8).toFixed(2)}"></i>`; }).join('')}
<div class="in">
<div class="top"><i></i>גלריית המתנות</div>
<span class="kind ${g.kind}">${KINDS[g.kind]}</span>
<div class="mid">
${photo ? `<div class="ph"><img src="${dataUrl(photo)}" alt=""></div>` : ''}
${g.title ? `<h1>${esc(g.title)}</h1>\n<p>${esc(g.text)}</p>` : `<h1 class="t">${esc(g.text)}</h1>`}
${meta ? `<div class="meta">${meta}</div>` : ''}
</div>
<div class="foot"><div><b>עוד מתנות מהשוטטות</b><span>ecosystemicflaneur.com/gifts/</span></div><div class="moon"><img src="${dataUrl(fig)}" alt=""></div></div>
</div></body></html>`;
}

(async () => {
  const gifts = JSON.parse(fs.readFileSync(SRC, 'utf-8')).filter(g => g.social === true);
  if (!gifts.length) { console.log('no gift is marked "social": true, no cards made'); return; }
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const g of gifts) {
    await p.setContent(card(g), { waitUntil: 'networkidle' }).catch(() => {});
    await p.evaluate(() => document.fonts && document.fonts.ready);
    const f = path.join(OUT, g.id + '.png');
    await p.screenshot({ path: f });
    console.log('wrote', path.relative(ROOT, f));
  }
  await b.close();
})();
