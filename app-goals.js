/* My day: goals, daily habit bundles, Duas and journal (DAYLINE-style page).
   All data lives in the owner's separate PRIVATE goals sheet, whose id comes from
   GOALS_SHEET in APP_CONFIG. Nothing personal is in this file. If the signed-in
   Google account can't read that sheet (anyone but the owner), the tab never appears. */
const GOALS = { todo: [], namaaz: [], catchup: [], hifz: [], id: typeof GOALS_SHEET !== "undefined" ? GOALS_SHEET : "", goals: [], habits: [], log: [], duas: [], journal: [], sel: null, shelf: "Someday", pending: 0 };
const MAX_ACTIVE = 7;
/* Writes run one after another, so quick taps on a phone are all saved, in order (none is dropped). */
let gQ = Promise.resolve();
function gEnqueue(job) {
  GOALS.pending++;
  const p = gQ.then(job).finally(() => { GOALS.pending--; });
  gQ = p.catch(() => {});
  return p;
}

(function goalsCss() {
  const s = document.createElement("style");
  s.textContent = `
.gx{display:grid;gap:18px}
.gtopgrid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:start;margin-top:12px}
.gtopgrid>.gleft{min-width:0}
.gtopgrid .bals{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:0}.gtopgrid .bal.b-tot{grid-column:1/-1}
.gtopgrid .dstrip{grid-template-columns:repeat(2,minmax(0,1fr))}.gtopgrid .dstrip .give{grid-column:span 2}
@media (max-width:900px){.gtopgrid{grid-template-columns:1fr}.gtopgrid>.gnow{order:-1}}
.gnow{border-radius:20px;padding:14px;display:grid;gap:10px;background:linear-gradient(150deg,#2b1b5e,#3b1f5e 45%,#7a2f5e);border:1px solid rgba(255,255,255,.14);color:#fff;box-shadow:0 18px 36px -22px #000;min-width:0}
.gnow .gnh{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
.gnow .gnh b{font:800 17px/1.2 var(--f-display)}
.gnow .gnh small{display:block;font-size:12px;opacity:.85;font-weight:500}
.gnow .gnh button{border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;font-size:12px;padding:5px 10px}
.gnow .gnl{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.75}
.gnow .ghc{display:flex;flex-wrap:wrap;gap:6px}
.gnow .ghc button{border:0;border-radius:999px;padding:6px 10px;color:#fff;font-size:13px;font-weight:600;background:rgba(255,255,255,.12);display:inline-flex;gap:5px;align-items:center}
.gnow .ghc button.on{box-shadow:0 0 0 2px #fff inset}
.gnow .g3{display:grid;gap:6px}
.gnow .g3 button{border:0;border-radius:12px;padding:8px 10px;color:#fff;text-align:left;display:flex;gap:8px;align-items:center;font-size:13px;font-weight:600;background:rgba(0,0,0,.25)}
.gnow .g3 small{display:block;font-weight:400;opacity:.8;font-size:11.5px}
.gnow .gtodo{display:grid;gap:6px}
.gnow .gtodo>button{border:0;border-radius:12px;padding:8px 10px;color:#fff;text-align:left;display:flex;gap:10px;align-items:center;font-size:14px;font-weight:600;background:rgba(255,209,102,.16)}
.gnow .gtodo>button.on{background:rgba(255,255,255,.06);font-weight:400;opacity:.75}
.gnow .gtodo>button.on .gtt{text-decoration:line-through}
.gnow .gbx{flex:none;width:20px;height:20px;border-radius:6px;border:2px solid #ffd166;display:grid;place-items:center;font-size:13px;color:#111}
.gnow .gtodo>button.on .gbx{background:#ffd166}
.gnow .gtodo>button.gundo{background:rgba(255,255,255,.06);font-weight:400;font-size:13px}
.gnow .gaddrow{display:flex;gap:6px}
.gnow .gaddrow input{flex:1;min-width:0;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:10px;padding:7px 10px}
.gnow .gaddrow input::placeholder{color:rgba(255,255,255,.6)}
.gnow .gadd{border-radius:10px;border:0;background:#ffd166;color:#111;font-weight:700;padding:7px 14px}
.gnow .gal{display:grid;gap:5px}
.gnow .gal button{border:0;background:none;color:#fff;padding:0;display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:8px;align-items:center;text-align:left;font-size:13px}
.gnow .gal .gtl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gnow .gal .gdots{display:flex;gap:3px}
.gnow .gal .gdots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.22)}
.gnow .gal .gdots i.on{background:#ffd166}

button.gjump{border:0;border-radius:999px;font-weight:700;color:#fff;background:linear-gradient(135deg,#ff8a65,#7c5cff);box-shadow:0 6px 16px -8px #7c5cff}
.gx .gcard{background:linear-gradient(160deg,color-mix(in srgb,var(--surface) 92%,#7c5cff),var(--surface));border:1px solid var(--line);border-radius:20px;padding:16px;display:grid;gap:12px;min-width:0}
.gx h2{display:flex;align-items:center;gap:8px}
.gx .gsub{font-size:13px;color:var(--muted)}
.gscene{position:relative;border-radius:22px;overflow:hidden;min-height:230px;box-shadow:0 18px 40px -20px #000}
.gscene svg.land{position:absolute;inset:0;width:100%;height:100%}
.gscene .gtxt{position:relative;padding:18px 20px;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.45);display:grid;gap:4px;max-width:640px}
.gscene .ghi{font:800 26px/1.1 var(--f-display)}
.gscene .gdate{font-size:14px;opacity:.95}
.gscene .gnext{margin-top:6px;display:inline-flex;gap:8px;align-items:center;background:rgba(0,0,0,.28);backdrop-filter:blur(6px);border-radius:999px;padding:6px 12px;font-weight:600;justify-self:start;max-width:100%;flex-wrap:wrap}
.gtop{display:grid;grid-template-columns:minmax(0,230px) 1fr;gap:16px;align-items:stretch}
@media (max-width:640px){.gtop{grid-template-columns:1fr}}
.gdial{display:grid;place-items:center}
.gdial svg{width:100%;max-width:220px;height:auto}
.gthree{display:grid;gap:10px}
.gthree button{display:flex;gap:12px;align-items:center;text-align:left;border:0;border-radius:16px;padding:12px 14px;color:#fff;font-weight:600;box-shadow:0 8px 20px -12px #000}
.gthree button .ge{font-size:26px}
.gthree button small{display:block;font-weight:400;opacity:.9}
.ghab{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.ghab button{position:relative;border:0;border-radius:20px;padding:14px 12px 12px;color:#fff;text-align:left;display:grid;gap:6px;min-height:150px;transform-style:preserve-3d;transition:transform .15s;box-shadow:0 14px 26px -16px #000}
.ghab button:active{transform:scale(.97)}
.ghab button .gring{position:absolute;top:10px;right:10px;width:50px;height:50px}
.ghab button .gico{font-size:30px}
.ghab button .gnm{font:700 15px/1.2 var(--f-display);padding-right:44px}
.ghab button .gst{font-size:12px;opacity:.95}
.ghab button .gok{position:absolute;right:12px;bottom:10px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:18px;background:rgba(255,255,255,.22);border:2px solid rgba(255,255,255,.7)}
.ghab button.done .gok{background:#fff;color:#111}
.ghab button.done{filter:saturate(1.15)}
.ghab button:not(.done){filter:saturate(.75) brightness(.9)}
.gscore{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center}
.gscore .gbig{font:800 56px/1 var(--f-display);background:linear-gradient(135deg,#ffd166,#ef476f,#7c5cff);-webkit-background-clip:text;background-clip:text;color:transparent}
.gweek{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end}
.gweek div{display:grid;gap:3px;justify-items:center;font-size:11px;color:var(--muted)}
.gweek i{display:block;width:100%;max-width:26px;height:9px;border-radius:4px;background:var(--sunk)}
.gmount svg{width:100%;height:auto;display:block;border-radius:16px}
.gmount g.flag{cursor:pointer}
.gdet{border-radius:16px;padding:14px;background:var(--sunk);display:grid;gap:8px}
.gdet .gms{display:grid;gap:6px}
.gdet .gms button{display:flex;gap:10px;align-items:center;text-align:left;border-radius:12px}
.gdet .gms button.on{border-color:var(--good);background:color-mix(in srgb,var(--good) 14%,transparent)}
.gpix{display:grid;grid-template-columns:28px repeat(31,minmax(0,1fr));gap:2px;font-size:10px;color:var(--muted)}
.gpix i{display:block;aspect-ratio:1;border-radius:2px;background:var(--sunk)}
.gtabs{display:flex;flex-wrap:wrap;gap:6px}
.gtabs button{border-radius:999px;padding:5px 12px}
.gtabs button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.gchips{display:flex;flex-wrap:wrap;gap:8px}
.gchips button{border-radius:14px;padding:8px 12px;display:inline-flex;gap:6px;align-items:center;max-width:100%;text-align:left}
.gduas{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.gdua{border-radius:18px;padding:14px;background:linear-gradient(150deg,#3b2a0b,#1d1530 70%);border:1px solid #6b5420;color:#fbe7b5;display:grid;gap:6px}
.gdua .gde{font-size:28px}
.gdua b{font:700 15px/1.25 var(--f-display);color:#fff4d6}
.gdua small{opacity:.85}
.gdua button{justify-self:start;border-radius:999px;background:transparent;color:#fbe7b5;border-color:#8a6d2a;font-size:12px}
.gwall{display:flex;flex-wrap:wrap;gap:10px}
.gwall span{display:inline-flex;gap:6px;align-items:center;border-radius:999px;padding:6px 12px;background:linear-gradient(135deg,#ffd16633,#06d6a033);border:1px solid #ffd16666;font-size:13px}
.gmood{display:flex;gap:8px;flex-wrap:wrap}
.gmood button{font-size:26px;border-radius:14px;padding:4px 10px}
.gmood button[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent)}
.gform{display:grid;gap:8px}
.gform input{width:100%}
`;
  document.head.append(s);
})();

/* ---------- small helpers ---------- */
const gh = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "text") e.textContent = v; else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(c => c != null && e.append(c));
  return e;
};
const gs = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  kids.flat().forEach(c => c != null && e.append(typeof c === "string" ? document.createTextNode(c) : c));
  return e;
};
const gIso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
/* Dates come back the way Sheets shows them: 2026-12-20 (preferred), 20/12/2026 or 20.12.2026 (day first, en_GB). */
function gParseDay(v) {
  const s = String(v || "").trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
  if ((m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/))) {
    const d = +m[1], mo = +m[2];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return "";
    return m[3] + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }
  return "";
}
const gDayAdd = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const gToday = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };
const gCall = (tool, args) => mcp.callTool(SERVER, tool, { spreadsheetId: GOALS.id, ...args });

/* ---------- data ---------- */
function gParse(r) {
  const [g, h, l, d, j, td, nz, cu, hz] = r.map(x => x?.payload?.values || []);
  /* Pending Namaaz: a fixed order (pray top to bottom, one by one). Column D: 1 = prayed. */
  /* Hifz: Juz 29 back to 25, each from its last surah backwards. Column F: 1 = memorised. */
  GOALS.hifz = hz.map((v, i) => ({ row: i + 2, n: +v[0] || i + 1, juz: +v[1] || 0, no: +v[2] || 0, name: String(v[3] || "").trim(), part: String(v[4] || "").trim(), done: String(v[5] ?? "").trim() === "1", on: gParseDay(v[6]) || "", due: gParseDay(v[7]) || "" })).filter(x => x.name);
  GOALS.catchup = cu.map((v, i) => ({ row: i + 2, id: v[0], emoji: v[1] || "⏳", what: String(v[2] || "").trim(), total: String(v[3] ?? "").trim() === "" ? null : +v[3], done: +v[4] || 0, per: +v[6] || 0 })).filter(x => x.id);
  GOALS.namaaz = nz.map((v, i) => ({ row: i + 2, n: +v[0] || i + 1, name: String(v[1] || "").trim(), qasr: /qasr/i.test(String(v[2] || "")), done: String(v[3] ?? "").trim() === "1", on: gParseDay(v[4]) || "" })).filter(x => x.name);
  GOALS.todo = td.map((v, i) => ({ row: i + 2, day: gParseDay(v[0]), task: String(v[1] || "").trim(), done: String(v[2] ?? "").trim() === "1" || /^true$/i.test(String(v[2] ?? "")) })).filter(x => x.task);
  GOALS.goals = g.map((v, i) => ({ row: i + 2, id: v[0], emoji: v[1] || "🎯", title: v[2] || "", area: v[3] || "other", list: (v[4] || "Someday").trim(), target: v[5] || "", deadline: v[6] || "", now: v[7] || "", next: v[8] || "", ms: String(v[9] || "").split(";").map(s => s.trim()).filter(Boolean), msDone: +v[10] || 0, why: v[11] || "", habit: v[12] || "" })).filter(x => x.title);
  GOALS.habits = h.map(v => ({ id: v[0], emoji: v[1] || "✅", name: v[2] || v[0], covers: v[3] || "", color: /^#[0-9a-f]{6}$/i.test(v[5] || "") ? v[5] : "#7C5CFF" })).filter(x => x.id);
  /* The log only ever grows: the last row for a day and habit wins (1 = done, 0 = undone). */
  const m = new Map();
  l.forEach(v => { const day = gParseDay(v[0]); if (day && v[1]) m.set(day + "|" + v[1], String(v[2]).trim() !== "0"); });
  GOALS.log = m;
  GOALS.duas = d.map((v, i) => ({ row: i + 2, emoji: v[0] || "🤲", title: v[1] || "", words: v[2] || "", status: (v[3] || "Dua").trim() })).filter(x => x.title);
  GOALS.journal = j.map(v => ({ day: gParseDay(v[0]), mood: +v[1] || 0, good: [v[2], v[3], v[4]].filter(Boolean), note: v[5] || "" })).filter(x => x.day);
}
async function gLoad() {
  const ranges = ["GOALS!A2:M", "HABITS!A2:F", "'HABIT LOG'!A2:C", "DUAS!A2:D", "JOURNAL!A2:F", "TODO!A2:D", "NAMAAZ!A2:E", "CATCHUP!A2:G", "HIFZ!A2:H"];
  /* GOALS decides whether this account may see the page; a missing side tab only leaves that part empty. */
  const r = await Promise.all(ranges.map((range, i) => gCall("get_values", { range }).catch(e => { if (i === 0) throw e; return null; })));
  gParse(r);
}
const gDone = (day, id) => GOALS.log.get(day + "|" + id) === true;

async function startGoals() {
  if (!GOALS.id || !mcp) return;
  try { await gLoad(); }
  catch (e) {
    /* No access (anyone but the owner): keep the tab hidden. Any other failure: show the tab with the reason, and retry. */
    const why = String(e?.message || e?.code || e || "");
    try { console.warn("My day: couldn't read the goals sheet:", why); } catch {}
    /* Hide only from accounts that have never opened the goals page here, unless the link ends in #myday (owner's way to see why). */
    let seen = false; try { seen = localStorage.getItem("goals.seen") === "1"; } catch {}
    if (/permission|forbidden|403|404|not found|does not have|denied|unauthori/i.test(why) && !seen && !GOALS.alwaysShow && location.hash !== "#myday") return;
    GOALS.err = why || "unknown error";
    gMount();
    setTimeout(() => { GOALS.err = ""; startGoals(); }, 60000);
    return;
  }
  try { localStorage.setItem("goals.seen", "1"); } catch {}
  if (GOALS.started) { gRender(); return; }
  GOALS.started = true;
  gMount();
  setInterval(() => { if (!document.hidden && !GOALS.pending) gLoad().then(gRender).catch(() => {}); }, 5 * 60000);
  setInterval(() => { if (!document.hidden) gRenderScene(); }, 60000);
}

function gMount() {
  const nav = document.querySelector("nav.tabs");
  if (!nav) return;
  if (document.getElementById("tab-myday")) { gRender(); return; }
  const b = gh("button", { role: "tab", "data-tab": "myday", "aria-selected": "false", id: "tab-myday", text: "🌄 My day" });
  b.onclick = () => showTab("myday");
  nav.prepend(b);
  /* The tab row sits far down the page, so also put a shortcut in the sticky header (always on screen). */
  const hdr = document.querySelector("header.top .row");
  if (hdr && !document.getElementById("btnMyDay")) {
    const go = gh("button", { id: "btnMyDay", class: "gjump", title: "Open My day", text: "🌄 My day" });
    go.onclick = () => gOpen();
    hdr.prepend(go);
  }
  const p = gh("section", { class: "panel gx", "data-panel": "myday", hidden: true });
  nav.after(p);
  /* Top of the page (his ask, 21 Dec): money and today's plan side by side, everything else below. */
  const bals = document.getElementById("bals"), ds = document.getElementById("dstrip");
  if (bals && !document.getElementById("gTopGrid")) {
    const grid = gh("div", { class: "gtopgrid", id: "gTopGrid" }), left = gh("div", { class: "gleft" });
    bals.before(grid);
    left.append(bals);
    if (ds) left.append(ds);
    grid.append(left, gh("div", { class: "gnow", id: "gNow" }));
  }
  try { if (localStorage.getItem("tab") === "myday") showTab("myday"); } catch {}
  gRender();
}

/* ---------- rendering ---------- */
function gOpen(id) {
  showTab("myday");
  if (id) GOALS.sel = id;
  gRender();
  requestAnimationFrame(() => { const t = document.getElementById(id ? "gMount" : "tab-myday"); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - (document.querySelector("header.top")?.offsetHeight || 0) - 8, behavior: "smooth" }); });
}
function gRenderNow() {
  const box = document.getElementById("gNow");
  if (!box) return;
  box.textContent = "";
  if (GOALS.err) { box.append(gh("div", { class: "gnl", text: "My day" }), gh("div", { text: "Couldn't read your goals sheet: " + GOALS.err })); return; }
  const nowD = new Date(), t0 = gToday(), tt = gTimes(t0), fast = gFastToday(t0), today = gIso(t0);
  let sub = nowD.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + (fast ? " · " + fast.f.name.split(" ")[0] + " day " + fast.day : "");
  if (tt) { const ev = [["Sihori ends", tt.sehri], ["Sunrise", tt.rise], ["Maghrib", tt.maghrib]].find(e => e[1] > nowD); if (ev) sub += " · " + ev[0] + " " + gHM(ev[1]) + " (in " + gLeft(ev[1] - nowD) + ")"; }
  box.append(gh("div", { class: "gnh" }, gh("div", {}, gh("b", { text: "🌄 Today" }), gh("small", { text: sub })), gh("button", { text: "Open My day ›", onclick: () => gOpen() })));
  const hz = gHifzBox(today); if (hz) box.append(gh("div", { class: "gnl", text: "📖 Hifz · Juz 29 to 25" + (GOALS.hifz.length ? " by " + new Date(GOALS.hifz.at(-1).due + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "") + " · half a page a day" }), hz);
  const nz = gNamaazBox(today); if (nz) box.append(gh("div", { class: "gnl", text: "🕌 Pending Namaaz" }), nz);
  const sb = gSabakBox(); if (sb) box.append(gh("div", { class: "gnl", text: "🎧 Pending sabaks" }), sb);
  const done = GOALS.habits.filter(h => gDone(today, h.id)).length;
  const hc = gh("div", { class: "ghc" });
  GOALS.habits.forEach(h => { const on = gDone(today, h.id); hc.append(gh("button", { class: on ? "on" : "", style: on ? "background:" + h.color : "", title: h.covers, "aria-pressed": on ? "true" : "false", onclick: () => gTick(h.id, !on) }, (on ? "✓ " : "") + h.emoji + " " + h.name.split(/ [&,]/)[0])); });
  box.append(gh("div", { class: "gnl", text: "Habits · " + done + " of " + GOALS.habits.length + " done · tap when finished" }), hc);
  box.append(gh("div", { class: "gnl", text: "📝 To do today" }), gTodoList(today));
  const active = GOALS.goals.filter(g => g.list === "Active"), dayN = Math.floor(t0 / 864e5);
  const three = active.length <= 3 ? active : [0, 1, 2].map(k => active[(dayN + k) % active.length]);
  const g3 = gh("div", { class: "g3" });
  three.forEach(g => g3.append(gh("button", { onclick: () => gOpen(g.id) }, gh("span", { text: g.emoji }), gh("span", {}, g.next || g.title, gh("small", { text: g.title })))));
  box.append(gh("div", { class: "gnl", text: "⭐ Today's 3 next steps" }), g3);
  const al = gh("div", { class: "gal" });
  active.forEach(g => { const dots = gh("span", { class: "gdots" }); g.ms.forEach((m, i) => dots.append(gh("i", { class: i < g.msDone ? "on" : "" }))); al.append(gh("button", { onclick: () => gOpen(g.id), title: g.ms[g.msDone] ? "Next flag: " + g.ms[g.msDone] : g.title }, gh("span", { text: g.emoji }), gh("span", { class: "gtl", text: g.title }), dots)); });
  box.append(gh("div", { class: "gnl", text: "🏔️ Major goals · " + active.length }), al);
}
/* To-dos: today's, plus older ones not done yet (they carry over), plus what was ticked today. */
function gTodoList(today) {
  const list = GOALS.todo.filter(t => (!t.done && (!t.day || t.day <= today)) || (t.day === today)).sort((a, b) => a.done - b.done || (a.day || "").localeCompare(b.day || ""));
  const box = gh("div", { class: "gtodo" });
  list.forEach(t => box.append(gh("button", { class: t.done ? "on" : "", "aria-pressed": t.done ? "true" : "false", onclick: () => gTodoTick(t) },
    gh("span", { class: "gbx", text: t.done ? "✓" : "" }), gh("span", { class: "gtt", text: t.task + (t.day && t.day < today && !t.done ? " · from " + t.day.slice(8) + "/" + t.day.slice(5, 7) : "") }))));
  if (!list.length) box.append(gh("div", { class: "gsub", style: "color:#fff;opacity:.8", text: "Nothing planned yet." }));
  const inp = gh("input", { type: "text", placeholder: "Add a to-do for today", "aria-label": "Add a to-do for today", maxlength: 200 });
  const add = gh("button", { class: "gadd", text: "Add" });
  const go = async () => {
    const task = inp.value.trim(); if (!task) return;
    /* Shown at once; its sheet row comes from the append reply, so a tick never lands on another row. */
    const t = { row: 0, day: today, task, done: false }; GOALS.todo.push(t); inp.value = ""; gRender();
    gEnqueue(async () => {
      const res = await gCall("append_values", { range: "TODO!A1", values: [[today, task, 0, ""]] });
      const m = String(res?.payload?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) t.row = +m[1];
      else { const r = await gCall("get_values", { range: "TODO!A2:B" }); const v = r?.payload?.values || []; for (let i = v.length - 1; i >= 0; i--) if (String(v[i][1] || "").trim() === task) { t.row = i + 2; break; } }
      if (!t.row) throw new Error("row not found");
      if (t.done) await gCall("update_values", { range: "TODO!C" + t.row, values: [[1]] });
    }).catch(() => { if (!t.row) GOALS.todo.splice(GOALS.todo.indexOf(t), 1); if (typeof banner === "function") banner("err", "Couldn't save that to-do. Try again."); }).finally(gRender);
  };
  add.onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
  box.append(gh("div", { class: "gaddrow" }, inp, add));
  return box;
}
/* Only the next Namaaz in the list can be ticked; the last one ticked can be undone. */
function gNamaazBox(today) {
  const all = GOALS.namaaz; if (!all.length) return null;
  const next = all.find(x => !x.done), last = [...all].reverse().find(x => x.done), left = all.filter(x => !x.done).length;
  const label = x => x.name + (x.qasr ? " (Qasr)" : "");
  const box = gh("div", { class: "gtodo" });
  if (next) {
    const after = all.slice(all.indexOf(next) + 1).filter(x => !x.done).slice(0, 2).map(label);
    box.append(gh("button", { "aria-label": "Mark prayed: " + label(next) + ", " + next.n + " of " + all.length, onclick: () => gNamaazSet(next, true, today) },
      gh("span", { class: "gbx", text: "" }), gh("span", { class: "gtt", text: "Next: " + label(next) + " · " + next.n + " of " + all.length })));
    const per = GOALS.catchup.find(c => c.id === "c01")?.per || 0, doneToday = all.filter(x => x.done && x.on === today).length;
    let plan = "";
    if (per > 0) { const rest = left - Math.max(0, per - doneToday), d = new Date(today + "T12:00:00"); d.setDate(d.getDate() + Math.max(0, Math.ceil(rest / per)));
      plan = "Today " + doneToday + " of " + per + " · all done by " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " at " + per + " a day"; }
    if (plan) box.append(gh("div", { class: "gsub", style: "color:#fff;font-weight:600", text: plan }));
    box.append(gh("div", { class: "gsub", style: "color:#fff;opacity:.8", text: left + " left" + (after.length ? " · then " + after.join(", ") : "") }));
  } else box.append(gh("div", { class: "gsub", style: "color:#fff", text: "All " + all.length + " prayed. Alhamdulillah." }));
  if (last) box.append(gh("button", { class: "gundo", "aria-label": "Undo: " + label(last) + ", " + last.n, onclick: () => gNamaazSet(last, false, today) },
    gh("span", { class: "gbx", text: "↶" }), gh("span", { class: "gtt", text: "Undo " + label(last) + " · " + last.n })));
  return box;
}
/* Pending sabaks: a count. Until he gives the total, a box to enter it; then +1 when one is listened to, and undo. */
function gSabakBox() {
  const c = GOALS.catchup.find(x => x.id === "c02"); if (!c) return null;
  const box = gh("div", { class: "gtodo" });
  if (c.total == null) {
    const inp = gh("input", { type: "number", min: 1, max: 9999, inputmode: "numeric", placeholder: "How many sabaks are pending?", "aria-label": "How many sabaks are pending?" });
    const save = gh("button", { class: "gadd", text: "Save" });
    save.onclick = () => { const n = Math.round(+inp.value); if (!(n > 0)) return; c.total = n; gRender(); gWrite("CATCHUP!D" + c.row, n, () => { c.total = null; }); };
    box.append(gh("div", { class: "gaddrow" }, inp, save));
    return box;
  }
  const left = Math.max(0, c.total - c.done);
  box.append(gh("div", { class: "gsub", style: "color:#fff;font-weight:600", text: left ? left + " left of " + c.total : "All " + c.total + " listened. Alhamdulillah." }));
  if (left) box.append(gh("button", { "aria-label": "Listened to one sabak", onclick: () => { c.done++; gRender(); gWrite("CATCHUP!E" + c.row, c.done, () => { c.done--; }); } },
    gh("span", { class: "gbx", text: "" }), gh("span", { class: "gtt", text: "Listened to one · " + (c.done + 1) + " of " + c.total })));
  if (c.done > 0) box.append(gh("button", { class: "gundo", "aria-label": "Undo the last sabak", onclick: () => { c.done--; gRender(); gWrite("CATCHUP!E" + c.row, c.done, () => { c.done++; }); } },
    gh("span", { class: "gbx", text: "↶" }), gh("span", { class: "gtt", text: "Undo last · " + c.done + " done" })));
  return box;
}
/* Hifz: only the next surah in his order can be marked done; the last one can be undone. No percentages. */
function gHifzBox(today) {
  const all = GOALS.hifz; if (!all.length) return null;
  const next = all.find(x => !x.done), last = [...all].reverse().find(x => x.done);
  const days = d => Math.round((new Date(d + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5);
  const dm = d => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const box = gh("div", { class: "gtodo" });
  if (next) {
    const inJuz = all.filter(x => x.juz === next.juz), leftJuz = inJuz.filter(x => !x.done).length;
    box.append(gh("button", { "aria-label": "Memorised: " + next.name, onclick: () => gHifzSet(next, true, today) },
      gh("span", { class: "gbx", text: "" }), gh("span", { class: "gtt", text: "Surah " + next.name + " (" + next.no + (next.part ? ", " + next.part : "") + ") · Juz " + next.juz })));
    box.append(gh("div", { class: "gsub", style: "color:#fff;font-weight:600", text: "Juz " + next.juz + " by " + dm(next.due) + " (" + days(next.due) + " days) · " + leftJuz + " of " + inJuz.length + " surahs left in it" }));
  } else box.append(gh("div", { class: "gsub", style: "color:#fff", text: "Juz 25 to 29 memorised. Alhamdulillah." }));
  const steps = [30, 29, 28, 27, 26, 25].map(j => j === 30 || (all.some(x => x.juz === j) && all.filter(x => x.juz === j).every(x => x.done)) ? "✓ " + j : String(j));
  const end = all.at(-1).due;
  box.append(gh("div", { class: "gsub", style: "color:#fff;opacity:.85", text: "Juz " + steps.join(" · ") + (end ? " · " + days(end) + " days to " + dm(end) : "") }));
  if (last) box.append(gh("button", { class: "gundo", "aria-label": "Undo: " + last.name, onclick: () => gHifzSet(last, false, today) },
    gh("span", { class: "gbx", text: "↶" }), gh("span", { class: "gtt", text: "Undo " + last.name })));
  return box;
}
function gHifzSet(x, on, today) {
  const was = { done: x.done, on: x.on };
  x.done = on; x.on = on ? today : ""; gRender();
  gEnqueue(() => gCall("update_values", { range: "HIFZ!F" + x.row + ":G" + x.row, values: [[on ? 1 : 0, on ? today : ""]] }))
    .then(() => { if (!GOALS.pending) return gLoad().catch(() => {}); }).catch(() => { x.done = was.done; x.on = was.on; if (typeof banner === "function") banner("err", "Couldn't save that to your goals sheet. Try again."); })
    .finally(gRender);
}
function gNamaazSet(x, on, today) {
  const was = { done: x.done, on: x.on };
  x.done = on; x.on = on ? today : ""; gRender();
  gEnqueue(() => gCall("update_values", { range: "NAMAAZ!D" + x.row + ":E" + x.row, values: [[on ? 1 : 0, on ? today : ""]] }))
    .catch(() => { x.done = was.done; x.on = was.on; if (typeof banner === "function") banner("err", "Couldn't save that to your goals sheet. Try again."); })
    .finally(gRender);
}
async function gTodoTick(t) {
  t.done = !t.done; gRender();
  if (!t.row) return; /* still being added: its add job writes the tick once the row is known */
  const v = t.done; gWrite("TODO!C" + t.row, v ? 1 : 0, () => { t.done = !v; });
}
function gRender() {
  gRenderNow();
  const p = document.querySelector('section[data-panel="myday"]');
  if (!p) return;
  p.textContent = "";
  if (GOALS.err) { p.append(gh("div", { class: "gcard" }, gh("h2", { text: "🌄 My day is loading…" }), gh("div", { class: "gsub", text: "Couldn't read your goals sheet: " + GOALS.err + ". Trying again every minute. Send Claude a screenshot of this." }))); return; }
  p.append(gh("div", { class: "gscene", id: "gScene" }), gTop(), gHabits(), gScore(), gMountain(), gPixels(), gShelf(), gDuas(), gWall(), gClose());
  gRenderScene();
}

function gTimes(day) {
  /* Only Mumineen timetable times are shown (FASTS/MUM_TT in APP_CONFIG); never estimated. */
  const row = typeof mumDay === "function" ? mumDay(day) : null;
  if (!row) return null;
  const at = s => { const [h, m] = s.split(":").map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d; };
  return { sehri: at(row[0]), rise: at(row[1]), maghrib: at(row[2]), raw: row };
}
function gFastToday(t) {
  if (typeof FASTS === "undefined") return null;
  for (const f of FASTS) { const i = Math.round((t - f.start) / 864e5); if (i >= 0 && i < f.days) return { f, day: i + 1 }; }
  return null;
}
const gHM = d => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
const gLeft = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m >= 60 ? Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " m" : m + " min"; };

function gRenderScene() {
  const box = document.getElementById("gScene");
  if (!box) return;
  box.textContent = "";
  const nowD = new Date(), t0 = gToday(), tt = gTimes(t0);
  const hr = nowD.getHours() + nowD.getMinutes() / 60;
  const rise = tt ? tt.rise.getHours() + tt.rise.getMinutes() / 60 : 8.3, set = tt ? tt.maghrib.getHours() + tt.maghrib.getMinutes() / 60 : 16.5;
  const phase = hr < rise - 1.2 || hr > set + 1.5 ? "night" : hr < rise + 0.8 ? "dawn" : hr > set - 0.8 ? "dusk" : "day";
  const skies = { night: ["#0b1033", "#1b1f5e", "#3a2b6b"], dawn: ["#2b3a8c", "#ff8a65", "#ffd59e"], day: ["#3aa0ff", "#7fd3ff", "#d8f3ff"], dusk: ["#3b1f5e", "#ff5e7e", "#ffb347"] }[phase];
  const hills = { night: ["#1d1a4a", "#2a2363", "#3b2f7a", "#141133"], dawn: ["#6b4fa0", "#8e5fb0", "#c06c9e", "#40306e"], day: ["#2ec4b6", "#21a39a", "#06d6a0", "#118a7e"], dusk: ["#7c3f7a", "#a24a7b", "#d1607a", "#4a2650"] }[phase];
  const svg = gs("svg", { class: "land", viewBox: "0 0 1000 300", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" });
  const defs = gs("defs");
  defs.append(gs("linearGradient", { id: "gsky", x1: 0, y1: 0, x2: 0, y2: 1 }, gs("stop", { offset: "0", "stop-color": skies[0] }), gs("stop", { offset: ".65", "stop-color": skies[1] }), gs("stop", { offset: "1", "stop-color": skies[2] })),
    gs("filter", { id: "gpaper", x: "-5%", y: "-20%", width: "110%", height: "140%" }, gs("feDropShadow", { dx: 0, dy: -4, stdDeviation: 5, "flood-color": "#000", "flood-opacity": ".28" })));
  svg.append(defs, gs("rect", { width: 1000, height: 300, fill: "url(#gsky)" }));
  if (phase === "night" || phase === "dusk") for (let i = 0; i < 40; i++) svg.append(gs("circle", { cx: (i * 137) % 1000, cy: (i * 53) % 150, r: i % 5 ? 1.2 : 2, fill: "#fff", opacity: phase === "night" ? .85 : .35 }));
  /* Sun moves along an arc from sunrise to Maghrib; the moon at night. */
  const f = Math.min(1, Math.max(0, (hr - rise) / (set - rise)));
  const isSun = hr >= rise - .3 && hr <= set + .3;
  const sx = 80 + f * 840, sy = 230 - Math.sin(f * Math.PI) * 170;
  if (isSun) svg.append(gs("circle", { cx: sx, cy: sy, r: 46, fill: "#ffd166", opacity: .25 }), gs("circle", { cx: sx, cy: sy, r: 28, fill: "#ffd166" }));
  else svg.append(gs("circle", { cx: 820, cy: 70, r: 24, fill: "#fdf3c6" }), gs("circle", { cx: 832, cy: 62, r: 22, fill: skies[0] }));
  const layer = (d, c) => svg.append(gs("path", { d, fill: c, filter: "url(#gpaper)" }));
  layer("M0 210 C150 150 260 180 380 160 C520 135 640 190 760 165 C860 145 940 160 1000 150 L1000 300 L0 300Z", hills[0]);
  /* masjid on the far hill */
  const mg = gs("g", { fill: hills[3], opacity: .9 });
  mg.append(gs("rect", { x: 690, y: 132, width: 60, height: 40 }), gs("path", { d: "M690 134 Q720 92 750 134Z" }), gs("rect", { x: 760, y: 100, width: 9, height: 72 }), gs("path", { d: "M758 102 L764.5 86 L771 102Z" }), gs("rect", { x: 714, y: 150, width: 12, height: 22, fill: "#ffd166", opacity: phase === "night" || phase === "dusk" ? .9 : .3 }));
  svg.append(mg);
  layer("M0 240 C120 200 240 225 360 205 C480 185 600 230 720 215 C840 200 920 225 1000 210 L1000 300 L0 300Z", hills[1]);
  layer("M0 265 C140 235 280 260 420 245 C560 230 700 265 840 250 C920 242 960 250 1000 245 L1000 300 L0 300Z", hills[2]);
  layer("M0 285 C200 270 400 290 600 278 C800 266 900 285 1000 280 L1000 300 L0 300Z", hills[3]);
  box.append(svg);
  const name = (typeof WHO !== "undefined" && WHO.me ? WHO.me : "").toLowerCase().replace(/^./, c => c.toUpperCase());
  const hi = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const fast = gFastToday(t0);
  const txt = gh("div", { class: "gtxt" }, gh("div", { class: "ghi", text: hi + (name ? ", " + name : "") }),
    gh("div", { class: "gdate", text: nowD.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) + (fast ? " · " + fast.f.name + " · day " + fast.day : "") }));
  if (tt) {
    const ev = [["Sihori ends", tt.sehri, "🌙"], ["Sunrise", tt.rise, "🌅"], ["Maghrib", tt.maghrib, "🕌"]].find(e => e[1] > nowD);
    txt.append(gh("div", { class: "gnext" }, ev ? ev[2] + " " + ev[0] + " " + gHM(ev[1]) + " · in " + gLeft(ev[1] - nowD) : "🌌 Maghrib was " + gHM(tt.maghrib) + " · " + (fast ? "fast complete, Mubarak" : "rest well"), fast && ev && ev[0] === "Maghrib" ? gh("span", { text: "· fasting " + gLeft(tt.maghrib - tt.sehri) }) : null));
  }
  const done = GOALS.habits.filter(h => gDone(gIso(t0), h.id)).length;
  txt.append(gh("div", { class: "gnext", text: "✅ " + done + " of " + GOALS.habits.length + " bundles done today" }));
  box.append(txt);
  const dial = document.getElementById("gDial");
  if (dial) gDrawDial(dial);
}

function gDrawDial(box) {
  box.textContent = "";
  const nowD = new Date(), tt = gTimes(gToday());
  const S = 220, C = S / 2, R = 88;
  const ang = h => (h / 24) * 2 * Math.PI - Math.PI / 2;
  const pt = (h, r) => [C + r * Math.cos(ang(h)), C + r * Math.sin(ang(h))];
  const arc = (a, b, r, col, w) => { const [x1, y1] = pt(a, r), [x2, y2] = pt(b, r); const large = ((b - a + 24) % 24) > 12 ? 1 : 0; return gs("path", { d: `M${x1} ${y1} A${r} ${r} 0 ${large} 1 ${x2} ${y2}`, stroke: col, "stroke-width": w, fill: "none", "stroke-linecap": "round" }); };
  const svg = gs("svg", { viewBox: `0 0 ${S} ${S}`, role: "img", "aria-label": "Today on a 24-hour dial" });
  svg.append(gs("circle", { cx: C, cy: C, r: R, stroke: "#2a2363", "stroke-width": 16, fill: "none" }));
  const hv = d => d.getHours() + d.getMinutes() / 60;
  if (tt) {
    svg.append(arc(hv(tt.rise), hv(tt.maghrib), R, "#ffd166", 16));
    if (gFastToday(gToday())) svg.append(arc(hv(tt.sehri), hv(tt.maghrib), R - 18, "#ff5e7e", 6));
    [[tt.sehri, "🌙"], [tt.rise, "🌅"], [tt.maghrib, "🕌"]].forEach(([d, ic]) => { const [x, y] = pt(hv(d), R + 2); svg.append(gs("text", { x, y: y + 6, "text-anchor": "middle", "font-size": 16 }, ic)); });
  }
  for (let h = 0; h < 24; h += 6) { const [x, y] = pt(h, R - 34); svg.append(gs("text", { x, y: y + 4, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, String(h).padStart(2, "0"))); }
  const [nx, ny] = pt(hv(nowD), R - 8);
  svg.append(gs("line", { x1: C, y1: C, x2: nx, y2: ny, stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }), gs("circle", { cx: C, cy: C, r: 5, fill: "#fff" }));
  svg.append(gs("text", { x: C, y: C + 30, "text-anchor": "middle", "font-size": 20, "font-weight": 700, fill: "var(--ink)" }, gHM(nowD)));
  box.append(svg, gh("div", { class: "gsub", style: "text-align:center", text: tt ? "Yellow = daylight · pink = fast (Mumineen times)" : "Mumineen times not loaded for today" }));
}

const gGrad = c => `background:linear-gradient(140deg,${c},color-mix(in srgb,${c} 55%,#1a1033))`;
const gAreaCol = { faith: "#7C5CFF", study: "#3A86FF", health: "#FF5E7E", family: "#FFB347", career: "#2EC4B6", money: "#06D6A0", other: "#8D99AE" };

function gTop() {
  const active = GOALS.goals.filter(g => g.list === "Active");
  const dayN = Math.floor(gToday() / 864e5);
  const three = active.length <= 3 ? active : [0, 1, 2].map(k => active[(dayN + k) % active.length]);
  const dial = gh("div", { class: "gcard gdial", id: "gDial" });
  gDrawDial(dial);
  const list = gh("div", { class: "gthree" });
  three.forEach(g => list.append(gh("button", { style: gGrad(gAreaCol[g.area] || "#7C5CFF"), onclick: () => { GOALS.sel = g.id; gRender(); document.getElementById("gMount")?.scrollIntoView({ behavior: "smooth", block: "start" }); } },
    gh("span", { class: "ge", text: g.emoji }), gh("span", {}, g.next || g.title, gh("small", { text: g.title + (g.ms.length ? " · flag " + Math.min(g.msDone + 1, g.ms.length) + " of " + g.ms.length : "") })))));
  return gh("div", { class: "gtop" }, dial, gh("div", { class: "gcard" }, gh("h2", { text: "⭐ Today's 3" }), gh("div", { class: "gsub", text: "One next step from three of your active goals. They rotate every day." }), list));
}

function gStreak(id) {
  let t = gToday(), n = 0;
  if (!gDone(gIso(t), id)) t = gDayAdd(t, -1);
  while (gDone(gIso(t), id) && n < 2000) { n++; t = gDayAdd(t, -1); }
  return n;
}
function gRing(frac, col) {
  const r = 20, c = 2 * Math.PI * r;
  return gs("svg", { class: "gring", viewBox: "0 0 50 50", "aria-hidden": "true" }, gs("circle", { cx: 25, cy: 25, r, stroke: "rgba(255,255,255,.25)", "stroke-width": 5, fill: "none" }),
    gs("circle", { cx: 25, cy: 25, r, stroke: "#fff", "stroke-width": 5, fill: "none", "stroke-linecap": "round", "stroke-dasharray": (c * frac).toFixed(1) + " " + c.toFixed(1), transform: "rotate(-90 25 25)" }),
    gs("text", { x: 25, y: 29, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#fff" }, Math.round(frac * 7) + "/7"));
}
function gHabits() {
  const today = gIso(gToday());
  const grid = gh("div", { class: "ghab" });
  GOALS.habits.forEach(h => {
    const done = gDone(today, h.id);
    let wk = 0; for (let k = 0; k < 7; k++) if (gDone(gIso(gDayAdd(gToday(), -k)), h.id)) wk++;
    const st = gStreak(h.id);
    const b = gh("button", { class: done ? "done" : "", style: gGrad(h.color), title: h.covers, "aria-pressed": done ? "true" : "false", "aria-label": h.name + (done ? ", done today" : ", not done yet") },
      gRing(wk / 7), gh("span", { class: "gico", text: h.emoji }), gh("span", { class: "gnm", text: h.name }),
      gh("span", { class: "gst", text: st ? "🔥 " + st + "-day streak" : "Start a streak today" }), gh("span", { class: "gst", style: "opacity:.8;padding-right:40px", text: h.covers.split(";").slice(0, 2).join(" · ") }),
      gh("span", { class: "gok", text: done ? "✓" : "" }));
    b.onclick = () => gTick(h.id, !done);
    grid.append(b);
  });
  return gh("div", { class: "gcard" }, gh("h2", { text: "🌱 Daily habits" }), gh("div", { class: "gsub", text: "One tap when the whole bundle is done. Ring = days done this week. Hover or long-press a tile to see what it covers." }), grid);
}
async function gTick(id, on) {
  const day = gIso(gToday());
  GOALS.log.set(day + "|" + id, on);
  gRender();
  return gEnqueue(() => gCall("append_values", { range: "'HABIT LOG'!A1", values: [[day, id, on ? 1 : 0]] }))
    .catch(() => { GOALS.log.set(day + "|" + id, !on); gRender(); if (typeof banner === "function") banner("err", "Couldn't save that tick to your goals sheet. Try again."); });
}

function gScore() {
  const H = GOALS.habits, n = Math.max(1, H.length);
  const count = (from, days) => { let s = 0; for (let k = 0; k < days; k++) { const d = gIso(gDayAdd(from, -k)); H.forEach(h => { if (gDone(d, h.id)) s++; }); } return s; };
  const t = gToday(), w = count(t, 7), lw = count(gDayAdd(t, -7), 7), score = Math.round(w / (n * 7) * 100), last = Math.round(lw / (n * 7) * 100);
  const week = gh("div", { class: "gweek" });
  for (let k = 6; k >= 0; k--) {
    const d = gDayAdd(t, -k), col = gh("div");
    H.forEach(h => col.append(gh("i", { style: gDone(gIso(d), h.id) ? "background:" + h.color : "", title: h.name })));
    col.append(gh("span", { text: d.toLocaleDateString("en-GB", { weekday: "narrow" }) }));
    week.append(col);
  }
  const diff = score - last;
  return gh("div", { class: "gcard" }, gh("h2", { text: "💫 Weekly life score" }),
    gh("div", { class: "gscore" }, gh("div", {}, gh("div", { class: "gbig", text: score }), gh("div", { class: "gsub", text: (diff >= 0 ? "▲ " : "▼ ") + Math.abs(diff) + " vs last week" })), week),
    gh("div", { class: "gsub", text: "Share of your habit bundles done in the last 7 days, out of 100." }));
}

function gMountain() {
  const act = GOALS.goals.filter(g => g.list === "Active");
  const W = 1000, Hh = 420;
  const svg = gs("svg", { viewBox: `0 0 ${W} ${Hh}`, role: "img", "aria-label": "Active goals as flags on the way up a mountain" });
  const defs = gs("defs", {}, gs("linearGradient", { id: "gmsky", x1: 0, y1: 0, x2: 0, y2: 1 }, gs("stop", { offset: 0, "stop-color": "#1b1f5e" }), gs("stop", { offset: 1, "stop-color": "#ff8a65" })),
    gs("linearGradient", { id: "gmrock", x1: 0, y1: 0, x2: 1, y2: 1 }, gs("stop", { offset: 0, "stop-color": "#7c5cff" }), gs("stop", { offset: 1, "stop-color": "#2a2363" })));
  svg.append(defs, gs("rect", { width: W, height: Hh, fill: "url(#gmsky)" }));
  svg.append(gs("path", { d: "M-20 420 L230 190 L330 260 L520 40 L700 250 L800 190 L1020 420Z", fill: "url(#gmrock)" }), gs("path", { d: "M520 40 L470 110 L500 100 L520 125 L545 100 L572 112Z", fill: "#fff", opacity: .9 }));
  /* the trail: points from the foot (0) to the summit (1) */
  const trail = [[90, 400], [300, 360], [180, 320], [420, 280], [300, 230], [470, 190], [400, 140], [520, 70]];
  const at = f => { const segs = trail.length - 1, x = Math.min(segs - 1e-6, f * segs), i = Math.floor(x), r = x - i; return [trail[i][0] + (trail[i + 1][0] - trail[i][0]) * r, trail[i][1] + (trail[i + 1][1] - trail[i][1]) * r]; };
  svg.append(gs("polyline", { points: trail.map(p => p.join(",")).join(" "), fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "8 8", opacity: .6 }));
  svg.append(gs("text", { x: 520, y: 34, "text-anchor": "middle", "font-size": 30 }, "⭐"));
  act.forEach((g, i) => {
    const frac = g.ms.length ? g.msDone / g.ms.length : 0;
    let [x, y] = at(Math.min(.98, frac * .98 + 0.01));
    const same = act.filter((o, k) => k < i && Math.abs((o.ms.length ? o.msDone / o.ms.length : 0) - frac) < .08).length;
    x += same * 48;  // flags at the same height stand side by side
    const col = gAreaCol[g.area] || "#ffd166", sel = GOALS.sel === g.id;
    const fl = gs("g", { class: "flag", tabindex: 0, role: "button", "aria-label": g.title + ", " + g.msDone + " of " + g.ms.length + " milestones" });
    fl.append(gs("rect", { x: x - 14, y: y - 76, width: 60, height: 86, fill: "transparent" }), gs("line", { x1: x, y1: y, x2: x, y2: y - 46, stroke: "#fff", "stroke-width": 3 }), gs("path", { d: `M${x} ${y - 46} L${x + 40} ${y - 37} L${x} ${y - 28}Z`, fill: col, stroke: sel ? "#fff" : "none", "stroke-width": 2 }),
      gs("text", { x: x + 4, y: y - 50, "font-size": 22 }, g.emoji), gs("circle", { cx: x, cy: y, r: sel ? 7 : 5, fill: "#fff" }));
    fl.onclick = () => { GOALS.sel = sel ? null : g.id; gRender(); document.getElementById("gMount")?.scrollIntoView({ block: "nearest" }); };
    fl.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fl.onclick(); } };
    svg.append(fl);
  });
  const card = gh("div", { class: "gcard gmount", id: "gMount" }, gh("h2", { text: "🏔️ My mountain · " + act.length + " of " + MAX_ACTIVE + " active goals" }), gh("div", { class: "gsub", text: "Each flag climbs as you reach its milestones. Tap a flag to open it." }), svg);
  const g = act.find(x => x.id === GOALS.sel) || GOALS.goals.find(x => x.id === GOALS.sel);
  if (g) card.append(gDetail(g));
  return card;
}
function gDetail(g) {
  const ms = gh("div", { class: "gms" });
  g.ms.forEach((m, i) => {
    const on = i < g.msDone;
    ms.append(gh("button", { class: on ? "on" : "", onclick: () => gSetMs(g, on && i === g.msDone - 1 ? i : i + 1) }, gh("span", { text: on ? "🚩" : "⚪" }), gh("span", { text: m })));
  });
  const row = gh("div", { class: "row" });
  if (g.list === "Active") row.append(gh("button", { text: "Move to Someday", onclick: () => gSetList(g, "Someday") }), gh("button", { text: "🏆 Achieved", onclick: () => gSetList(g, "Done") }));
  else if (g.list !== "Done") row.append(gh("button", { class: "primary", text: "Make active", onclick: () => gSetList(g, "Active") }));
  return gh("div", { class: "gdet" }, gh("h2", { text: g.emoji + " " + g.title }),
    g.target ? gh("div", {}, gh("b", { text: "Target: " }), g.target) : null, g.now ? gh("div", {}, gh("b", { text: "Now: " }), g.now) : null,
    g.next ? gh("div", {}, gh("b", { text: "Next step: " }), g.next) : null, g.why ? gh("div", { class: "gsub", text: "Why: " + g.why }) : null,
    g.ms.length ? gh("div", { class: "gsub", text: "Milestones · tap the last one you've reached" }) : null, ms, row);
}
async function gWrite(range, value, undo) {
  return gEnqueue(() => gCall("update_values", { range, values: [[value]] }))
    .catch(() => { undo(); if (typeof banner === "function") banner("err", "Couldn't save to your goals sheet. Try again."); })
    .finally(gRender);
}
function gSetMs(g, n) { if (g.id === "g03" && GOALS.hifz.length) return; gSetMs2(g, n); }
function gSetMs2(g, n) { const old = g.msDone; g.msDone = n; gRender(); gWrite("GOALS!K" + g.row, n, () => { g.msDone = old; }); }
function gSetList(g, list) {
  if (list === "Active" && GOALS.goals.filter(x => x.list === "Active").length >= MAX_ACTIVE) {
    if (typeof banner === "function") banner("warn", "You already have " + MAX_ACTIVE + " active goals. Move one to Someday or mark it achieved first.");
    return;
  }
  const old = g.list; g.list = list; if (list !== "Active" && GOALS.sel === g.id && list === "Done") GOALS.sel = null;
  gRender(); gWrite("GOALS!E" + g.row, list, () => { g.list = old; });
}

function gPixels() {
  const y = new Date().getFullYear(), H = GOALS.habits.length || 1;
  const grid = gh("div", { class: "gpix", role: "img", "aria-label": "Year in pixels: each square is a day, brighter = more habits done" });
  const M = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  const moodCol = ["", "#ef476f", "#ff8a65", "#ffd166", "#8bd17c", "#06d6a0"];
  const jm = new Map(GOALS.journal.map(j => [j.day, j]));
  const t = gIso(gToday());
  for (let m = 0; m < 12; m++) {
    grid.append(gh("span", { text: M[m] }));
    const dim = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= 31; d++) {
      if (d > dim) { grid.append(gh("span")); continue; }
      const key = gIso(new Date(y, m, d));
      const c = GOALS.habits.filter(h => gDone(key, h.id)).length, j = jm.get(key);
      let style = "";
      if (c) style = "background:color-mix(in srgb,#7c5cff " + Math.round(25 + 75 * c / H) + "%,var(--sunk))";
      if (j && j.mood) style += ";box-shadow:inset 0 0 0 2px " + moodCol[j.mood];
      if (key === t) style += ";outline:2px solid #fff";
      grid.append(gh("i", { style, title: key + ": " + c + " of " + H + " bundles" + (j?.mood ? " · mood " + j.mood + "/5" : "") }));
    }
  }
  return gh("div", { class: "gcard" }, gh("h2", { text: "🟪 " + y + " in pixels" }), gh("div", { class: "gsub", text: "Brighter purple = more bundles done that day. A coloured edge = your mood from Close the day." }), grid);
}

function gShelf() {
  const lists = [["Someday", "🌈"], ["Paused", "⏸️"], ["Character", "💎"], ["Giving", "🤲"], ["Habit", "🌱"]];
  const tabs = gh("div", { class: "gtabs" });
  lists.forEach(([l, ic]) => { const n = GOALS.goals.filter(g => g.list === l).length; tabs.append(gh("button", { "aria-pressed": GOALS.shelf === l ? "true" : "false", text: ic + " " + l + " · " + n, onclick: () => { GOALS.shelf = l; GOALS.sel = null; gRender(); document.getElementById("gShelf")?.scrollIntoView({ block: "nearest" }); } })); });
  const chips = gh("div", { class: "gchips" });
  GOALS.goals.filter(g => g.list === GOALS.shelf).forEach(g => chips.append(gh("button", { style: "border-color:" + (gAreaCol[g.area] || "var(--line)"), onclick: () => { GOALS.sel = GOALS.sel === g.id ? null : g.id; gRender(); document.getElementById("gShelf")?.scrollIntoView({ block: "nearest" }); } }, g.emoji + " " + g.title)));
  const card = gh("div", { class: "gcard", id: "gShelf" }, gh("h2", { text: "📚 Everything else" }), gh("div", { class: "gsub", text: "Not forgotten, just not now. Tap one to see it or make it active." }), tabs, chips);
  const g = GOALS.goals.find(x => x.id === GOALS.sel && x.list === GOALS.shelf);
  if (g) card.append(gDetail(g));
  return card;
}

function gDuas() {
  const grid = gh("div", { class: "gduas" });
  GOALS.duas.filter(d => d.status !== "Fulfilled").forEach(d => grid.append(gh("div", { class: "gdua" }, gh("span", { class: "gde", text: d.emoji }), gh("b", { text: d.title }), d.words ? gh("small", { text: d.words }) : null,
    gh("button", { text: "Fulfilled · Alhamdulillah", onclick: () => { const old = d.status; d.status = "Fulfilled"; gRender(); gWrite("DUAS!D" + d.row, "Fulfilled", () => { d.status = old; }); } }))));
  return gh("div", { class: "gcard" }, gh("h2", { text: "🤲 My Duas" }), gh("div", { class: "gsub", text: "Held in Dua, with no deadline and no score." }), grid);
}
function gWall() {
  const wall = gh("div", { class: "gwall" });
  GOALS.goals.filter(g => g.list === "Done").forEach(g => wall.append(gh("span", { text: "🏆 " + g.emoji + " " + g.title })));
  GOALS.duas.filter(d => d.status === "Fulfilled").forEach(d => wall.append(gh("span", { text: "✨ " + d.emoji + " " + d.title })));
  return gh("div", { class: "gcard" }, gh("h2", { text: "🏆 Achieved & fulfilled" }), wall);
}

function gClose() {
  const day = gIso(gToday()), done = GOALS.journal.find(j => j.day === day);
  const card = gh("div", { class: "gcard" }, gh("h2", { text: "🌙 Close the day" }));
  if (done) {
    card.append(gh("div", { text: ["", "😞", "😕", "😐", "🙂", "😄"][done.mood] + " Saved for today." }), ...done.good.map(g => gh("div", { class: "gsub", text: "🙏 " + g })));
    return card;
  }
  let mood = 0;
  const moods = gh("div", { class: "gmood" });
  ["😞", "😕", "😐", "🙂", "😄"].forEach((e, i) => { const b = gh("button", { text: e, "aria-pressed": "false", "aria-label": "Mood " + (i + 1) + " of 5" }); b.onclick = () => { mood = i + 1; moods.querySelectorAll("button").forEach((x, k) => x.setAttribute("aria-pressed", k === i ? "true" : "false")); }; moods.append(b); });
  const inputs = [1, 2, 3].map(n => gh("input", { type: "text", placeholder: "Shukr for… (" + n + ")", "aria-label": "Good thing " + n }));
  const note = gh("input", { type: "text", placeholder: "A line about today (optional)", "aria-label": "Note" });
  const save = gh("button", { class: "primary", text: "Save the day" });
  save.onclick = async () => {
    if (!mood) { save.textContent = "Pick a mood first"; return; }
    save.disabled = true;
    const row = [day, mood, ...inputs.map(i => i.value.trim()), note.value.trim()];
    try { await gCall("append_values", { range: "JOURNAL!A1", values: [row] }); GOALS.journal.push({ day, mood, good: row.slice(2, 5).filter(Boolean), note: row[5] }); gRender(); }
    catch { save.disabled = false; if (typeof banner === "function") banner("err", "Couldn't save the day. Try again."); }
  };
  card.append(gh("div", { class: "gsub", text: "How was today? Three things you're grateful for." }), moods, gh("div", { class: "gform" }, ...inputs, note), save);
  return card;
}
