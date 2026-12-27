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
| My Day Android widget | Claude only | Claude's Google Sheets connector | Only "done" marks for to-dos and catch-up items |

Merging to `main` updates the website only. The other three change only when someone updates them in Claude.

## Files in this repo

| File | Job |
|---|---|
| `index.html` | Page structure, all colour tokens and shared styles, the sign-in screen (`#gate`) |
| `loader.js` | Google sign-in, Google API calls, loads the settings, starts the app. Website only |
| `app-main.js` | Money: charts, balances, entries, quick add, receipts. Also the five-button bar (`VIEWS`, `showView`) |
| `app-goals.js` | Today and Goals. Appears only if the account can read the private goals sheet |
| `app-calendar.js` | Calendar: day, week, month. Needs `app-goals.js` |
| `app-start.js` | Runs last: applies the settings, wraps writes in `safeWrites`, starts the loading |
| `manifest.json`, icons | Lets a phone add the site to its Home screen |

## How the website starts

1. `index.html` shows the sign-in screen and loads `loader.js`.
2. The owner signs in. Google's pass lasts about an hour and is kept in `localStorage`. A site without a server can't renew it silently.
3. `loader.js` reads column A of the `APP_CONFIG` tab and removes the leading `|` from every row.
4. It joins `app-main.js`, `APP_CONFIG`, `app-goals.js`, `app-calendar.js` and `app-start.js`, in that order, and runs them as **one function**.

Because of step 4, the files share one scope. There are no imports, two files must not use the same top-level name, and a
syntax error in any part, `APP_CONFIG` included, stops the whole app.

## APP_CONFIG: the private half of the code

`APP_CONFIG` is JavaScript stored in a sheet, one line per row. `app-main.js` does not work without it. It provides:

- **Values:** file ids (`LEDGER_IDS`, `GOALS_SHEET`), balances, plan, bills (`DUE`), budgets, `DAILY_TARGET`, labels (`WHO`), family matching, shop names, fasting days and times, `CALENDARS`.
- **Functions** that `app-main.js` calls but this repo does not define: `renderPlan`, `renderHousehold`, `renderDue`.

So a name that looks undefined in this repo may live there. Check `APP_CONFIG` before "fixing" or renaming it.

Protecting the tab stops edits, not reading: anyone the main sheet is shared with can read `APP_CONFIG`. That is why goals
are in a separate sheet.

## Reading and writing data

- App code never calls Google directly. It calls `mcp.callTool(server, tool, args)` or `mcp.watchTool(...)`. In Claude that is
  the real connector; on the website `loader.js` provides the same shape over Google's APIs. A new tool must be added to
  `tools` in `loader.js`, and declared on the artifact.
- Money data is read again every 60 seconds while the page is visible.
- Goals data is read by `gLoad()` and turned into objects by `gParse()` in `app-goals.js`. Those two are the reference for its tabs and columns.
- Goals writes wait in one queue (`gEnqueue`), so quick taps save in order. Log-style tabs only grow, and the last row for a day wins.
- Saving a receipt makes up to four separate writes: one total row in the main sheet, the photo, one receipt row, then the item rows.
  It is **not** all-or-nothing. If it stops halfway, the page says which parts were saved.
- Editing an old entry re-reads the row first and skips it if the sheet has changed since.

## What differs in the Claude artifact

- `index.html` has no sign-in screen and no `loader.js`. `app-main.js`, `APP_CONFIG` and `app-start.js` are pasted in as one inline script.
- `app-goals.js` followed by `app-calendar.js` is a separate file, `goals.js`, loaded first. It is **outside** the shared scope, so the
  inline script puts what it needs on `window`. A new shared name used by the goals or calendar code works on the website and
  fails in the artifact until it is added there.
- Only the artifact can read a receipt photo with AI. On the website the receipt is typed by hand.
- Only the website can read Google Health steps.
- `APP_CONFIG` is a copy from the day of the rebuild, so a changed balance shows on the website at the next load but in the artifact only after a rebuild.

## If you change this, also check that

| Change | Also affects |
|---|---|
| Any `app-*.js` or `index.html` | Rebuild the ledger artifact |
| Any `APP_CONFIG` row | Rebuild the ledger artifact |
| `DAILY_TARGET` or `FAMILY` in `APP_CONFIG` | The desktop widget finds these two by their exact text (`const DAILY_TARGET = ...;`, `const FAMILY = /.../`). Keep that form |
| The food rule (`isOwnFood` in `app-main.js`) | The desktop widget has its own copy of the rule |
| Columns of the expense, receipt or item tabs | `app-main.js` and the desktop widget both read by position |
| Rows or columns of the goals sheet's `WIDGET` tab (`A1:M67`) | The My Day widget reads it by position |
| Column positions in the other goals tabs | `gParse()`, the `WIDGET` formulas, and the My Day widget, which writes its "done" marks by position |
| Colours at the top of `index.html` | The widgets have their own copies |
| Sign-in permissions (`SCOPES` in `loader.js`) | The owner must agree again. See rules 5 and 6 in `AGENTS.md` first |

## Who can see what

- **Anyone:** this code and an empty sign-in screen.
- **People the money sheets are shared with** (and added as test users in Google): Money and Add.
- **The owner only:** Today, Calendar and Goals, because only the owner can open the goals sheet.

The protection is Google's sharing settings, not this code. The 👁 button only blurs figures on screen.
