# TOPO! • Codex • הבריחה מהמטבח

גרסת ניסיון נפרדת של המרדף הראשון. משך ריצה נקייה הוא כ־35 שניות.
הגרסה הזו מסתיימת במזווה. היא נשמרת בענף `codex/topo-kitchen-escape`.

## משחק

מורידים את [קובץ המשחק העצמאי](codex-release/TOPO-Codex.html) דרך Download raw file ופותחים אותו בדפדפן שתומך ב־WebGL 2. הצלילים, הגופנים והמודלים כלולים בקובץ. בטלפון מומלץ לפתוח את גרסת השרת בדפדפן במצב אנכי.

- מחליקים שמאלה או ימינה כדי לעקוף מכשול. טופו חוזר למרכז אחרי העיקול.
- מקישים או מחליקים למעלה לקפיצה. מחליקים למטה כדי לגלוש מתחת לארון.
- אפשר לשחק גם בחיצים. מקש הרווח מקפיץ ו־Escape משהה.
- מחפשים שלוש גבינות גדולות בתוך טבעות זהב. תזמון התחמקות ברגע האחרון נותן פרץ מהירות.
- כשמופיעה אזהרה אדומה, פגיעה נוספת מאפשרת לשף לתפוס את טופו. המשחק חוזר אוטומטית לנקודת שמירה.

## Development

This is the Codex opening chase based on `faceted-style` at `ce622a6`. It reuses the project's original rigged characters, kitchen, rendering and sound assets. Its separate entry is `TOPO-Codex.html`. All new gameplay lives under `src/codex/`. Only this entry requests the open cabinet bay. The default game and its published files under `docs/` are unchanged.

Use Node 22.12+ and run `npm ci`. For live editing run `npm run codex` and open `/TOPO-Codex.html` on the Vite server.

```sh
npm run build:codex
python -m http.server 3000 --bind 0.0.0.0 --directory preview
```

The custom build writes `preview/index.html` for HTTP and `preview/TOPO-Codex-Offline.html` for offline play. Copy the latter to `codex-release/TOPO-Codex.html` to refresh the standalone release. The root HTML entry requires Vite.

### Checks

Play the run once with just the eleven obstacle cues. Replay it with all three gold jumps. Try a late swipe, backgrounding the page and resuming it, missing the trolley and cabinet in succession, and replaying from the pantry. A checkpoint should preserve the score without counting any collected cheese twice. The offline file should load on its own with networking disabled.
