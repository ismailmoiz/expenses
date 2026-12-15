# Instructions for AI assistants (Claude, ChatGPT Codex, Antigravity, others)

This repository is a **public** website. It must never contain personal data.

## How it fits together
- `index.html` shows a Google sign-in screen. Nothing loads before sign-in.
- `loader.js` signs in with Google, then loads the owner's private settings from a file called
  `ledger-config.js` in the owner's Google Drive (newest file with that name **owned by the signed-in account** wins;
  files shared by others are ignored on purpose), and starts the app. Google file ids live in `LEDGER_IDS` in that file.
- `app-main.js` is the app (charts, cards, forms). `app-start.js` starts it after the settings load.
- The order of execution is: `app-main.js`, then `ledger-config.js` (private), then `app-start.js`,
  all in one scope. Anything personal (names, balances, plans, dates, bills, budgets, family labels)
  is defined in `ledger-config.js`, never here.
- All data is read from and written to the owner's Google Sheets through the Sheets API.

## Rules
1. Before changing anything, read the owner's **"AI HANDBOOK - read first"** Google Doc in the
   PERSONAL EXPENDITURE folder of their Google Drive. It holds every bookkeeping rule.
2. Never commit names, amounts, balances, account details, dates of personal events or any
   spreadsheet contents to this repository. Put personal values in `ledger-config.js` in Drive.
3. To change a balance, a plan number or a bill date, edit `ledger-config.js` in Drive
   (upload a newer file with the same name, then trash the old one), not this code.
4. Keep the look colourful and dark by default. Test at phone width (390 px): no sideways scrolling.
5. Never weaken the sign-in or the owner check on `ledger-config.js`. Text written to Sheets goes through
   `safeWrites` in `app-start.js` so it can't become a formula; keep it.
6. Never weaken the sign-in. Access is limited to the Google accounts listed as test users in the
   owner's Google Cloud OAuth consent screen, and to people the sheets are shared with.
