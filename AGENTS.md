# Instructions for AI assistants (Claude, ChatGPT Codex, Antigravity, others)

This repository is a **public** website. It must never contain personal data.

## How it fits together
Read `ARCHITECTURE.md` before you change code: it maps the files, sheets, start-up order and Claude copies, and lists what else breaks
when you change something. In short: this repo is the public website, the data is in the owner's Google Sheets, and everything personal
is code in the private `APP_CONFIG` tab of the main sheet.

## Rules
1. Before changing anything, read the owner's **"AI HANDBOOK - read first"** Google Doc in the
   owner's Google Drive. It holds every bookkeeping rule.
2. Never commit names, amounts, balances, account details, dates of personal events or any
   spreadsheet contents to this repository, its commits or its pull request texts. Put personal values in APP_CONFIG.
3. To change a balance, a plan number or a bill date, edit the matching row of the APP_CONFIG tab
   (keep the leading `|` on every row; one line of code per row), not this code.
4. Look (owner's choice, 27 Dec 2026): "Midnight Slate & Steel Blue" liquid glass, dark by default and discreet in public. Use the
   colour tokens at the top of `index.html` (no pure black, purple, pink, bright orange or dominant green), never put a `backdrop-filter`
   card inside another one, and animate only transform, opacity and stroke-dashoffset. Check light mode too, and test at
   phone width (390 and 412 px): no sideways scrolling. Any new money figure must also blur under `body.hush` (the 👁 button).
5. Never widen the OAuth scopes back to full Drive. Google Calendar and Google Health steps stay view only and optional, asked for only
   when the owner taps for them. Text written to Sheets goes through `safeWrites` in `app-start.js` so it can't become a formula; keep it.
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
11. Goals, Duas and diary data stay in the private goals sheet. Never copy them into this repo or into a sheet other people can open
   (a hidden or protected tab is still readable by viewers). The habit log and journal tabs only grow: add a row, the last one for a day wins.
12. Mumineen times are copied from the owner's timetable, never estimated. Things to catch up on use calm wording, never red or "overdue".
13. The owner is learning German and Arabic: every text the app shows has a German and an Arabic line in `app-words.js`. When you add or
   change a text, add its line there in the same pull request, in simple words. The code itself stays in English.
