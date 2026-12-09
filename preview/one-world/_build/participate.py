"""The participation gateway and the gifts gallery (brief of 09.12).

People are invited not only to read about wandering but to add to it: to stay in touch, to offer an idea, and to share
a gift, a discovery from their own wandering that may open someone else's eyes.

Discovery = what a person encounters, notices or understands.
Gift = what the person chooses to share with others.
Shared wisdom = what begins to emerge when gifts meet, connect and inspire further discoveries.

The site has no server. The forms draft a short message and hand it to the visitor's own mail program, addressed to the
site's existing contact address (the same one /academy/ uses), or copy it. Nothing is stored or sent by the site itself.
Every gift is read before it is published, and only a gift whose sender chose publication appears in the gallery:
a published gift is a record in _source/gifts/gifts.json (see GIFT_FIELDS), added by hand after review.

Everything specific to this site sits in CONFIG, so the same gateway can later be adapted elsewhere.
"""
import html as _h
import json
import os

CONFIG = {
    'to': 'info@osimkehila.co.il',          # the site's existing contact address (home, /academy/, /research/)
    'site': 'המשוטט האקוסיסטמי',
}
# a published gift: kind, title and text are required; everything else only if its sender agreed to it
GIFT_FIELDS = ('id', 'kind', 'title', 'text', 'meaning', 'name', 'place', 'image', 'image_alt', 'social')  # social: true only if the sender agreed to the networks too
KINDS = {'discovery': ('גילוי אישי', 'משהו שפגשתי או הבנתי בשוטטות שלי'),
         'invitation': ('הזמנה לגלות', 'משהו שכדאי שגם אחרים יצאו ויחוו בעצמם')}

INVITE_H = 'אולי נמשיך לשוטט יחד?'
INVITE_LEAD = 'השוטטות מתרחבת כשאנחנו משתפים, מחברים ומגלים יחד. יש לך רעיון, גילוי או רגע של וואלה מהשוטטות שלך? אנחנו מזמינים אותך להיות חלק מהמסע.'
INVITE_BTN = 'להיות חלק מהשוטטות'
GALLERY_H = 'גלריית המתנות'
GALLERY_SUB = 'רגעים קטנים של גילוי שמרחיבים את העולם של כולנו.'
EMPTY = 'כל מתנה מתחילה במישהו ששם לב למשהו. אולי המתנה הראשונה תהיה שלך?'

TRIAD = (('גילוי', 'מה שפוגשים, מבחינים בו או מבינים בשוטטות.'),
         ('מתנה', 'מה שבוחרים לשתף עם אחרים.'),
         ('חוכמה משותפת', 'מה שמתחיל לצמוח כשמתנות נפגשות, מתחברות ומעוררות גילויים נוספים.'))

PATHS = (('stay', 'להישאר בקשר', 'להישאר קרובים לשביל. להתעדכן במפגשים, סדנאות, רעיונות והזדמנויות לשוטט יחד.'),
         ('idea', 'יש לי רעיון', 'יש לך רעיון לשוטטות, מפגש, חקירה או שיתוף פעולה? נשמח לשמוע.'),
         ('gift', 'יש לי מתנה לשתף', 'גילוי מהשוטטות שלך יכול להיות מתנה גם למישהו אחר.'))

IDEA_KINDS = ('מקום ששווה לשוטט בו', 'שאלה ששווה לחקור', 'סדנה או מפגש', 'שיתוף פעולה', 'יישום חדש של הגישה', 'כיוון להמשך הדרך')

E = _h.escape


def triad():
    return '<dl class="pt-triad">' + ''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in TRIAD) + '</dl>'


def send_block(path, label):
    return (f'<div class="pt-send"><button type="submit" class="btn go">{label}</button>'
            f'<button type="button" class="btn" data-copy>להעתיק את הנוסח</button></div>'
            f'<p class="pt-msg" data-msg role="status" aria-live="polite"></p>'
            f'<details class="pt-draft"><summary>מה בדיוק נשלח?</summary><pre data-draft></pre></details>')


def p_participate(W, ctx):
    doors = ''.join(f'<a class="pt-door rv" href="#{k}" data-path="{k}"><b>{t}</b><span>{d}</span></a>' for k, t, d in PATHS)
    chips = ''.join(f'<label><input type="checkbox" name="about" value="{c}"><span>{c}</span></label>' for c in IDEA_KINDS)
    kinds = ''.join(f'<label class="pt-kind"><input type="radio" name="kind" value="{k}"{" checked" if k == "discovery" else ""} required>'
                    f'<span><b>{t}</b><small>{d}</small></span></label>' for k, (t, d) in KINDS.items())
    body = f'''<section class="hero inner short pt-hero" data-listen>
<div class="field" data-field="together-w" data-labels="גילוי|מתנה|רעיון|שביל" data-anchor=".3,.6" data-density=".6"></div>
<div class="wrap"><div class="hero-text"><p class="kick">{INVITE_BTN}</p>
<h1>{INVITE_H}</h1>
<p class="lead">{INVITE_LEAD}</p>
<p class="pt-principle">כאן לא רק לומדים על שוטטות. כאן אפשר להוסיף לה: לשתף, להציע ולהיות חלק מהידע החדש שנוצר יחד.</p>
</div>{W.fig(ctx)}</div>
</section>
{W.seam('together')}
<section class="sec pt-paths" id="paths" aria-label="שלוש דרכים להשתתף"><div class="wrap">
<nav class="pt-doors" aria-label="שלוש דרכים להשתתף">{doors}</nav>

<form class="pt-panel card" id="stay" data-path="stay" novalidate aria-labelledby="stay-h">
<h2 id="stay-h">להישאר בקשר</h2>
<p class="lead">להישאר קרובים לשביל. להתעדכן במפגשים, סדנאות, רעיונות והזדמנויות לשוטט יחד.</p>
<div class="pt-two">
<label class="pt-f"><span>אימייל</span><input type="email" name="email" autocomplete="email" required></label>
<label class="pt-f"><span>שם פרטי <em>לא חובה</em></span><input name="first" autocomplete="given-name"></label>
</div>
<p class="pt-note">נכתוב מדי פעם, לא יותר. הכתובת משמשת רק לעדכונים על השוטטות, ואפשר לבקש להפסיק בכל רגע.</p>
{send_block('stay', 'להצטרף')}
</form>

<form class="pt-panel card" id="idea" data-path="idea" novalidate aria-labelledby="idea-h">
<h2 id="idea-h">יש לי רעיון</h2>
<p class="lead">יש לך רעיון לשוטטות, מפגש, חקירה או שיתוף פעולה? נשמח לשמוע.</p>
<fieldset class="pt-chips"><legend>על מה הרעיון? <em>לא חובה, אפשר לבחור כמה</em></legend><div>{chips}</div></fieldset>
<label class="pt-f"><span>מה הרעיון?</span><textarea name="idea" rows="4" required></textarea></label>
<label class="pt-f"><span>מה היית רוצה שיקרה בהמשך? <em>לא חובה</em></span><textarea name="next" rows="2"></textarea></label>
<div class="pt-two">
<label class="pt-f"><span>שם <em>לא חובה</em></span><input name="name" autocomplete="name"></label>
<label class="pt-f"><span>אימייל <em>לא חובה</em></span><input type="email" name="email" autocomplete="email"></label>
</div>
{send_block('idea', 'לשלוח את הרעיון')}
</form>

<form class="pt-panel card" id="gift" data-path="gift" novalidate aria-labelledby="gift-h">
<h2 id="gift-h">יש לי מתנה לשתף</h2>
<p class="lead">קרה לך משהו בשוטטות שפתח לך את העיניים, הפתיע אותך או גרם לך לראות את העולם קצת אחרת? אולי הגילוי שלך יהיה מתנה גם למישהו אחר.</p>
{triad()}
<fieldset class="pt-kinds"><legend>איזו מתנה זו?</legend><div>{kinds}</div></fieldset>
<label class="pt-f"><span>כותרת קצרה לגילוי</span><input name="title" maxlength="90" required></label>
<label class="pt-f"><span data-k-discovery>מה גילית?</span><span data-k-invitation hidden>מה מחכה שם לגילוי?</span><small>כמה משפטים, במילים שלך.</small><textarea name="story" rows="5" required></textarea></label>
<label class="pt-f"><span>מה הפך את הרגע הזה למשמעותי או מפתיע עבורך?</span><textarea name="meaning" rows="3"></textarea></label>
<label class="pt-f"><span>איפה זה קרה? <em>לא חובה</em></span><small>רחוב, שכונה, עיר או מקום בטבע. לא כתובת פרטית.</small><input name="place"></label>
<label class="pt-check" data-if-place hidden><input type="checkbox" name="place_ok"><span>אפשר להזכיר את המקום בגלריה</span></label>
<label class="pt-check"><input type="checkbox" name="photo"><span>יש לי תמונה, ואצרף אותה למייל <em>לא חובה</em></span></label>
<p class="pt-note" data-if-photo hidden>רק תמונה שצילמת בעצמך, ובלי אנשים שאפשר לזהות, אלא אם הם הסכימו.</p>
<div class="pt-two">
<label class="pt-f"><span>שם, או שם לתצוגה <em>לא חובה</em></span><input name="name" autocomplete="nickname"></label>
<label class="pt-f"><span>אימייל <em>לא חובה</em></span><input type="email" name="email" autocomplete="email"></label>
</div>
<fieldset class="pt-consent"><legend>מה אפשר לעשות עם המתנה?</legend><div>
<label class="pt-check"><input type="radio" name="consent" value="private" checked><span>לשלוח רק לצוות, בלי פרסום</span></label>
<label class="pt-check"><input type="radio" name="consent" value="named"><span>אפשר לפרסם בגלריה, עם השם שבחרתי</span></label>
<label class="pt-check"><input type="radio" name="consent" value="anon"><span>אפשר לפרסם בגלריה, בלי שם</span></label>
</div>
<label class="pt-check pt-social" data-if-publish hidden><input type="checkbox" name="social"><span>אפשר לשתף אותה גם ברשתות של המשוטט, ככרטיס עם קישור לגלריה <em>לא חובה, הסכמה נפרדת</em></span></label>
<p class="pt-note">שום מתנה לא מתפרסמת מעצמה. כל מתנה נקראת לפני שהיא עולה לגלריה, ופרטים אישיים, תמונות של אנשים שאפשר לזהות או מקום רגיש לא יתפרסמו בלי הסכמה. תמיד אפשר לבקש להוריד מתנה שפורסמה, יחד עם התמונה וכרטיס השיתוף שלה.</p>
</fieldset>
{send_block('gift', 'לשלוח את המתנה')}
</form>

<p class="pt-how quiet small">איך זה עובד: הטופס מנסח הודעה קצרה ופותח אותה בתוכנת המייל שלך, אל {CONFIG['to']}. היא נשלחת רק בלחיצה על "שליחה" שם. האתר עצמו לא שומר ולא שולח דבר.</p>
<p class="pt-to-gallery"><a class="more" href="{ctx.to('gifts')}">{GALLERY_H}</a></p>
</div></section>
<script>window.EF_PARTICIPATE={json.dumps(CONFIG, ensure_ascii=False)};</script>'''
    head = f'<link rel="stylesheet" href="{ctx.assets}participate.css">\n'
    js = f'<script src="{ctx.assets}participate.js"></script>\n'
    return W.page(ctx, INVITE_BTN, 'הזמנה להיות חלק מרשת המשוטטים: להישאר בקשר, להציע רעיון, או לשתף מתנה, גילוי מהשוטטות שלך.',
                  body, extra_head=head, extra_js=js, body_cls='sub')


def load_gifts(root):
    p = os.path.join(root, '_source', 'gifts', 'gifts.json')
    gifts = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else []
    for g in gifts:
        bad = set(g) - set(GIFT_FIELDS)
        assert not bad, f'gift {g.get("id")}: unknown fields {bad}'
        assert g.get('kind') in KINDS and g.get('title') and g.get('text'), f'gift {g.get("id")}: kind, title and text are required'
        assert not g.get('image') or g.get('image_alt'), f'gift {g.get("id")}: an image needs a description'
        assert g.get('id') and all(c.isalnum() or c == '-' for c in g['id']), f'gift {g.get("id")}: id = latin letters, digits and dashes'
    return gifts


def gift_card(ctx, g):
    t, _ = KINDS[g['kind']]
    img = (f'<figure><img src="{ctx.img}gifts/{E(g["image"])}" alt="{E(g["image_alt"])}" loading="lazy"></figure>' if g.get('image') else '')
    meaning = f'<p class="gf-meaning">{E(g["meaning"])}</p>' if g.get('meaning') else ''
    meta = ' · '.join(E(x) for x in (g.get('name'), g.get('place')) if x)
    return (f'<article class="gf-card rv" data-kind="{g["kind"]}" id="{E(g.get("id", ""))}">{img}<div class="gf-in">'
            f'<span class="gf-kind gf-{g["kind"]}">{t}</span><h3>{E(g["title"])}</h3><p>{E(g["text"])}</p>{meaning}'
            + (f'<p class="gf-meta">{meta}</p>' if meta else '') + '</div></article>')


def p_gifts(W, ctx, root):
    gifts = load_gifts(root)
    share = f'<a class="btn go" href="{ctx.to("participate", "#gift")}">לשתף מתנה</a>'
    if gifts:
        kinds = {g['kind'] for g in gifts}
        filt = ('<div class="gf-filter" role="group" aria-label="להציג"><button type="button" aria-pressed="true" data-f="">הכול</button>'
                + ''.join(f'<button type="button" aria-pressed="false" data-f="{k}">{KINDS[k][0]}</button>' for k in KINDS) + '</div>') if len(kinds) > 1 else ''
        inner = filt + '<div class="gf-grid">' + ''.join(gift_card(ctx, g) for g in gifts) + '</div>' + f'<div class="gf-more btns">{share}</div>'
    else:
        inner = (f'<div class="gf-empty rv"><span class="gf-lamp" aria-hidden="true"></span><p class="gf-empty-t">{EMPTY}</p>'
                 f'<div class="btns">{share}</div></div>')
    body = f'''<section class="hero inner short pt-hero gf-hero" data-listen>
<div class="field" data-field="gifts-w" data-labels="גילוי|מתנה|חוכמה משותפת" data-anchor=".3,.6" data-density=".6"></div>
<div class="wrap"><div class="hero-text"><p class="kick">{INVITE_BTN}</p>
<h1>{GALLERY_H}<small>{GALLERY_SUB}</small></h1>
<p class="lead">גילוי אישי יכול להפוך למתנה למישהו אחר. כאן נאספות מתנות מהשוטטות של אנשים במקומות שונים: רגעים של גילוי, מפגשים לא צפויים, חיבורים חדשים ומבט אחר על מקום מוכר.</p>
{triad()}
</div>{W.fig(ctx)}</div>
</section>
{W.seam('gifts')}
<section class="sec gf-sec" id="gallery" aria-label="{GALLERY_H}"><div class="wrap">
{inner}
<p class="gf-note quiet small">כל מתנה כאן נשלחה בהסכמת מי ששיתף אותה, ונקראה לפני שפורסמה. השם והמקום מופיעים רק כשמי ששיתף בחר בכך.</p>
</div></section>'''
    head = f'<link rel="stylesheet" href="{ctx.assets}participate.css">\n'
    js = f'<script src="{ctx.assets}participate.js"></script>\n'
    return W.page(ctx, GALLERY_H, GALLERY_SUB + ' מתנות מהשוטטות: גילויים אישיים והזמנות לגלות.', body, extra_head=head, extra_js=js, body_cls='sub')


PART_LABEL = 'רוצה להשתתף'
PART_JS = ('<script>(function(){var b=document.querySelector(".part-btn"),m=document.getElementById("part-m");if(!b||!m)return;'
           'function set(o){m.hidden=!o;b.setAttribute("aria-expanded",o?"true":"false")}'
           'b.addEventListener("click",function(e){e.stopPropagation();set(m.hidden)});'
           'document.addEventListener("click",function(e){if(!m.hidden&&!m.contains(e.target))set(false)});'
           'document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!m.hidden){set(false);b.focus()}});'
           'm.addEventListener("click",function(e){if(e.target.closest("a"))set(false)})})()</script>')


def header_button(ctx):
    """A small "השתתפות" button in the header, beside the languages (creator 09.12): it opens the three paths and the gallery."""
    here = ' aria-current="true"' if ctx.page in ('participate', 'gifts') else ''
    rows = ''.join(f'<a href="{ctx.to("participate", "#" + k)}"><b>{t}</b><small>{d}</small></a>' for k, t, d in PATHS)
    return (f'<div class="part"><button class="part-btn" type="button" aria-expanded="false" aria-controls="part-m"{here}>{PART_LABEL}</button>'
            f'<div class="part-m" id="part-m" hidden><p class="part-h">{INVITE_H}</p>{rows}'
            f'<a class="part-g" href="{ctx.to("gifts")}"><b>{GALLERY_H}</b><small>{GALLERY_SUB}</small></a></div></div>' + PART_JS)
