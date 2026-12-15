/* Loader: Google sign-in, then loads the private settings from ledger-config.js in the
   owner's Google Drive and starts the app. No personal data lives in this repository:
   names, balances, plans and dates are in that Drive file, which only the
   signed-in owner (and people he shares it with) can read. See AGENTS.md. */
(() => {
  const CLIENT_ID = "222044860162-vg3p5mdbqn7ftje7b1jtpebrkko451vc.apps.googleusercontent.com";
  const SCOPES = "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive";
  const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets/";
  let token = null, tokenExp = 0, tokenClient = null, pending = null, started = false;

  const gate = document.getElementById("gate");
  const gateMsg = document.getElementById("gateMsg");
  const say = t => { gateMsg.textContent = t; };
  /* Show the sign-in screen again (sign-in ran out, or start-up failed) instead of leaving a blank page. */
  const showGate = t => { gate.hidden = false; say(t); };

  function getToken(prompt) {
    if (token && Date.now() < tokenExp - 60000) return Promise.resolve(token);
    if (pending) return pending;
    pending = new Promise((res, rej) => {
      tokenClient.callback = r => { pending = null; if (r.error) return rej(r); token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; res(token); };
      tokenClient.error_callback = e => { pending = null; rej(e); };
      tokenClient.requestAccessToken({ prompt: prompt ?? "" });
    });
    return pending;
  }

  async function api(url, opt = {}, retry = true) {
    const t = await getToken();
    const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: "Bearer " + t } });
    if (r.status === 401 && retry) { token = null; return api(url, opt, false); }
    if (r.status === 401) { token = null; showGate("Your sign-in ran out. Tap Sign in with Google to carry on."); }
    if (!r.ok) { let msg = r.status + ""; try { msg = (await r.json()).error?.message || msg; } catch {} const e = new Error(msg); e.code = r.status === 403 ? "forbidden" : "http_" + r.status; throw e; }
    return r.json();
  }
  const enc = s => encodeURIComponent(s);

  /* Same call shapes the app used inside Claude, served by Google's APIs directly. */
  const tools = {
    get_values: a => api(SHEETS + a.spreadsheetId + "/values/" + enc(a.range)).then(j => ({ values: j.values || [] })),
    append_values: a => api(SHEETS + a.spreadsheetId + "/values/" + enc(a.range) + ":append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: a.values }) }),
    update_values: a => api(SHEETS + a.spreadsheetId + "/values/" + enc(a.range) + "?valueInputOption=USER_ENTERED", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: a.values }) }),
    create_file: async a => {
      const meta = { name: a.title, mimeType: a.contentMimeType, parents: a.parentId ? [a.parentId] : undefined };
      const b = "ledger" + Math.random().toString(36).slice(2);
      const body = "--" + b + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta) + "\r\n--" + b + "\r\nContent-Type: " + a.contentMimeType + "\r\nContent-Transfer-Encoding: base64\r\n\r\n" + a.base64Content + "\r\n--" + b + "--";
      return api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + b }, body });
    }
  };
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
    /* Only a file the signed-in user OWNS. Without "'me' in owners", a file someone else shares
       with this account under the same name would be found and run with the user's token. */
    const q = enc("name='ledger-config.js' and 'me' in owners and trashed=false");
    const list = await api("https://www.googleapis.com/drive/v3/files?q=" + q + "&orderBy=modifiedTime%20desc&pageSize=1&fields=files(id,owners(me))");
    if (!list.files?.length || !list.files[0].owners?.some(o => o.me)) throw new Error("Your own ledger-config.js was not found in your Drive.");
    const t = await getToken();
    const cfgText = await fetch("https://www.googleapis.com/drive/v3/files/" + list.files[0].id + "?alt=media", { headers: { Authorization: "Bearer " + t } }).then(r => { if (!r.ok) throw new Error("Couldn't read ledger-config.js (" + r.status + ")"); return r.text(); });
    const [main, boot] = await Promise.all(["app-main.js", "app-start.js"].map(f => fetch(f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("Couldn't load " + f + " (" + r.status + ")"); return r.text(); })));
    new Function("claude", main + "\n;\n" + cfgText + "\n;\n" + boot)(claudeShim);
    started = true;
    gate.hidden = true;
  }

  window.addEventListener("load", () => {
    if (!window.google?.accounts?.oauth2) { say("Couldn't load Google sign-in. Check your connection and reload."); return; }
    tokenClient = google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPES, callback: () => {} });
    document.getElementById("btnSignIn").onclick = async () => {
      try {
        say("Signing in…"); await getToken(started ? "" : "consent");
        if (started) { gate.hidden = true; return; }  // sign-in ran out: the app is already running, just carry on
        await start();
      }
      catch (e) { say(e?.code === "forbidden" ? "This Google account can't open the expense sheets." : "Sign-in didn't finish: " + (e?.message || e?.error || e?.type || "unknown error")); }
    };
  });
})();
