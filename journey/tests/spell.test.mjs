// node journey/tests/spell.test.mjs
// The typo check (journey/spell.js): it suggests, it never changes a word by itself.
import { createRequire } from 'module'; import assert from 'assert';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
const S = require('../spell.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('✓', name); };

t('without the word list nothing is suggested (no false alarms while it loads)', () => {
  assert.equal(S.ready(), false); assert.deepEqual(S.check('דרורר תל אביב'), []);
});
require('../he-words.js'); S.reset();
const first = (text) => (S.check(text)[0] || {}).options?.[0];

t('the word list is loaded', () => assert.equal(S.ready(), true));
t('the reported case: "דרורר תל אביב" → "דרום"', () => {
  const r = S.check('דרורר תל אביב');
  assert.equal(r.length, 1); assert.equal(r[0].word, 'דרורר'); assert.equal(r[0].options[0], 'דרום');
});
t('a leading particle stays: "בדרורר" → "בדרך" or "בדרום"', () => S.check('בדרורר')[0].options.forEach(o => assert.ok(o[0] === 'ב', o)));
t('common slips', () => {
  assert.equal(first('הסיפרוים של הרחוב'), 'הסיפורים');   // two letters swapped
  assert.equal(first('הרחווב'), 'הרחוב');                 // a doubled letter
  assert.equal(first('שוטטת בעיר'), 'שוטטות');            // a missing ו
  assert.equal(first('סקרנוות'), 'סקרנות');               // an extra ו
  assert.equal(first('פלורנתין'), 'פלורנטין');            // ט/ת
  assert.equal(first('תלאביב'), 'תל אביב');               // a missing space in a place name
  assert.equal(first('האנשים לא מכירם אחד את השני'), 'מכירים');
});
t('ordinary answers raise nothing', () => {
  for (const s of ['השכונה שלי בגבעתיים', 'סיפורים של אנשים בכל פינה', 'בניינים ישנים נעלמים והקהילה מתפרקת',
    'הזקנים יושבים על הספסל ליד המכולת ומדברים', 'המקום מוזנח, יש זבל וגרפיטי על הקירות',
    'חנויות קטנות של בעלי מלאכה, ריח של קפה ומאפים', 'נוף לים, רוח, שקיעה, מדרגות ישנות', 'מבוגרים בודדים, חוסר בצל, מעט ספסלים',
    'אני רוצה להבין את הקשר בין התושבים לגינה', 'הדהוד, התהוות, היסחפות', 'עצי ג\'קרנדה ליד המתנ"ס', 'לגלות את הסיפורים של המקום'])
    assert.deepEqual(S.check(s), [], s);
});
t('short words and other scripts are left alone', () => assert.deepEqual(S.check('גשם ב-cafe 123 אבג'), []));
t('a word the person chose to keep is not raised again', () => assert.deepEqual(S.check('דרורר תל אביב', ['דרורר']), []));
t('while typing, the last word waits for a space', () => {
  assert.deepEqual(S.checkTyping('תל אביב דרורר'), []);
  assert.equal(S.checkTyping('דרורר תל')[0].word, 'דרורר');
});
t('apply changes only the chosen word, in place', () => {
  const text = 'דרורר תל אביב, דרורר';
  const r = S.check(text)[0];
  assert.equal(S.apply(text, r.at, r.word, r.options[0]), 'דרום תל אביב, דרורר');
});
t('deterministic', () => assert.deepEqual(S.check('הסיפרוים בדרורר'), S.check('הסיפרוים בדרורר')));
console.log(n + ' tests passed');
