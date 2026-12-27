# Instructions for AI assistants (Claude, ChatGPT Codex, Antigravity, others)

This repository is a **public** website. It must never contain personal data.

## How it fits together
See `ARCHITECTURE.md` for the full map, including what else breaks when you change something. In short:
- `index.html` shows a Google sign-in screen. Nothing loads before sign-in.
- `loader.js` signs in with Google (scopes: Sheets + `drive.file`, never full Drive; plus view-only
  `calendar.events.readonly`, asked for only when the owner taps "Connect Google Calendar" on the Calendar page), then loads the
  owner's private settings from the hidden, protected **`APP_CONFIG`** tab of the owner's main expense sheet,
  and starts the app. Each row of column A is one line of JavaScript, and every row starts with `|`
  (the `|` stops Sheets turning a line into a formula; the loader strips it). Google file ids live in
  `LEDGER_IDS` inside that tab.
- `app-main.js` is the app (charts, cards, forms). `app-start.js` starts it after the settings load.
- `app-goals.js` is the private "My day" page (goals, habit bundles, Duas, journal). Its data lives in a
  SEPARATE goals sheet that only the owner can open; its id is `GOALS_SHEET` in APP_CONFIG. If the signed-in
  account can't read that sheet, the tab never appears. Never copy goals or Duas into this repo or into a
  sheet other people can view (a hidden or protected tab is still readable by viewers).
  Goals sheet tabs: GOALS, HABITS, HABIT LOG (append-only; last row for a date and habit wins), TODO
  (DATE | TASK | DONE 0/1 | NOTE), DUAS, JOURNAL, TIMES (Mumineen Sihori/Sunrise/Maghrib per day, never
  estimated), CATCHUP (things to catch up on, with private lists behind them; calm wording, never red or
  "overdue"), and WIDGET (formulas only, read in one range `WIDGET!A1:M67` by the owner's Claude "My Day"
  Android widget; don't move its rows or columns without updating that widget).
- `app-calendar.js` is the Calendar page (Day, Week, Month), for looking ahead; Today stays the main screen. It mounts
  with the goals page, so only the owner sees it. It combines TODO and HIFZ (goals sheet), FASTS / mumDay and DUE
  (APP_CONFIG) and Google Calendar. Which Google calendars it reads is `CALENDARS` in APP_CONFIG
  (`[{ id, kind }]`, kind `gcal` or `deen`; without it, only the main calendar). It never writes to Google Calendar.
- On the page, the top section mixes money and the day: balances + daily strip beside the Today card
  (Mumineen time, habit ticks, to-dos, Today's 3, major goals). On a phone the Today card comes first, and
  the header has a "My day" button. Less important cards sit lower or in tabs.
- The order of execution is: `app-main.js`, then the APP_CONFIG code (private), then `app-goals.js`, `app-calendar.js`, then `app-start.js`,
  all in one scope. Anything personal (names, balances, plans, dates, bills, budgets, family labels)
  is defined in APP_CONFIG, never here.
- All data is read from and written to the owner's Google Sheets through the Sheets API.
  Receipt photos go to a Drive folder the app creates itself, "Ledger receipt photos".

## Rules
1. Before changing anything, read the owner's **"AI HANDBOOK - read first"** Google Doc in the
   owner's Google Drive. It holds every bookkeeping rule.
2. Never commit names, amounts, balances, account details, dates of personal events or any
   spreadsheet contents to this repository. Put personal values in APP_CONFIG.
3. To change a balance, a plan number or a bill date, edit the matching row of the APP_CONFIG tab
   (keep the leading `|` on every row; one line of code per row), not this code.
4. Look (owner's choice, 27 Dec 2026): "Midnight Slate & Steel Blue" liquid glass, dark by default and discreet in public. Use the
   colour tokens at the top of `index.html` (no pure black, purple, pink, bright orange or dominant green), never put a `backdrop-filter`
   card inside another one, and animate only transform, opacity and stroke-dashoffset. Check light mode too, and test at
   phone width (390 and 412 px): no sideways scrolling. Any new money figure must also blur under `body.hush` (the 👁 button).
5. Never widen the OAuth scopes back to full Drive, and never ask for write access to Google Calendar. Text written to Sheets goes through
   `safeWrites` in `app-start.js` so it can't become a formula; keep it.
6. Never weaken the sign-in. Access is limited to the Google accounts listed as test users in the
   owner's Google Cloud OAuth consent screen, and to people the sheets are shared with.
7. The same code is also built into a Claude artifact: index.html holds app-main + APP_CONFIG + app-start inline,
   and app-goals.js followed by app-calendar.js is uploaded as one separate file `goals.js` loaded by a script tag
   (the inline script must also expose DUE and CALENDARS on window, and the artifact must declare Google Calendar `list_events`). After changing code or
   APP_CONFIG, rebuild that artifact too, and re-upload goals.js when app-goals.js or app-calendar.js changes.
8. The "My Day" Android widget lives only in Claude (no repo files). It uses the Google Sheets connector to read the goals
   sheet and to save only two things there: a to-do's "done" mark and a catch-up Namaaz's "done" mark and date. Habit ticks and
   typed to-dos stay on the widget for that day; those are saved for real on the website. It shows
   no money data: Claude widgets may not read money, so never copy spending into the goals sheet for it.
9. Before every edit, pull the latest main. Make changes on a branch with a pull request, never directly on main.
10. When a change alters how the parts connect (files, tabs read by position, start-up order, permissions, the Claude copies),
   update `ARCHITECTURE.md` in the same pull request.
