/* Loader: Google sign-in, then loads the private settings from the hidden APP_CONFIG tab of the
   owner's main sheet and starts the app. No personal data lives in this repository:
   names, balances, plans and dates are in that tab, which only the signed-in owner
   (and people the sheet is shared with) can read. The old Drive file ledger-config.js is retired.
   See AGENTS.md. */
(() => {
  const CLIENT_ID = "222044860162-vg3p5mdbqn7ftje7b1jtpebrkko451vc.apps.googleusercontent.com";
  /* The private settings live in the hidden, protected APP_CONFIG tab of the owner's main sheet
     (one line of code per row in column A, each starting with "|"). Only people the sheet is
     shared with can read it, and only the owner can edit that tab. The id is not a secret. */
  const CONFIG_SHEET = "1OG4N0UGaRzoUiUy5KHP2wyGmHBrmqrfu174_SHsVRnY";
  /* No full-Drive access: Sheets, plus drive.file (only files this app creates, i.e. receipt photos). */
  const SCOPES = "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file";
  /* Google Calendar is optional and view only. It is asked for only when the owner taps "Connect Google Calendar". */
  const CAL_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly";
  let calOn = false; try { calOn = localStorage.getItem("cal.on") === "1"; } catch {}
  /* Steps from Google Health: optional and view only, asked for only when he taps "Count steps automatically". */
  const STEPS_SCOPE = "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
  let stepsOn = false; try { stepsOn = localStorage.getItem("steps.on") === "1"; } catch {}
  const scopes = () => SCOPES + (calOn ? " " + CAL_SCOPE : "") + (stepsOn ? " " + STEPS_SCOPE : "");
  const PHOTO_FOLDER_NAME = "Ledger receipt photos";
  const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets/";
  let token = null, tokenExp = 0, tokenClient = null, pending = null, started = false;
  /* Google gives a website without a server a pass that lasts about an hour, never longer. Keep it on this
     device for that hour, so opening the site again (or from the widget) needs no new sign-in. When it runs
     out, one tap gets a new one: no consent screen once the account has agreed before. */
  const KEEP = "ledger.tok";
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ t: token, e: tokenExp, s: scopes() })); } catch {} };
  try { const k = JSON.parse(localStorage.getItem(KEEP) || "null"); if (k && k.t && k.s === scopes() && Date.now() < k.e - 120000) { token = k.t; tokenExp = k.e; } } catch {}
  /* Calls that need a new pass wait here until he taps Sign in, then carry on: a tick made after the hour still saves. */
  let waiters = [];
  const waitForSignIn = () => new Promise((res, rej) => { waiters.push({ res, rej }); showGate("Your Google pass ran out (they last about an hour). Tap Sign in with Google: what you just did will save."); });

  const gate = document.getElementById("gate");
  const gateMsg = document.getElementById("gateMsg");
  const say = t => { gateMsg.textContent = t; };
  /* Show the sign-in screen again (sign-in ran out, or start-up failed) instead of leaving a blank page. */
  const showGate = t => { gate.hidden = false; say(t); };

  function getToken(prompt) {
    if (token && Date.now() < tokenExp - 60000) return Promise.resolve(token);
    if (pending) return pending;
    pending = new Promise((res, rej) => {
      /* If the optional steps permission ever breaks sign-in, drop it so the next tap signs in as before. */
      const off = () => { if (stepsOn) { stepsOn = false; try { localStorage.removeItem("steps.on"); } catch {} } };
      tokenClient.callback = r => { pending = null; if (r.error) { if (/scope/i.test(String(r.error) + " " + String(r.error_description || ""))) off(); return rej(r); } token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; keep(); res(token); };
      tokenClient.error_callback = e => { pending = null; rej(e); }; /* a blocked or closed pop-up never switches Calendar or steps off */
      tokenClient.requestAccessToken({ prompt: prompt ?? "", scope: scopes() });
    });
    return pending;
  }
  /* Without a tap the browser blocks Google's sign-in window, so once the app runs an expired pass waits for one. */
  /* Before the app runs there is no tap to open Google's window, so ask for one on the sign-in screen instead. */
  const tokenForCall = () => (token && Date.now() < tokenExp - 60000) ? Promise.resolve(token) : started ? waitForSignIn()
    : Promise.reject(Object.assign(new Error("Tap Sign in with Google to open your ledger."), { code: "need_tap" }));

  async function api(url, opt = {}, retry = true) {
    const t = await tokenForCall();
    const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: "Bearer " + t } });
    if (r.status === 401 && retry) { token = null; tokenExp = 0; try { localStorage.removeItem(KEEP); } catch {} return api(url, opt, false); }
    if (r.status === 401) { token = null; showGate("Your sign-in ran out. Tap Sign in with Google to carry on."); }
    if (!r.ok) { let msg = r.status + ""; try { msg = (await r.json()).error?.message || msg; } catch {} const e = new Error(msg); e.code = r.status === 403 ? "forbidden" : "http_" + r.status; throw e; }
    return r.json();
  }
  /* The Calendar page's switch: connect() must run straight from a tap, because Google opens a small window. */
  const setCal = on => { calOn = on; try { on ? localStorage.setItem("cal.on", "1") : localStorage.removeItem("cal.on"); } catch {} };
  /* A new pass is in: close the sign-in screen and let every waiting call carry on. */
  const passIn = () => { gate.hidden = true; const w = waiters; waiters = []; w.forEach(x => x.res(token)); };
  /* One tap asks Google for one more view-only permission. The pass in use keeps working while Google's window is
     open, so background refreshes never raise the sign-in screen. If he says no, the old pass and the old scopes stay. */
  function addScope(scope, setOn) {
    if (pending) return Promise.reject(new Error("busy"));
    const p = pending = new Promise((ok, no) => {
      tokenClient.callback = r => { pending = null; if (r.error) return no(r); token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; ok(r); };
      tokenClient.error_callback = e => { pending = null; no(e); };
      tokenClient.requestAccessToken({ prompt: "", scope: scopes().split(" ").concat(scope).filter((x, i, all) => all.indexOf(x) === i).join(" ") });
    });
    return p.then(r => {
      const given = String(r.scope || "").split(" ").includes(scope);
      setOn(given); keep(); passIn(); /* even without the new permission this is a fresh pass */
      if (!given) throw Object.assign(new Error("not allowed"), { code: "denied" });
    }, e => { setOn(false); if (token) keep(); throw e; });
  }
  const project = CLIENT_ID.split("-")[0];
  window.ledgerCalendar = {
    on: () => calOn,
    forget: () => { setCal(false); keep(); },
    apiPage: "https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=" + project,
    connect: () => addScope(CAL_SCOPE, setCal).catch(e => { if (e?.code === "denied") e.code = "cal_denied"; throw e; })
  };
  const setSteps = on => { stepsOn = on; try { on ? localStorage.setItem("steps.on", "1") : localStorage.removeItem("steps.on"); } catch {} };
  window.ledgerSteps = {
    on: () => stepsOn,
    forget: () => { setSteps(false); keep(); },
    apiPage: "https://console.cloud.google.com/apis/library/health.googleapis.com?project=" + project,
    connect: () => addScope(STEPS_SCOPE, setSteps),
    /* Daily step totals from Google Health for the last n days (today included), as { "YYYY-MM-DD": count }. */
    async days(n) {
      const civil = d => ({ date: { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }, time: { hours: 0, minutes: 0, seconds: 0, nanos: 0 } });
      const t = new Date(); t.setHours(0, 0, 0, 0);
      const end = new Date(t); end.setDate(end.getDate() + 1); const start = new Date(t); start.setDate(start.getDate() - (n - 1));
      const j = await api("https://health.googleapis.com/v4/users/me/dataTypes/steps/dataPoints:dailyRollUp", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ range: { start: civil(start), end: civil(end) }, windowSizeDays: 1, pageSize: Math.min(n, 14) }) });
      const out = {};
      (j.rollupDataPoints || []).forEach(p => { const d = p.civilStartTime?.date; if (!d) return; const c = p.steps?.countSum;
        out[d.year + "-" + String(d.month).padStart(2, "0") + "-" + String(d.day).padStart(2, "0")] = c == null ? 0 : +c; });
      return out;
    }
  };
  /* Sign out on this device: forget the pass. Calendar and Google Health stay switched on for the next sign-in. */
  window.ledgerSignOut = () => { token = null; tokenExp = 0; try { localStorage.removeItem(KEEP); } catch {} location.reload(); };
  const enc = s => encodeURIComponent(s);
  let photoFolderId = null;
  async function photoFolder() {
    if (photoFolderId) return photoFolderId;
    const q = enc("name='" + PHOTO_FOLDER_NAME + "' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    const found = await api("https://www.googleapis.com/drive/v3/files?q=" + q + "&pageSize=1&fields=files(id)");
    if (found.files?.length) return (photoFolderId = found.files[0].id);
    const made = await api("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: PHOTO_FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }) });
    return (photoFolderId = made.id);
  }

  /* Same call shapes the app used inside Claude, served by Google's APIs directly. */
  const tools = {
    get_values: a => api(SHEETS + a.spreadsheetId + "/values/" + enc(a.range)).then(j => ({ values: j.values || [] })),
    append_values: a => api(SHEETS + a.spreadsheetId + "/values/" + enc(a.range) + ":append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: a.values }) }),
    update_values: a => api(SHEETS + a.spreadsheetId + "/values/" + enc(a.range) + "?valueInputOption=USER_ENTERED", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: a.values }) }),
    /* Google Calendar, read only. Times go out with this device's own offset; repeating events come back one by one. */
    list_events: a => api("https://www.googleapis.com/calendar/v3/calendars/" + enc(a.calendarId || "primary") + "/events?singleEvents=true&orderBy=startTime&maxResults=" + (a.pageSize || 250)
      + "&timeMin=" + enc(new Date(a.startTime).toISOString()) + "&timeMax=" + enc(new Date(a.endTime).toISOString()) + "&fields=" + enc("nextPageToken,items(summary,status,start,end)") + (a.pageToken ? "&pageToken=" + enc(a.pageToken) : ""))
      .then(j => ({ events: j.items || [], nextPageToken: j.nextPageToken })),
    create_file: async a => {
      /* drive.file can't see the owner's older folders, so photos go to a folder this app made itself. */
      const meta = { name: a.title, mimeType: a.contentMimeType, parents: [await photoFolder()] };
      const b = "ledger" + Math.random().toString(36).slice(2);
      const body = "--" + b + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta) + "\r\n--" + b + "\r\nContent-Type: " + a.contentMimeType + "\r\nContent-Transfer-Encoding: base64\r\n\r\n" + a.base64Content + "\r\n--" + b + "--";
      return api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + b }, body });
    }
  };
  window.LEDGER_SITE = true; /* the standalone website (not the Claude app): error texts point to Google sign-in */
  const mcp = {
    async callTool(server, tool, args) { if (!tools[tool]) throw Object.assign(new Error("Unknown tool " + tool), { code: "tool_error" }); return { payload: await tools[tool](args) }; },
    watchTool(server, tool, args, handler, opt = {}) {
      let stop = false;
      let busy = false;
      /* One request at a time per watcher, and no polling while the tab is hidden. */
      const run = () => {
        if (busy || stop || (document.hidden && iv)) return;
        busy = true;
        mcp.callTool(server, tool, args)
          .then(r => { if (!stop) handler({ type: "result", result: { ...r, cache: { storedAt: Date.now() } } }); })
          .catch(e => { if (!stop) handler({ type: "error", error: e }); })
          .finally(() => { busy = false; });
      };
      let iv = null;
      run();
      iv = setInterval(run, opt.refetchInterval || 60000);
      return () => { stop = true; clearInterval(iv); };
    },
    async invalidate() {}
  };
  const claudeShim = { use: async name => name === "mcp" ? mcp : null };

  async function start() {
    say("Loading your private settings…");
    const cfg = await api(SHEETS + CONFIG_SHEET + "/values/" + enc("APP_CONFIG!A1:A") + "?valueRenderOption=FORMATTED_VALUE");
    const lines = (cfg.values || []).map(r => String(r[0] ?? ""));
    if (!lines.length || lines.some(l => l && l[0] !== "|")) throw new Error("The APP_CONFIG settings tab is missing or damaged (every line must start with |).");
    const cfgText = lines.map(l => l.slice(1)).join("\n");
    const [main, goals, cal, boot] = await Promise.all(["app-main.js", "app-goals.js", "app-calendar.js", "app-start.js"].map(f => fetch(f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("Couldn't load " + f + " (" + r.status + ")"); return r.text(); })));
    new Function("claude", main + "\n;\n" + cfgText + "\n;\n" + goals + "\n;\n" + cal + "\n;\n" + boot)(claudeShim);
    started = true;
    gate.hidden = true;
  }

  window.addEventListener("load", () => {
    if (!window.google?.accounts?.oauth2) { say("Couldn't load Google sign-in. Check your connection and reload."); return; }
    tokenClient = google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: scopes(), callback: () => {} });
    /* A pass from the last hour is still good: open straight away, no tap. */
    if (token) start().catch(e => { token = null; try { localStorage.removeItem(KEEP); } catch {} started = false; showGate(e?.code === "forbidden" ? "This Google account can't open the expense sheets." : "Tap Sign in with Google to open your ledger."); });
    document.getElementById("btnSignIn").onclick = async () => {
      try {
        /* "consent" only showed Google's full permission screen again on every visit; "" lets an account
           that already agreed through in one tap. */
        say("Signing in…"); token = null; await getToken("");
        if (started) { passIn(); return; }  // pass renewed: waiting saves carry on
        await start();
      }
      catch (e) { /* #6: waiting saves stay queued until a sign-in works (before, one closed pop-up threw them all away) */ if (started && waiters.length) { say("Sign-in didn't finish. " + waiters.length + " change" + (waiters.length === 1 ? " is" : "s are") + " waiting and will save when you sign in."); return; } say(e?.code === "forbidden" ? "This Google account can't open the expense sheets." : "Sign-in didn't finish: " + (e?.message || e?.error || e?.type || "unknown error")); }
    };
  });
})();
