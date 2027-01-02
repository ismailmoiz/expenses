# Architecture

How the parts of this app connect. Rules for changing it are in `AGENTS.md`; bookkeeping rules are in the owner's
private "AI HANDBOOK - read first" Google Doc. This file is public: structure only, never personal data or private sheet ids.

## The whole system

There is no server and no build step. Google Sheets is the database, and every screen is a page that reads it directly.

```mermaid
flowchart LR
  subgraph Google["Owner's Google account"]
    MAIN["Main expense sheet<br/>+ hidden APP_CONFIG tab"]
    ITEMS["Receipts and items sheet"]
    PRIV["Private goals sheet<br/>(owner only)"]
    DRIVE["Drive: receipt photos"]
    CAL["Google Calendar<br/>(view only)"]
    STEPS["Google Health steps<br/>(view only)"]
  end
  SITE["Website<br/>(GitHub Pages, this repo)"]
  ART["Claude ledger artifact<br/>(copy of this code)"]
  DESK["Claude desktop spend widget"]
  PHONE["Claude My Day Android widget"]
  SITE <--> MAIN & ITEMS & PRIV
  SITE --> DRIVE
  CAL & STEPS --> SITE
  ART <--> MAIN & ITEMS & PRIV
  ART --> DRIVE
  CAL --> ART
  MAIN & ITEMS --> DESK
  PRIV <--> PHONE
```

| Screen | Where its code lives | How it reaches Google | Writes? |
|---|---|---|---|
| Website | This repo, `main` branch | Google sign-in in the browser (`loader.js`) | Yes |
| Ledger artifact | Claude, rebuilt by hand from this repo | Claude's Google connectors | Yes |
| Desktop spend widget | Claude only | Claude's Google Sheets connector | No |
| My Day Android widget | Claude only | Claude's Google Sheets connector | Only to-do "done" marks, and catch-up Namaaz "done" marks with their date |

Merging to `main` updates the website only. The other three change only when someone updates them in Claude.

Google's sharing settings decide who sees what, not this code. Anyone can load this code and the sign-in screen. People the money
sheets are shared with get Money and Add. Today, Deen, Calendar and Goals need the private goals sheet, so only the owner gets them.

## Files in this repo

| File | Job |
|---|---|
| `index.html` | Page structure, all colour tokens and shared styles, the sign-in screen (`#gate`) |
| `loader.js` | Google sign-in, Google API calls, loads the settings, starts the app. Website only |
| `app-main.js` | Money: charts, balances, entries, quick add, receipts. Also the menu (`VIEWS`, `showView`): at the bottom on phones, on the left from 900 px |
| `app-goals.js` | Today, Deen and Goals. Appears only if the account can read the private goals sheet |
| `app-calendar.js` | Calendar: day, week, month, and the offline Hijri dates. Needs `app-goals.js` |
| `app-start.js` | Runs last: applies the settings, wraps writes in `safeWrites`, starts the language button and the loading |
| `app-lang.js` | The language button (DE / EN / Arabic): swaps the words on the screen, German first. Never touches the data |
| `app-words.js` | The words for it: each sentence of the app with its German and Arabic text. No private words |
| `manifest.json`, icons | Lets a phone add the site to its Home screen |

## How the website starts

1. `index.html` shows the sign-in screen, loads `app-lang.js` and `app-words.js` (for now they translate only that screen) and `loader.js`.
2. The owner signs in. Google's pass lasts about an hour and is kept in `localStorage`. A site without a server can't renew it silently.
3. `loader.js` reads column A of the `APP_CONFIG` tab and removes the leading `|` from every row.
4. It joins `app-main.js`, `APP_CONFIG`, `app-goals.js`, `app-calendar.js` and `app-start.js`, in that order, and runs them as **one function**.

Because of step 4, the files share one scope. There are no imports, two files must not use the same top-level name, and a
syntax error in any part, `APP_CONFIG` included, stops the whole app.

## The language button

- The code keeps writing English. `app-lang.js` watches the page and replaces each sentence it finds in `LANG_WORDS`; going back to English
  restores the exact text. Selects keep their values, and what the owner typed is not in the list, so it stays as typed.
- `LANG.start` runs in `app-start.js` **after** the first drawing, because cards take their ids from the English headings.
- Words that belong to the private settings are in `APP_CONFIG` as `MY_WORDS`, in the same form. Without it those few stay English.
- Weekday letters come from `WD7` / `gWd` in `app-goals.js`; hidden marks tell the two T's and S's apart. The recap picture is translated by `gSay`.
- The choice is kept in `localStorage` (`lang`). Arabic turns the page right to left; numbers, charts and the Goals tabs stay left to right.

## APP_CONFIG: the private half of the code

`APP_CONFIG` is JavaScript stored in a sheet, one line per row. `app-main.js` does not work without it. It provides:

- **Values:** file ids (`LEDGER_IDS`, `GOALS_SHEET`), balances, plan, bills (`DUE`), budgets, `DAILY_TARGET`, labels (`WHO`), family matching, shop names, fasting days and times, `CALENDARS`.
- **Functions** this repo calls but does not define: `renderPlan`, `renderHousehold`, `renderDue` (from `app-main.js`) and `mumDay` (from `app-goals.js`).

Two ids can't live there, because they are needed to reach it: `CLIENT_ID` (Google sign-in) and `CONFIG_SHEET` (the main sheet)
are fixed at the top of `loader.js`. `CONFIG_SHEET` and the main sheet id in `LEDGER_IDS` must point to the same sheet.

So a name that looks undefined in this repo may live there. Check `APP_CONFIG` before "fixing" or renaming it.

Protecting the tab stops edits, not reading: anyone the main sheet is shared with can read `APP_CONFIG`. That is why goals
are in a separate sheet.

## Reading and writing data

- App code reads and writes Sheets, Drive and Calendar through `mcp.callTool(server, tool, args)` or `mcp.watchTool(...)`. In Claude
  that is the real connector; on the website `loader.js` provides the same shape over Google's APIs. A new tool must be added to
  `tools` in `loader.js`, and declared on the artifact.
- Two website-only things skip `mcp` and use helpers from `loader.js` instead: reading Google Health steps (`window.ledgerSteps`) and
  the taps that ask for the Calendar or steps permission (`ledgerCalendar.connect()`, `ledgerSteps.connect()`).
- The website writes with Google's `USER_ENTERED` mode, so a cell starting with `=` would become a live formula. `safeWrites` in
  `app-start.js` prevents that. Every write must go through the wrapped `mcp`.
- Money data is read again every 60 seconds while the page is visible.
- Goals data is read again every 5 minutes (`gReload`), but not while the page is hidden, a save is waiting, a sheet is open or the owner is typing.
  Calendar months are kept for 10 minutes (`CAL_FRESH`).
- Hijri dates are worked out on the device by the Misri algorithm (`calMisri` in `app-calendar.js`, MIT, same source as mumineencalendar.com), so they
  don't depend on Google Calendar being connected. The calendar's own daily Hijri titles are hidden. The main Miqaats (`CAL_MIQAATS`) show only on days
  for which the Google Miqaats calendar isn't loaded. Prayer times are never worked out: they come only from the timetable in `APP_CONFIG`.
- The Week in Review (`wrWeek` in `app-goals.js`) is worked out on the device each time it is drawn, from tabs already read. It writes only the
  next week's three priorities, to the `WEEKLY` tab, after reading that tab's rows again because the weekly report writes there too. Its food figure comes
  from `foodBetween` in `app-main.js` (dated receipts minus their giving, household and reimbursable items) and is never saved in the goals sheet.
  It shows wins the owner typed, never diary thoughts or Muhasaba text. The recap picture is drawn on a canvas on the device and is not uploaded.
- The Week bento (`gBento`), 28-day sparkline (`gSparkCard`), Focus goal rings (`gFocus`) and Milestone coins (`gBadges`, pure CSS `.coin`), the catch-up tally (`gNzTally`) and Recently achieved (`gAchList`) in `app-goals.js` are also
  worked out on the device from already-loaded tabs, make no extra sheet reads or writes, and never display diary thoughts or Muhasaba text. The
  digit-roll helper is defined separately in `app-main.js` (`rollNode`) and `app-goals.js` (`gRoll`) so `goals.js` needs no extra `window` bridge in the Claude artifact.
- Calm motion and glass helpers sit together in `app-goals.js`, need no `window` bridge and read or write no sheet:
  - `gLensStart` / `gLensPass` (curved-edge glass, Chrome only): adds one hidden `<svg id="glassDefs">` to `<body>` with one `<filter id="lensN">` per card size (`w_h_r_blur`),
    and sets an inline `backdrop-filter:url(#lensN)` plus the class `lens` on the outer cards in `LENS.sel`. It never touches a card inside another blurred one, a card taller than 1500 px,
    or any card under `prefers-reduced-transparency`; those keep the plain CSS blur or solid colour. Unused filters are removed on every redraw or resize.
  - `gFly` (quick-add pill for to-dos, groceries and food): list builders mark the new item's row with `data-fresh` (`gFresh`). It stops by itself when that row leaves the page.
    The to-do's and grocery item's own redraw after saving waits until the pill has landed.
  - `gBurst` (one ring, eight flecks): five catch-up Namaaz complete, a step of a focus goal, the day's last habit or last to-do. It shows at the tap, before the save is confirmed.
  - `gMic` (voice typing, only where the browser has `SpeechRecognition` and the page may use the microphone): fills the box and marks it dirty; it never saves. `gClean` stops it.
    Chrome sends the sound to Google, so never add it to Muhasaba or the Diary.
- Redraws rebuild the goals cards. A new text or number box there needs its own unique `data-k`, or unsaved typing in it is lost.
- Goals data is read by `gLoad()` and turned into objects by `gParse()` in `app-goals.js`. Those two are the reference for its tabs and columns.
- Today (`gRenderNow`, `app-goals.js`) is three groups of cards (`.hgrid`): one column on phones, two from 640 px, three from 1100 px. Below them in `.hmore`: To-dos (with Grocery and Coming buttons), Steps/Food pills, and Focus goals; Countdowns and the older 6 habits sit folded under "More: countdowns & habits". "Later" on "Do now" only reorders for this visit and saves nothing.
- The five Namaaz (`gNzTap`): each tap appends `DATE`, `NAMAAZ`, `DONE` (1 or 0) to `NAMAAZ DAILY` in the goals sheet; the last row for a day and Namaaz wins. **Fajr is not in that tab**: its circle is the `fajr` must-do in `DONE LOG`. The day ends at Sihori, as for must-dos. The Deen page (`gDeen`) shows the same data for the week.
- The +5 buttons (`gStudyAdd`) append one `STUDY` row each (`DATE`, `LANG`, 5, blank, `+5 in the app`). Undo (`gStudyUndo`) checks the row it just wrote and sets `MINUTES` to 0 and `NOTE` to `undone`; no row is deleted.
- Daily must-dos on Today (`gMustTiles` and the "Do now" card `gDoNow`, `app-goals.js`) are tickable with one tap (`gMustTick`): ticking appends a row (`DATE`, `TIME`, `WHAT HE DID`, `NOTE`, `TYPE`, `MUST DO ID`) to `DONE LOG` through `gEnqueue` and the wrapped `mcp`. Undoing re-reads that row first and, if it still matches, writes `"undone"` in column D (`NOTE`), keeping any older note after it, and clears column F (`MUST DO ID`) without deleting the row; `gParse()` hides `"undone"` rows everywhere. A must-do day ends at the end of Sihori (`gMustDay`), not at midnight; a tick after midnight is dated the day before and its TIME names the real date.
- Goals writes wait in one queue (`gEnqueue`), so quick taps save in order. Log-style tabs only grow, and the last row for a day wins.
- Saving a receipt makes up to four separate writes: one total row in the main sheet, the photo, one receipt row, then the item rows.
  It is **not** all-or-nothing. If it stops halfway, the page says which parts were saved.
- Editing an old entry re-reads the row first and skips it if the sheet has changed since.

## Names shared through `window`

| Name | Set in | Used by |
|---|---|---|
| `LEDGER_SITE` | `loader.js` | Main and calendar: true on the website, missing in the artifact |
| `ledgerCalendar`, `ledgerSteps` | `loader.js` | Calendar and goals. Missing in the artifact |
| `ledgerSignOut` | `loader.js` | The Sign out button in `index.html` |
| `showView`, `layoutDock`, `viewPicked` | `app-main.js` | Goals uses `showView` and `viewPicked`; `app-start.js` runs `layoutDock` |
| `gRenderRings` | `app-goals.js` | `renderAll()` in `app-main.js`, so the food figures on Today and in Goals → Week update |
| `gFoodReady` | `app-goals.js` | The receipt and item readers in `app-main.js`, so an open Week in Review fills in its food figure, and Recently achieved its food weeks |
| `calOpen` | `app-calendar.js` | `showView()` in `app-main.js` |

## Links into the app

The part after `#` in the address opens a place. `#namaaz` opens Deen on `gNz` (Catch-up Namaaz); `#sabak`, `#hifz` and `#diary` lead to `gSb`, `gHz` and
`gDiary` (`gJump` in `app-goals.js`). `#week-review` opens the Week in Review on the last finished week (from Sunday 18:00, the week just ending); it is meant for
the Monday reminder or email. `#myday` is the only link the My Day widget uses today; it also makes the page show why goals couldn't load.

## What differs in the Claude artifact

- `index.html` has no sign-in screen and no `loader.js`. `app-main.js`, `APP_CONFIG` and `app-start.js` are pasted in as one inline script.
- `app-goals.js` followed by `app-calendar.js` is a separate file, `goals.js`. Its script tag is the first thing in `<body>`, so it runs **before**
  `APP_CONFIG`, the reverse of the website. `GOALS_SHEET` doesn't exist yet at that point, so the inline script sets `GOALS.id` afterwards.
  `goals.js` is also **outside** the shared scope, so the inline script puts what it needs on `window`. A new shared name used by the goals or calendar code works on the website and
  fails in the artifact until it is added there.
  The Week in Review needs `foodBetween` there, next to `foodSpent` and `foodTarget`; without it the week's food shows `€ –`. The same goes for `rows` (a getter, because the list is replaced on every load):
  without it this month's food money shows `€ –`.
- `app-lang.js` and `app-words.js` are separate files there too, loaded right before the inline script.
- Only the artifact can read a receipt photo with AI. On the website the receipt is typed by hand.
- Only the website can read Google Health steps.
- The voice-typing button hides itself in the artifact if the page isn't allowed to use the microphone.
- `APP_CONFIG` is a copy from the day of the rebuild, so a changed balance shows on the website at the next load but in the artifact only after a rebuild.

## If you change this, also check that

| Change | Also affects |
|---|---|
| Any `app-*.js` or `index.html` | Rebuild the ledger artifact |
| Any `APP_CONFIG` row | Rebuild the ledger artifact |
| Any text the app shows, or a new one | Add or change its line in `app-words.js` (private words: `MY_WORDS` in `APP_CONFIG`), or it stays English |
| `DAILY_TARGET` or `FAMILY` in `APP_CONFIG` | The desktop widget finds these two by their exact text (`const DAILY_TARGET = ...;`, `const FAMILY = /.../`). Keep that form |
| The food rule (`isOwnFood` in `app-main.js`) | The desktop widget has its own copy of the rule |
| Item categories in the items tab (giving, household, reimbursable) | `foodBetween` in `app-main.js` leaves those lines out of the week's food |
| Columns of the expense, receipt or item tabs | `app-main.js` and the desktop widget both read by position |
| Rows or columns of the goals sheet's `WIDGET` tab (`A1:M67`) | The My Day widget reads it by position |
| Columns of `DONE LOG`, `STUDY`, `NAMAAZ DAILY` or `WEEKLY` | `gParse()`, `gNzTap`, `gStudyAdd` and `gStudyUndo`, daily must-do tick/undo (`gMustTick`), the Week in Review (`wr…` in `app-goals.js`), Recently achieved (`gAchList`), and the weekly report that writes them |
| Column positions in the other goals tabs | `gParse()`, the `WIDGET` formulas, and the My Day widget, which writes its "done" marks by position |
| Colours at the top of `index.html` | The widgets have their own copies, and so does the recap picture (`WR_PNG` and `wrBand` in `app-goals.js`) |
| A class or id on a money figure, or a new one | The `body.hush` list in `index.html`, or the 👁 button won't blur it |
| A glass card's class, or a new one | The `prefers-reduced-transparency` list in `index.html`, and `LENS.sel` / `LENS.outer` in `app-goals.js` |
| A `window` name, or a new shared one | The table above, and the names the artifact's inline script sets |
| A `#` link, or the ids `gNz`, `gSb`, `gHz`, `gDiary` | `gJump`, the My Day widget's link (`#myday`), and the weekly reminder's link (`#week-review`) |
| The Hijri conversion (`calMisri`) | The My Day widget has its own copy |
| The main sheet or the Google sign-in client | `CONFIG_SHEET` or `CLIENT_ID` in `loader.js`, plus `LEDGER_IDS` in `APP_CONFIG` for the sheet |
| Sign-in permissions (`SCOPES`, `CAL_SCOPE`, `STEPS_SCOPE` in `loader.js`) | The owner must agree again. See rules 5 and 6 in `AGENTS.md` first |
