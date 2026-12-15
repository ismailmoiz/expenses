# Instructions for AI assistants (Claude, ChatGPT Codex, Antigravity, others)

This repository is a **public** website. It must never contain personal data.

## How it fits together
- `index.html` shows a Google sign-in screen. Nothing loads before sign-in.
- `loader.js` signs in with Google (scopes: Sheets + `drive.file` only, never full Drive), then loads the
  owner's private settings from the hidden, protected **`APP_CONFIG`** tab of the owner's main expense sheet,
  and starts the app. Each row of column A is one line of JavaScript, and every row starts with `|`
  (the `|` stops Sheets turning a line into a formula; the loader strips it). Google file ids live in
  `LEDGER_IDS` inside that tab.
- `app-main.js` is the app (charts, cards, forms). `app-start.js` starts it after the settings load.
- The order of execution is: `app-main.js`, then the APP_CONFIG code (private), then `app-start.js`,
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
4. Keep the look colourful and dark by default. Test at phone width (390 px): no sideways scrolling.
5. Never widen the OAuth scopes back to full Drive. Text written to Sheets goes through
   `safeWrites` in `app-start.js` so it can't become a formula; keep it.
6. Never weaken the sign-in. Access is limited to the Google accounts listed as test users in the
   owner's Google Cloud OAuth consent screen, and to people the sheets are shared with.
7. The same code is also built into a single-file Claude artifact (app-main + APP_CONFIG + app-start inline).
   After changing code or APP_CONFIG, rebuild that artifact too.
