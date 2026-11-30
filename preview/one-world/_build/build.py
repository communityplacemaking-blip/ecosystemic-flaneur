#!/usr/bin/env python3
"""Builds ONE WORLD: the refined direction. One visual language, two atmospheres (day and night),
Osim Kehila typography (Heebo only), the star map as a discovery of relationships, and a proposal
for the philosophical echoes of the five insights.

It reuses the generator of /preview/worlds/ (which stays untouched) and changes only what differs.
Content is still taken verbatim from the live pages at build time.
Run from the repository root:
    python3 preview/one-world/_build/build.py          the preview, in /preview/one-world/
    python3 preview/one-world/_build/build.py --live   the live site (content sources in /_source/)
"""
import importlib.util, json, os, random, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
spec = importlib.util.spec_from_file_location('worlds_build', os.path.join(ROOT, 'preview', 'worlds', '_build', 'build.py'))
W = importlib.util.module_from_spec(spec)
spec.loader.exec_module(W)
sys.path.insert(0, HERE)
from cssfold import fold  # noqa: E402
from echoes import ECHOES, TIES  # noqa: E402

LIVE_BUILD = '--live' in sys.argv
PREVIEW_ONLY = ()                 # pages built noindex and unlinked until the creator approves them (/try/ approved 1.11)
SRC = os.path.join(ROOT, '_source')          # the content sources of every page (the live pages are generated)
MARK = '<meta name="robots" content="noindex" data-source-copy>\n'
NOINDEX = '<meta name="robots" content="noindex">'
OUT = ROOT if LIVE_BUILD else os.path.join(ROOT, 'preview', 'one-world')
ASSETS = os.path.join(OUT, 'assets')
W.OUT = OUT
_open = open


def src_open(path, *a, **k):
    """Pages are read from _source/, everything else (scripts, data) from where it is served."""
    rel = os.path.relpath(os.path.abspath(path), ROOT)
    if rel.endswith('index.html') and os.path.exists(os.path.join(SRC, rel)):
        path = os.path.join(SRC, rel)
    return _open(path, *a, **k)


W.open = src_open
# the ten-minute wandering is a place on the map, near the mechanism
W.TERR = W.TERR + [('try', 'טעימה ראשונה', 'שוטטות של 10 דקות', 54, 92)]
W.TLINKS = W.TLINKS + [('', 'try'), ('try', 'journey')]
# the echoes and the methodological introduction are places on the map too, near the method and the academy
W.TERR = W.TERR + [('echoes', 'הדים', 'הוגים ומסורות', 84, 10), ('research', 'בית המחקר', 'המשוטט האקוסיסטמי כציר מחקרי', 12, 86)]
W.TLINKS = W.TLINKS + [('method', 'echoes'), ('method', 'research'), ('academy', 'research')]
# the word field is a place on the map too, before setting out (linked from Osim Kehila since 8.11); it sits right after the five stages in the list
_i = [k for k, *_ in W.TERR].index('mechanism') + 1
W.TERR = W.TERR[:_i] + [('field', 'שדה המילים', 'מושגים, מקומות והוגים לשוטט ביניהם', 62, 61)] + W.TERR[_i:]
W.TLINKS = W.TLINKS + [('', 'field'), ('field', 'journey')]
# the footer uses the same names as the doors (architecture review 11.11)
W.TERR = [(k, {'journey': 'לגלות: לצאת לשוטט', 'method': 'הגישה לעומק', 'flaneur': 'הגישה בקצרה', 'research': 'להעמיק: בית המחקר', 'academy': 'לעבוד איתנו'}.get(k, t), *r) for k, t, *r in W.TERR]
# footer: "דף הבית" and "דמות המשוטט", so the two are not confused (creator 12.11); the doors keep their own names
_footer = W.footer
def _footer_home(ctx):
    return (_footer(ctx).replace(f'<a href="{ctx.to("")}">המסע</a>', f'<a href="{ctx.to("")}">דף הבית</a>', 1)
            .replace(f'<a href="{ctx.to("the-wanderer")}">המשוטט</a>', f'<a href="{ctx.to("the-wanderer")}">דמות המשוטט</a>', 1))
W.footer = _footer_home
# the entrance keeps only "לשוטט ביום" / "לשוטט בלילה": no question, no extra lines (creator 12.11, minimalism)
_threshold = W.threshold
def _threshold_min(ctx):
    h = _threshold(ctx)
    h = re.sub(r'<p class="th-q" id="th-q">.*?</p>\n', '', h)
    h = re.sub(r'<span class="th-(?:k|d|go)">.*?</span>', '', h)
    return h.replace('aria-labelledby="th-q"', 'aria-label="לשוטט ביום או בלילה"', 1)
W.threshold = _threshold_min
W.threshold = lambda ctx: ''  # no entrance screen: the home page opens straight on the statement and the legend (creator 12.11)
W.DIRS = {'w': {'name': 'עולם אחד', 'en': 'One World', 'sky': 'night'}}
W.PAGES = W.PAGES + ['try', 'echoes', 'research', 'en/research', 'research/sources', 'en/research/sources'] + ([] if LIVE_BUILD else ['system'])
OSIM_FONTS = 'https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;700&display=swap'
OLD_FONTS = 'https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@300;400;500;700&family=Heebo:wght@300;400;500;600;700;800&display=swap'


class Ctx(W.Ctx):
    """One world has no direction folder, so everything sits one level higher."""
    def __init__(self, d, page):
        super().__init__(d, page)
        self.depth = (0 if page == '' else 1) if LIVE_BUILD else (2 if page == '' else 3)
        self.root = '../' * self.depth
        self.assets = ('' if page == '' else '../') + 'assets/'
        self.img = self.root + 'img/'


W.Ctx = Ctx


class NCtx(Ctx):
    """A page one folder deeper, under /library/ (the tool catalogs, 16.11): every link climbs one more level."""
    def __init__(self, d, page):
        super().__init__(d, page)
        n = page.count('/') + 1
        self.depth = n if LIVE_BUILD else 2 + n
        self.root = '../' * self.depth
        self.assets = '../' * n + 'assets/'
        self.img = self.root + 'img/'

    def to(self, key, frag=''):
        if key == self.page:
            return frag or './'
        return '../' * (self.page.count('/') + 1) + (key + '/' if key else '') + frag


def make_ctx(key):
    return (NCtx if '/' in key else Ctx)('w', key)

_spine = W.spine


def spine(items):
    """Section labels in the side spine end on a whole word, never mid-word."""
    out = []
    for i, l in items:
        if len(l) >= 24 and ' ' in l:
            l = l[:l.rfind(' ')].rstrip(' ,:') + '…'
        out.append((i, l))
    return _spine(out)


W.spine = spine


# ---------------------------------------------------------------- the star map: discovering relationships
# The only documented relations between lights are the ones the live page itself states:
# Baudelaire translated Poe and recalls "The Man of the Crowd"; Benjamin returned to Baudelaire's flâneur;
# Benjamin reviewed Hessel's Spazieren in Berlin ("Die Wiederkehr des Flaneurs", Die literarische Welt, 4.10.1929).
DOCUMENTED = [
    ('אדגר אלן פו', 'שארל בודלר', 'בודלר גם תרגם לצרפתית את סיפוריו של פו, ובאותה מסה הוא נזכר ב"איש ההמון".'),
    ('שארל בודלר', 'ולטר בנימין', 'ולטר בנימין חזר אל הפלנר של בודלר במסותיו ובעבודת הפסאז\'ים.'),
    ('פרנץ הסל', 'ולטר בנימין', 'ב־1929 כתב בנימין ביקורת על "לשוטט בברלין" של הסל, בשם "שובו של הפלנר". השניים גם תרגמו יחד את פרוסט.'),
]


def lights(ctx, sec):
    stns = sec.select('li.stn')
    n = len(stns)
    P9 = [(84, 20), (64, 13), (44, 22), (24, 16), (12, 38), (27, 58), (47, 68), (68, 58), (84, 80), (60, 88)]
    pos = P9[:n]
    names = [W.txt(li.select_one('h3')) for li in stns]
    hist = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pos)
    btns, cards, ties = '', '', ''
    for i, (li, (x, y)) in enumerate(zip(stns, pos)):
        era = W.txt(li.select_one('.era') or li.select_one('p'))
        btns += (f'<button type="button" data-k="{i}" style="--x:{x:.1f}%;--y:{y:.1f}%" aria-pressed="{"true" if i == 0 else "false"}" aria-controls="light-{i}"'
                 f'{" class=\"seen\"" if i == 0 else ""}><i aria-hidden="true"></i><span>{names[i]}</span></button>')
        t = W.translate(li.select_one('article'), ctx, 'the-wanderer/')
        cards += f'<article class="light light-card{" on" if i == 0 else ""}" id="light-{i}">{W.inner(t)}</article>'
    notes = ''
    for a, b, note in DOCUMENTED:
        if a in names and b in names:
            ia, ib = names.index(a), names.index(b)
            (x1, y1), (x2, y2) = pos[ia], pos[ib]
            ties += f'<line class="tie" data-a="{ia}" data-b="{ib}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'
            notes += f'<li class="tie-note" data-a="{ia}" data-b="{ib}" hidden><b>{a} · {b}</b>{note}</li>'
    lead = W.txt(sec.select_one('.w-lead2'))
    honest = W.inner(W.translate(sec.select_one('.honest'), ctx, 'the-wanderer/'))
    js = '''<script>(function(){
var g=document.querySelector('.sky-map');if(!g)return;
var bs=[].slice.call(g.querySelectorAll('button')),mine=g.querySelector('.mine'),hist=g.querySelector('.hist'),ties=[].slice.call(g.querySelectorAll('.tie')),
notes=[].slice.call(document.querySelectorAll('.tie-note')),cnt=document.querySelector('.lt-count b'),done=document.querySelector('.lt-done'),order=[0],seen={0:1};
function pt(b){return b.style.getPropertyValue('--x').replace('%','')+' '+b.style.getPropertyValue('--y').replace('%','')}
function draw(){mine.setAttribute('d','M'+order.map(function(k){return pt(bs[k])}).join(' L'));
ties.forEach(function(t){var on=seen[t.dataset.a]&&seen[t.dataset.b];if(on&&!t.classList.contains('on')){t.classList.add('on');bs[t.dataset.a].classList.add('tied');bs[t.dataset.b].classList.add('tied')}});
notes.forEach(function(n){var on=seen[n.dataset.a]&&seen[n.dataset.b];if(on&&n.hidden){n.hidden=false;n.classList.add('fresh');setTimeout(function(){n.classList.remove('fresh')},2400)}});
var c=Object.keys(seen).length;if(cnt)cnt.textContent=c;if(c===bs.length){hist.classList.add('on');if(done)done.hidden=false}}
bs.forEach(function(b){b.addEventListener('click',function(){var k=+b.dataset.k;
bs.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});b.classList.add('seen');
if(order[order.length-1]!==k)order.push(k);seen[k]=1;
document.querySelectorAll('.light').forEach(function(l){l.classList.toggle('on',l.id==='light-'+k)});draw()})});
draw()})()</script>'''
    return W.section('constellation', f'''<div class="sec-h rv"><p class="kick">{W.txt(sec.select_one(".w-num"))}</p><h2 id="constellation-h">{W.txt(sec.select_one("h2"))}</h2><p class="lead">{lead}</p><p class="quiet small">{honest}</p></div>
<div class="lights disc">
<div class="lt-side">
<div class="sky-map" role="group" aria-label="האורות. כל אור שמבקרים בו מצטרף לדרך שלכם">
<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><circle class="halo" cx="50" cy="52" r="44"/><circle class="halo" cx="50" cy="52" r="28"/>
<path class="hist" d="{hist}"/>{ties}<path class="mine" d=""/></svg>{btns}</div>
<p class="lt-count small">ביקרתם ב־<b>1</b> מתוך {n} אורות. הקו הדק הוא הדרך שלכם. קו זהב מופיע כששני אורות שיש ביניהם קשר מתועד כבר מוארים.</p>
<ul class="tie-notes" aria-live="polite">{notes}</ul>
<p class="lt-done small" hidden>עכשיו נגלה גם סדר הזמנים, בקו המקווקו, לצד הדרך שאתם בחרתם.</p>
</div>
<div aria-live="polite">{cards}</div></div>{js}''', cls='deep', label='constellation-h')


W.lights = lights


# ---------------------------------------------------------------- the five insights: a doorway to their echoes
_five = W.five_block


def five_block(items):
    return _five(items) + ('<p class="echo-door rv"><a class="more" href="@@ECHOES@@">הדים: הוגים ומסורות שמשוחחים עם חמש התובנות</a></p>')


W.five_block = five_block


# ---------------------------------------------------------------- page: echoes (proposal)
KIND = {'root': 'שורש מוצהר', 'aff': 'קרבה רעיונית', 'ours': 'הניסוח שלנו'}


def p_echoes(ctx):
    s = W.soup('flaneur/index.html')
    live = {W.txt(a.select_one('h3')): W.txt(a.select_one('p')) for a in s.select('#five .five5 > *') if a.select_one('h3')}
    data = []
    for ins in ECHOES:
        data.append({**ins, 'text': live.get(ins['title'], '')})
    stage = ''
    for i, ins in enumerate(data):
        x, y = ins['pos']
        stage += (f'<button type="button" class="ins{" mid" if ins["mid"] else ""}" data-i="{i}" style="--x:{x}%;--y:{y}%" aria-pressed="false" aria-controls="ep">'
                  f'<i aria-hidden="true"></i><span>{ins["title"]}</span></button>')
        for j, e in enumerate(ins['echoes']):
            ex, ey = e['at']
            stage += (f'<button type="button" class="ech k-{e["kind"]}" data-i="{i}" data-j="{j}" style="--x:{ex}%;--y:{ey}%" tabindex="-1" aria-hidden="true">'
                      f'<i></i><span>{e["short"]}</span></button>')
    lines = ''
    for i, ins in enumerate(data):
        x, y = ins['pos']
        for j, e in enumerate(ins['echoes']):
            ex, ey = e['at']
            lines += f'<line class="ray" data-i="{i}" x1="{x}" y1="{y}" x2="{ex}" y2="{ey}"/>'
    tl, tn = '', ''
    for t in TIES:
        (ia, ja), (ib, jb) = t['a'], t['b']
        if ja is None:
            (x1, y1) = data[ia]['pos']
        else:
            (x1, y1) = data[ia]['echoes'][ja]['at']
        (x2, y2) = data[ib]['echoes'][jb]['at'] if jb is not None else data[ib]['pos']
        mx, my = (x1 + x2) / 2 + (y2 - y1) * .08, (y1 + y2) / 2 - (x2 - x1) * .08
        tl += f'<path class="tie" data-a="{ia}" data-b="{ib}" d="M{x1} {y1} Q{mx:.1f} {my:.1f} {x2} {y2}"/>'
        tn += f'<li class="tie-note" data-a="{ia}" data-b="{ib}" hidden><b>{t["label"]}</b>{t["note"]}</li>'
    js_data = json.dumps([{'title': d['title'], 'text': d['text'], 'echoes': d['echoes']} for d in data], ensure_ascii=False)
    body = f'''<section class="hero inner short" data-listen>
<div class="field" data-field="echoes-w" data-labels="אמצע|רבים|מגוון|הקשבה|היש" data-anchor=".5,.5" data-density=".8"></div>
<div class="wrap"><div class="hero-text"><p class="kick">חמש התובנות <span class="en">· Echoes</span></p>
<h1>קבוצת כוכבים של רעיונות<small>חמש התובנות הן ניסוח שלנו. סביבן מהדהדים הוגים ומסורות מתקופות שונות.</small></h1>
<p class="lead">הם לא כתבו את התובנות ואינם מייסדים שלהן. הם אורות שאפשר לשוחח איתם. בחרו תובנה, וראו מי מדבר איתה, ומה מחבר בין התובנות עצמן.</p></div>{W.fig(ctx)}</div>
</section>
{W.seam('echoes')}
<section class="sec deep" id="sky" aria-labelledby="sky-h"><div class="wrap">
<div class="sec-h rv"><h2 id="sky-h" class="sr">ההדים</h2>
<ul class="kinds" aria-label="שלושה סוגי קשר"><li class="k-root"><i></i><b>{KIND['root']}</b>מקור שהטקסט שלנו כבר מצביע עליו במפורש.</li><li class="k-aff"><i></i><b>{KIND['aff']}</b>הוגה או מסורת שאומרים משהו קרוב, בדרכם שלהם. אנחנו מנסחים את דבריהם במילים שלנו, בלי ציטוט.</li><li class="k-ours"><i></i><b>{KIND['ours']}</b>התובנה עצמה, כפי שנוסחה אצלנו.</li></ul><p class="kinds-note">שמות הספרים: כשלא מצאנו תרגום עברי שיצא לאור, מופיע השם המקורי, והשם העברי לצדו מסומן "תרגום שלנו".</p></div>
<div class="echo">
<div class="echo-map"><div class="echo-stage" role="group" aria-label="חמש התובנות">
<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><circle class="halo" cx="50" cy="50" r="46"/><circle class="halo" cx="50" cy="50" r="24"/>{lines}{tl}</svg>
{stage}</div>
<ul class="tie-notes" aria-live="polite">{tn}</ul></div>
<div class="echo-panel" id="ep" aria-live="polite"><p class="ep-hint">בחרו אחת מחמש התובנות. סביבה יידלקו ההדים שלה.</p></div>
</div>
<p class="echo-door rv"><a class="more" href="{ctx.to('method')}#five">חזרה לחמש התובנות, בעמוד הגישה לעומק</a></p>
</div></section>
<script>window.ECHO={js_data};window.ECHO_KIND={json.dumps(KIND, ensure_ascii=False)};</script>'''
    js = f'<script src="{ctx.assets}echoes.js"></script>\n'
    return W.page(ctx, 'הדים', 'הוגים ומסורות שמשוחחים עם חמש התובנות של המשוטט האקוסיסטמי.', body, extra_js=js, body_cls='sub')


# ---------------------------------------------------------------- page: the system (typography and atmospheres)
def p_system(ctx):
    sw = lambda c, n: f'<span><i style="background:{c}"></i>{n}<br><bdi class="ltr">{c}</bdi></span>'
    body = f'''<section class="hero inner short" data-listen>
<div class="field" data-field="system-w" data-labels="יום|לילה|עיר|דרך|אור" data-anchor=".4,.6" data-density=".7"></div>
<div class="wrap"><div class="hero-text"><p class="kick">שפה אחת <span class="en">· One World</span></p>
<h1>עולם אחד, שתי שעות של היום<small>האותיות של עושים קהילה, האור של המשוטט.</small></h1>
<p class="lead">ביום העיר נגלית כמפה חיה. בלילה היא נגלית כאורות. אותם רחובות, אותן תחנות ואותה דרך. מחליפים שעה, לא עולם.</p></div>{W.fig(ctx)}</div>
</section>
{W.seam('sys1')}
<section class="sec" id="type" aria-labelledby="type-h"><div class="wrap">
<div class="sec-h rv"><p class="kick">אותיות</p><h2 id="type-h">היבו, כמו בעושים קהילה</h2><p class="lead">משפחה אחת, שלושה משקלים. 300 לקריאה ולכותרות הגדולות, 400 לניווט ולכפתורים, 500 לכותרות המשנה ולתוויות.</p></div>
<dl class="ts rv">
<div><dt><b>כותרת ראשית</b>Heebo 300 · 38–64px</dt><dd><p class="h1-sample" role="presentation" style="margin:0;font:300 clamp(38px,5.4vw,64px)/1.1 Heebo,sans-serif">המשוטט האקוסיסטמי<small style="display:block;font-size:.4em">The Ecosystemic Flâneur</small></p></dd></div>
<div><dt><b>כותרת פרק</b>Heebo 500 · 28–38px</dt><dd><h2>שבע התנועות</h2></dd></div>
<div><dt><b>כותרת משנה</b>Heebo 500 · 17–22px</dt><dd><h3>הוקרת היש</h3></dd></div>
<div><dt><b>פתיח</b>Heebo 300 · 19–22px</dt><dd><p class="lead" style="margin:0">לפני שמחפשים עוד, לשים לב למה שכבר כאן ולהוקיר אותו.</p></dd></div>
<div><dt><b>גוף טקסט</b>Heebo 300 · 18px · 1.65</dt><dd><p style="margin:0;max-width:60ch">אף אחד לא רואה את כל התמונה. כשאנשים שונים משתפים במה שהם יודעים, יכולה לצמוח הבנה שאף אחד מהם לא היה מגיע אליה לבד.</p></dd></div>
<div><dt><b>תווית עליונה</b>Heebo 400 · 16px · .04em<br>English 14px · .14em</dt><dd><p class="kick" style="margin:0">הגישה <span class="en">· The Method</span></p></dd></div>
<div><dt><b>ניווט וכפתורים</b>Heebo 400 · 16–17px</dt><dd><div class="btns" style="margin:0"><span class="btn go">לצאת לשוטט</span><span class="btn">לקרוא על הגישה</span></div></dd></div>
<div><dt><b>ציטוט</b>Heebo 300 · 22–30px</dt><dd><p class="pull" style="margin:0">ללמוד ללכת בעיר לאיבוד, כמו שהולכים לאיבוד ביער.</p></dd></div>
<div><dt><b>כיתוב</b>Heebo 300 · 14px</dt><dd><figcaption><b>הדמות ההולכת.</b> איור מקורי של ליאל</figcaption></dd></div>
</dl></div></section>
{W.seam('sys2')}
<section class="sec alt" id="sky" aria-labelledby="sky-h"><div class="wrap">
<div class="sec-h rv"><p class="kick">שתי אווירות</p><h2 id="sky-h">אותם צבעים, אור אחר</h2><p class="lead">הצבעים של עושים קהילה הם הבסיס בשתי השעות. הכחול הוא הלילה, השמנת היא היום, והחרדל הוא האור שעובר ביניהם.</p></div>
<div class="two-sky rv">
<div class="tsk" data-dir="w" data-sky="day"><div class="field" data-field="sys-day" data-density=".55" data-labels="מפה|רחוב|שכונה"></div><div class="tsk-t"><h3>ביום</h3><p>מפה חיה: קווי גובה עדינים, רחובות שנגלים, מקומות שמתחברים.</p>
<div class="sw">{sw('#F7F2E8', 'שמנת')}{sw('#0F2D4A', 'כחול')}{sw('#D4A72C', 'חרדל')}{sw('#9A4E2C', 'חום חם')}{sw('#2F7F78', 'טורקיז')}</div></div></div>
<div class="tsk" data-dir="w" data-sky="night"><div class="field" data-field="sys-night" data-density=".55" data-labels="אור|קבוצה|דרך"></div><div class="tsk-t"><h3>בלילה</h3><p>אורות וקבוצות כוכבים: אותן נקודות, שנדלקות כשמשגיחים בהן.</p>
<div class="sw">{sw('#0A1E33', 'לילה')}{sw('#F7F2E8', 'שמנת')}{sw('#D4A72C', 'חרדל')}{sw('#D98B64', 'חום חם')}{sw('#6DB8AF', 'טורקיז')}</div></div></div>
</div></div></section>'''
    return W.page(ctx, 'שפה אחת', 'מערכת האותיות והאווירות של המשוטט האקוסיסטמי.', body, body_cls='sub')


# ---------------------------------------------------------------- page: a ten-minute wandering (proposal, noindex)
# Three steps in the order (1.11): sharpening attention, asking a question, gathering from the space.
# Every exercise text is taken from the ideas library (library/ideas-snapshot.js) or from the mechanism's
# question help; only the short connecting lines are new.
TRY_ATTN = ['brown-green', 'city-listening', 'slow-walk']
# The own three attention exercises (1.11.2026), worded in the page's plural address. They come first.
TRY_OWN = [
    {'id': 'three-things', 'text': 'עמדו בנקודה כלשהי כדקה. מתוך הבלאגן, התמקדו בשלושה דברים. אחר כך הסתובבו ונסו לחשוב: מה האופי של שלושת הדברים האלה?'},
    {'id': 'ten-eyes-closed', 'text': 'באותו מקום, עצמו עיניים ונסו לזהות מה יש סביבכם. מנו עשרה דברים שאתם מזהים. אחר כך פקחו עיניים ובדקו.'},
    {'id': 'body-in-noise', 'text': 'באמצע הרעש, עצרו והקשיבו לשלוש תחושות שיש בגוף שלכם ממש עכשיו. אל אילו איברים הרעש מפנה אתכם? ואיזה ייצוג מקבלים האיברים האלה ברחוב?'},
]


def p_try(ctx):
    import re as _re
    snap = _open(os.path.join(ROOT, 'library', 'ideas-snapshot.js'), encoding='utf-8').read()
    arr = snap[snap.index('['):snap.rindex(']') + 1]
    ideas = {r['id']: r.get('invite', '') for r in json.loads(arr)}
    attn = TRY_OWN + [{'id': i, 'text': ideas[i]} for i in TRY_ATTN]
    release, one_line, appeared = ideas['question-release'], ideas['one-line'], ideas['what-appeared']
    data = json.dumps({'attn': attn}, ensure_ascii=False)
    body = f'''<section class="hero inner short try-hero" data-listen>
<div class="field" data-field="try-w" data-labels="קשב|שאלה|ליקוט" data-anchor=".3,.6" data-density=".6"></div>
<div class="wrap"><div class="hero-text"><p class="kick">שוטטות של 10 דקות</p>
<h1>לצאת לשוטט, עכשיו<small>לחדד את הקשב, לנסח שאלה, וללקט מהמרחב.</small></h1>
<p class="lead"><b>ההבטחה שלנו: סרנדיפיות.</b> אי אפשר לדעת מראש מה תמצאו, אבל אפשר לצאת מוכנים להבחין במה שלא חיפשתם. לא צריך הכנה ולא צריך להכיר את הגישה. מספיקים מקום אחד, עשר דקות וסקרנות.</p>
<details class="try-what"><summary>מהי סרנדיפיות?</summary><p>גילוי של משהו שלא חיפשנו, שקורה כשמקרה פוגש תשומת לב. את המילה טבע הסופר הוראס וולפול ב־1754, בעקבות האגדה "שלושת הנסיכים מסרנדיפ", שגיבוריה "גילו כל הזמן, במקרה ובתבונה, דברים שלא חיפשו". <a href="{ctx.to('method', '#serendipity')}">עוד בעמוד הגישה</a></p></details>
<div class="btns"><a class="btn go" href="#try">להתחיל</a></div></div>{W.fig(ctx)}</div>
</section>
{W.seam('try')}
<section class="sec" id="try" aria-label="שלושה צעדים"><div class="wrap">
<ol class="try-steps" aria-label="הצעדים"><li class="on" data-s="0"><i>1</i>חידוד הקשב</li><li data-s="1"><i>2</i>ניסוח שאלה</li><li data-s="2"><i>3</i>ליקוט מהמרחב</li></ol>
<div class="try-card" data-step="0">
<p class="try-t">כשתי דקות, במקום שבו אתם נמצאים</p><h2>לחדד את הקשב</h2>
<p class="try-ex" id="try-ex" aria-live="polite"></p>
<div class="btns"><button type="button" class="btn go" data-next>הקשב ער, ממשיכים</button><button type="button" class="btn" id="try-other">תרגיל אחר</button></div>
</div>
<div class="try-card" data-step="1" hidden>
<p class="try-t">כדקה</p><h2>לנסח שאלה</h2>
<p>מה מעסיק אתכם עכשיו? נסחו את זה כשאלה שמתחילה ב"כיצד".</p>
<label class="sr" for="try-q">השאלה שלכם</label><textarea id="try-q" rows="2">כיצד </textarea>
<details class="try-help"><summary>איך יודעים שזו שאלה טובה?</summary>
<p><b>מטרה או שאלה?</b> "אני רוצה להכיר אנשים מעניינים..." היא מטרה. "כיצד אוכל לאפשר לעצמי להתמלא באנרגיית חיים...?" היא שאלה.</p>
<p><b>תוצאה קבועה או חקירה פתוחה?</b> "כיצד אשכנע את כולם לתמוך ברעיון שלי?" מכוונת לתוצאה. "כיצד אוכל לגלות מה הרעיון הזה עשוי להפוך להיות במפגש עם אנשים ועם המקום?" נשארת פתוחה.</p></details>
<p class="try-release">{release}</p>
<div class="btns"><button type="button" class="btn go" data-next>יוצאים</button><button type="button" class="btn" data-back>חזרה</button></div>
</div>
<div class="try-card" data-step="2" hidden>
<p class="try-t">כשבע דקות, בתנועה</p><h2>ללקט מהמרחב</h2>
<p>לכו לאן שמשהו מושך אתכם. כשמשהו עוצר אתכם, לקטו אותו: צילום, מילה אחת או שורה אחת.</p>
<p class="try-q-echo" id="try-q-echo" hidden></p>
<label for="try-g">{one_line}</label><textarea id="try-g" rows="2"></textarea>
<div class="btns"><button type="button" class="btn go" data-next>חוזרים</button><button type="button" class="btn" data-back>חזרה</button></div>
</div>
<div class="try-card try-end" data-step="3" hidden>
<h2>מה ליקטתם</h2>
<dl class="try-sum"><div id="sum-q"><dt>השאלה</dt><dd></dd></div><div id="sum-g"><dt>מה שליקטתם</dt><dd></dd></div></dl>
<p class="try-close">{appeared}</p>
<div class="btns"><a class="btn go" href="{ctx.to('journey')}">למסע המלא</a><button type="button" class="btn" id="try-again">לשוטט שוב</button></div>
<p class="try-next">זו הייתה שוטטות אישית, דיאלוג עם הסביבה. שאלה שעלתה כאן יכולה להוביל גם לחקירה משותפת עם אנשים: <a class="more" href="{ctx.to('journey')}">שוטטות משתתפת</a></p>
<p class="try-note">שום דבר מכאן לא נשמר ולא נשלח. מה שכתבתם נשאר רק על המסך הזה.</p>
</div>
</div></section>
<script>window.TRY={data};</script>'''
    js = f'<script src="{ctx.assets}try.js"></script>\n'
    return W.page(ctx, 'שוטטות של 10 דקות', 'שלושה צעדים קצרים: לחדד את הקשב, לנסח שאלה וללקט מהמרחב.', body, extra_js=js, body_cls='sub')


# ---------------------------------------------------------------- pages that keep their own layout (site.css), in the world's chrome
def wrap_site(key):
    """The page's own markup and styles stay; the world's header, footer, type and atmospheres are put around it."""
    def build(ctx):
        import re
        src = src_open(os.path.join(ROOT, key, 'index.html'), encoding='utf-8').read()
        inject = (f'<script>(function(){{var h=document.documentElement,s=null;h.setAttribute("data-dir","w");try{{s=new URLSearchParams(location.search).get("sky")||localStorage.getItem("ef-sky")}}catch(e){{}}if(s!=="day"&&s!=="night")s="night";h.setAttribute("data-sky",s);h.setAttribute("data-theme",s==="day"?"light":"dark");h.classList.add("js")}})()</script>\n'
                  f'<link rel="stylesheet" href="{ctx.assets}chrome.css">\n<link rel="stylesheet" href="{ctx.assets}site-skin.css">\n')
        out = src.replace('</head>', inject + '</head>', 1)
        out = re.sub(r'<header class="bar">.*?</header>', lambda m: W.header(ctx), out, count=1, flags=re.S)
        out = re.sub(r'<footer>.*?</footer>', lambda m: W.footer(ctx), out, count=1, flags=re.S)
        out = out.replace('<main>', '<main id="main">', 1)
        return out.replace('</body>', f'<script src="{ctx.assets}field.js"></script>\n<script src="{ctx.assets}worlds.js"></script>\n</body>', 1)
    return build


# ---------------------------------------------------------------- library B: the participatory tools shelf (data in /library/tools-data.js)
_P = ['הקשבה ושיח משותפים', 'העלאת ידע מבוזר ומקומי', 'למידה הדדית', 'חקירה ורפלקציה משותפות', 'יצירה ועשייה משותפות', 'גילוי מה שנוצר בין אנשים']


CATALOG_JS = ('library/ideas-snapshot.js', 'library/tools-data.js',  # ideas-flaneur.js is added after the snapshot on every page
              'library/catalog/toolbox-data.js', 'library/catalog/catalog.js')


def catalog_scripts(ctx, view=False):
    js = ''.join(f'<script src="{ctx.root}{f}"></script>\n' for f in CATALOG_JS)
    return js + (f'<script src="{ctx.root}library/catalog/view.js" defer></script>\n' if view else '')


def p_library_tools(ctx):
    """/library/ is the entrance to the two tool catalogs (16.11): the toolbox of the Wanderer and the participatory tools.
    The ideas list and the tools shelf moved into the catalogs; their old addresses (#pr-…, #tl-…) lead there."""
    s = W.soup('library/index.html')
    h = s.select_one('.lib-hero')
    text = f'<p class="kick">הספרייה</p><h1>{W.txt(h.select_one("h1"))}</h1><p class="lead">שני קטלוגים של כלים, ותבניות מסע שמחברות ביניהם. אפשר לעיין, לחפש ולפתוח כל כלי במלואו, גם בלי לצאת למסע.</p>'
    body = W.hero(ctx, 'library', ['מבט', 'שאלה', 'שולחן משותף', 'הקשבה', 'נקודת מבט', 'חלום'], text, anchor='.3,.7')
    doors = (f'<a class="card rv cat-door" id="door-toolbox" href="toolbox/"><span class="k">לבד או בקבוצה</span><h3>ארגז הכלים של המשוטט</h3>'
             f'<p>כלים להתבוננות ולתפיסה, לנקודות מבט, לחשיבה ולחקירת מקומות, לדפוסים ולסיפורים נסתרים. ולצידם התרגולים הקצרים שהמנגנון משבץ בדרך.</p>'
             f'<span class="cat-n" data-count="toolbox"></span></a>'
             f'<a class="card rv cat-door" id="door-participatory" href="participatory/"><span class="k">לקבוצה</span><h3>כלים השתתפותיים</h3>'
             f'<p>כלים ומתודולוגיות שמעוררים תבונה קולקטיבית: הקשבה ושיח, חקירה משותפת, זיהוי נכסים וצרכים, פיתוח יוזמות והחלטה משותפת. כל כלי עם שם מי שפיתח אותו.</p>'
             f'<span class="cat-n" data-count="participatory"></span></a>')
    body += W.section('doors', f'<div class="sec-h rv"><p class="kick">שני קטלוגים</p><h2 id="doors-h">מה אפשר לקחת לדרך</h2>'
                      f'<p class="lead">ההבדל ביניהם הוא במי שמשתמש בכלי: ארגז הכלים משרת את המשוטט, לבד או עם אחרים. הכלים ההשתתפותיים משרתים קבוצה וקהילה.</p></div>'
                      f'<div class="cards cat-doors">{doors}</div>', label='doors-h')
    c = s.select_one('#journeys')
    ct = [p for p in c.select('p') if len(W.txt(p)) > 60][:2]
    body += W.seam('journeys') + W.section('journeys', f'''<div class="sec-h rv"><p class="kick">ג</p><h2 id="journeys-h">{W.txt(c.select_one("h2"))}</h2>{''.join(f'<p class="lead">{W.txt(p)}</p>' for p in ct[:1])}</div>
<div class="cards"><a class="card rv" href="{ctx.to('journey')}"><span class="k">המנגנון</span><h3>שוטטות אישית ושוטטות משתתפת</h3><p>{W.txt(ct[1]) if len(ct) > 1 else ''}</p></a><a class="card rv" href="{ctx.to('mechanism')}"><span class="k">מסע אישי</span><h3>יציאה אחת בחמישה שלבים</h3><p>כניסה · תנועה · הבחנה · עקבה · חזרה</p></a></div>''', cls='deep', label='journeys-h')
    js = catalog_scripts(ctx) + ('<script>(function(){var m=/^#(pr|tl)-(.+)$/.exec(location.hash);if(m){location.replace((m[1]==="pr"?"toolbox/":"participatory/")+"#t-"+m[2]);return}if(location.hash==="#ideas"||location.hash==="#tools"){location.replace(location.hash==="#ideas"?"toolbox/":"participatory/");return}'
                                 'var C=window.EF_CATALOG;if(!C)return;[].forEach.call(document.querySelectorAll("[data-count]"),function(e){var a=C.all(e.dataset.count),t=a.filter(function(r){return!r.practice}).length;'
                                 'e.textContent=e.dataset.count==="toolbox"?t+" כלים · "+(a.length-t)+" תרגולים קצרים":t+" כלים ומתודולוגיות"})})()</script>\n')
    return W.page(ctx, 'הספרייה', 'ספריית הכלים של המשוטט: ארגז הכלים של המשוטט, כלים השתתפותיים ותבניות מסע.', body,
                  [('doors', 'שני קטלוגים'), ('journeys', 'תבניות מסע')], extra_js=js)


CATALOGS = {
    'toolbox': {'name': 'ארגז הכלים של המשוטט', 'other': 'participatory',
                'lead': 'כלים לשוטטות לבד או בקבוצה: להתבונן ולקלוט, לשנות נקודת מבט, לחשוב ולהרהר, לחקור מקומות ולגלות דפוסים וסיפורים נסתרים. לצד הכלים נמצאים כאן גם התרגולים הקצרים שהמנגנון משבץ בדרך.',
                'ph': 'חיפוש: שם, כוונה, הקשר, מילה', 'labels': ['מבט', 'חושים', 'שאלה', 'נקודת מבט', 'דפוס', 'סיפור', 'רעיון']},
    'participatory': {'name': 'כלים השתתפותיים', 'other': 'toolbox',
                      'lead': 'כלים ומתודולוגיות לקבוצה ולקהילה: הנחיה, הקשבה ושיח, חקירה משותפת, השתתפות, זיהוי נכסים וצרכים, פיתוח רעיונות ויוזמות והחלטה משותפת. כל כלי מופיע עם שם מי שפיתח אותו.',
                      'ph': 'חיפוש: שם, מטרה, כוונה, מילה', 'labels': ['שולחן משותף', 'הקשבה', 'מעגל', 'שיחה', 'חלום', 'יוזמה']},
}


def p_catalog(col):
    def build(ctx):
        m = CATALOGS[col]
        o = CATALOGS[m['other']]
        text = (f'<p class="kick"><a href="{ctx.to("library")}">הספרייה</a></p><h1>{m["name"]}</h1><p class="lead">{m["lead"]}</p>'
                f'<p class="quiet small"><a href="../{m["other"]}/">{"ומה עם קבוצה וקהילה? " if col == "toolbox" else "ולשוטטות עצמה, לבד או בקבוצה: "}{o["name"]}</a></p>')
        body = W.hero(ctx, 'cat-' + col, m['labels'], text, anchor='.3,.7')
        body += W.section('catalog', f'''<div class="cv-wrap" data-catalog="{col}">
<div class="cv-browse">
<div class="lib-tools cv-bar"><input class="cv-q" id="cv-q" type="search" placeholder="{m["ph"]}" aria-label="חיפוש ב{m["name"]}" autocomplete="off"><span class="quiet small cv-n" aria-live="polite"></span></div>
<div class="tl-pur cv-kinds" role="group" aria-label="סוג"></div>
<div class="tl-pur cv-cats" role="group" aria-label="{"מטרה" if col == "participatory" else "תחום"}"></div>
<div class="tl-pur cv-users" role="group" aria-label="למי"></div>
<div class="tl-pur cv-scales" role="group" aria-label="היקף"></div>
<ol class="cv-list"></ol>
<noscript><p>הקטלוג נפתח עם JavaScript.</p></noscript>
</div>
<article class="cv-detail" hidden></article>
</div>''', label=None)
        body += W.seam('cat-end-' + col) + W.section('cat-more', f'''<div class="cards"><a class="card rv" href="{ctx.to('journey')}"><span class="k">המנגנון</span><h3>לתת למשוטט להציע כלי</h3><p>מספרים על המקום ועל הכוונה, והמנגנון מציע את מה שיכול לשרת את הרגע. לפעמים ההצעה הטובה היא בלי כלי נוסף.</p></a><a class="card rv" href="../{m["other"]}/"><span class="k">הקטלוג השני</span><h3>{o["name"]}</h3><p>{o["lead"].split(":")[0]}.</p></a></div>''', cls='deep')
        return W.page(ctx, m['name'], m['lead'][:150], body, extra_js=catalog_scripts(ctx, True))
    return build



def p_research_en(ctx, key='en/research'):
    """/en/research/: the research home in English (creator 30.11). Its text is written in English in _source/en/research/;
    only the site's frame (header, map, footer) is Hebrew, and it is translated with the home page's dictionary."""
    from bs4 import BeautifulSoup, Comment
    from i18n_home import HOME, JS
    html = wrap_site(key)(ctx).replace(MARK, '')
    s = BeautifulSoup(html, 'html.parser')
    missing = []
    for t in s.find_all(string=True):
        if isinstance(t, Comment) or t.parent.name in ('script', 'style'):
            continue
        x = t.strip()
        if x and re.search('[\u0590-\u05ff]', x) and not t.find_parent(attrs={'lang': 'he'}):
            if x in HOME:
                t.replace_with(t.replace(x, HOME[x][0]))
            else:
                missing.append(x)
    for el in s.find_all(True):
        for a in ('alt', 'aria-label', 'title', 'placeholder'):
            v = el.get(a)
            if v and v in HOME:
                el[a] = HOME[v][0]
    if missing:
        print(key, 'untranslated:', missing)
    out = str(s)
    words = json.dumps({k: v[0] for k, v in JS.items()}, ensure_ascii=False)
    return out.replace(f'<script src="{ctx.assets}worlds.js">', f'<script>window.EF_I18N={words};</script>\n<script src="{ctx.assets}worlds.js">', 1)


W.BUILDERS = {**W.BUILDERS, 'try': p_try, 'echoes': p_echoes, 'research': wrap_site('research'), 'en/research': p_research_en, 'library': p_library_tools,
              # the bibliography (creator 30.11): opened only from a link on the research home, not from the nav or the map
              'research/sources': wrap_site('research/sources'), 'en/research/sources': lambda ctx: p_research_en(ctx, 'en/research/sources'),
              'library/toolbox': p_catalog('toolbox'), 'library/participatory': p_catalog('participatory')}


# ---------------------------------------------------------------- home: the two paths, right after the hero (author's clarification, 3.11)
_p_home = W.p_home


def p_home(ctx):
    """Everything begins with the capacity to dwell in not-knowing; from there, two complementary paths.
    The block is read from _source/index.html (#paths) and placed right after the hero, before the journey."""
    html = _p_home(ctx)
    s = W.soup('index.html')
    sec = s.select_one('#paths')
    # the fuller explanations of the two paths stay lower down, in the method section, after the seven movements
    cards_tag = '<div class="cards" style="margin-top:clamp(36px,5vw,60px)">'
    html = html.replace(cards_tag, cards_tag.replace('<div ', '<div id="modes" '), 1)
    k = html.index('<p class="quiet small" style="margin-top:12px">', html.index('id="modes"'))
    k = html.index('</p>', k) + len('</p>')
    html = html[:k] + f'\n<p class="prose paths-between rv">{W.inner(s.select_one("#method .between"))}</p>' + html[k:]
    cards = ''
    for a in sec.select('.modes2 article'):
        go = a.select_one('.go')
        btns = ''
        for l in go.select('a'):
            href = l['href'] if l['href'].startswith('http') else ctx.link(l['href'], '')
            if 'btn' in (l.get('class') or []):
                btns += f'<a class="btn go" href="{href}">{W.txt(l)}</a>'
            else:
                btns += f'<a class="more" href="{href}">{W.txt(l)}</a>'
        cards += (f'<article class="card path rv"><span class="k">{W.txt(a.select_one(".h-sub"))}</span><h3>{W.txt(a.select_one("h3"))}</h3>'
                  f'<p>{W.inner(a.select("p")[1])}</p><div class="btns">{btns}</div></article>')
    two = cards.split('</article>')
    cards = two[0] + '</article><span class="path-x" aria-hidden="true"></span>' + two[1] + '</article>'
    block = W.seam('s0') + W.section('paths', f'''<div class="sec-h rv"><p class="kick">{W.txt(sec.select_one(".kicker"))}</p><h2 id="paths-h">{W.txt(sec.select_one("h2"))}</h2><p class="lead">{W.inner(sec.select_one(".h-lead"))}</p></div>
<div class="paths2">{cards}</div>
<p class="quiet small paths-more">{W.inner(sec.select_one(".more-below"))}</p>
<p class="paths-motto rv">{W.inner(sec.select_one(".motto"))}</p>''', cls='paths', label='paths-h')
    i = html.index('<section class="hero'); j = html.index('</section>', i) + len('</section>')
    html = html[:j] + '\n' + block + html[j:]
    # the side spine opens with the two paths
    return html.replace('<nav class="spine" aria-label="בעמוד הזה">', '<nav class="spine" aria-label="בעמוד הזה"><a href="#paths"><i></i><span>שני שבילים</span></a>', 1)


# ---------------------------------------------------------------- home: a visible legend of every page (author's request, 8.11)
# The home page is also the installed app's start page, so all the wandering pages are listed on it, not only behind the map button.
# The whole site is read through four doors and one button (author's choice 8.11: "too much", condense; the mechanism comes after the word field).
# The same four doors appear in the top menu, in the map window on every page and in the home page legend.
DOORS = [('journey', 'לגלות', 'לשוטט, לקרוא, להתנסות', (('the-wanderer', 'המשוטט'), ('field', 'שדה המילים'))),
         ('research', 'להעמיק', 'המחקר, המקורות והגישה', (('method', 'הגישה לעומק'), ('library', 'הספרייה'), ('echoes', 'הדים'), ('research/sources', 'מקורות'))),
         ('academy', 'לעבוד איתנו', 'סדנאות, למידה ותהליכים', ())]  # three doors, three energies (creator 30.11): the curious, the deep, the client
DOOR_OF = {k: k for k, *_ in DOORS}
DOOR_OF.update({sk: k for k, _, _, subs in DOORS for sk, _ in subs})
DOOR_OF.update({'library/toolbox': 'research', 'library/participatory': 'research'})  # the catalogs live under the library, behind the deepen door (creator 30.11)
DOOR_OF['mechanism'] = 'journey'  # the five stages live inside the one entrance, under personal wandering (19.11)
DOOR_OF['en/research'] = 'research'
_footer_doors = W.footer


def footer_one_entrance(ctx):
    """One entrance (19.11): the footer no longer offers the five stages as a separate way in."""
    return _footer_doors(ctx).replace(f'<a href="{ctx.to("mechanism")}">מסע בחמישה שלבים</a>', '', 1)


W.footer = footer_one_entrance


def footer_three_doors(ctx):
    """Three doors (30.11): the footer lists every page under its door."""
    grp = ''
    for k, t, _, subs in DOORS:
        items = ''.join(f'<a href="{ctx.to(sk)}">{st}</a>' for sk, st in subs)
        grp += f'<span class="wf-g"><a class="wf-d" href="{ctx.to(k)}">{t}</a>{items}</span>'
    extra = f'<span class="wf-g"><a href="{ctx.to("")}">דף הבית</a><a href="{ctx.to("flaneur")}">הגישה בקצרה</a><a href="{ctx.to("try")}">עשר דקות ראשונות</a></span>'
    return (f'<footer class="wf"><div class="wrap"><span class="wf-brand">המשוטט · <span lang="en" dir="ltr">The Ecosystemic Flâneur</span></span>'
            f'{extra}{grp}<span>איורים: ליאל</span></div></footer>'
            '<style>.wf .wf-g{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}.wf .wf-d{font-weight:600}</style>')


W.footer = footer_three_doors
W.NAV = [(k, t) for k, t, _, _ in DOORS]


def _cur(ctx, k):
    return ' aria-current="page"' if k == ctx.page else ''


def doors(ctx):
    rows = ''
    for k, t, line, subs in DOORS:
        here = ' class="here"' if DOOR_OF.get(ctx.page) == k else ''
        chips = ''.join(f'<a href="{ctx.to(sk)}"{_cur(ctx, sk)}>{st}</a>' for sk, st in subs)
        rows += (f'<li{here}><a class="dr" href="{ctx.to(k)}"{_cur(ctx, k)}><i aria-hidden="true"></i><b>{t}</b><small>{line}</small></a>'
                 + (f'<div class="dr-subs">{chips}</div>' if chips else '') + '</li>')
    return f'<ul class="doors">{rows}</ul><a class="dr-ten" href="{ctx.to("try")}"{_cur(ctx, "try")}>טעימה ראשונה · 10 דקות</a>'


def territories(ctx):
    return f'''<div class="terr" id="terr" role="dialog" aria-modal="true" aria-labelledby="terr-h" hidden>
<div class="terr-in">
<div class="terr-h"><h2 id="terr-h">נצא לדרך</h2><button class="terr-close" type="button">לסגור</button></div>
<div class="terr-doors">{doors(ctx)}</div>
</div></div>'''


W.territories = territories
_header = W.header


def header(ctx):
    """Four doors in the bar, the ten-minute wandering as a button; a sub-page lights its door."""
    html = _header(ctx)
    for k, t, _, _ in DOORS:
        if DOOR_OF.get(ctx.page) == k and k != ctx.page:
            html = html.replace(f'<a href="{ctx.to(k)}">{t}</a>', f'<a href="{ctx.to(k)}" aria-current="true">{t}</a>', 1)
    html = html.replace('<span class="tl">המפה</span>', '<span class="tl">נצא לדרך</span>', 1)
    html = re.sub(r'<svg class="ti"[^>]*>.*?</svg>', '', html, count=1, flags=re.S)  # no icon beside "נצא לדרך" (creator 13.11)
    html = html.replace('<span class="sky-l">אל הלילה</span>', '<span class="sky-l">לילה</span>', 1)  # just "יום" / "לילה" (creator 13.11)  # "המפה", then "כל העמודים", were unclear (creator 12–13.11)
    return html.replace('</nav>', f'<a class="wb-ten" href="{ctx.to("try")}"{_cur(ctx, "try")}>טעימה ראשונה</a></nav>', 1)


W.header = header


def legend(ctx):
    return W.section('legend', f'''<div class="sec-h"><p class="kick">כל העמודים</p><h2 id="legend-h">שלוש דלתות למשוטט</h2></div>
<div class="terr-doors lg-doors">{doors(ctx)}</div>''', cls='legend', label='legend-h')


def p_home_legend(ctx):
    html = p_home(ctx)
    # first screen = the name, the statement and the orientation legend (creator 12.11); the duplicate lines and buttons give way to it
    i = html.index('<p class="sub" style="opacity:.85">'); j = html.index('</div>', html.index('<div class="btns">', i)) + len('</div>')
    # under the statement, one opening paragraph: what wandering is and who the Wanderer is (creator 13.11, the short version)
    import re as _re
    opening = _re.search(r'<p class="sub">(.*?)</p>', html[i:j], _re.S).group(1).strip()
    html = html[:i] + f'<p class="opening">{opening}</p><details id="legend" class="hero-go"><summary class="btn go">נצא לדרך</summary><nav class="terr-doors lg-doors hero-legend" aria-label="עמודי האתר">{doors(ctx)}</nav></details>' + html[j:]
    html = html.replace('</head>', '<style>.hero .opening{max-width:54ch;margin-top:clamp(12px,2vw,20px);line-height:1.75;font-weight:300;opacity:.92}.hero-go{margin-top:clamp(18px,3vw,30px)}.hero-go>summary{list-style:none;display:inline-flex;cursor:pointer}.hero-go>summary::-webkit-details-marker{display:none}.hero-go>summary::after{content:"↓";margin-inline-start:10px;transition:transform .3s}.hero-go[open]>summary::after{transform:rotate(180deg)}.hero-legend{margin-top:clamp(16px,2.6vw,26px)}@media (min-width:760px){.hero-legend .doors{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>\n</head>', 1)
    return html.replace('<nav class="spine" aria-label="בעמוד הזה">', '<nav class="spine" aria-label="בעמוד הזה"><a href="#legend"><i></i><span>נצא לדרך</span></a>', 1)


WHY_CSS = ('<style>.why .lineage{list-style:none;margin:0;padding:0;display:grid;gap:clamp(14px,2vw,22px);counter-reset:ln}'
           '.why .lineage li{position:relative;padding:22px 22px 20px;border-radius:var(--r);background:var(--surface);border:1px solid var(--line);counter-increment:ln}'
           '.why .lineage li::before{content:counter(ln);display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;border:1.5px solid var(--gold);color:var(--gold-t);font:500 .95rem var(--f-sans);margin-bottom:12px}'
           '.why .lineage li:last-child{border-color:var(--gold);box-shadow:var(--glow)}'
           '.why .lineage h3{margin:0 0 6px}.why .lineage p{margin:0;color:var(--ink-2);line-height:1.7}'
           '.why .lineage .why-src{margin-top:10px;font-size:.8rem;color:var(--muted);line-height:1.55}'
           '.why .lineage .why-src span[lang]{display:block;margin-top:4px;text-align:right;opacity:.85}'
           '.why .why-close{max-width:46ch;margin:clamp(26px,4vw,40px) 0 10px;font-size:clamp(1.12rem,1.8vw,1.32rem);line-height:1.6}'
           '.why .why-close strong{font-weight:500}'
           '@media (min-width:760px){.why .lineage{grid-template-columns:repeat(3,minmax(0,1fr))}'
           '.why .lineage li:not(:last-child)::after{content:"";position:absolute;top:36px;inset-inline-end:calc(-1 * clamp(14px,2vw,22px));width:clamp(14px,2vw,22px);border-top:1.5px dashed var(--gold)}}</style>\n</head>')


def p_home_why(ctx):
    """Why the Ecosystemic Flaneur (author's text, condensed 24.11): modern, digital, ecosystemic. Right after the hero, before the two paths."""
    html = p_home_legend(ctx)
    s = W.soup('index.html')
    sec = s.select_one('#why')
    # a stage may carry a quiet source line after its text (Featherstone for the digital flâneur, 27.11)
    items = ''.join(f'<li class="rv"><h3>{W.txt(li.select_one("h3"))}</h3><p>{W.inner(li.select_one("p"))}</p>'
                    + (f'<p class="why-src">{W.inner(li.select_one("p.quiet"))}</p>' if li.select_one("p.quiet") else '') + '</li>'
                    for li in sec.select('.lineage li'))
    more = sec.select_one('.quiet a')
    block = W.seam('sw') + W.section('why', f'''<div class="sec-h rv"><p class="kick">{W.txt(sec.select_one(".kicker"))}</p><h2 id="why-h">{W.txt(sec.select_one("h2"))}</h2></div>
<ol class="lineage">{items}</ol>
<p class="why-close rv">{W.inner(sec.select_one(".why-close"))}</p>
<p class="quiet small"><a href="{ctx.link(more["href"], "")}">{W.txt(more)}</a></p>''', cls='why', label='why-h')
    i = html.index('<section class="hero'); j = html.index('</section>', i) + len('</section>')
    html = html[:j] + '\n' + block + html[j:]
    html = html.replace('</head>', WHY_CSS, 1)
    return html.replace('<a href="#paths"><i></i>', '<a href="#why"><i></i><span>למה המשוטט האקוסיסטמי</span></a><a href="#paths"><i></i>', 1)


TRACK_CSS = ('<style>.track .status{display:inline-block;align-self:flex-start;font-size:.82rem;line-height:1.5;padding:4px 12px;border-radius:14px;border:1px solid var(--line);color:var(--ink-2);margin:2px 0 4px}'
             '.t-dl{margin:6px 0 0;display:grid;gap:10px}.t-dl div{display:grid;gap:2px}.t-dl dt{font-size:.82rem;letter-spacing:.02em;color:var(--gold-t)}'
             '.t-dl dd{margin:0;line-height:1.65;color:var(--ink-2)}#start ul{margin:12px 0 14px;padding-inline-start:1.2em;line-height:1.8}</style>\n</head>')


HOME_WORK_CSS = ('<style>.hero .promise{font-weight:500;margin-top:clamp(10px,1.6vw,16px);color:var(--gold)}'
                 '.hero .anchor{margin-top:clamp(10px,1.6vw,16px);letter-spacing:.02em;opacity:.9}'
                 '.hero .hero-acts{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;margin-top:clamp(18px,3vw,30px)}.hero .hero-acts .hero-go{margin-top:0;flex-basis:100%}'
                 '.cards.tracks .track{display:flex;flex-direction:column}.cards.tracks .track .btns{margin-top:auto;padding-top:14px}'
                 '.research-line{margin-top:22px}.audiences{max-width:68ch;line-height:1.75;margin-bottom:22px}</style>\n</head>')


def p_home_work(ctx):
    """Work with us (30.11): the promise and the anchor in the hero, two quiet ways in beside the legend."""
    html = p_home_why(ctx)
    k = '<p class="lead" style="font-size:1.35em">שוטטות — מצב של היות בעולם.</p>'
    assert k in html
    html = html.replace(k, k + '<p class="promise">לראות מבעד לרעש. להבחין באפשרויות. ליצור תנועה.</p>', 1)
    i = html.index('<p class="opening">'); j = html.index('</p>', i)
    html = html[:j] + ' מתוך המפגש הזה צומחת היכולת להבחין: לראות מעבר לרעש ולדפוסים המוכרים, ולהפוך את מה שמתגלה לאפשרויות חדשות.</p><p class="anchor">מקשיבים. משתתפים. מבחינים. יוצרים.' + html[j:]
    i = html.index('<details id="legend" class="hero-go">'); j = html.index('</details>', i) + len('</details>')
    html = (html[:i] + f'<div class="hero-acts">{html[i:j]}<a class="btn" href="{ctx.to("method")}">להכיר את הגישה</a><a class="btn" href="{ctx.to("academy")}">לעבוד איתנו</a></div>' + html[j:])
    html = html.replace('<details id="legend" class="hero-go">', '<details id="legend" class="hero-go" style="order:3">', 1)
    return html.replace('</head>', HOME_WORK_CSS, 1)


MAIL = 'info@osimkehila.co.il'
THREE_CSS = ('<style>'
             '.hero .promise{font-weight:500;margin-top:clamp(10px,1.6vw,16px);color:var(--gold)}'
             '.hero .opening{max-width:54ch;margin-top:clamp(12px,2vw,20px);line-height:1.75;font-weight:300;opacity:.92}'
             '.h3-hero .door-btns{display:none}.h3-hero .hero-fig{z-index:3}'
             '.h3-hero .wrap{min-height:0;padding-block:clamp(28px,4.4vw,56px) clamp(8px,1.6vw,18px)}'
             '.h3-hero .hero-fig{width:min(260px,62%)}'
             '#doors{padding-top:clamp(8px,1.6vw,18px)}#doors .sec-h{margin-bottom:clamp(14px,2vw,22px)}#doors h2{font-size:clamp(1.35rem,2.4vw,1.9rem)}'
             '@media (max-width:860px){.h3-hero .wrap{position:relative;padding-block:18px 6px;gap:4px}.h3-hero .hero-fig{position:absolute;top:30px;left:var(--gut,16px);width:96px;margin:0;order:0}.h3-hero .hero-text .lead{max-width:calc(100% - 100px)}.h3-hero .hero-cap{display:none}'
             '@media (max-width:380px){.h3-hero .hero-fig{width:80px;top:30px}}.h3-hero .kick{margin-bottom:4px}.h3-hero .promise{margin-top:12px;line-height:1.55}'
             '.h3-hero .door-btns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px}.h3-hero .door-btns .btn{justify-content:center;text-align:center;padding-inline:6px;white-space:nowrap}'
             '.h3-hero h1{font-size:clamp(2.2rem,11vw,2.9rem)}.h3-hero .lead{margin-top:10px}.h3-hero .opening{margin-top:10px;line-height:1.65}'
             '.doors3 .card{padding:16px 18px;gap:6px}.doors3 h3{font-size:1.35rem}.doors3 .btns{padding-top:4px}}'
             '.doors3{display:grid;gap:clamp(14px,2vw,22px)}@media (min-width:860px){.doors3{grid-template-columns:repeat(3,minmax(0,1fr))}}'
             '.doors3 .card{display:flex;flex-direction:column;gap:10px}.doors3 h3{margin:0;font-size:clamp(1.5rem,2.4vw,1.9rem)}'
             '.doors3 .who{margin:0;color:var(--ink-2);line-height:1.65}.doors3 .sub{display:flex;flex-wrap:wrap;gap:6px 16px;margin:4px 0 0;padding:0;list-style:none}'
             '.doors3 .btns{margin-top:auto;padding-top:8px}'
             '.anchor4{display:grid;gap:12px;margin:18px 0 6px;padding:0;list-style:none}@media (min-width:760px){.anchor4{grid-template-columns:repeat(4,minmax(0,1fr))}}'
             '.anchor4 li{padding:16px 18px;border-radius:var(--r);border:1px solid var(--line);background:var(--surface)}.anchor4 b{display:block;font-size:1.15rem;margin-bottom:4px;color:var(--gold-t)}'
             '.anchor4 span{color:var(--ink-2);line-height:1.6}'
             '.win{display:grid;gap:clamp(18px,3vw,36px);align-items:start}@media (min-width:860px){.win{grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)}}'
             '.win .mini{display:grid;gap:12px}@media (min-width:640px){.win .mini{grid-template-columns:repeat(3,minmax(0,1fr))}}'
             '.win .mini .card{padding:16px 18px;text-decoration:none;color:inherit}.win .mini h4{margin:0 0 6px;font-size:1.05rem}.win .mini p{margin:0;color:var(--ink-2);line-height:1.6;font-size:.95rem}'
             '.win .mini.one{grid-template-columns:minmax(0,1fr)}'
             '.status{display:inline-block;font-size:.8rem;padding:3px 10px;border-radius:999px;border:1px solid var(--line);color:var(--ink-2);margin-top:10px}'
             '.q-big{font-size:clamp(1.2rem,2vw,1.45rem);line-height:1.55;max-width:40ch;margin:0 0 14px}'
             '</style>\n</head>')


FIELD_CSS = ('<style>.fw{display:grid;gap:0;margin-top:clamp(22px,3.4vw,40px);border-radius:var(--r);overflow:hidden;border:1px solid var(--line);background:var(--surface);text-decoration:none;color:inherit}'
             '@media (min-width:860px){.fw{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}}'
             '.fw img{display:block;width:100%;height:100%;object-fit:cover;aspect-ratio:92/50}'
             '.fw .fw-t{padding:clamp(18px,2.6vw,30px);display:flex;flex-direction:column;gap:10px;justify-content:center}'
             '.fw h3{margin:0;font-size:clamp(1.4rem,2.2vw,1.8rem)}.fw p{margin:0;color:var(--ink-2);line-height:1.7}'
             '.fw:hover,.fw:focus-visible{border-color:var(--gold)}.fw .btn{align-self:flex-start}</style>\n</head>')


def field_window(ctx):
    """The word field, the curious visitor's favourite way in (creator 30.11): a window with a glimpse of the field itself."""
    return (f'<a class="fw rv" href="{ctx.to("field")}"><img src="{ctx.img}field-window.jpg" alt="שדה המילים: מילים, הוגים ומקומות מפוזרים סביב הדמות ההולכת" width="920" height="500" loading="lazy">'
            '<span class="fw-t"><span class="kick">לשוטט בין מילים</span><h3>שדה המילים</h3>'
            '<p>מושגים, מקומות והוגים, פזורים כמו כוכבים. אין כאן סדר אחד: גוררים, מתקרבים ונוגעים במילה שמושכת אתכם, ומשם ממשיכים.</p>'
            '<span class="btn go">להיכנס לשדה</span></span></a>')


def story_invite(ctx):
    """The story of the way belongs to discovery too (creator 30.11): an invitation from the discover door, the full story stays in one place."""
    src = W.soup('index.html').select_one('#journey')
    return (f'<div class="story-inv rv"><p class="kick">{W.txt(src.select_one(".kicker")).split("·")[-1].strip()}</p><h3>{W.txt(src.select_one("h2"))}</h3>'
            f'<p>{W.inner(src.select_one(".h-lead"))}</p>'
            f'<p class="btns"><a class="btn" href="{ctx.link("academy/#story", "")}">לסיפור המסע המלא</a></p></div>')


STORY_CSS = ('<style>.story-inv{margin-top:clamp(22px,3.4vw,40px);padding:clamp(18px,2.6vw,30px);border-radius:var(--r);border:1px dashed var(--line-2,var(--line));max-width:72ch}'
             '.story-inv h3{margin:4px 0 8px;font-size:clamp(1.3rem,2vw,1.6rem)}.story-inv p{margin:0;color:var(--ink-2);line-height:1.75}.story-inv .btns{margin-top:14px}</style>\n</head>')


def p_home_three(ctx):
    """Three energies, three doors, one idea (creator 30.11): the home page orients; the long explanations live behind the doors."""
    s = W.soup('index.html')
    labels = [W.txt(t) for t in s.select('.h-hero svg text')] or ['רחוב', 'משחק', 'שאלה', 'שולחן משותף', 'הקשבה', 'חלום', 'שכונה', 'מפגש']
    text = ('<p class="kick ltr" lang="en">The Ecosystemic Flâneur</p><h1><span class="under">המשוטט</span></h1>'
            '<p class="lead" style="font-size:1.35em">שוטטות — מצב של היות בעולם.</p>'
            '<p class="promise">לראות מבעד לרעש. להבחין באפשרויות. ליצור תנועה.</p>'
            '<p class="opening">גישה שמזמינה לעצור לפני שיודעים, להקשיב ולהבחין במה שמתגלה: ברחוב, בקהילה ובארגון. אפשר להיכנס אליה בשלוש דרכים.</p>'
            f'<nav class="door-btns" aria-label="שלוש דלתות"><a class="btn" href="{ctx.to("journey")}">לגלות</a><a class="btn" href="{ctx.to("research")}">להעמיק</a><a class="btn" href="{ctx.to("academy")}">לעבוד איתנו</a></nav>')
    body = W.hero(ctx, 'home', labels, text, inner_cls='h3-hero', anchor='.28,.78', density=1.15)

    def href(k):
        return ctx.link(k, '') if '#' in k else ctx.to(k)
    cards = [
        ('לגלות', 'למי שנמשך לסקרנות, להליכה לאיבוד ולמפגש פתוח עם העולם.',
         [('try', 'עשר דקות ראשונות'), ('the-wanderer', 'המשוטט'), ('field', 'שדה המילים')], ('journey', 'לצאת לשוטט')),
        ('להעמיק', 'למי שמבקש את המקורות: הפלנר, המחקר והרעיונות שמאחורי הגישה.',
         [('method', 'הגישה לעומק'), ('library', 'הספרייה'), ('echoes', 'הדים'), ('research/sources', 'מקורות')], ('research', 'לבית המחקר')),
        ('לעבוד איתנו', 'לארגונים, רשויות, בתי ספר וקהילות שמחפשים דרך חדשה לפעול.',
         [('academy/#offer-inspire', 'השראה והתנסות'), ('academy/#offer-learn', 'למידה והכשרה'), ('academy/#offer-apply', 'יישום וליווי')], ('academy', 'מה אפשר לעשות יחד')),
    ]
    dc = ''
    for name, who, subs, (gk, gl) in cards:
        sub = ''.join(f'<li><a class="more" href="{href(k)}">{t}</a></li>' for k, t in subs)
        dc += (f'<article class="card"><h3>{name}</h3><p class="who">{who}</p><ul class="sub">{sub}</ul>'
               f'<div class="btns"><a class="btn go" href="{ctx.to(gk)}">{gl}</a></div></article>')
    body += W.section('doors', '<div class="sec-h"><p class="kick">שלוש דלתות, גישה אחת</p><h2 id="doors-h">מאיפה תרצו להיכנס?</h2></div>'
                                     f'<div class="doors3">{dc}</div>', label='doors-h')

    anchor = [('מקשיבים.', 'משהים את מה שחושבים שיודעים, ויוצאים מהאוטומט.'), ('משתתפים.', 'נכנסים למקום ולמערכת, ולא רק מתבוננים מבחוץ.'),
              ('מבחינים.', 'רואים מבעד לרעש את מה שלא היה גלוי.'), ('יוצרים.', 'הופכים את מה שהתגלה לאפשרות ולפעולה.')]
    al = ''.join(f'<li class="rv"><b>{a}</b><span>{b}</span></li>' for a, b in anchor)
    body += W.seam('c4') + W.section('common', '<div class="sec-h rv"><p class="kick">מה משותף לשלוש הדלתות</p><h2 id="common-h">מקשיבים. משתתפים. מבחינים. יוצרים.</h2></div>'
                                     f'<ol class="anchor4">{al}</ol><p class="quiet small"><a class="more" href="{ctx.to("flaneur")}">הגישה בקצרה</a></p>',
                                     cls='alt', label='common-h')

    why = s.select_one('#why')
    st = ''.join(f'<article class="card rv"><h4>{W.txt(li.select_one("h3"))}</h4><p>{W.inner(li.select_one("p"))}</p></article>'
                 for li in why.select('.lineage li'))
    close = why.select_one('.why-close')
    body += W.seam('w1') + W.section('discover', '<div class="win"><div class="sec-h rv"><p class="kick">לגלות</p>'
                                     f'<h2 id="discover-h">{W.txt(why.select_one("h2"))}</h2>'
                                     + (f'<p class="lead">{W.inner(close)}</p>' if close else '') +
                                     f'<div class="btns"><a class="btn go" href="{ctx.to("try")}">עשר דקות ראשונות</a><a class="more" href="{ctx.to("the-wanderer")}">לפגוש את המשוטט</a></div></div>'
                                     f'<div class="mini">{st}</div></div>' + field_window(ctx) + story_invite(ctx), label='discover-h')

    body += W.seam('w2') + W.section('deep', '<div class="win"><div class="sec-h rv"><p class="kick">להעמיק</p><h2 id="deep-h">שאלה פתוחה, לא ממצא</h2>'
                                     '<p class="q-big">האם שהייה באי־ידיעה, בלי מטרה קבועה מראש, יכולה להיות מקור לידע חדש, וכיצד?</p>'
                                     f'<div class="btns"><a class="btn go" href="{ctx.to("research")}">לבית המחקר</a><a class="more" href="{ctx.to("research/sources")}">מקורות</a><a class="more" href="{ctx.to("library")}">הספרייה</a></div></div>'
                                     '<div class="mini one"><article class="card rv"><h4>העמדה</h4><p>עצירה · אי־ידיעה · התבוננות · הקשבה</p></article>'
                                     '<article class="card rv"><h4>המהלך היוצר</h4><p>הקשבה ← השתתפות ← הבחנה ← יצירה</p></article>'
                                     '<p class="quiet small">שני רבדים של גישה מתפתחת, ולא פרוטוקול מחקרי מגובש.</p></div></div>', cls='alt', label='deep-h')

    tracks = [('offer-inspire', 'השראה והתנסות', 'לצאת מתקיעות, לראות אחרת ולגלות אפשרויות חדשות.', 'אפשר להזמין כיום'),
              ('offer-learn', 'למידה והכשרה', 'לרכוש דרך וכלים ליצירתיות, חקירה והובלת תהליכים במצבים מורכבים.', 'סדנאות למידה: כיום · הכשרה מקיפה: בבנייה'),
              ('offer-apply', 'יישום וליווי', 'לפתוח אפשרויות במצבים תקועים, לחשוף ידע מקומי ולייצר תנועה ופעולה משותפת.', 'אפשר להזמין כיום')]
    tc = ''.join(f'<a class="card rv" href="{ctx.link("academy/#" + a, "")}"><h4>{n}</h4><p>{pr}</p><span class="status">{stt}</span></a>'
                 for a, n, pr, stt in tracks)
    body += W.seam('w3') + W.section('work', '<div class="win"><div class="sec-h rv"><p class="kick">לעבוד איתנו</p><h2 id="work-h">שלושה מסלולים</h2>'
                                     '<p class="lead">לא שוטטות כפעילות בפני עצמה, אלא דרך לראות מעבר לרעש ולדפוסים המוכרים, להתמודד עם שאלות ואתגרים וליצור אפשרויות חדשות.</p>'
                                     f'<div class="btns"><a class="btn go" href="{ctx.to("academy")}">מה אפשר לעשות יחד</a></div></div><div class="mini">{tc}</div></div>'
                                     '<p class="quiet small" style="margin-top:22px">עושים קהילה הוא ציר יישומי עצמאי שנולד מתוך הגישה: תהליכים משתתפים, ובמקרים המתאימים גם מפות קהילתיות חיות. '
                                     '<a class="more" href="https://osimkehila.co.il/">לאתר עושים קהילה</a></p>', label='work-h')

    body += W.seam('ct') + W.section('contact', '<div class="sec-h rv"><p class="kick">יצירת קשר</p><h2 id="contact-h">ספרו לנו על המקום, על האנשים ועל השאלה</h2>'
                                     '<p class="lead">מתחילים בשיחה, מקשיבים לצורך ובונים יחד את המענה.</p></div>'
                                     f'<div class="btns"><a class="btn go" href="{ctx.link("academy/#request", "")}">לכתוב פנייה</a><a class="btn" href="mailto:{MAIL}">במייל</a></div>',
                                     cls='deep', label='contact-h')
    spine = [('doors', 'שלוש דלתות'), ('common', 'מה משותף'), ('discover', 'לגלות'), ('deep', 'להעמיק'), ('work', 'לעבוד איתנו'), ('contact', 'יצירת קשר')]
    html = W.page(ctx, 'המשוטט · The Ecosystemic Flâneur', '', body, spine)
    return html.replace('</head>', THREE_CSS.replace('</head>', '') + FIELD_CSS.replace('</head>', '') + STORY_CSS, 1)


W.BUILDERS[''] = p_home_three
if not LIVE_BUILD:
    W.BUILDERS['system'] = p_system


INSTALL = ('<div class="app-install" hidden><button type="button" aria-expanded="false">'
           '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="2" width="10" height="16" rx="2"/><path d="M10 6v6M7.5 9.5 10 12l2.5-2.5"/></svg>'
           'להוסיף את המנגנון למסך הבית</button><p class="app-how" hidden></p></div>')


def app_shell(html, ctx, key):
    up = '' if key == '' else '../' * (key.count('/') + 1)
    tags = (f'<link rel="icon" href="{up}favicon.ico" sizes="any">\n<link rel="icon" type="image/png" sizes="32x32" href="{up}img/app/favicon-32.png">\n'
            f'<link rel="icon" type="image/png" sizes="96x96" href="{up}img/app/favicon-96.png">\n'
            f'<link rel="manifest" href="{up}manifest.webmanifest">\n<meta name="theme-color" content="#0F2D4A">\n'
            f'<link rel="apple-touch-icon" href="{up}img/app/apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n'
            '<meta name="apple-mobile-web-app-title" content="המשוטט">\n')
    html = html.replace('</head>', tags + '</head>', 1)
    html = html.replace('</body>', f'<script src="{ctx.assets}app.js" defer></script>\n</body>', 1)
    if key == 'journey':
        i = html.find('<p class="lead">'); j = html.find('</p>', i) + 4
        html = html[:j] + INSTALL + html[j:]
    return html


def live_head(html, key):
    """Each page keeps what its source says to search engines and to link previews."""
    import re
    sp = os.path.join(SRC, key, 'index.html') if key else os.path.join(SRC, 'index.html')
    src = _open(sp, encoding='utf-8').read() if os.path.exists(sp) else '</head>'  # a page with no source (echoes) is public
    shead = src[:src.find('</head>')]
    html = html.replace(MARK, '')
    if key in PREVIEW_ONLY or key.startswith('library/'):
        return html                       # proposals stay noindex until approved; the catalogs follow the library (noindex)
    if NOINDEX not in shead.replace(MARK, ''):
        html = html.replace(NOINDEX + '\n', '', 1).replace(NOINDEX, '', 1)
    elif NOINDEX not in html:
        html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + NOINDEX, 1)
    if key in ('mechanism', 'research', 'en/research', 'research/sources', 'en/research/sources', 'architecture'):
        return html                       # these keep their whole source head
    keep = re.findall(r'<(?:meta (?:property|name)="(?:og:[^"]+|twitter:[^"]+)"[^>]*|link rel="(?:canonical|icon)"[^>]*)>', shead)
    desc = re.search(r'<meta name="description" content="([^"]*)">', shead)
    if desc:
        html = re.sub(r'<meta name="description" content="[^"]*">', lambda m: f'<meta name="description" content="{desc.group(1)}">', html, count=1)
    t = re.search(r'<title>(.*?)</title>', shead, re.S)
    if t:
        html = re.sub(r'<title>.*?</title>', lambda m: f'<title>{t.group(1)}</title>', html, count=1, flags=re.S)
    return html.replace('</title>', '</title>\n' + '\n'.join(keep), 1) if keep else html


# where to go next (creator 30.11): every page ends with one step behind each of the three doors
DISCOVER, DEEPEN, WORK = 'לגלות', 'להעמיק', 'לעבוד איתנו'
_W = ('academy', WORK, 'מה אפשר לעשות יחד')
CONTINUE = {
    'the-wanderer': [('journey', DISCOVER, 'לצאת לשוטט'), ('research', DEEPEN, 'לבית המחקר'), _W],
    'library': [('journey', DISCOVER, 'לצאת לשוטט'), ('research/sources', DEEPEN, 'מקורות'), _W],
    'try': [('journey', DISCOVER, 'למסע המלא'), ('flaneur', 'הגישה', 'הגישה בקצרה'), _W],
    'journey': [('the-wanderer', DISCOVER, 'לפגוש את המשוטט'), ('research', DEEPEN, 'לבית המחקר'), _W],
    'research': [('journey', DISCOVER, 'לצאת לשוטט'), ('research/sources', DEEPEN, 'מקורות'), _W],
    'research/sources': [('journey', DISCOVER, 'לצאת לשוטט'), ('echoes', DEEPEN, 'הדים'), _W],
    'method': [('journey', DISCOVER, 'לצאת לשוטט'), ('echoes', DEEPEN, 'הדים'), _W],
    'echoes': [('journey', DISCOVER, 'לצאת לשוטט'), ('research/sources', DEEPEN, 'מקורות'), _W],
    'academy': [('journey', DISCOVER, 'לצאת לשוטט'), ('research', DEEPEN, 'לבית המחקר'), ('flaneur', 'הגישה', 'הגישה בקצרה')],
    'flaneur': [('journey', DISCOVER, 'לצאת לשוטט'), ('research', DEEPEN, 'לבית המחקר'), _W],
}
CONT_CSS = ('<style>.cont{padding-block:clamp(26px,4vw,44px)}.cont h2{font-size:1rem;font-weight:500;margin:0 0 12px;color:var(--ink-2)}'
            '.cont ul{display:grid;gap:10px;margin:0;padding:0;list-style:none}@media (min-width:700px){.cont ul{grid-template-columns:repeat(3,minmax(0,1fr))}}'
            '.cont a{display:flex;flex-direction:column;gap:2px;padding:14px 18px;border-radius:var(--r);border:1px solid var(--line);background:var(--surface);text-decoration:none;color:inherit}'
            '.cont a:hover,.cont a:focus-visible{border-color:var(--gold)}.cont small{color:var(--gold-t);font-size:.8rem}.cont b{font-weight:500}</style>\n</head>')


def continue_strip(ctx, key):
    items = ''.join(f'<li><a href="{ctx.to(k)}"><small>{d}</small><b>{t}</b></a></li>' for k, d, t in CONTINUE[key])
    return f'<nav class="sec cont" aria-labelledby="cont-h"><div class="wrap"><h2 id="cont-h">להמשיך מכאן</h2><ul>{items}</ul></div></nav>\n'


JOURNEY_WAYS = (('try', 'עשר דקות ראשונות'), ('the-wanderer', 'המשוטט'), ('field', 'שדה המילים'))
COMMUNITY_MAIL = ('mailto:info@osimkehila.co.il?subject=%D7%A8%D7%A9%D7%99%D7%9E%D7%AA%20%D7%A2%D7%A0%D7%99%D7%99%D7%9F%3A%20'
                  '%D7%A7%D7%94%D7%99%D7%9C%D7%AA%20%D7%94%D7%9E%D7%A9%D7%95%D7%98%D7%98%D7%99%D7%9D')


def journey_hub(html, ctx):
    """/journey/ is the home of the "discover" door (creator 30.11): other ways in beside the mechanism, and an interest list for a future community."""
    k = '<p class="kick">המנגנון האדפטיבי</p>'
    assert k in html
    html = html.replace(k, '<p class="kick">לגלות</p>', 1)
    old = f'<p class="quiet small"><a href="{ctx.to("field")}">לפני היציאה אפשר לשוטט בשדה המילים</a></p>'
    ways = ' · '.join(f'<a href="{ctx.to(w)}">{t}</a>' for w, t in JOURNEY_WAYS)
    new = f'<p class="quiet small jr-ways">עוד דרכים לגלות: {ways}</p>'
    assert old in html, 'journey field line moved'
    html = html.replace(old, new, 1)
    community = ('<section class="sec alt" id="together" aria-labelledby="together-h"><div class="wrap"><div class="sec-h"><p class="kick">ביחד</p>'
                 '<h2 id="together-h">קהילה של משוטטים</h2>'
                 '<p class="lead">אנחנו מבקשים לבנות מרחב משותף למי שרוצים להמשיך לשוטט, להתנסות, ללמוד ולשתף. רוצים לשמוע כשהקהילה תתחיל להתגבש?</p></div>'
                 f'<div class="btns"><a class="btn" href="{COMMUNITY_MAIL}">להצטרף לרשימת העניין</a></div></div></section>\n')
    i = html.index('<section aria-label="השיחה עם המשוטט"')
    html = html[:i] + f'<section class="sec jr-field"><div class="wrap">{field_window(ctx)}</div></section>\n' + html[i:]
    html = html.replace('</head>', FIELD_CSS.replace('</head>', '') + '<style>.jr-field{padding-block:0 clamp(10px,2vw,20px)}.jr-field .fw{margin-top:0}</style>\n</head>', 1)
    html = html.replace('</head>', STORY_CSS, 1)
    story = f'<section class="sec" id="story-invite"><div class="wrap">{story_invite(ctx)}</div></section>\n'
    return html.replace('</main>', story + community + '</main>', 1)


def flaneur_layers(html, ctx):
    """/flaneur/ is the page all three doors share (creator 30.11): the two layers of the approach, then the three doors."""
    doors = ''.join(f'<a class="card rv" href="{ctx.to(k)}"><span class="k">דלת</span><h3>{n}</h3><p>{p}</p></a>' for k, n, p in (
        ('journey', 'לגלות', 'לשוטט, לקרוא, להתנסות.'), ('research', 'להעמיק', 'המחקר, המקורות והגישה לעומק.'), ('academy', 'לעבוד איתנו', 'סדנאות, למידה ותהליכים.')))
    sec = (W.seam('layers') + '<section class="sec alt" id="layers" aria-labelledby="layers-h"><div class="wrap"><div class="sec-h rv"><p class="kick">שני רבדים</p>'
           '<h2 id="layers-h">עמדה, ומהלך יוצר</h2></div>'
           '<div class="cards"><article class="card rv"><span class="k">העמדה</span><h3>עצירה · אי־ידיעה · התבוננות · הקשבה</h3><p>האופן שבו נכנסים: לפני שיודעים, מתוך קשב.</p></article>'
           '<article class="card rv"><span class="k">המהלך היוצר</span><h3>הקשבה ← השתתפות ← הבחנה ← יצירה</h3><p>מה שקורה כשנשארים: מהקשבה, דרך השתתפות והבחנה, אל יצירה.</p></article></div>'
           '<p class="quiet small" style="margin-top:14px">שבע התנועות משלימות את שני הרבדים, ואינן מקבילות להם אחת לאחת.</p>'
           '<div class="sec-h rv" style="margin-top:clamp(26px,4vw,44px)"><h2 id="doors-h">שלוש דלתות, גישה אחת</h2></div>'
           f'<div class="cards">{doors}</div></div></section>\n')
    return html.replace('</main>', sec + '</main>', 1)


def main():
    import shutil
    os.makedirs(ASSETS, exist_ok=True)
    if LIVE_BUILD:  # the world's scripts and styles are served from /assets/
        for f in ('field.js', 'circle.js', 'echoes.js', 'worlds.js', 'mech.css', 'b-skin.css', 'site-skin.css', 'app.js', 'try.js', 'drift.js', 'stars.js'):
            shutil.copy(os.path.join(HERE, '..', 'assets', f), os.path.join(ASSETS, f))
    base = fold(open(os.path.join(ROOT, 'preview', 'worlds', 'assets', 'worlds.css'), encoding='utf-8').read())
    layer = open(os.path.join(HERE, '..', 'assets', 'one.css'), encoding='utf-8').read()
    extra = open(os.path.join(HERE, '..', 'assets', 'one-pages.css'), encoding='utf-8').read()
    open(os.path.join(ASSETS, 'worlds.css'), 'w', encoding='utf-8').write(
        '/* generated by preview/one-world/_build/build.py from preview/worlds/assets/worlds.css + one.css + one-pages.css */\n' + base + layer + extra)
    open(os.path.join(ASSETS, 'chrome.css'), 'w', encoding='utf-8').write(W.chrome_css() + layer)
    for key, fn in W.BUILDERS.items():
        ctx = make_ctx(key)
        html = fn(ctx).replace(OLD_FONTS, OSIM_FONTS).replace('@@ECHOES@@', ctx.to('echoes'))
        for a, b in (('#112B48', '#0F2D4A'), ('#B65E3E', '#9A4E2C'), ('#C2902A', '#D4A72C'), ('#E8B54D', '#D4A72C'), ('#F0C66A', '#E6C056'), ('#5BBDB3', '#6DB8AF'), ('#FFF4D6', '#FFF3D2')):
            html = html.replace(a, b)
        if key == 'method':  # the echoes page is linked from the methodology page, under the five insights
            i = html.find('id="five"'); j = html.find('</div></section>', i)
            html = html[:j] + '<p class="echo-door rv"><a class="more" href="../echoes/">הדים: הוגים ומסורות שמשוחחים עם חמש התובנות</a></p>' + html[j:]
        if key == 'academy':  # a short form that drafts the request, sent by mail or copied (creator 12.11); the invite button leads to it
            html = re.sub(r'<a class="btn go" href="mailto:[^"]*">להזמנת סדנה', '<a class="btn go" href="#request">להזמנת סדנה', html, count=1)
            form = open(os.path.join(HERE, 'request_form.html'), encoding='utf-8').read()
            k = '<h2 id="contact-h">להזמין את המשוטט</h2></div>'
            assert k in html
            html = html.replace(k, k + form, 1)
            html = stars_story(html)
            html = html.replace('</head>', TRACK_CSS, 1)
        if key == '' and 'hero-legend' not in html and 'doors3' not in html:  # the home page invites a ten-minute try next to the mechanism (the legend now holds it)
            i = html.find('<div class="btns">'); j = html.find('</div>', i)
            html = html[:j] + f'<a class="btn" href="{ctx.to("try")}">שוטטות של 10 דקות</a>' + html[j:]
        # repository A: the flâneur-research additions are appended after the Stage 2 snapshot
        html = re.sub(r'(<script src="([^"]*)library/ideas-snapshot\.js"></script>)', r'\1\n<script src="\2library/ideas-flaneur.js"></script>', html)
        if key == 'journey':  # the journey recommends from both tool catalogs (16.11)
            k = f'<script src="{ctx.root}journey/knowledge.js"></script>'
            assert k in html
            html = html.replace(k, ''.join(f'<script src="{ctx.root}{f}"></script>\n' for f in CATALOG_JS[1:]) + k, 1)
        if key == 'journey':
            html = journey_hub(html, ctx)
        if key == 'flaneur':
            html = flaneur_layers(html, ctx)
        if key in CONTINUE:
            html = html.replace('</main>', continue_strip(ctx, key) + '</main>', 1).replace('</head>', CONT_CSS, 1)
        html = re.sub(r'(<script src="([^"]*)worlds\.js"></script>)', r'\1\n<script src="\2drift.js"></script>', html, count=1)  # still, twinkling stars on every page
        html = re.sub(r'((?:field|drift)\.js)(?=")', r'\1?v=still', html)  # no moving stars (creator 15.11): a fresh address so no browser keeps an old drifting copy
        html = live_head(html, key) if LIVE_BUILD else html.replace(MARK, '')
        if LIVE_BUILD and key in ('try', 'echoes') and 'rel="canonical"' not in html:  # indexed pages name their own address
            html = html.replace('</title>', f'</title>\n<link rel="canonical" href="https://ecosystemicflaneur.com/{key}/">', 1)
        if LIVE_BUILD:  # every page can be added to the home screen; the mechanism page invites it
            html = app_shell(html, ctx, key)
            up = '' if key == '' else '../' * (key.count('/') + 1)  # the home page also speaks English and French (creator 13.11)
            if key in ('research', 'en/research', 'research/sources', 'en/research/sources'):  # the research home and its bibliography have full English versions (creator 30.11)
                he_k = key[3:] if key.startswith('en/') else key
                he = '<b aria-current="true">עב</b>' if key == he_k else f'<a href="{up}{he_k}/" hreflang="he" lang="he">עב</a>'
                en = '<b aria-current="true">EN</b>' if key.startswith('en/') else f'<a href="{up}en/{he_k}/" hreflang="en" lang="en">EN</a>'
                html = html.replace('<button class="sky"', LANGS.format(he=he, en=en, fr=f'<a href="{up}fr/" hreflang="fr" lang="fr">FR</a>') + '<button class="sky"', 1)
            else:
                html = html.replace('<button class="sky"', LANGS.format(he='<b aria-current="true">עב</b>', en=f'<a href="{up}en/" hreflang="en" lang="en">EN</a>', fr=f'<a href="{up}fr/" hreflang="fr" lang="fr">FR</a>') + '<button class="sky"', 1)
            if key == '':
                html = html.replace('</head>', HREFLANG + '</head>', 1)
        path = os.path.join(OUT, key, 'index.html') if key else os.path.join(OUT, 'index.html')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w', encoding='utf-8').write(html)
        print('wrote', os.path.relpath(path, ROOT), len(html))
    if LIVE_BUILD:
        home_i18n()


# /academy/: the story of the way as a broken constellation (creator 13.11). The text stays word for word;
# only its form changes: scattered stations joined by a gold line that opens each one (assets/stars.js).
STARS = [(560, 1, -.6, 0), (470, .12, .8, 230), (520, .62, -1.1, 250), (440, 0, .5, 270), (540, .9, -.4, 240), (480, .28, 1, 260), (520, .75, -.8, 250), (500, .05, .6, 260)]


def stars_story(html):
    a = html.index('<section class="sec " id="path"')
    c = html.index('<section class="sec deep" id="contact"')
    b = html.rindex('<div class="seam"', a, c)
    old = html[a:b]
    secs = re.findall(r'<section class="sec[^"]*" id="(\w+)"[^>]*>(.*?)</section>', old, re.S)
    after = ''.join(W.seam(m.group(1)) + m.group(0) for m in re.finditer(r'<section class="sec[^"]*" id="(osim|vision)"[^>]*>.*?</section>', old, re.S))
    story = [x for x in secs if x[0] not in ('invite', 'osim', 'vision')]  # applied work and the long vision stay outside the story (30.11)
    invite = [x for x in secs if x[0] == 'invite'][0][1]
    n = len(story)

    def blocks(body):
        out = []
        for m in re.finditer(r'<(p|ul|blockquote)( class="[^"]*")?>(.*?)</\1>', body, re.S):
            t, cls, inner = m.group(1), m.group(2) or '', m.group(3)
            if 'lead' in cls:
                continue
            if t == 'ul':
                out.append(('ul', '<ul class="chips">' + inner.strip() + '</ul>'))
            elif t == 'blockquote':
                out.append(('q', '<blockquote class="quote">' + inner.strip() + '</blockquote>'))
            else:
                out.append(('p', '<p>' + inner.strip() + '</p>'))
        return out
    cards = []
    for i, (sid, body) in enumerate(story):
        h = re.search(r'<h2[^>]*>(.*?)</h2>', body)
        lead = re.search(r'<p class="lead">(.*?)</p>', body, re.S)
        bl = blocks(body)
        first = next(k for k, x in enumerate(bl) if x[0] == 'p')
        rest = ''.join(x[1] for k, x in enumerate(bl) if k != first)
        w, f, rot, gap = STARS[i % len(STARS)]
        dots = ''.join('<i class="on"></i>' if k <= i else '<i></i>' for k in range(n))
        head = (f'<h2 id="{sid}-h">{h.group(1)}</h2>' if h else '') + (f'<p class="st-lead">{lead.group(1).strip()}</p>' if lead else '')
        tog = (f'<div class="rest" id="{sid}-more"><div>{rest}</div></div><button type="button" class="tog" aria-expanded="false" aria-controls="{sid}-more">להמשיך לקרוא</button>') if rest else ''
        cards.append(f'<article class="star" id="{sid}" style="--w:{w}px;--f:{f};--rot:{rot}deg;--gap:{gap}px"><div class="card"><div class="count"><span class="num">{i + 1:02d} / {n:02d}</span><span class="dots" aria-hidden="true">{dots}</span></div>{head}{bl[first][1]}{tog}</div></article>')
    ih = re.search(r'<h2[^>]*>(.*?)</h2>', invite).group(1)
    il = re.search(r'<p class="lead">(.*?)</p>', invite, re.S).group(1).strip()
    rest_inv = invite[invite.index('</p>', invite.index('class="lead"')) + 4:]
    rest_inv = re.sub(r'</div></div>\s*$', '', rest_inv.strip())
    end = f'<div class="sj-end" id="invite"><div class="lamp" aria-hidden="true"></div><h2 id="invite-h">{ih}</h2><p class="lead">{il}</p>{rest_inv}</div>'
    new = ('<section class="sec vc-sec" id="path" aria-label="סיפור הדרך"><script>document.documentElement.classList.add("js-c")</script>'
           '<div class="vc" id="vc"><div class="wrap"><div class="lane"><svg class="trail" aria-hidden="true"></svg>'
           + ''.join(cards) + '<div class="tail"></div></div>' + end + '</div></div></section>')
    html = html[:a] + new + after + html[b:]
    src = re.search(r'<script src="([^"]*)worlds\.js"></script>', html).group(1)
    return html.replace('</body>', f'<script src="{src}stars.js"></script>\n</body>', 1)


# ---------- the home page in English and French (creator 13.11) ----------
LANGS = '<nav class="langs" aria-label="שפה · Language">{he}{en}{fr}</nav>'
HREFLANG = ('<link rel="alternate" hreflang="he" href="https://ecosystemicflaneur.com/">\n<link rel="alternate" hreflang="en" href="https://ecosystemicflaneur.com/en/">\n'
            '<link rel="alternate" hreflang="fr" href="https://ecosystemicflaneur.com/fr/">\n<link rel="alternate" hreflang="x-default" href="https://ecosystemicflaneur.com/">\n'
            '<meta property="og:locale:alternate" content="en_GB">\n<meta property="og:locale:alternate" content="fr_FR">\n')


def home_i18n():
    from bs4 import BeautifulSoup, Comment
    from i18n_home import HOME, JS
    src = open(os.path.join(OUT, 'index.html'), encoding='utf-8').read()
    for n, lang in ((0, 'en'), (1, 'fr')):
        s = BeautifulSoup(src, 'html.parser')
        missing = []
        for t in s.find_all(string=True):
            if isinstance(t, Comment) or t.parent.name in ('script', 'style'):
                continue
            x = t.strip()
            if not x or not re.search('[֐-׿]', x):
                continue
            if x in HOME:
                t.replace_with(t.replace(x, HOME[x][n]))
            else:
                missing.append(x)
        for el in s.find_all(True):
            for a in ('alt', 'aria-label', 'title', 'content', 'placeholder', 'data-labels', 'data-name', 'data-d'):
                v = el.get(a)
                if v and v in HOME:
                    el[a] = HOME[v][n]
            for a in ('href', 'src'):  # one folder deeper: every relative address climbs one step
                v = el.get(a)
                if v and not re.match(r'(https?:|mailto:|#|/|data:)', v):
                    el[a] = '../' + v
        s.html['lang'] = lang
        s.html['dir'] = 'ltr'
        for m in s.find_all('meta', attrs={'property': 'og:url'}):
            m['content'] = f'https://ecosystemicflaneur.com/{lang}/'
        for m in s.find_all('meta', attrs={'property': 'og:locale'}):
            m['content'] = {'en': 'en_GB', 'fr': 'fr_FR'}[lang]
        others = [c for k, c in (('he', 'he_IL'), ('en', 'en_GB'), ('fr', 'fr_FR')) if k != lang]
        for m, c in zip(s.find_all('meta', attrs={'property': 'og:locale:alternate'}), others):
            m['content'] = c
        for m in s.find_all('link', attrs={'rel': 'canonical'}):
            m['href'] = f'https://ecosystemicflaneur.com/{lang}/'
        langs = s.find('nav', class_='langs')
        if langs:
            langs.clear()
            for code, href, label in (('he', '../', 'עב'), ('en', '../en/', 'EN'), ('fr', '../fr/', 'FR')):
                if code == lang:
                    tag = s.new_tag('b'); tag['aria-current'] = 'true'
                else:
                    tag = s.new_tag('a', href=href); tag['hreflang'] = code; tag['lang'] = code
                tag.string = label
                langs.append(tag)
        out = str(s)
        out = out.replace('href="../research/', 'href="../en/research/')  # the research home has its own English page (30.11)
        words = json.dumps({k: v[n] for k, v in JS.items()}, ensure_ascii=False)
        out = out.replace('<script src="../assets/worlds.js">', f'<script>window.EF_I18N={words};</script>\n<script src="../assets/worlds.js">', 1)
        path = os.path.join(OUT, lang, 'index.html')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w', encoding='utf-8').write(out)
        print('wrote', os.path.relpath(path, ROOT), len(out), 'untranslated:', missing)


if __name__ == '__main__':
    main()
