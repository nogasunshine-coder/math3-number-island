# שילוב "אי המספרים" באיי הלמידה

החבילה הזאת בנויה על חבילת השילוב של וארא (li-vaera-handoff). קודם משלבים את וארא, ואחר כך את זו.

## מה להעתיק
1. **`engine/`:** מעתיקים לשורש הפרויקט, באותם נתיבים. אלה קבצים מלאים: חדשים, או מחליפים את הגרסה של וארא.
   - **חדשים:**
     - `js/core/gen.js` – מחוללים.
     - `js/core/expr.js` – סדר פעולות.
     - `js/ui/mathui.js`, `js/ui/toolbox.js`.
     - `js/activities/steps|ops|build|pickpic|detective.js`.
     - `css/math.css`.
   - **מעודכנים:**
     - `session.js` – סבב תיקון ממפרט, ועובדת המשך.
     - `progress.js` – מיומנויות, רמות ועובדות.
     - `validate.js` – type `gen`, toolbox, welcome/trail.
     - `content.js` – expandGen.
     - `station.js` – יצירה בזמן הצגה, 🧰, ‏api.say.
     - `island.js` – בחירת רמה.
     - `parents.js` – טבלת מיומנויות.
     - `title.js` – טקסט פתיחה מתוך האי.
     - `activities/index.js`.
2. **`index.html`:** מוסיפים `<link rel="stylesheet" href="css/math.css">`.
3. **התוכן:**
   - `content/math3.json` ← `content/`.
   - מוסיפים ל-`content/islands.json`:
     `{ "id": "math3", "file": "math3.json", "world": [x, y], "thumb": "art/themes/numbers/island-thumb.svg" }`
4. **הערכה:** את `content/theme-numbers.json` מוסיפים תחת `themes` ב-`content/themes.json`, ואת `art/themes/numbers/` מעתיקים.
5. **בדיקות:** את `tests/gen.test.mjs` מעתיקים, ומריצים: `node tests/gen.test.mjs`.

## תאימות
- כל השינויים תואמים לאחור. אי בלי `gen`, ‏`levels` או `toolbox` מתנהג בדיוק כמו קודם.
- כלי אחד שונה בכוונה: `title.js` כבר לא כותב "לאורך היאור". הטקסט מגיע מ-`welcome` ו-`trail` של האי, ויש ברירת מחדל כללית. לאי וארא מוסיפים בקובץ שלו:
  `"welcome": "היי! אני ג׳רלד. בואי נצא יחד למסע לאורך היאור, ונתכונן למבחן!", "trail": "תחנה אחרי תחנה לאורך היאור"`
- עובדות כפל וחילוק נשמרות לכל ילד (`progress.<id>.facts`), בלי קשר לאי – הכנה למאמן השליפה העתידי.

אין בחבילה פרטים אישיים, שמות ילדים או פרטי גישה.
