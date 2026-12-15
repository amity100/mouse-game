# TOPO! • שעת הצהריים • גרסת Codex

זהו קטע הפתיחה בענף `codex/topo-kitchen-escape`. ריצה מוצלחת נמשכת כ־40 שניות ומסתיימת מעבר לדלתות השירות.

סצנת השולחן מבוססת על [הפתיחה הקצרה של הגרסה החדשה](https://github.com/amity100/mouse-game/tree/b57a459fb5d1d315cb69335f4e608a9749c9feb1), לפני הוספת ההדרכה. טופו עולה על שולחן העבודה אחרי כשש שניות. הטבחית עם המערוך מבחינה בו ראשונה, השף מנסה לתפוס אותו והצוות מגיב לקריאות בזמן הריצה.

## איך משחקים

[קובץ המשחק העצמאי](codex-release/TOPO-Codex.html) כולל את המודלים, הצלילים והגופנים. במחשב מורידים אותו דרך Download raw file ופותחים בדפדפן שתומך ב־WebGL 2. בטלפון נוח לשחק דרך שרת במצב אנכי.

טופו רץ לבד. גררו לצד כדי לשנות את קו הריצה, הקישו כדי לקפוץ והחליקו למטה כדי להשתחל מתחת לעגלה. במקלדת משתמשים בחיצים, ברווח לקפיצה וב־Escape להשהיה. אפשר להסתיר את הרמזים בתפריט הפתיחה ובזמן השהיה.

הרמז מציע דרך אחת לעבור. אפשר למשל לעקוף את העגבניות של השף משמאל או לזנק מעליהן. אם טופו נוגע בפרי הוא מתגלגל לפי כיוון הפגיעה. שתי היתקלויות סמוכות מחזירות את טופו אוטומטית לנקודת שמירה.

אחרי המעבר מתחת לעגלה, הטבח עם הקערה מחליט באיזה צד לנסות לתפוס את טופו. נסו למשוך אותו ימינה ואז להתחמק שמאלה כשהוא מתכופף. אפשר גם לזנק מעל הקערה.

## Development

The Codex entry is `TOPO-Codex.html`. Its controller, camera, staging and interface live in `src/codex/`. The kitchen, rigged characters, renderer and audio are from `faceted-style` at `ce622a6`. The default entry and published files in `docs/` remain unchanged.

Use Node 22.12+ and run `npm ci`. For live editing run `npm run codex` and open `/TOPO-Codex.html` on the Vite server.

```sh
npm run build:codex
python -m http.server 3000 --bind 0.0.0.0 --directory preview
```

The build writes `preview/index.html` for HTTP and `preview/TOPO-Codex-Offline.html` for offline play. Copy the latter to `codex-release/TOPO-Codex.html` to refresh the release. The root HTML entry requires Vite.

### Character animation

The staff use the original human rig and pose library. `src/codex/cast.js` coordinates each task with the prop transforms in `set.js`. The foot placements in `motion.js` follow the distance travelled by each person. Each hand blends between its free pose and a contact point on the corresponding prop.

The Codex cast uses a local copy of the hand rig in `src/codex/hands.js`. It mirrors the mesh and bind pose together, gives each finger its own knuckles and shares palm rotation between the forearm and wrist. During a reach, the arm solver accounts for the offset from the wrist to the contact pad. The baker presses down on the worktop, the waiter supports his plates from below and the cook holds the bowl from both sides.

The pin and bowl accelerate late in the movement. The crew signal their intent with a weight shift or a raised arm before the fast part begins. Their impact times and the input windows stay fixed.

The reference for the early table chase is the last build before the tutorial on `faceted-style` at `b57a459`. The Codex opening retains its own route and controls. `panic.js` interrupts tasks where the background staff are in their animation cycles. The first shout carries down the counter. The nearer actors track the mouse, the cooks at the stoves turn toward the noise, and the dishwasher backs away from the sink. The chef follows the mouse all the way to the doors.

Run `node tools/check-codex-motion.mjs` to check handedness, palm direction, prop contact, strike timing and joint continuity for nine characters at 30, 60 and 90 simulation steps per second. The test uses the local character pack. It does not require a browser or a running server.

### Playtest

- Watch the rolling pin lift and settle on the board. The baker releases one handle before the other. Hold the title for a few seconds and replay to check different starting poses.
- Watch the ladle settle against the rim, the cook recoil and the tomatoes spill. Watch the waiter keep one dish level while the stack slips off his other hand.
- Compare a run following the hints with one using the alternate actions in `route.js`. Try running into the fruit to see it scatter.
- Pause during the cheese theft, resume, slide under the trolley and check the view back down the aisle.
- Hold right as you exit from under the cart. The bowl and the hint should swap sides together. Check that steering after the hint appears cannot move the bowl to the safe side.
- Miss two nearby actions, check the automatic restart, then play through the doors and replay. Check that the cheese and crockery reset.
- Load the standalone HTML with networking disabled and verify sound after the first tap.
