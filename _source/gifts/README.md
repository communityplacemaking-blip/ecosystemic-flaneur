# Gifts gallery data

`gifts.json` holds the gifts that are published in /gifts/. It starts empty.

A gift reaches the team by mail from /participate/#gift. Nothing is published automatically. To publish one:

1. Read it, and check the consent line in the message. Publish only "אפשר לפרסם בגלריה, עם השם שבחרתי" or "אפשר לפרסם בגלריה, בלי שם".
2. Add a record: `id` (latin letters, digits, dashes), `kind` (`discovery` or `invitation`), `title`, `text`, and only what the sender agreed to:
   `meaning`, `name` (only with "עם השם שבחרתי"), `place` (only if they allowed mentioning the place), `image` (a file in /img/gifts/, no identifiable people without consent) with `image_alt`,
   and `"social": true` only if they also agreed to sharing on the Wanderer's networks.
3. Run `python3 preview/one-world/_build/build.py --live`, and for share cards `node preview/one-world/_build/gift_cards.js` (writes img/gifts/share/<id>.png, 1080×1350).
4. Open a pull request. A gift is taken down at the sender's request: remove its record, its image in img/gifts/ and its share card in img/gifts/share/, then rebuild.
