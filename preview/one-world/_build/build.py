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
import participate as PT  # noqa: E402

LIVE_BUILD = '--live' in sys.argv
PREVIEW_ONLY = ('journey/harvest', 'journey/collect', 'gifts/admin')  # pages built noindex (/try/ approved 1.11). The harvest space is a tool reached from an invitation, not a page to find (06.12)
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
W.TERR = [(k, {'journey': 'לצאת לשוטט', 'method': 'הגישה'}.get(k, t), *r) for k, t, *r in W.TERR]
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
W.DIRS = {'w': {'name': 'עולם אחד', 'en': 'One World', 'sky': 'night'}}  # the site opens by night (creator 09.12 evening: day was tried for a few hours and was harder to read)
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
<p class="echo-door rv"><a class="more" href="{ctx.to('method')}#five">חזרה לחמש התובנות, בעמוד הגישה</a></p>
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
<div><dt><b>תווית עליונה</b>Heebo 400 · 16px · .04em<br>English 14px · .14em</dt><dd><p class="kick" style="margin:0">הגישה <span class="en">· The Approach</span></p></dd></div>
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
<figure class="try-poem"><blockquote><p>אֶפְשָׁר הָיָה לִרְאוֹת אֶת הָעוֹלָם כִּמְשַׁגֵּעַ<br>וְאִלּוּ אֲנִי עָשִׂיתִי בּוֹ שִׁמּוּשׁ יוֹמְיוֹמִי.</p></blockquote>
<figcaption>ויסלבה שימבורסקה, "הסח הדעת" (מתוך השיר), תרגום: רפי וייכרט</figcaption></figure>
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
<p class="try-next">משהו שגילית בדרך יכול להיות מתנה גם למישהו אחר: <a class="more" href="{ctx.to('participate', '#gift')}">לשתף מתנה</a></p>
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
    text = f'<p class="kick">הספרייה</p><h1>{W.txt(h.select_one("h1"))}</h1><p class="lead">שני אוספים נפרדים של כלים, לשתי מטרות שונות. אפשר לעיין, לחפש ולפתוח כל כלי במלואו, גם בלי לצאת למסע.</p>'
    body = W.hero(ctx, 'library', ['מבט', 'שאלה', 'שולחן משותף', 'הקשבה', 'נקודת מבט', 'חלום'], text, anchor='.3,.7')
    doors = (f'<a class="card rv cat-door" id="door-toolbox" href="toolbox/"><span class="k">לבד או בקבוצה</span><h3>ארגז הכלים של המשוטט</h3>'
             f'<p>כלים להתבוננות ולתפיסה, לנקודות מבט, לחשיבה ולחקירת מקומות, לדפוסים ולסיפורים נסתרים. ולצידם התרגולים הקצרים שהמסע משבץ בדרך.</p>'
             f'<span class="cat-n" data-count="toolbox"></span></a>'
             f'<a class="card rv cat-door" id="door-participatory" href="participatory/"><span class="k">לקבוצה</span><h3>כלים השתתפותיים</h3>'
             f'<p>כלים ומתודולוגיות שמעוררים תבונה קולקטיבית: הקשבה ושיח, חקירה משותפת, זיהוי נכסים וצרכים, פיתוח יוזמות והחלטה משותפת. כל כלי עם שם מי שפיתח אותו.</p>'
             f'<span class="cat-n" data-count="participatory"></span></a>')
    body += W.section('doors', f'<div class="sec-h rv"><p class="kick">שני אוספים</p><h2 id="doors-h">מה אפשר לקחת לדרך</h2>'
                      f'<p class="lead">ארגז הכלים של המשוטט עוזר לצאת אל העולם: להתבונן, לשים לב, לחקור ולגלות, לבד או עם אחרים. הכלים ההשתתפותיים עוזרים למנחים לארח מפגש, להשמיע קולות רבים, ליצור ידע משותף ולפעול יחד.</p>'
                      f'<p class="quiet">למשל: קהילה יוצאת לשוטט בשכונה עם תרגולים מארגז הכלים, וחוזרת למפגש מונחה שבו קפה עולם עוזר לעבד את הגילויים וליצור ידע משותף. את העקבות שהמשתתפים הביאו אפשר לפרוש על קיר אחד ב<a href="../journey/harvest/">קציר המשותף</a>.</p></div>'
                      f'<div class="cards cat-doors">{doors}</div>', label='doors-h')
    c = s.select_one('#journeys')
    ct = [p for p in c.select('p') if len(W.txt(p)) > 60][:2]
    body += W.seam('journeys') + W.section('journeys', f'''<div class="sec-h rv"><p class="kick">ג</p><h2 id="journeys-h">{W.txt(c.select_one("h2"))}</h2>{''.join(f'<p class="lead">{W.txt(p)}</p>' for p in ct[:1])}</div>
<div class="cards"><a class="card rv" href="{ctx.to('journey')}"><span class="k">לצאת לשוטט</span><h3>שוטטות אישית ושוטטות משתתפת</h3><p>{W.txt(ct[1]) if len(ct) > 1 else ''}</p><p class="quiet small">בשוטטות אישית המסע מציע תרגולים מארגז הכלים. בשוטטות משתתפת הוא מציע גם כלי השתתפותי לכל מפגש.</p></a></div>''', cls='deep', label='journeys-h')
    js = catalog_scripts(ctx) + ('<script>(function(){var m=/^#(pr|tl)-(.+)$/.exec(location.hash);if(m){location.replace((m[1]==="pr"?"toolbox/":"participatory/")+"#t-"+m[2]);return}if(location.hash==="#ideas"||location.hash==="#tools"){location.replace(location.hash==="#ideas"?"toolbox/":"participatory/");return}'
                                 'var C=window.EF_CATALOG;if(!C)return;[].forEach.call(document.querySelectorAll("[data-count]"),function(e){var a=C.all(e.dataset.count),t=a.filter(function(r){return!r.practice}).length;'
                                 'e.textContent=e.dataset.count==="toolbox"?t+" כלים · "+(a.length-t)+" תרגולים קצרים":t+" כלים ומתודולוגיות"})})()</script>\n')
    return W.page(ctx, 'הספרייה', 'ספריית הכלים של המשוטט: ארגז הכלים של המשוטט, כלים השתתפותיים ותבניות מסע.', body,
                  [('doors', 'שני קטלוגים'), ('journeys', 'תבניות מסע')], extra_js=js)


CATALOGS = {
    'toolbox': {'name': 'ארגז הכלים של המשוטט', 'other': 'participatory',
                'lead': 'כלים לשוטטות לבד או בקבוצה: להתבונן ולקלוט, לשנות נקודת מבט, לחשוב ולהרהר, לחקור מקומות ולגלות דפוסים וסיפורים נסתרים. לצד הכלים נמצאים כאן גם התרגולים הקצרים שהמסע משבץ בדרך.',
                'ph': 'חיפוש: שם, כוונה, הקשר, מילה', 'labels': ['מבט', 'חושים', 'שאלה', 'נקודת מבט', 'דפוס', 'סיפור', 'רעיון']},
    'participatory': {'name': 'כלים השתתפותיים', 'other': 'toolbox',
                      'lead': 'כלים ומתודולוגיות לקבוצה ולקהילה: הנחיה, הקשבה ושיח, חקירה משותפת, השתתפות, זיהוי נכסים וצרכים, פיתוח רעיונות ויוזמות והחלטה משותפת. כל כלי מופיע עם שם מי שפיתח אותו.',
                      'ph': 'חיפוש: שם, כיוון, כוונה, מילה', 'labels': ['שולחן משותף', 'הקשבה', 'מעגל', 'שיחה', 'חלום', 'יוזמה']},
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
<div class="tl-pur cv-cats" role="group" aria-label="{"כיוון" if col == "participatory" else "תחום"}"></div>
<div class="tl-pur cv-users" role="group" aria-label="למי"></div>
<div class="tl-pur cv-scales" role="group" aria-label="היקף"></div>
<ol class="cv-list"></ol>
<noscript><p>הקטלוג נפתח עם JavaScript.</p></noscript>
</div>
<article class="cv-detail" hidden></article>
</div>''', label=None)
        body += W.seam('cat-end-' + col) + W.section('cat-more', f'''<div class="cards"><a class="card rv" href="{ctx.to('journey')}"><span class="k">לצאת לשוטט</span><h3>לתת למשוטט להציע כלי</h3><p>מספרים על המקום ועל הכוונה, והמסע מציע את מה שיכול לשרת את הרגע. לפעמים ההצעה הטובה היא בלי כלי נוסף.</p></a><a class="card rv" href="../{m["other"]}/"><span class="k">הקטלוג השני</span><h3>{o["name"]}</h3><p>{o["lead"].split(":")[0]}.</p></a></div>''', cls='deep')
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
# 06.12 (creator's brief): the site is read through six places. One conceptual language (the approach, with the seven
# movements), one practical entrance (לצאת לשוטט, three ways to begin), the word field as its own space, the library with
# its two distinct collections, and research with the academy. The five stages are no longer a way in.
DOORS = [('the-wanderer', 'המשוטט', 'מיהו המשוטט', ()),
         ('method', 'הגישה', 'המבט האקוסיסטמי ושבע התנועות', (('flaneur', 'בקצרה'), ('echoes', 'הדים'))),
         ('field', 'שדה המילים', 'לשוטט בין רעיונות, לפני היציאה, במהלכה או אחריה', ()),
         ('journey', 'לצאת לשוטט', 'טעימה ראשונה, שוטטות אישית או משתתפת', ()),
         ('library', 'הספרייה', 'שני אוספים נפרדים של כלים', (('library/toolbox', 'ארגז הכלים של המשוטט'), ('library/participatory', 'כלים השתתפותיים'))),
         ('academy', 'מחקר ואקדמיה', 'רקע, מקורות ועבודה משותפת', (('research', 'בית המחקר'),))]
DOOR_OF = {k: k for k, *_ in DOORS}
DOOR_OF.update({sk: k for k, _, _, subs in DOORS for sk, _ in subs})
DOOR_OF.update({'try': 'journey', 'mechanism': 'journey', 'five-stages': 'journey', 'en/research': 'academy',
                'research/sources': 'academy', 'en/research/sources': 'academy', 'journey/harvest': 'journey', 'journey/collect': 'journey'})
_footer_doors = W.footer


def footer_one_entrance(ctx):
    """One entrance (19.11): the footer no longer offers the five stages as a separate way in."""
    return _footer_doors(ctx).replace(f'<a href="{ctx.to("mechanism")}">מסע בחמישה שלבים</a>', '', 1)


W.footer = footer_one_entrance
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
    return W.section('legend', f'''<div class="sec-h"><p class="kick">כל העמודים</p><h2 id="legend-h">ארבע דלתות למשוטט</h2></div>
<div class="terr-doors lg-doors">{doors(ctx)}</div>''', cls='legend', label='legend-h')


def p_home_legend(ctx):
    html = p_home(ctx)
    # first screen = the name, the statement and the orientation legend (creator 12.11); the duplicate lines and buttons give way to it
    i = html.index('<p class="sub" style="opacity:.85">'); j = html.index('</div>', html.index('<div class="btns">', i)) + len('</div>')
    # under the statement, one opening paragraph: what wandering is and who the Wanderer is (creator 13.11, the short version)
    import re as _re
    opening = _re.search(r'<p class="sub">(.*?)</p>', html[i:j], _re.S).group(1).strip()
    # 06.12 (creator): the first screen opens with questions, and ends with one invitation; the opening paragraph moves to "why"
    qs = ('<div class="hero-qs"><p class="hq">מתי בפעם האחרונה הלכת לאיבוד?</p>'
          '<p class="hq">כיצד אפשר לשחרר את המוכר לנו, ולקבל מתנה שעכשיו איננו יכולים לדמיין?</p>'
          '<p class="hq-step">תנועה גדולה מתחילה בצעד קטן ואמיץ.</p>'
          f'<p class="hero-cta"><a class="btn go primary" href="{ctx.to("journey")}">הצטרפו לתנועה</a></p></div>')
    html = html[:i] + qs + f'<details id="legend" class="hero-go"><summary class="btn">נצא לדרך</summary><nav class="terr-doors lg-doors hero-legend" aria-label="עמודי האתר">{doors(ctx)}</nav></details>' + html[j:]
    html = html.replace('</head>', '<style>.hero .opening{max-width:54ch;margin-top:clamp(12px,2vw,20px);line-height:1.75;font-weight:300;opacity:.92}.hero-go{margin-top:clamp(18px,3vw,30px)}.hero-go>summary{list-style:none;display:inline-flex;cursor:pointer}.hero-go>summary::-webkit-details-marker{display:none}.hero-go>summary::after{content:"↓";margin-inline-start:10px;transition:transform .3s}.hero-go[open]>summary::after{transform:rotate(180deg)}.hero-legend{margin-top:clamp(16px,2.6vw,26px)}.hero-qs{margin-top:clamp(14px,2.4vw,24px);max-width:40ch}.hero-qs .hq{font-size:clamp(1.25rem,2.6vw,1.7rem);line-height:1.45;font-weight:300;margin:0 0 .7em}.hero-qs .hq-step{margin:.9em 0 1em;color:var(--gold-t,#E3A857);font-weight:400;font-size:clamp(1.05rem,2vw,1.2rem)}.hero-qs .hq-verbs{color:var(--gold-t,#E3A857);font-weight:400;font-size:clamp(1.1rem,2.2vw,1.35rem);letter-spacing:.02em;margin:0 0 1em}.hero-cta{margin:0}.hero-cta .btn{font-size:1.05rem}@media (min-width:760px){.hero-legend .doors{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>\n</head>', 1)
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
    opening_par = W.inner(s.select_one('.h-hero .by'))  # 06.12: the hero's opening paragraph now introduces the lineage
    # a stage may carry a quiet source line after its text (Featherstone for the digital flâneur, 27.11)
    items = ''.join(f'<li class="rv"><h3>{W.txt(li.select_one("h3"))}</h3><p>{W.inner(li.select_one("p"))}</p>'
                    + (f'<p class="why-src">{W.inner(li.select_one("p.quiet"))}</p>' if li.select_one("p.quiet") else '') + '</li>'
                    for li in sec.select('.lineage li'))
    more = sec.select_one('.quiet a')
    block = W.seam('sw') + W.section('why', f'''<div class="sec-h rv"><p class="kick">{W.txt(sec.select_one(".kicker"))}</p><h2 id="why-h">{W.txt(sec.select_one("h2"))}</h2><p class="lead">{opening_par}</p></div>
<ol class="lineage">{items}</ol>
<p class="why-close rv">{W.inner(sec.select_one(".why-close"))}</p>
<p class="quiet small"><a href="{ctx.link(more["href"], "")}">{W.txt(more)}</a></p>''', cls='why', label='why-h')
    i = html.index('<section class="hero'); j = html.index('</section>', i) + len('</section>')
    html = html[:j] + '\n' + block + html[j:]
    html = html.replace('</head>', WHY_CSS, 1)
    return html.replace('<a href="#paths"><i></i>', '<a href="#why"><i></i><span>למה המשוטט האקוסיסטמי</span></a><a href="#paths"><i></i>', 1)


W.BUILDERS[''] = p_home_why
# 06.12 (creator's brief): the five-stage journey is no longer a separate way in. Its page is kept whole as an archive
# (noindex, unlinked) at /five-stages/, and /mechanism/ is a redirect to /journey/. Its value question and its trace
# journal now live in the personal journey; its EGO–ECO opening and the Art of Hosting assumptions live on /method/.
_p_mech = W.BUILDERS.pop('mechanism')
ARCHIVE_NOTE = ('<div class="arch-note" role="note" style="max-width:860px;margin:18px auto 0;padding:12px 18px;border:1px dashed currentColor;border-radius:12px;font:400 .95rem/1.6 Heebo,sans-serif">'
                'ארכיון: זו הגרסה הקודמת של "מסע בחמישה שלבים". היא נשמרת כאן כמו שהיא. השוטטות עצמה עברה ל<a href="../journey/">לצאת לשוטט</a>, '
                'ושבע התנועות הן השפה האחת של הגישה.</div>')


def p_five_stages(ctx):
    html = _p_mech(ctx)
    html = re.sub(r'<link rel="canonical"[^>]*>\n?', '', html)
    html = re.sub(r'<title>(.*?)</title>', lambda m: '<title>ארכיון · ' + m.group(1) + '</title>', html, count=1, flags=re.S)
    if '<meta name="robots" content="noindex">' not in html:
        html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">', 1)
    k = '<div class="wrap" dir="rtl" lang="he">'
    assert k in html
    return html.replace(k, ARCHIVE_NOTE + '\n' + k, 1)


W.BUILDERS['five-stages'] = p_five_stages
REDIRECT = """<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>לצאת לשוטט | המשוטט · The Ecosystemic Flâneur</title>
<link rel="canonical" href="https://ecosystemicflaneur.com/journey/">
<meta http-equiv="refresh" content="0; url=../journey/">
<script>location.replace('../journey/' + location.search + location.hash)</script>
</head>
<body><p><a href="../journey/">לצאת לשוטט</a></p></body>
</html>
"""
if not LIVE_BUILD:
    W.BUILDERS['system'] = p_system


INSTALL = ('<div class="app-install" hidden><button type="button" aria-expanded="false">'
           '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="2" width="10" height="16" rx="2"/><path d="M10 6v6M7.5 9.5 10 12l2.5-2.5"/></svg>'
           'להוסיף את "לצאת לשוטט" למסך הבית</button><p class="app-how" hidden></p></div>')


# 06.12 (creator's brief): the facilitator's harvest space. Everything happens in the browser; the page talks to no server
# but its own (the content security policy below keeps it so), and opens the participants' trace files locally.
HARVEST_CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
               "font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; "
               "worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'")


def p_harvest(ctx):
    R = ctx.root
    body = f'''<section class="hero inner short jr-hero" data-listen>
<div class="field" data-field="harvest-w" data-density=".5" data-anchor=".2,.7"></div>
<div class="wrap" style="min-height:0;padding-block:clamp(24px,4vw,48px) 6px;grid-template-columns:minmax(0,1fr)"><div class="hero-text"><p class="kick">שוטטות משתתפת</p><h1>הקציר המשותף</h1>
<p class="lead">המקום שבו הקבוצה נפגשת אחרי השוטטות. המנחה מניח על קיר אחד את העקבות שהמשתתפים הביאו, והקבוצה מגיבה, מחברת ומגלה יחד מה שאף אחד לא יכול היה לראות לבד.</p></div></div></section>
<div class="hv-page" id="hv-app"><noscript><p>מרחב הקציר פועל בתוך הדפדפן, וצריך JavaScript.</p></noscript></div>'''
    head = (f'<meta http-equiv="Content-Security-Policy" content="{HARVEST_CSP}">\n'
            f'<link rel="stylesheet" href="{R}site.css">\n<link rel="stylesheet" href="{R}journey/journey.css">\n<link rel="stylesheet" href="{R}journey/harvest.css">\n')
    js = f'<script src="{R}journey/harvest-core.js"></script>\n<script src="{R}journey/harvest/harvest.js"></script>\n'
    return W.page(ctx, 'הקציר המשותף', 'מרחב הקציר של קבוצה משוטטת: העקבות של המשתתפים נפתחות בדפדפן בלבד.', body, extra_head=head, extra_js=js, body_cls='sub jr-page')


W.BUILDERS['journey/harvest'] = p_harvest


# 07.12 (creator's review, Harvest 2.0): the participant's collection space is a tool of the shared harvest only,
# separate from the personal wanderer's companion. A small page: the reading question, the pocket, choosing what to share.
def p_collect(ctx):
    R = ctx.root
    body = '<div class="hv-page cl-page" id="cl-app"><noscript><p>מרחב הליקוט פועל בתוך הדפדפן, וצריך JavaScript.</p></noscript></div>'
    head = (f'<meta http-equiv="Content-Security-Policy" content="{HARVEST_CSP}">\n'
            f'<link rel="stylesheet" href="{R}site.css">\n<link rel="stylesheet" href="{R}journey/journey.css">\n<link rel="stylesheet" href="{R}journey/harvest.css">\n')
    js = f'<script src="{R}journey/harvest-core.js"></script>\n<script src="{R}journey/collect/collect.js"></script>\n'
    return W.page(ctx, 'מרחב הליקוט', 'מרחב הליקוט של משתתף בשוטטות משותפת: העקבות נשמרות בדפדפן בלבד.', body, extra_head=head, extra_js=js, body_cls='sub jr-page cl-body')


W.BUILDERS['journey/collect'] = p_collect


# ---------------------------------------------------------------- 07.12 the lean site (creator approved the lean architecture: "תאחד הכל")
# Six doors and one try button; one name for every place; no second map of the site lower on the home page;
# "in short" is the first screen of /method/ (/flaneur/ becomes a redirect); the footer is the menu; each page offers one next point.
DOORS[:] = [(k, t, line, ()) for k, t, line, _ in DOORS]   # no sub-doors: depth opens inside a page, not as another door
FLANEUR_REDIRECT = REDIRECT.replace('לצאת לשוטט |', 'הגישה |').replace('../journey/">לצאת לשוטט', '../method/">הגישה').replace('journey/', 'method/')
NEXT = {'the-wanderer': ('method', 'הגישה'), 'library': ('journey', 'לצאת לשוטט'), 'library/toolbox': ('journey', 'לצאת לשוטט'),
        'library/participatory': ('journey', 'לצאת לשוטט'), 'academy': ('journey', 'לצאת לשוטט'), 'research': ('journey', 'לצאת לשוטט'),
        'research/sources': ('research', 'בית המחקר'), 'echoes': ('journey', 'לצאת לשוטט')}
NEXT_CSS = ('<style>.next-pt{max-width:var(--wrap,1180px);margin:0 auto;padding:clamp(28px,5vw,56px) clamp(18px,4vw,40px) clamp(20px,3vw,32px);'
            'display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 16px}.next-pt .k{font-size:.85rem;letter-spacing:.04em;color:var(--gold-t,#E3A857)}'
            '.next-pt a{font-size:clamp(1.15rem,2.2vw,1.4rem);font-weight:400}</style>\n')


def footer_lean(ctx):
    nxt = ''
    if ctx.page in NEXT:
        k, t = NEXT[ctx.page]
        nxt = NEXT_CSS + f'<nav class="next-pt" aria-label="הנקודה הבאה"><span class="k">הנקודה הבאה</span><a class="more" href="{ctx.to(k)}">{t}</a></nav>\n'
    links = (f'<a href="{ctx.to("")}">דף הבית</a>' + ''.join(f'<a href="{ctx.to(k)}">{t}</a>' for k, t, _, _ in DOORS)
             + f'<a href="{ctx.to("try")}">טעימה ראשונה</a>')
    return nxt + f'<footer class="wf"><div class="wrap"><span class="wf-brand">המשוטט · <span lang="en" dir="ltr">The Ecosystemic Flâneur</span></span>{links}<span>איורים: ליאל</span></div></footer>'


W.footer = footer_lean


def p_home_lean(ctx):
    """The home page keeps one map of the site (the six doors at the top); the "deeper" list at the bottom repeated it."""
    html = p_home_why(ctx)
    i = html.index('<section class="sec deep" id="deeper"')
    k = html.rfind('<div class="seam"', 0, i)
    j = html.index('</section>', i) + len('</section>')
    html = html[:k] + html[j:]
    return re.sub(r'<a href="#deeper"><i></i><span>[^<]*</span></a>', '', html, count=1)


W.BUILDERS[''] = p_home_lean
W.BUILDERS.pop('flaneur', None)
_p_method_full = W.BUILDERS['method']
SHORT_JUMPS = (('ego', 'היסודות'), ('five', 'חמש התובנות'), ('moves', 'שבע התנועות'), ('modes', 'שני אופני שוטטות'))


def p_method_short(ctx):
    """The approach, in short, is the first screen of the approach (it was a separate page, /flaneur/, that repeated it)."""
    html = _p_method_full(ctx)
    s = W.soup('flaneur/index.html')
    h = s.select_one('.short-hero')
    lead = h.select_one('.lead').decode_contents().replace('<br/>', '<br>').split('<br>')[-1].strip()
    line = W.inner(h.select_one('.abc + p.quiet'))
    jumps = ''.join(f'<a class="more" href="#{a}">{t}</a>' for a, t in SHORT_JUMPS)
    inner_html = (f'<div class="sec-h rv"><p class="kick">בקצרה</p><p class="lead">{lead}</p></div>'
                  f'<p class="prose">{line}</p>'
                  f'<nav class="short-jump" aria-label="בעמוד הזה">{jumps}</nav>')
    block = W.section('short', inner_html)
    i = html.index('<section class="hero'); j = html.index('</section>', i) + len('</section>')
    html = html[:j] + '\n' + block + html[j:]
    html = html.replace('</head>', '<style>#short .short-jump{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:clamp(16px,2.4vw,24px)}</style>\n</head>', 1)
    return html.replace('<nav class="spine" aria-label="בעמוד הזה">', '<nav class="spine" aria-label="בעמוד הזה"><a href="#short"><i></i><span>בקצרה</span></a>', 1)


W.BUILDERS['method'] = p_method_short


# ---------------------------------------------------------------- 09.12 the participation gateway and the gifts gallery (participate.py)
# Two pages outside the six doors (the menu stays as decided): /participate/ and /gifts/. A small "השתתפות" button in the
# header (beside the languages) opens the three paths and the gallery; the footer of every page holds one quiet link.
W.BUILDERS['participate'] = lambda ctx: PT.p_participate(W, ctx)
W.BUILDERS['gifts'] = lambda ctx: PT.p_gifts(W, ctx, ROOT)
W.BUILDERS['gifts/admin'] = lambda ctx: PT.p_gifts_admin(W, ctx)  # the team's approvals (noindex, unlinked)
DOOR_OF.update({'participate': None, 'gifts': None, 'gifts/admin': None})


_footer_lean = W.footer


def footer_together(ctx):
    return _footer_lean(ctx).replace('<span>איורים: ליאל</span>', f'<a class="wf-together" href="{ctx.to("participate")}">{PT.INVITE_BTN}</a><span>איורים: ליאל</span>', 1)


W.footer = footer_together
_header_doors = W.header


def header_together(ctx):
    """09.12 (creator): the invitation lives in the header as a small "השתתפות" button beside the languages, not as a home section."""
    return _header_doors(ctx).replace('<button class="sky"', PT.header_button(ctx) + '<button class="sky"', 1)


W.header = header_together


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
    if key in PREVIEW_ONLY or key.startswith('library/') or key == 'five-stages':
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


def sky_day(html):
    """The remembered hour lives under a new key since 09.12 (day was the default for a few hours, now night again); worlds.js gets a fresh address so no browser keeps the old curtain-style switch."""
    html = html.replace('localStorage.getItem("ef-sky")', 'localStorage.getItem("ef-sky-2")').replace("localStorage.getItem('ef-sky')", "localStorage.getItem('ef-sky-2')")
    return re.sub(r'worlds\.js(?=")', 'worlds.js?v=day', html)


def main():
    import shutil
    os.makedirs(ASSETS, exist_ok=True)
    if LIVE_BUILD:  # the world's scripts and styles are served from /assets/
        for f in ('field.js', 'circle.js', 'echoes.js', 'worlds.js', 'mech.css', 'b-skin.css', 'site-skin.css', 'app.js', 'try.js', 'drift.js', 'stars.js', 'participate.js', 'participate.css', 'gifts-live.js', 'gifts-admin.js'):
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
        if key == '' and 'hero-legend' not in html:  # the home page invites a ten-minute try next to the mechanism (the legend now holds it)
            i = html.find('<div class="btns">'); j = html.find('</div>', i)
            html = html[:j] + f'<a class="btn" href="{ctx.to("try")}">שוטטות של 10 דקות</a>' + html[j:]
        # repository A: the flâneur-research additions are appended after the Stage 2 snapshot
        html = re.sub(r'(<script src="([^"]*)library/ideas-snapshot\.js"></script>)', r'\1\n<script src="\2library/ideas-flaneur.js"></script>', html)
        if key == 'journey':  # the word field is a space to wander through ideas, not a stage before the journey (06.12)
            html = html.replace('<p class="quiet small"><a href="../field/">לפני היציאה אפשר לשוטט בשדה המילים</a></p>',
                                '<p class="quiet small" id="field-hint"><a href="../field/">שדה המילים: לשוטט בין רעיונות, לפני היציאה, במהלכה או אחריה</a></p>', 1)
        if key == 'journey':  # the journey recommends from both tool catalogs (16.11)
            k = f'<script src="{ctx.root}journey/knowledge.js"></script>'
            assert k in html
            html = html.replace(k, ''.join(f'<script src="{ctx.root}{f}"></script>\n' for f in CATALOG_JS[1:]) + k, 1)
        html = re.sub(r'(<script src="([^"]*)worlds\.js"></script>)', r'\1\n<script src="\2drift.js"></script>', html, count=1)  # still, twinkling stars on every page
        html = re.sub(r'((?:field|drift)\.js)(?=")', r'\1?v=still', html)  # no moving stars (creator 15.11): a fresh address so no browser keeps an old drifting copy
        html = live_head(html, key) if LIVE_BUILD else html.replace(MARK, '')
        if LIVE_BUILD and key in ('try', 'echoes', 'participate', 'gifts') and 'rel="canonical"' not in html:  # indexed pages name their own address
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
        html = sky_day(html)
        open(path, 'w', encoding='utf-8').write(html)
        print('wrote', os.path.relpath(path, ROOT), len(html))
    open(os.path.join(OUT, 'mechanism', 'index.html'), 'w', encoding='utf-8').write(REDIRECT)
    print('wrote', os.path.relpath(os.path.join(OUT, 'mechanism', 'index.html'), ROOT), 'redirect to /journey/')
    os.makedirs(os.path.join(OUT, 'flaneur'), exist_ok=True)
    open(os.path.join(OUT, 'flaneur', 'index.html'), 'w', encoding='utf-8').write(FLANEUR_REDIRECT)
    print('wrote flaneur/index.html redirect to /method/')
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
    story = [x for x in secs if x[0] != 'invite']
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
    html = html[:a] + new + html[b:]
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
        out = sky_day(out)
        open(path, 'w', encoding='utf-8').write(out)
        print('wrote', os.path.relpath(path, ROOT), len(out), 'untranslated:', missing)


if __name__ == '__main__':
    main()
