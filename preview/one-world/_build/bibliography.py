#!/usr/bin/env python3
"""The bibliography (creator 30.11.2026): every source and quotation the site rests on, plus the reference list
of the 2012 thesis, in one citation standard (APA 7th edition). Opened only from a link (research home), not from the nav.

Writes the two content sources:  _source/research/sources/index.html  and  _source/en/research/sources/index.html
Run from the repository root:  python3 preview/one-world/_build/bibliography.py   (then build.py --live as usual)

Rules kept here:
- Only entries whose details were checked against a catalogue, publisher or journal record, or that the site already
  cites with full details from an earlier verified pass. Items that could not be confirmed are left out of the page
  and listed for the creator instead (see the thread), never completed by guesswork.
- The thesis entry carries no author name (anonymity ruling, 1.11 and 13.11).
- Internal, unpublished materials (workshop notes, drafts) are not listed.
"""
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))

# (lang, html). lang 'he' entries are right-to-left; everything else is a left-to-right reference.
E = lambda s: ('en', s)
H = lambda s: ('he', s)

THESIS_SELF = H('<i>מטאפורת המשוטט ככלי למחקר תרבות עירונית</i> [עבודת גמר לתואר שני, לא פורסמה]. (2012).')
THESIS_SELF_EN = E('<i>The metaphor of the flâneur as a tool for urban culture research</i> [Unpublished master’s thesis; in Hebrew]. (2012).')

SITE = [
    ('flaneur', 'המשוטט: ספרות, הגות ומחקר', 'The flâneur: literature, thought and research', [
        E('Baudelaire, C. (1863, November 26, 29; December 3). Le peintre de la vie moderne. <i>Le Figaro</i>.'),
        E('Benjamin, W. (1929, October 4). Die Wiederkehr des Flaneurs. <i>Die literarische Welt</i>, <i>5</i>(40).'),
        E('Benjamin, W. (1968). The work of art in the age of mechanical reproduction. In H. Arendt (Ed.), <i>Illuminations</i> (H. Zohn, Trans., pp. 217–251). Schocken Books. (Original work published 1936)'),
        E('Benjamin, W. (1968). Theses on the philosophy of history. In H. Arendt (Ed.), <i>Illuminations</i> (H. Zohn, Trans., pp. 253–264). Schocken Books. (Original work written 1940)'),
        E('Benjamin, W. (1989). <i>Charles Baudelaire: A lyric poet in the era of high capitalism</i> (H. Zohn, Trans.). Verso.'),
        E('Benjamin, W. (1999). <i>The arcades project</i> (H. Eiland &amp; K. McLaughlin, Trans.). Belknap Press of Harvard University Press. (Original work published 1982)'),
        E('Benjamin, W. (2003). <i>Selected writings: Vol. 4. 1938–1940</i> (H. Eiland &amp; M. W. Jennings, Eds.). Belknap Press of Harvard University Press.'),
        E('Benjamin, W. (2006). <i>Berlin childhood around 1900</i> (H. Eiland, Trans.). Belknap Press of Harvard University Press.'),
        E('Buck-Morss, S. (1989). <i>The dialectics of seeing: Walter Benjamin and the Arcades Project</i>. MIT Press.'),
        E('Caygill, H. (1998). <i>Walter Benjamin: The colour of experience</i>. Routledge.'),
        E('Castigliano, F. (2017). <i>Flâneur: The art of wandering the streets of Paris</i>.'),
        E('Elkin, L. (2016). <i>Flâneuse: Women walk the city in Paris, New York, Tokyo, Venice and London</i>. Chatto &amp; Windus.'),
        E('Featherstone, M. (1998). The flâneur, the city and virtual public life. <i>Urban Studies</i>, <i>35</i>(5–6), 909–925. <a href="https://doi.org/10.1080/0042098984619">https://doi.org/10.1080/0042098984619</a>'),
        E('Hartmann, M. (2004). <i>Technologies and utopias: The cyberflâneur and the experience of “being online”</i> [Doctoral thesis, University of Westminster]. <a href="https://westminsterresearch.westminster.ac.uk/item/932qz/technologies-and-utopias-the-cyberfl-neur-and-the-experience-of-being-online">WestminsterResearch</a>'),
        E('Hessel, F. (1929). <i>Spazieren in Berlin</i>. Dr. Hans Epstein.'),
        E('Hessel, F. (2017). <i>Walking in Berlin: A flâneur in the capital</i> (A. DeMarco, Trans.). MIT Press. (Original work published 1929)'),
        E('Poe, E. A. (1840, December). The man of the crowd. <i>Burton’s Gentleman’s Magazine</i>.'),
        E('Tester, K. (Ed.). (1994). <i>The flâneur</i>. Routledge.'),
        E('Wolff, J. (1985). The invisible flâneuse: Women and the literature of modernity. <i>Theory, Culture &amp; Society</i>, <i>2</i>(3), 37–46. <a href="https://doi.org/10.1177/0263276485002003005">https://doi.org/10.1177/0263276485002003005</a>'),
        E('Woolf, V. (1930). <i>Street haunting</i>. Westgate Press. (Original work published 1927)'),
    ]),
    ('city', 'העיר, המקום והמרחב', 'City, place and space', [
        E('Augé, M. (1995). <i>Non-places: Introduction to an anthropology of supermodernity</i> (J. Howe, Trans.). Verso. (Original work published 1992)'),
        E('de Certeau, M. (1984). <i>The practice of everyday life</i> (S. Rendall, Trans.). University of California Press. (Original work published 1980)'),
        E('Gehl, J., &amp; Svarre, B. (2013). <i>How to study public life</i>. Island Press.'),
        E('Jacobs, J. (1961). <i>The death and life of great American cities</i>. Random House.'),
        E('Kusenbach, M. (2003). Street phenomenology: The go-along as ethnographic research tool. <i>Ethnography</i>, <i>4</i>(3), 455–485. <a href="https://doi.org/10.1177/146613810343007">https://doi.org/10.1177/146613810343007</a>'),
        E('Lefebvre, H. (1991). <i>The production of space</i> (D. Nicholson-Smith, Trans.). Blackwell. (Original work published 1974)'),
        E('Lefebvre, H. (1992). <i>Éléments de rythmanalyse: Introduction à la connaissance des rythmes</i>. Syllepse.'),
        E('Lynch, K. (1960). <i>The image of the city</i>. MIT Press.'),
        E('Lynch, K. (1972). <i>What time is this place?</i> MIT Press.'),
        E('Pink, S. (2009). <i>Doing sensory ethnography</i>. Sage.'),
        E('Relph, E. (1976). <i>Place and placelessness</i>. Pion.'),
        E('Stevens, Q. (2007). <i>The ludic city: Exploring the potential of public spaces</i>. Routledge.'),
        E('Whyte, W. H. (1980). <i>The social life of small urban spaces</i>. The Conservation Foundation.'),
    ]),
    ('walking', 'דריווה, הליכה ואמנות', 'Dérive, walking and art', [
        E('Alÿs, F. (1997). <i>Paradox of praxis 1 (Sometimes making something leads to nothing)</i> [Performance]. Mexico City.'),
        E('Cartier-Bresson, H. (1952). <i>Images à la sauvette</i>. Verve.'),
        E('Chtcheglov, I. (1958). Formulaire pour un urbanisme nouveau. <i>Internationale situationniste</i>, <i>1</i>. (Original work written 1953)'),
        E('Debord, G. (1955). Introduction à une critique de la géographie urbaine. <i>Les Lèvres nues</i>, <i>6</i>.'),
        E('Debord, G. (1956). Deux comptes rendus de dérive. <i>Les Lèvres nues</i>, <i>9</i>.'),
        E('Debord, G. (1957). <i>The naked city: Illustration de l’hypothèse des plaques tournantes en psychogéographie</i> [Map].'),
        E('Debord, G. (1958). Théorie de la dérive. <i>Internationale situationniste</i>, <i>2</i>.'),
        E('Debord, G. (1967). <i>La société du spectacle</i>. Buchet-Chastel.'),
        E('Khatib, A. (1958). Essai de description psychogéographique des Halles. <i>Internationale situationniste</i>, <i>2</i>.'),
        E('Li, Q. (2018). <i>Forest bathing: How trees can help you find health and happiness</i>. Viking.'),
        E('Oldfield Ford, L. (2011). <i>Savage messiah</i>. Verso. (Original zines published 2005–2009)'),
        E('Morris, B., &amp; Rose, M. (2019). Pedestrian provocations: Manifesting an accessible future. <i>Global Performance Studies</i>, <i>2</i>(2). <a href="https://gps.psi-web.org/article/view/34">https://gps.psi-web.org/article/view/34</a>'),
        E('Ono, Y. (1964). <i>Grapefruit</i>. Wunternaum Press.'),
        E('Perec, G. (1982). <i>Tentative d’épuisement d’un lieu parisien</i>. Christian Bourgois. (Original work published 1975)'),
        E('Qualmann, C., &amp; Hind, C. (Eds.). (2015). <i>Ways to wander</i>. Triarchy Press.'),
        E('Shepherd, N. (1977). <i>The living mountain</i>. Aberdeen University Press.'),
        E('Smith, P. (2010). <i>Mythogeography: A guide to walking sideways</i>. Triarchy Press.'),
        E('Smith, P. (2012). <i>Counter-tourism: The handbook</i>. Triarchy Press.'),
        E('Thoreau, H. D. (1862, June). Walking. <i>The Atlantic Monthly</i>, <i>9</i>(56), 657–674.'),
        E('Twain, M. (1883). <i>Life on the Mississippi</i>. James R. Osgood.'),
        E('<i>The walkbook: Recipes for walking &amp; wellbeing</i>. (2022). University of Glasgow. <a href="https://eprints.gla.ac.uk/293315">https://eprints.gla.ac.uk/293315</a>'),
        E('Westerkamp, H. (1974). Soundwalking. <i>Sound Heritage</i>, <i>3</i>(4), 18–27.'),
        E('Wrights &amp; Sites. (2003). <i>An Exeter mis-guide</i>. Wrights &amp; Sites.'),
        E('Wrights &amp; Sites. (2006). <i>A mis-guide to anywhere</i>. Wrights &amp; Sites.'),
    ]),
    ('thought', 'הגות, מסורת ויחסים', 'Thought, tradition and relationship', [
        H('בראשית יב, א; בראשית יח. <i>תנ״ך</i>.'),
        H('משנה, אבות ד, א. <a href="https://www.sefaria.org/Pirkei_Avot.4.1">ספריא</a>.'),
        H('תלמוד בבלי, עירובין יג, ע״ב. <a href="https://www.sefaria.org/Eruvin.13b">ספריא</a>.'),
        H('הרמב״ם. משנה תורה, הלכות דעות, פרקים א–ב. <a href="https://www.sefaria.org/Mishneh_Torah,_Human_Dispositions.1.4">ספריא</a>.'),
        E('Arendt, H. (1958). <i>The human condition</i>. University of Chicago Press.'),
        E('Aristotle. (n.d.). <i>Nicomachean ethics</i> (W. D. Ross, Trans.). The Internet Classics Archive. <a href="http://classics.mit.edu/Aristotle/nicomachaen.html">http://classics.mit.edu/Aristotle/nicomachaen.html</a>'),
        E('Aristotle. (n.d.). <i>Politics</i> (B. Jowett, Trans.). The Internet Classics Archive. <a href="http://classics.mit.edu/Aristotle/politics.html">http://classics.mit.edu/Aristotle/politics.html</a>'),
        E('Bohm, D. (1996). <i>On dialogue</i> (L. Nichol, Ed.). Routledge.'),
        E('Buber, M. (1923). <i>Ich und Du</i>. Insel.'),
        E('Confucian tradition. (n.d.). <i>Zhongyong</i> [The doctrine of the mean] (J. Legge, Trans.). Chinese Text Project. <a href="https://ctext.org/liji/zhong-yong">https://ctext.org/liji/zhong-yong</a>'),
        E('Darwin, C. (1859). <i>On the origin of species by means of natural selection</i>. John Murray.'),
        E('Freud, S. (1958). Recommendations to physicians practising psycho-analysis. In J. Strachey (Ed. &amp; Trans.), <i>The standard edition of the complete psychological works of Sigmund Freud</i> (Vol. 12, pp. 109–120). Hogarth Press. (Original work published 1912)'),
        E('Heschel, A. J. (1955). <i>God in search of man: A philosophy of Judaism</i>. Farrar, Straus and Cudahy.'),
        E('Kurzweil, R. (2005). <i>The singularity is near: When humans transcend biology</i>. Viking.'),
        E('Pirsig, R. M. (1974). <i>Zen and the art of motorcycle maintenance: An inquiry into values</i>. William Morrow.'),
        E('Surowiecki, J. (2004). <i>The wisdom of crowds</i>. Doubleday.'),
        E('Teilhard de Chardin, P. (1955). <i>Le phénomène humain</i>. Éditions du Seuil.'),
        E('Tipler, F. J. (1994). <i>The physics of immortality</i>. Doubleday.'),
        E('Walpole, H. (1960). Letter to Horace Mann, 28 January 1754. In W. S. Lewis (Ed.), <i>Horace Walpole’s correspondence</i> (Vol. 20). Yale University Press.'),
        E('Jeunet, J.-P. (Director). (2001). <i>Le fabuleux destin d’Amélie Poulain</i> [Film]. UGC.'),
    ]),
    ('practice', 'מסגרות פרקטיקה ושיטות השתתפותיות', 'Practice frameworks and participatory methods', [
        H('מרכז השל לקיימות. (בלי תאריך). <i>האומנות והפרקטיקה של שיח משמעותי</i> [חוברת Art of Hosting בעברית].'),
        H('הטריבונה למנהיגות השתתפותית. (בלי תאריך). <i>מאגר הכלים</i>. <a href="https://hatribuna.co.il/">https://hatribuna.co.il</a>'),
        E('Baldwin, C., &amp; Linnea, A. (2010). <i>The circle way: A leader in every chair</i>. Berrett-Koehler.'),
        E('Brown, J., &amp; Isaacs, D. (2005). <i>The World Café: Shaping our futures through conversations that matter</i>. Berrett-Koehler.'),
        E('Cooperrider, D. L., &amp; Srivastva, S. (1987). Appreciative inquiry in organizational life. <i>Research in Organizational Change and Development</i>, <i>1</i>, 129–169.'),
        E('de Bono, E. (1985). <i>Six thinking hats</i>. Little, Brown.'),
        E('Hock, D. (1999). <i>Birth of the chaordic age</i>. Berrett-Koehler.'),
        E('Kretzmann, J. P., &amp; McKnight, J. L. (1993). <i>Building communities from the inside out: A path toward finding and mobilizing a community’s assets</i>. ACTA Publications.'),
        E('Lipmanowicz, H., &amp; McCandless, K. (2013). <i>The surprising power of liberating structures</i>. Liberating Structures Press.'),
        E('Owen, H. (2008). <i>Open space technology: A user’s guide</i> (3rd ed.). Berrett-Koehler.'),
        E('Raworth, K. (2017). <i>Doughnut economics: Seven ways to think like a 21st-century economist</i>. Random House Business Books.'),
        E('Scharmer, C. O. (2009). <i>Theory U: Leading from the future as it emerges</i>. Berrett-Koehler.'),
        E('Zimmerman, J. M., &amp; Coyle, V. (1996). <i>The way of council</i>. Bramble Books.'),
    ]),
    ('creativity', 'מחקר על יצירתיות וקשב', 'Research on creativity and attention', [
        H('מזרחי, ב. (2017, 20 ביוני). האם ניתן להיות יצירתיים במכוון? <i>EOL</i>.'),
        H('מזרחי, ב. (2018, 4 בנובמבר). ברירת המחדל של מוחנו היא חשיבה יצירתית. <i>EOL</i>.'),
        E('Bar, M. (2016, June 19). Think less, think better. <i>The New York Times</i>.'),
        E('Baror, S., &amp; Bar, M. (2016). Associative activation and its relation to exploration and exploitation in the brain. <i>Psychological Science</i>, <i>27</i>(6), 776–789. <a href="https://doi.org/10.1177/0956797616634487">https://doi.org/10.1177/0956797616634487</a>'),
        E('Dumas, D., &amp; Dunbar, K. N. (2016). The creative stereotype effect. <i>PLoS ONE</i>, <i>11</i>(2), Article e0142567. <a href="https://doi.org/10.1371/journal.pone.0142567">https://doi.org/10.1371/journal.pone.0142567</a>'),
        E('Fradera, A. (2017, June 1). Can you will yourself to be more creative? <i>BPS Research Digest</i>. <a href="https://bps.org.uk/research-digest/can-you-will-yourself-be-more-creative">https://bps.org.uk/research-digest/can-you-will-yourself-be-more-creative</a>'),
        E('Neilson, S. (2017). Pretending you’re someone else can make you more creative. <i>Science of Us</i>, <i>New York Magazine</i>.'),
        E('Pillay, S. (2017, May). Your brain can only take so much focus. <i>Harvard Business Review</i>.'),
        E('Rosen, D. S., Kim, Y. E., Mirman, D., &amp; Kounios, J. (2017). All you need to do is ask? The exhortation to be creative improves creative performance more for nonexpert than expert jazz musicians. <i>Psychology of Aesthetics, Creativity, and the Arts</i>, <i>11</i>(4), 420–427. <a href="https://doi.org/10.1037/aca0000087">https://doi.org/10.1037/aca0000087</a>'),
    ]),
]

THESIS_HE = [
    H('אידר, ד. (2003). <i>אלתרמן–בודלר, פריס–תל אביב</i>. כרמל.'),
    H('אילוז, א. (2002). <i>תרבות הקפיטליזם</i>. משרד הביטחון – ההוצאה לאור.'),
    H('אלפסי, נ. (2000). <i>תכנון ערים: בין רטוריקה לפרקטיקה</i> [עבודת דוקטורט]. אוניברסיטת תל אביב.'),
    H('אלתרמן, נ. (1938). <i>כוכבים בחוץ</i>. מחברות לספרות.'),
    H('ארן, ד. (2002). מה אחרי ה"מודרנה"? <i>עתון 77</i>, 270–271.'),
    H('בודלר, ש. (1990). <i>פרחי הרע</i> (א. מייטוס, מתרגם). יבנה.'),
    H('בודריאר, ז׳. (2000). <i>אמריקה</i>. בבל.'),
    H('בנימין, ו. (1983). <i>יצירת האמנות בעידן השעתוק הטכני</i> (ש. ברמן, מתרגם; ר. קלינוב, מבוא). ספרית פועלים והקיבוץ המאוחד.'),
    H('בנימין, ו. (1989). <i>בודלר</i> (ד. ארן, מתרגם; ס. מוזס, מבוא). ספרית פועלים.'),
    H('בנימין, ו. (1992). <i>המשוטט</i> (מבחר כתבים, כרך א; ד. זינגר, מתרגם). הקיבוץ המאוחד.'),
    H('בנימין, ו. (1996). <i>הרהורים</i> (מבחר כתבים, כרך ב; ד. זינגר, מתרגם). הקיבוץ המאוחד.'),
    H('הורוקס, כ. (2002). <i>בודריאר והמילניום</i>. ספרית פועלים.'),
    H('הרפז, מ. (2003). <i>מרחבים חברתיים/תרבותיים בדרום תל אביב</i>. אוניברסיטת תל אביב.'),
    H('ויטגנשטיין, ל. (1995). <i>חקירות פילוסופיות</i>. מאגנס.'),
    H('זימל, ג., פארק, ר. ו־וירת, ל. (2004). <i>אורבניזם: הסוציולוגיה של העיר המודרנית</i>. רסלינג.'),
    H('חבר, ח. ו־רון, מ. (2002). פוסטמודרניזם ודיאלקטיקה [דברי מבוא]. בתוך פ. ג׳יימסון, <i>פוסטמודרניזם, או ההיגיון התרבותי של הקפיטליזם המאוחר</i>. רסלינג.'),
    H('כרמלי, א. (1989). <i>התנהגות מרחבית בסביבה גדולה מאוד</i> [עבודת דוקטורט]. אוניברסיטת בר־אילן.'),
    H('מושה, מ. (2003). תפיסת הזמן בעידן המדיה החדשים. <i>פתו״ח</i>, <i>5</i>, 114–141.'),
    H('סביבות תכנון. (2000). <i>תוכנית אב לשכונת פלורנטין</i>.'),
    H('סביבות תכנון. (2003). <i>תוכנית אב לשכונת שפירא</i>.'),
    H('פוקו, מ. (בלי תאריך). על מרחבים אחרים. בתוך <i>הטרוטופיה</i>. רסלינג.'),
    H('פורטוגלי, י. (1996). <i>1500 מלה ויותר על הגיאוגרפיה של האדם</i>. הקיבוץ המאוחד.'),
    H('פורטוגלי, י. (בלי תאריך). ארגון עצמי והעיר. <i>תיאוריה וביקורת</i>, <i>16</i>.'),
    H('פורטוגלי, י. (2004). <i>ארגון עצמי, עיר, סביבה ותכנון</i> [חומרי קורס]. אוניברסיטת תל אביב.'),
    H('קופלנד, ד. (1995). <i>דור X: מעשיות לתרבות מואצת</i>. בבל.'),
    H('קזין, א. (2004). <i>במרחק הליכה: חיבור על תרבות הצריכה</i>. בבל; סביבה ישראלית; מרכז השל.'),
    H('קליש־רתם, ע. (בלי תאריך). <i>השפעת מגמות בנות זמננו על עתיד החללים העירוניים המגדרים של רשות הרבים</i> [עבודת גמר]. הטכניון – מכון טכנולוגי לישראל.'),
    H('שמיר, ז. (1989). לילות פריז בקיץ: מבודלר ועד אלתרמן, בין המודרניזם הצרפתי למודרניזם הארצישראלי. <i>מאזנים</i>, <i>סג</i>(3), 29–33.'),
]

THESIS_EN = [
    E('Amin, A., &amp; Thrift, N. (2002). <i>Cities: Reimagining the urban</i>. Polity.'),
    E('Arendt, H. (1992). Introduction. Walter Benjamin: 1892–1940. In W. Benjamin, <i>Illuminations</i> (pp. 7–58). Fontana Press.'),
    E('Baudelaire, C. (1992). <i>Selected writings on art and literature</i> (P. E. Charvet, Trans.). Penguin.'),
    E('Baudrillard, J. (1988). The system of objects. In M. Poster (Ed.), <i>Jean Baudrillard: Selected writings</i> (pp. 10–29). Stanford University Press. (Original work published 1968)'),
    E('Baudrillard, J. (n.d.). The violence of the global. <i>CTheory</i>.'),
    E('Barnes, G. (1997). <i>Passages of the cyber-flanuer</i> [Essay]. Otago University. <a href="https://raynbird.com/essays/Passage_Flaneur.html">https://raynbird.com/essays/Passage_Flaneur.html</a>'),
    E('Bauman, Z. (1992). <i>Intimations of postmodernity</i>. Routledge.'),
    E('Bauman, Z. (1994). Desert spectacular. In K. Tester (Ed.), <i>The flâneur</i> (pp. 138–157). Routledge.'),
    E('Benjamin, W. (1989). <i>Charles Baudelaire: A lyric poet in the era of high capitalism</i> (H. Zohn, Trans.). Verso.'),
    E('Buck-Morss, S. (1989). <i>The dialectics of seeing: Walter Benjamin and the Arcades Project</i>. MIT Press.'),
    E('Castells, M. (1996). <i>The rise of the network society</i>. Blackwell.'),
    E('Davidson, D. (2001). <i>Inquiries into truth and interpretation</i> (2nd ed.). Clarendon Press. (Original work published 1984)'),
    E('de Certeau, M. (1984). <i>The practice of everyday life</i> (S. Rendall, Trans.). University of California Press.'),
    E('Debord, G. (1958). Théorie de la dérive. <i>Internationale situationniste</i>, <i>2</i>.'),
    E('Featherstone, M. (1998). The flâneur, the city and virtual public life. <i>Urban Studies</i>, <i>35</i>(5–6), 909–925. <a href="https://doi.org/10.1080/0042098984619">https://doi.org/10.1080/0042098984619</a>'),
    E('Foucault, M. (1973). <i>The order of things: An archaeology of the human sciences</i>. Vintage.'),
    E('Ghent Urban Studies Team (Ed.). (1999). <i>The urban condition: Space, community, and self in the contemporary metropolis</i>. 010 Publishers.'),
    E('Gilloch, G. (1996). <i>Myth and metropolis: Walter Benjamin and the city</i>. Polity.'),
    E('Gleber, A. (1999). <i>The art of taking a walk: Flanerie, literature, and film in Weimar culture</i>. Princeton University Press.'),
    E('Hartmann, M. (2004). <i>Technologies and utopias: The cyberflâneur and the experience of “being online”</i>. Reinhard Fischer.'),
    E('Harvey, D. (1992). Social justice, postmodernism and the city. <i>International Journal of Urban and Regional Research</i>, <i>16</i>(4), 588–601.'),
    E('Harvey, D. (2000). <i>Spaces of hope</i>. University of California Press.'),
    E('Jameson, F. (1984). Postmodernism, or the cultural logic of late capitalism. <i>New Left Review</i>, <i>146</i>, 53–92.'),
    E('Jenks, C. (1995). Watching your step: The history and practice of the flâneur. In C. Jenks (Ed.), <i>Visual culture</i> (pp. 142–160). Routledge.'),
    E('Kenway, J., &amp; Bullen, E. (2008). The global cultural economy and the young cyberflâneur: A pedagogy for global citizenship. In N. Dolby &amp; F. Rizvi (Eds.), <i>Youth moves: Identities and education in global perspective</i>. Routledge.'),
    E('Lakoff, G., &amp; Johnson, M. (1980). <i>Metaphors we live by</i>. University of Chicago Press.'),
    E('Lefebvre, H. (1991). <i>The production of space</i> (D. Nicholson-Smith, Trans.). Blackwell.'),
    E('Lefebvre, H. (1996). <i>Writings on cities</i> (E. Kofman &amp; E. Lebas, Eds. &amp; Trans.). Blackwell.'),
    E('Lynch, K. (1960). <i>The image of the city</i>. MIT Press.'),
    E('Lyotard, J.-F. (1984). <i>The postmodern condition: A report on knowledge</i> (G. Bennington &amp; B. Massumi, Trans.). University of Minnesota Press. (Original work published 1979)'),
    E('Mazlish, B. (1994). The flâneur: From spectator to representation. In K. Tester (Ed.), <i>The flâneur</i> (pp. 43–60). Routledge.'),
    E('McLaren, P. (1997). The ethnographer as postmodern flâneur: Critical reflexivity and posthybridity as narrative engagement. In W. G. Tierney &amp; Y. S. Lincoln (Eds.), <i>Representation and the text: Re-framing the narrative voice</i> (pp. 143–177). State University of New York Press.'),
    E('Morawski, S. (1994). The hopeless game of flânerie. In K. Tester (Ed.), <i>The flâneur</i> (pp. 181–197). Routledge.'),
    E('Paetzold, H. (2001). Walter Benjamin and the urban labyrinth. <i>Filozofski vestnik</i>, <i>22</i>.'),
    E('Simmel, G. (1971). The metropolis and mental life. In D. N. Levine (Ed.), <i>On individuality and social forms</i> (pp. 324–339). University of Chicago Press. (Original work published 1903)'),
    E('Soja, E. W. (1996). <i>Thirdspace: Journeys to Los Angeles and other real-and-imagined places</i>. Blackwell.'),
    E('Stubbs, R. L. (2002). <i>Flânerie: A post-reflexive mode of urban research inquiry</i> [Doctoral dissertation, Florida International University]. <a href="https://digitalcommons.fiu.edu/dissertations/AAI3059790">FIU Digital Commons</a>'),
    E('Tester, K. (Ed.). (1994). <i>The flâneur</i>. Routledge.'),
    E('Thrift, N. J. (1992). Muddling through: World orders and globalization. <i>The Professional Geographer</i>, <i>44</i>(1), 3–7.'),
    E('Urry, J. (2002). <i>The tourist gaze</i> (2nd ed.). Sage.'),
    E('Virilio, P. (1986). <i>Speed and politics</i> (M. Polizzotti, Trans.). Semiotext(e).'),
]

TXT = {
    'he': dict(
        title='רשימה ביבליוגרפית | המשוטט האקוסיסטמי',
        desc='הרשימה הביבליוגרפית של המשוטט האקוסיסטמי: המקורות והציטוטים שעליהם נשען האתר, והרשימה הביבליוגרפית של עבודת התזה (2012), לפי כללי APA 7.',
        kicker='בית המחקר · מקורות', h1='רשימה ביבליוגרפית',
        lead='המקורות והציטוטים שעליהם נשענים העמודים באתר, והרשימה הביבליוגרפית של עבודת התזה שממנה יצא הרעיון. כל הרשומות מעוצבות לפי כללי APA, מהדורה 7.',
        back='חזרה לבית המחקר', other='English', other_href='../../en/research/sources/', back_href='../',
        site_h='מקורות האתר', site_p='מקורות שהאתר מצטט, מזכיר או נשען עליהם: בעמודי הדרך, דמות המשוטט, בית המחקר, ההדים, שדה המילים וקטלוגי הכלים. מקור שמופיע כאן הוא שותף לשיחה, ולא בהכרח מקור שהגישה נגזרת ממנו.',
        thesis_h='התזה, 2012', thesis_p='הרשימה הביבליוגרפית של עבודת התזה, כפי שהופיעה בה, בעריכה לפי APA 7. רשומות שהופיעו בתזה יותר מפעם אחת אוחדו, ופרטים שגויים (שנה, כותר, הוצאה) תוקנו לפי רשומות קטלוג. פרטים שחסרו בתזה לא הושלמו בניחוש.',
        thesis_he='מקורות בעברית', thesis_en='מקורות בשפות אחרות',
        note_h='על הרשימה', note=['כללי הציטוט: APA, מהדורה 7 (American Psychological Association, 2020). מקורות בעברית מעוצבים לפי הנוסח העברי המקובל של APA.', 'יצירות קלאסיות ומקורות קנוניים מובאים לפי המהדורה או התרגום שהאתר נשען עליהם. יצירות שתורגמו מצוינות עם שנת הפרסום המקורית.', 'חומרים פנימיים שלא פורסמו, כמו מסמכי סדנאות וטיוטות, אינם ברשימה.'],
        self_k='עבודת התזה',
    ),
    'en': dict(
        title='Bibliography | The Ecosystemic Flâneur',
        desc='The bibliography of The Ecosystemic Flâneur: the sources and quotations the site rests on, and the reference list of the 2012 thesis, in APA 7th edition.',
        kicker='Research home · Sources', h1='Bibliography',
        lead='The sources and quotations the pages of this site rest on, and the reference list of the thesis the idea grew from. Every entry follows the APA style, 7th edition.',
        back='Back to the research home', other='עברית', other_href='../../../research/sources/', back_href='../',
        site_h='Sources of the site', site_p='Sources the site quotes, mentions or draws on: on the pages of the way, the figure of the wanderer, the research home, the echoes, the word field and the tool catalogues. A source listed here is a partner in conversation, not necessarily a source the approach is derived from.',
        thesis_h='The thesis, 2012', thesis_p='The reference list of the master’s thesis, as it appeared there, edited to APA 7. Entries listed more than once were merged, and wrong details (year, title, publisher) were corrected against catalogue records. Details missing from the thesis were not filled in by guesswork.',
        thesis_he='Sources in Hebrew', thesis_en='Sources in other languages',
        note_h='About this list', note=['Citation style: APA, 7th edition (American Psychological Association, 2020). Hebrew sources follow the usual Hebrew adaptation of APA.', 'Classical and canonical works are cited in the edition or translation the site relies on. Translated works give the year of original publication.', 'Unpublished internal materials, such as workshop documents and drafts, are not listed.'],
        self_k='Master’s thesis',
    ),
}


def li(entry, page='he'):
    lang, html = entry
    if lang == 'he':
        return f'<li>{html}</li>' if page == 'he' else f'<li lang="he" dir="rtl">{html}</li>'
    return f'<li lang="en" dir="ltr">{html}</li>'


def page(lang):
    t = TXT[lang]
    rtl = lang == 'he'
    up = '../../' if rtl else '../../../'
    url = 'https://ecosystemicflaneur.com/' + ('' if rtl else 'en/') + 'research/sources/'
    toc = [('site', t['site_h'])] + [(k, he if rtl else en) for k, he, en, _ in SITE] + [('thesis', t['thesis_h']), ('about', t['note_h'])]
    secs = ''.join(
        f'\n      <h3 id="{k}">{he if rtl else en}</h3>\n      <ol class="bib">\n        ' + '\n        '.join(li(e, lang) for e in sorted(items, key=sortkey)) + '\n      </ol>'
        for k, he, en, items in SITE)
    thesis_self = THESIS_SELF if rtl else THESIS_SELF_EN
    return f'''<!doctype html>
<html lang="{lang}" dir="{'rtl' if rtl else 'ltr'}" class="sub">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex" data-source-copy>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t['title']}</title>
<meta name="description" content="{t['desc']}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="he" href="https://ecosystemicflaneur.com/research/sources/">
<link rel="alternate" hreflang="en" href="https://ecosystemicflaneur.com/en/research/sources/">
<link rel="alternate" hreflang="x-default" href="https://ecosystemicflaneur.com/research/sources/">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{t['title']}">
<meta property="og:description" content="{t['desc']}">
<meta property="og:image" content="https://ecosystemicflaneur.com/img/ego-eco.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;700&display=swap">
<link rel="stylesheet" href="{up}site.css">
<link rel="stylesheet" href="{up}fractal.css">
<style>
.am .deep-hero h1{{max-width:18ch}}
.am .meta{{margin-top:20px;font-size:.92rem;color:var(--muted)}}
.am h3{{margin:clamp(26px,3.5vw,38px) 0 10px;font-size:1.08rem;color:var(--gold-t,var(--ink))}}
.am .bib{{list-style:none;margin:0;padding:0;display:grid;gap:0;font-size:.95rem;line-height:1.6}}
.am .bib li{{padding:9px 0 9px 0;border-top:1px solid var(--line);padding-inline-start:2em;text-indent:-2em;overflow-wrap:anywhere}}
.am .bib li[dir="ltr"]{{text-align:left;unicode-bidi:isolate}}
.am .bib li[dir="rtl"]{{text-align:right;unicode-bidi:isolate}}
.am .bib a{{overflow-wrap:anywhere}}
.am .self{{padding:16px 18px;border:1px solid var(--line);border-radius:8px;background:var(--paper);margin:12px 0 8px}}
.am .self .k{{display:inline-block;font-size:.74rem;font-weight:700;letter-spacing:.04em;padding:2px 10px;border-radius:999px;margin-bottom:6px;border:1px solid currentColor;color:var(--gold-t,#b08a2e)}}
.am .self p{{margin:4px 0 0}}
.am .self [dir="ltr"]{{text-align:left}}
.am ul.plain{{margin:0;padding-inline-start:1.2em;display:grid;gap:8px}}
</style>
</head>
<body class="sub am">

<header class="bar">
  <div class="wrap">
    <a class="brand" href="{up}"><i class="walker-fig" aria-hidden="true"></i>המשוטט</a>
  </div>
</header>

<main>

<section class="deep-hero">
  <div class="gridbg" aria-hidden="true"></div>
  <div class="wrap">
    <p class="kicker">{t['kicker']}</p>
    <h1>{t['h1']}</h1>
    <p class="lead">{t['lead']}</p>
    <p class="meta"><a href="{t['back_href']}">{t['back']}</a> · <a href="{t['other_href']}" hreflang="{'en' if rtl else 'he'}" lang="{'en' if rtl else 'he'}">{t['other']}</a></p>
  </div>
</section>

<div class="wrap deep-layout">
  <nav class="toc" aria-label="{'תחנות בעמוד' if rtl else 'On this page'}">
    {''.join(f'<a href="#{k}">{v}</a>' for k, v in toc)}
  </nav>

  <div class="deep-main">

    <section id="site">
      <p class="num">01</p>
      <h2>{t['site_h']}</h2>
      <p class="prose">{t['site_p']}</p>{secs}
    </section>

    <section id="thesis">
      <p class="num">02</p>
      <h2>{t['thesis_h']}</h2>
      <div class="self"><span class="k">{t['self_k']}</span><p{'' if rtl else ' lang="en" dir="ltr"'}>{thesis_self[1]}</p>{'<p lang="en" dir="ltr">' + THESIS_SELF_EN[1] + '</p>' if rtl else ''}</div>
      <p class="prose">{t['thesis_p']}</p>
      <h3 id="thesis-he">{t['thesis_he']}</h3>
      <ol class="bib" lang="he" dir="rtl">
        {''.join(f'<li>{h}</li>' for _, h in THESIS_HE)}
      </ol>
      <h3 id="thesis-en">{t['thesis_en']}</h3>
      <ol class="bib">
        {''.join(li(e) for e in sorted(THESIS_EN, key=sortkey))}
      </ol>
    </section>

    <section id="about">
      <p class="num">03</p>
      <h2>{t['note_h']}</h2>
      <ul class="plain">{''.join(f'<li>{p}</li>' for p in t['note'])}</ul>
      <p class="prose"><a class="more" href="{t['back_href']}">{t['back']}</a></p>
    </section>

  </div>
</div>
</main>

<footer><div class="wrap"><span>{'המשוטט האקוסיסטמי · בית המחקר' if rtl else 'The Ecosystemic Flâneur · Research home'}</span></div></footer>
</body>
</html>
'''


def sortkey(e):
    import re, unicodedata
    lang, html = e
    s = re.sub('<[^>]+>', '', html)
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()
    s = s.replace('de bono', 'debono').replace('de certeau', 'decerteau')
    return (0 if lang == 'he' else 1, s)


if __name__ == '__main__':
    for lang, rel in (('he', '_source/research/sources/index.html'), ('en', '_source/en/research/sources/index.html')):
        p = os.path.join(ROOT, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, 'w', encoding='utf-8').write(page(lang))
        print('wrote', rel)
    n = sum(len(x[3]) for x in SITE)
    print('site entries', n, 'thesis', len(THESIS_HE) + len(THESIS_EN))
