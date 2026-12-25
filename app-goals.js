/* My day: goals, daily habit bundles, Duas and journal (DAYLINE-style page).
   All data lives in the owner's separate PRIVATE goals sheet, whose id comes from
   GOALS_SHEET in APP_CONFIG. Nothing personal is in this file. If the signed-in
   Google account can't read that sheet (anyone but the owner), the tab never appears. */
const GOALS = { mu: [], muOpen: false, food: [], todo: [], grocery: [], namaaz: [], catchup: [], hifz: [], id: typeof GOALS_SHEET !== "undefined" ? GOALS_SHEET : "", goals: [], habits: [], log: [], duas: [], journal: [], sel: null, shelf: "Someday", pending: 0 };
const MAX_ACTIVE = 7;
/* Writes run one after another, so quick taps on a phone are all saved, in order (none is dropped). */
let gQ = Promise.resolve();
/* Redraws rebuild the cards, so text typed into a box (data-k) and not yet saved is carried over, with its focus. */
/* Typed text whose box is off screen for now (another Diary tab, a closed card) waits here (#8, audit 24 Dec). */
const gStash = new Map();
function gKeep() {
  const out = new Map(gStash), a = document.activeElement; gStash.clear();
  document.querySelectorAll("[data-k]").forEach(e => { if (e.dataset.dirty === "1") out.set(e.dataset.k, { v: e.value, f: e === a, s: e === a ? e.selectionStart : null }); });
  return out;
}
function gRestore(kept) {
  kept.forEach((x, k) => {
    const e = document.querySelector('[data-k="' + k + '"]');
    if (!e) { gStash.set(k, { ...x, f: false }); return; }
    if (e.value !== x.v) e.value = x.v;
    e.dataset.dirty = "1";
    const d = e.closest("details"); if (d && x.v) d.open = true;
    if (x.f && document.activeElement !== e) { e.focus({ preventScroll: true }); try { if (x.s != null) e.setSelectionRange(x.s, x.s); } catch {} }
  });
}
const gKept = fn => (...a) => { const k = gKeep(); const r = fn(...a); gRestore(k); return r; };
const gClean = (...els) => els.forEach(e => { if (!e) return; e.dataset.dirty = ""; gStash.delete(e.dataset.k); });
/* Goals' own messages stay up through the minute refresh (#7). */
const gBanner = (k, m, a) => { if (typeof banner !== "function") return; banner(k, m, a); const b = document.getElementById("banner"); if (b && m) b.dataset.keepUntil = String(Date.now() + 120000); };
/* A background reload waits while he is typing or a sheet is open. */
const gTyping = () => { const a = document.activeElement; return !!document.querySelector(".gsheet") || !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest("main, #gNow, .gsheet")); };
function gReload() {
  if (document.hidden || GOALS.pending || gTyping()) return Promise.resolve();
  return gLoad().then(gRender).catch(() => {});
}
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
.gtrow{display:flex;gap:6px;align-items:stretch}.gtrow>button:first-child{flex:1;min-width:0}
.gnow .gtodo>.gtrow>button:first-child{border:0;border-radius:12px;padding:8px 10px;color:#fff;text-align:left;display:flex;gap:10px;align-items:center;font-size:14px;font-weight:600;background:rgba(255,209,102,.16)}
.gnow .gtodo>.gtrow>button.on{background:rgba(255,255,255,.06);font-weight:400;opacity:.75}.gnow .gtodo>.gtrow>button.on .gtt{text-decoration:line-through}
.gnow .gtodo>.gtrow .gbx{width:20px;height:20px;flex:0 0 20px;border-radius:6px;border:2px solid #ffd166;display:grid;place-items:center;color:#1B1540;font-size:13px}
.gnow .gtodo>.gtrow>button.on .gbx{background:#ffd166}
.gedit{flex:0 0 40px;min-height:40px;border:0;border-radius:12px;background:rgba(255,255,255,.14);color:inherit;font-size:20px;font-weight:800;line-height:1}
.gdo .gdor{display:flex;gap:6px;align-items:stretch}.gdo .gdor .gdob{flex:1;min-width:0}.gdo .gedit{background:rgba(27,21,64,.18);color:#1B1540}
.gdo .gall{margin-top:6px}.gdo .gall summary{cursor:pointer;font-size:13px;font-weight:700;color:#1B1540}.gdo .gall .gtodo{margin-top:6px;background:#1B1540;border-radius:12px;padding:6px}
.gsoonr{display:flex;gap:6px;align-items:center;justify-content:space-between}.gsoonr .gedit{flex:0 0 36px;min-height:36px}
.gaddwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:6px;min-width:0}.gaddwrap .gaddrow{display:flex;gap:8px;min-width:0}.gaddwrap .gaddrow input{flex:1;min-width:0}.gchips{display:flex;gap:6px;flex-wrap:wrap}
.gchips>button,.gchips>label{border:1.5px solid rgba(255,255,255,.3);background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;min-height:32px;display:inline-flex;align-items:center;position:relative}
.gchips>label span{border:0!important;background:none!important;color:inherit!important;padding:0!important}.gchips>.on{background:#FFD166;color:#1B1540;border-color:#FFD166}.gdo .gchips>button,.gdo .gchips>label{border-color:rgba(27,21,64,.35);color:#1B1540}.gdo .gchips>.on{background:#1B1540;color:#FFD166;border-color:#1B1540}
.gchips .gpick{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
.gstrip{display:flex;justify-content:space-between;gap:8px;align-items:center;width:100%;border:0;border-radius:14px;padding:9px 12px;margin:6px 0;background:rgba(143,227,192,.16);color:#fff;font-size:13px;font-weight:600;text-align:left}
.gstrip span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gnow .gsky[data-tone="night"]{background:linear-gradient(180deg,#15123A,#2B1B6B)}.gnow .gsky[data-tone="dawn"]{background:linear-gradient(180deg,#3B2A7A,#B4527A 70%,#E2775A)}
.gnow .gsky[data-tone="day"]{background:linear-gradient(180deg,#1E4AA0,#3366C4 70%,#5B4FB8)}.gnow .gsky[data-tone="dusk"]{background:linear-gradient(180deg,#4A2580,#8C3F8F 60%,#B5475E)}
.gnow .garc{width:100%;height:auto;max-height:84px;display:block;margin-top:4px}.gnow .garcl{display:flex;justify-content:space-between;font-size:12px;opacity:.85}
.grings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0 4px}
.gring{border:0;background:none;color:#fff;display:grid;justify-items:center;gap:2px;padding:4px 0;min-height:48px;cursor:pointer}
.gringv{position:relative;width:min(92px,100%);aspect-ratio:1;display:grid;place-items:center}.gringv svg{position:absolute;inset:0;width:100%;height:100%}
.gringv b{position:relative;font-size:16px;font-weight:800;font-variant-numeric:tabular-nums;max-width:80%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gring small{font-size:12px;opacity:.85}
.gdeck{margin:8px 0;display:grid;gap:8px}.gdeckt{flex-wrap:nowrap;overflow:hidden}.gdeckt{gap:6px}.gdeckt>button{flex:1 0 auto;min-width:0;padding:4px 8px;justify-content:center;white-space:nowrap;min-height:42px}
.gnow .ghg.ghg3{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.gnow .ghg.ghg3 button{min-height:44px;padding:6px 8px;display:flex;gap:6px;align-items:center;font-size:13px}
.gnow .ghg.ghg3 button b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gring-sheet .gsheetp{max-height:86vh;overflow:auto}.gring-sheet .gfood{background:none;box-shadow:none;padding:0;margin:0}
.gdwh{display:grid;grid-template-columns:36px 1fr 36px;gap:6px;align-items:center}.gdwh h2{font-size:16px;margin:0}.gdwh .gx:disabled{opacity:.3}
.gdwg{display:grid;grid-template-columns:84px repeat(7,minmax(0,1fr));gap:5px;align-items:center;margin:10px 0 6px;font-size:12px}
.gdwd{text-align:center;opacity:.7}.gdwd.on{opacity:1;color:#FFD166;font-weight:800}.gdwt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gdwc{height:28px;border-radius:7px;border:0;background:rgba(255,255,255,.08);padding:0;font:700 11px inherit;color:#1B1540}.gdwc.has{background:var(--c)}
.gdwc.nolog{background:none;border:1.5px dashed rgba(255,255,255,.25)}.gdwc.fut{background:none}
.gdwc.pend{background:none;border:1.5px solid #6CC49B}
.gmusth{font-size:14px;margin:12px 0 0}
.gmust .gdwc{display:grid;place-items:center}
.gdwc.gak{background:none;font-size:15px}
.gdwg.gmust{grid-template-columns:112px repeat(7,minmax(0,1fr))}
.gdwsel{background:rgba(255,255,255,.08);border-radius:10px;padding:8px 10px;margin-bottom:4px}
.gdwl{display:grid;gap:8px;margin-top:10px}.gdwday{background:rgba(255,255,255,.06);border-radius:12px;padding:8px 10px}.gdwday.nolog{background:none;border:1.5px dashed rgba(255,255,255,.2)}
.gdwchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.gdwchips span{font-size:12px;border-radius:999px;padding:4px 9px;border:1px solid var(--c);background:color-mix(in srgb,var(--c) 22%,transparent);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.gnow .gcds{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.gnow .gcds .gpill{position:static}
.gsheet{position:fixed;inset:0;z-index:99;background:rgba(5,6,20,.6);display:flex;align-items:flex-end;justify-content:center}
.gsheetp{width:min(520px,100%);background:#1B1540;color:#fff;border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;gap:10px;box-shadow:0 -8px 30px rgba(0,0,0,.5)}
.gsheetp input{width:100%;box-sizing:border-box;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff}
.gsheetp label.gsub{display:grid;gap:4px}.gsheeth{display:flex;justify-content:space-between;align-items:center}
.gsheetb{display:grid;grid-template-columns:1fr 1fr;gap:8px}.gsheetb button,.gsheetp .gcancel{min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font-weight:700;font-size:14px}
.gsheetb .primary{background:#FFD166;color:#1B1540;border-color:#FFD166}.gsheetp .gcancel{border-color:rgba(255,179,209,.5);color:#FFB3D1}
.gnextstep{display:grid;gap:6px}.gsmall{justify-self:start;border:1px solid rgba(255,255,255,.25);background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;min-height:32px}
.gthisw .gwkl{display:flex;flex-wrap:wrap;gap:6px}.gthisw .gwkl span{background:rgba(255,255,255,.08);border-radius:999px;padding:6px 10px;font-size:13px}
.gduaadd{margin-top:10px}
.gmulock{display:flex;justify-content:space-between;align-items:center;width:100%;border:0;background:none;color:inherit;font-size:16px;font-weight:700;padding:2px 0;min-height:40px}
.gmuhead{display:flex;justify-content:space-between;align-items:center;gap:8px}
.gmu .gmuopts>button{border-color:rgba(255,255,255,.3);color:inherit}.gmu .gmuopts>.on{background:#8FE3C0;color:#0b1020;border-color:#8FE3C0}
.gmutw{display:flex;gap:10px;align-items:center;border:0;border-radius:12px;padding:11px 12px;background:rgba(143,227,192,.12);color:inherit;font-size:14px;text-align:left;min-height:44px}
.gmutw .gbx{width:22px;height:22px;flex:0 0 22px;border-radius:7px;border:2px solid #8FE3C0;display:grid;place-items:center;color:#0b1020;font-weight:900}.gmutw.on .gbx{background:#8FE3C0}
.gmu input,.gmu textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--sunk);color:var(--ink)}
.gmuday{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:6px 0;border-bottom:1px solid var(--line)}.gmuday i{font-style:normal;color:#8FE3C0;white-space:nowrap}
.gfood .gfchips>button{border-color:rgba(255,255,255,.3);color:inherit}.gfood .gfchips>.on{background:#FFD166;color:#1B1540;border-color:#FFD166}
.gfood .gaddrow{display:flex;gap:8px}.gfood .gaddrow input{flex:1;min-width:0}.gfood .gaddrow{min-width:0}.gfood .gaddrow input{width:0}.gfood .gaddrow input[type=number]{flex:0 0 112px;width:112px}.gflist{display:grid;gap:6px}
.gsteps{display:grid;gap:6px;margin:10px 0}.gsteps .gquiet{opacity:.6;font-size:12px}.gsteps .gaddrow{display:flex;gap:8px;min-width:0}.gsteps .gaddrow input{width:0;flex:1}.gkcal{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:8px 10px;border-radius:12px;background:rgba(255,209,102,.14)}.gkcal b{font-size:15px}.gkcal span{font-size:12px;opacity:.8}
.gkrow{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;gap:6px;align-items:center;font-size:13px;margin-top:6px}.gkrow input{min-width:0}.gkrow small{opacity:.7}
.gfpast{grid-template-columns:minmax(0,1fr)!important;gap:2px!important}.gfrow{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px;font-size:14px;align-items:baseline}.gfrow b{font-size:13px;opacity:.85}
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
.gseg{display:flex;background:var(--sunk,#1a1730);border-radius:12px;padding:4px;gap:4px;margin:4px 0 10px}.gseg button{flex:1;border:0;background:none;padding:9px 4px;border-radius:9px;font-weight:600;min-height:40px}.gseg button.on{background:#2e2760;color:#fff}
.gdiary input,.gdiary textarea{width:100%}.gdiary textarea{border-radius:12px;padding:10px;font:inherit;background:var(--sunk);color:inherit;border:1px solid var(--line,#333)}
.gmore{margin:8px 0;border-radius:12px;padding:8px 10px;background:rgba(255,255,255,.04)}.gmore summary{cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center}
.gwins{display:grid;gap:6px;margin:6px 0}.gwin{display:flex;gap:8px;align-items:center;justify-content:space-between;background:linear-gradient(135deg,#1f3b2f,#16302a);border:1px solid #2f6b52;color:#eafff3;border-radius:12px;padding:8px 10px;font-weight:600;margin-bottom:6px}.gwin span{min-width:0;overflow-wrap:anywhere}.gwin .gx{border:0;background:none;color:inherit;min-width:36px;min-height:36px}
.gideas{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.gidea{border:1px dashed #6d64b8;background:none;border-radius:999px;padding:6px 10px;font-size:13px;min-height:36px}
.gdays{display:grid;gap:14px;margin-top:10px}.gday{border-left:3px solid #6c5ce7;padding-left:12px}.gdh{display:flex;justify-content:space-between;gap:8px;font-size:14px;opacity:.95}.gday p{margin:4px 0;line-height:1.45;overflow-wrap:anywhere}.gday .gdl1{font-weight:600}
.gchips{display:flex;flex-wrap:wrap;gap:6px}.gchips span{font-size:13px;background:#1f3b2f;border:1px solid #2f6b52;color:#eafff3;border-radius:999px;padding:4px 9px;max-width:100%;overflow-wrap:anywhere}.gchips span.s{background:#3a2a10;border-color:#8a6a20;color:#fff3d6}
.gstat2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 10px}.gstat2>div{background:var(--sunk);border-radius:14px;padding:12px;text-align:center}.gstat2 b{display:block;font-size:30px}.gstat2 span{font-size:13px;opacity:.85}
.gmgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:6px 0 12px}.gmgrid div{aspect-ratio:1;border-radius:9px;background:var(--sunk);display:grid;place-items:center;font-size:16px}.gmgrid div.w{box-shadow:inset 0 0 0 2px #2fbf71}.gmgrid div.f{opacity:.35}
.gsoon{border-radius:12px;background:rgba(255,255,255,.06);padding:8px 12px}.gsoon summary{font-weight:700;min-height:32px;display:flex;align-items:center;cursor:pointer}.gsoon .gsub{margin-top:6px}
.gnzs{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.gnzs span{font-size:13px;border-radius:999px;padding:4px 9px;background:rgba(255,255,255,.10);color:#fff}.gnzs span.d{background:#1f3b2f;color:#bdf5d4;text-decoration:line-through}.gnzs span.n{background:#ffd166;color:#1B1540;font-weight:800}
.gnz .gnzb .gtt small{font-weight:500;opacity:.85}
.gnzm{font-size:14px;font-weight:600;border-radius:10px;padding:6px 10px;background:rgba(255,255,255,.10);color:#fff}.gnzm.ok{background:#1f3b2f;color:#c9f7dc}.gnzm.bad{background:#4a1f2a;color:#ffd6de}
.gflash{animation:gflash 1.2s ease 2}@keyframes gflash{50%{box-shadow:0 0 0 3px #ffd166}}
.gmood{display:flex;gap:8px;flex-wrap:wrap}
.gmood button{font-size:26px;border-radius:14px;padding:4px 10px}
.gmood button[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent)}
.gform{display:grid;gap:8px}
.gform input{width:100%}
/* Today (audit 22 Dec): one phone screen */
.gnow{grid-template-columns:minmax(0,1fr)}.gnow>*{min-width:0}
.gnow .gsky{border-radius:16px;padding:10px 14px;background:linear-gradient(180deg,#2B1B6B,#5A2D8C 60%,#8C3F8F);display:grid;gap:2px;position:relative}
.gnow .gsky small{font-size:13px;opacity:.9}
.gnow .gbig2{font:800 36px/1.05 var(--f-display,inherit);font-variant-numeric:tabular-nums;letter-spacing:-.5px}
.gnow .gnext{font-size:15px;font-weight:700}
.gnow .gpill{justify-self:start;margin-top:4px;background:rgba(255,255,255,.16);border-radius:999px;padding:3px 10px;font-size:13px;font-weight:600}
.gnow .pulse{border:0;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;display:flex;flex-wrap:wrap;gap:4px 14px;padding:8px 12px;font-size:13px;font-weight:600;text-align:left;cursor:pointer}
.gnow .gdo>*{min-width:0}.gnow .gdo .gaddrow{display:flex;gap:8px}.gnow .gdo .gaddrow input{flex:1;min-width:0}
.gnow .gdo{grid-template-columns:minmax(0,1fr);border-radius:16px;padding:10px 12px;background:linear-gradient(150deg,#FFC163,#FF9F43);color:#1B1540;display:grid;gap:6px}
.gnow .gdo .gdl{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
.gnow .gdo .gdob{border:0;background:rgba(255,255,255,.35);border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;text-align:left;font-size:16px;font-weight:800;color:#1B1540;min-height:48px}
.gnow .gdo .gdob .gbx{width:22px;height:22px;flex:0 0 22px;border-radius:7px;border:2.5px solid #1B1540}
.gnow .gdo .gdn{font-size:13px;font-weight:600}
.gnow .gdo .gaddrow input{background:rgba(255,255,255,.55);color:#1B1540;border-color:rgba(27,21,64,.25)}
.gnow .gdo .gaddrow .gadd{background:#1B1540;color:#fff}
.gdo .gaddrow input::placeholder{color:#4A3A2A;opacity:1}
.gnow .ghg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.gnow .ghg button{border:0;border-radius:14px;padding:8px 10px;min-height:52px;background:rgba(255,255,255,.08);color:#fff;display:grid;gap:4px;text-align:left;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.gnow .ghg button.on{background:color-mix(in srgb,var(--c) 32%,transparent);box-shadow:inset 0 0 0 2px var(--c)}
.gnow .ghg .ghn{display:flex;gap:6px;align-items:center;font-size:15px}
.gnow .ghg small{font-size:12px;opacity:.85}
.gnow .ghg .gwk{display:flex;gap:8px;align-items:center;justify-content:space-between}
.gnow .gpips{display:flex;gap:4px}.gnow .gpips i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.18)}.gnow .gpips i.on{background:var(--c)}
.gnow .glink{border:0;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;padding:10px 12px;text-align:left;font-weight:700;min-height:44px}
.gnow.gin{padding:10px;border-radius:14px}
.gnow .gtodo{grid-template-columns:minmax(0,1fr)}.gnow .gtodo>*{min-width:0}.gnow .gaddrow{display:flex;gap:8px}.gnow .gaddrow input{flex:1;min-width:0}
.ggro{margin:12px 0}
/* Goals view */
.gfocus{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.gfc h2{margin-bottom:2px}
.grows{display:grid;gap:6px}
.grow{display:grid;grid-template-columns:28px minmax(0,1fr) 20px;grid-template-rows:auto auto;column-gap:8px;align-items:center;text-align:left;border-radius:12px;padding:10px 12px;min-height:48px}
.grow>span:first-child{grid-row:1/3;font-size:20px}.grow>b{font-size:15px}.grow>small{grid-column:2;opacity:.8;font-size:12px}.grow>span:last-child{grid-row:1/3;grid-column:3}
.g4w{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.g4w i{aspect-ratio:1;border-radius:8px;background:var(--sunk);display:grid;place-items:center;font-style:normal;font-size:11px;opacity:.95}
.gdua{background:linear-gradient(150deg,#FFC163,#FF9F43)!important;color:#1B1540!important}
.gdua small,.gdua b{color:#1B1540!important}
.gdua button{background:#1B1540!important;color:#fff!important;border:0}
.gphone{display:none}
@media (max-width:760px){.gphone{display:block}.gx .gpix{display:none}.gx .gpix~*{} .gx .gcard:has(.gpix){display:none}}
`;
  document.head.append(s);
})();

/* ---------- small helpers ---------- */
const gh = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  if ((tag === "input" || tag === "textarea") && !(props && props.dir)) e.setAttribute("dir", "auto");
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "text") e.textContent = v; else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(c => c != null && e.append(c));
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
/* Sheet numbers arrive formatted: "1,200", "5000.0", "1.200,5". Commas or dots before exactly 3 digits are thousands. */
function gNumber(v) {
  let t = String(v ?? "").trim().replace(/\s/g, ""); if (!t) return NaN;
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(t)) return +t.replace(/[.,]/g, "");
  if (t.includes(",") && t.includes(".")) t = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else t = t.replace(",", ".");
  return parseFloat(t);
}
function gParse(r) {
  const [g, h, l, d, j, td, nz, cu, hz, gr, fd, mu, st, sp, dl, md] = r.map(x => x?.payload?.values || []);
  /* DONE LOG (25 Dec, his way to rebuild goals from real days): DATE | TIME | WHAT HE DID | NOTE | TYPE, one item a row. */
  GOALS.doneLog = (dl || []).map(v => ({ day: gParseDay(v[0]), time: String(v[1] || "").trim(), what: String(v[2] || "").trim(), type: String(v[4] || "").trim() || "Other", must: String(v[5] || "").trim().toLowerCase() })).filter(x => x.day && x.what);
  /* MUST DO (his non-negotiables, 25 Dec): ID | EMOJI | HABIT | DAYS A WEEK (blank = not set) | NOTE | ORDER. A day counts only from a DONE LOG row whose column F names the ID. */
  GOALS.must = (md || []).map(v => ({ id: String(v[0] || "").trim().toLowerCase(), e: v[1] || "•", name: String(v[2] || "").trim(), per: String(v[3] ?? "").trim() === "" ? null : +v[3] || 0, ord: +v[5] || 99 })).filter(x => x.id && x.name).sort((a, b) => a.ord - b.ord);
  /* Muhasaba (Gunaah diary): DATE | HOW | TAWBA 0/1 | TOMORROW | DETAILS. The last row for a day wins. Shown only in its own closed card. */
  const mm = new Map(); mu.forEach(v => { const day = gParseDay(v[0]); if (day) mm.set(day, { day, how: String(v[1] || "").trim(), tawba: String(v[2] ?? "").trim() === "1", next: String(v[3] || "").trim(), det: String(v[4] || "") }); });
  GOALS.mu = [...mm.values()].sort((a, b) => a.day < b.day ? -1 : 1);
  /* Food diary: DATE | MEAL | WHAT | HOW MUCH | NOTE. What he ate, never money and never "waste". */
  GOALS.food = fd.map((v, i) => ({ row: i + 2, day: gParseDay(v[0]), meal: String(v[1] || "").trim(), what: String(v[2] || "").trim(), qty: String(v[3] || "").trim(), kcal: Math.round(gNumber(v[5])) || 0 })).filter(x => x.day && x.what);
  /* SETTINGS tab (25 Dec): kcal_target is his own number; empty means no target is shown. */
  const kt = (st || []).find(v => String(v[0] || "").trim() === "kcal_target"); GOALS.kcalTarget = kt ? Math.round(gNumber(kt[1])) || 0 : 0;
  const stt = (st || []).find(v => String(v[0] || "").trim() === "steps_target"); GOALS.stepsTarget = stt ? Math.round(gNumber(stt[1])) || 0 : 0;
  /* STEPS: DATE | STEPS | NOTE, typed by him. Only grows; the last row for a day wins. */
  GOALS.steps = new Map(); (sp || []).forEach(v => { const day = gParseDay(v[0]), n = Math.round(gNumber(v[1])); if (day && n >= 0) GOALS.steps.set(day, n); });
  /* Grocery list: ITEM | ADDED | BOUGHT 0/1 | BOUGHT ON | NOTE. A tick here never records an expense; receipts do that. */
  GOALS.grocery = gr.map((v, i) => ({ row: i + 2, item: String(v[0] || "").trim(), added: gParseDay(v[1]), done: String(v[2] ?? "").trim() === "1", on: gParseDay(v[3]) })).filter(x => x.item);
  /* Pending Namaaz: a fixed order (pray top to bottom, one by one). Column D: 1 = prayed. */
  /* Hifz: Juz 29 back to 25, each from its last surah backwards. Column F: 1 = memorised. */
  GOALS.hifz = hz.map((v, i) => ({ row: i + 2, n: +v[0] || i + 1, juz: +v[1] || 0, no: +v[2] || 0, name: String(v[3] || "").trim(), part: String(v[4] || "").trim(), done: String(v[5] ?? "").trim() === "1", on: gParseDay(v[6]) || "", due: gParseDay(v[7]) || "" })).filter(x => x.name);
  GOALS.catchup = cu.map((v, i) => ({ row: i + 2, id: v[0], emoji: v[1] || "⏳", what: String(v[2] || "").trim(), total: String(v[3] ?? "").trim() === "" ? null : +v[3], done: +v[4] || 0, per: +v[6] || 0 })).filter(x => x.id);
  GOALS.namaaz = nz.map((v, i) => ({ row: i + 2, n: +v[0] || i + 1, name: String(v[1] || "").trim(), qasr: /qasr/i.test(String(v[2] || "")), done: String(v[3] ?? "").trim() === "1", on: gParseDay(v[4]) || "" })).filter(x => x.name);
  GOALS.todo = td.map((v, i) => ({ row: i + 2, day: gParseDay(v[0]), task: String(v[1] || "").trim(), done: String(v[2] ?? "").trim() === "1" || /^true$/i.test(String(v[2] ?? "")), note: String(v[3] || "") }))
    .filter(x => x.task && !/^cancelled/i.test(x.note)); /* a cancelled to-do keeps its row, marked in NOTE, and is not shown */
  GOALS.goals = g.map((v, i) => ({ row: i + 2, id: v[0], emoji: v[1] || "🎯", title: v[2] || "", area: v[3] || "other", list: (v[4] || "Someday").trim(), target: v[5] || "", deadline: v[6] || "", now: v[7] || "", next: v[8] || "", ms: String(v[9] || "").split(";").map(s => s.trim()).filter(Boolean), msDone: +v[10] || 0, why: v[11] || "", habit: v[12] || "" })).filter(x => x.title);
  GOALS.habits = h.map(v => ({ id: v[0], emoji: v[1] || "✅", name: v[2] || v[0], covers: v[3] || "", color: /^#[0-9a-f]{6}$/i.test(v[5] || "") ? v[5] : "#7C5CFF" })).filter(x => x.id);
  /* The log only ever grows: the last row for a day and habit wins (1 = done, 0 = undone). */
  const m = new Map();
  l.forEach(v => { const day = gParseDay(v[0]); if (day && v[1]) m.set(day + "|" + v[1], String(v[2]).trim() !== "0"); });
  GOALS.log = m;
  GOALS.duas = d.map((v, i) => ({ row: i + 2, emoji: v[0] || "🤲", title: v[1] || "", words: v[2] || "", status: (v[3] || "Dua").trim() })).filter(x => x.title);
  /* JOURNAL only grows: the last row for a day is that night's page. G = wins (";"), H = free thoughts. */
  const jm = new Map();
  j.forEach(v => { const day = gParseDay(v[0]); if (day) jm.set(day, { day, mood: +v[1] || 0, good: [v[2], v[3], v[4]].map(x => String(x || "").trim()).filter(Boolean), note: String(v[5] || "").trim(), wins: String(v[6] || "").split(";").map(x => x.trim()).filter(Boolean), thoughts: String(v[7] || "").trim() }); });
  GOALS.journal = [...jm.values()].sort((a, b) => a.day < b.day ? -1 : 1);
}
async function gLoad() {
  const ranges = ["GOALS!A2:M", "HABITS!A2:F", "'HABIT LOG'!A2:C", "DUAS!A2:D", "JOURNAL!A2:H", "TODO!A2:D", "NAMAAZ!A2:E", "CATCHUP!A2:G", "HIFZ!A2:H", "GROCERY!A2:E", "FOOD!A2:F", "MUHASABA!A2:E", "SETTINGS!A2:C", "STEPS!A2:C", "'DONE LOG'!A2:F", "'MUST DO'!A2:F"];
  /* GOALS decides whether this account may see the page; a missing side tab only leaves that part empty. */
  const r = await Promise.all(ranges.map((range, i) => gCall("get_values", { range }).catch(e => { if (i === 0) throw e; return null; })));
  gParse(r);
  gHealthSteps(); /* not awaited: Google Health never holds up the page */
}
/* Steps from Google Health (website only, after his tap on "Count steps automatically"). A typed number for a day wins. */
function gHealthSteps() {
  const H = window.ledgerSteps; if (!H || !H.on()) return;
  H.days(7).then(m => { GOALS.autoSteps = m; GOALS.stepsErr = ""; gRenderSteps(); })
    .catch(e => { GOALS.stepsErr = gStepsWhy(e); gRenderSteps(); });
}
const gStepsWhy = e => /disabled|not been used|SERVICE_DISABLED/i.test(e?.message || "") ? "api"
  : /profile|not found|NOT_FOUND|ACCOUNT_NOT_LINKED|not linked/i.test(e?.message || "") ? "profile"
  : e?.code === "denied" ? "denied" : e?.message === "busy" ? "" : "other";
function gRenderSteps() { gRenderRings(); const old = document.getElementById("gSteps"); if (!old) return; const a = document.activeElement; if (old.contains(a) && a?.tagName === "INPUT" && a.value) return; old.replaceWith(gStepsBox(gIso(gToday()))); }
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
  document.addEventListener("input", e => { if (e.target?.dataset?.k) e.target.dataset.dirty = "1"; }, true);
  setInterval(gReload, 5 * 60000);
  setInterval(() => { if (!document.hidden) gSkyTick(); }, 60000);
  /* The top bar's Refresh reloads goals and the calendar too (the money part keeps its own onclick). */
  document.getElementById("btnRefresh")?.addEventListener("click", () => {
    gReload();
    if (typeof calLoad === "function" && typeof calConnected === "function" && calConnected()) calLoad(CAL.day, true);
  });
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
  document.body.dataset.goals = "1";
  const q = document.querySelector('main > .minbar[data-for="quick"]') || document.getElementById("quick");
  if (q && !document.getElementById("gGrocery")) q.before(gh("div", { class: "gnow ggro", id: "gGrocery", "data-v": "add" }));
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
  if (typeof calMount === "function") calMount();
  /* The app opens on Today (his ask, 24 Dec), unless he already tapped a button while it was loading. */
  if (typeof showView === "function") showView(window.viewPicked ? document.body.dataset.view : "today");
  gRender();
  gJump(); addEventListener("hashchange", gJump);
}
/* Links from the My Day widget: #namaaz, #sabak, #hifz open Today on that box, ready for one tap; #diary opens tonight's page. */
function gJump() {
  const to = { "#namaaz": ["today", "gNz"], "#sabak": ["today", "gSb"], "#hifz": ["today", "gHz"], "#diary": ["goals", "gDiary"] }[location.hash];
  if (!to) return;
  if (to[1] === "gDiary") GOALS.diaryTab = "tonight";
  const dk = { gNz: "nz", gHz: "hz", gSb: "sb" }[to[1]]; if (dk) GOALS.deck = dk;
  if (typeof showView === "function") showView(to[0]);
  gRender();
  const go = (n = 0) => { const el = document.getElementById(to[1]); if (!el) return n < 20 && setTimeout(() => go(n + 1), 300);
    el.scrollIntoView({ block: "center" }); el.classList.add("gflash"); setTimeout(() => el.classList.remove("gflash"), 2400); };
  go();
}

/* ---------- rendering ---------- */
function gOpen(id) {
  if (typeof showView === "function") showView("goals"); else showTab("myday");
  if (id) GOALS.sel = id;
  gRender();
  requestAnimationFrame(() => { const t = id && document.getElementById("g-" + id); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - (document.querySelector("header.top")?.offsetHeight || 0) - 8, behavior: "smooth" }); });
}
/* Short habit names for the Today grid (audit 22 Dec). */
const gShort = { fajr: "Fajr", namaaz: "Namaaz", quran: "Qur'an", study: "German+Ar", health: "Body", akhlaaq: "Akhlaaq" };
const gWeek = id => { let n = 0; for (let k = 0; k < 7; k++) if (gDone(gIso(gDayAdd(gToday(), -k)), id)) n++; return n; };
const FOCUS = ["g02", "g03"]; /* his two focus goals (22 Dec); Hifz gets no bar or percentage */
/* Today: a 5-second glance. Sky (next Mumineen time), one line of money, Do now, habits, catch-up, Hifz. */
/* Style A (his pick, 25 Dec): where the sun is between Sihori and Maghrib, 0..1, and the sky colour for that hour. */
function gSkyPos(nowD, tt) {
  if (!tt) return { f: null, tone: "night" };
  const a = +tt.sehri, b = +tt.maghrib, t = +nowD, f = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a);
  const tone = t < a || t > b + 36e5 ? "night" : t < +tt.rise + 36e5 ? "dawn" : t > b - 36e5 ? "dusk" : "day";
  return { f, tone, up: t > a && t < b };
}
const gArcPt = f => { const x = 10 + 334 * f, u = (x - 177) / 167; return [x, 64 - 47 * (1 - u * u)]; };
function gSkyArc(tt) {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), mk = (n, at) => { const e = document.createElementNS(ns, n); for (const k in at) e.setAttribute(k, at[k]); return e; };
  svg.setAttribute("viewBox", "0 0 354 78"); svg.setAttribute("class", "garc"); svg.setAttribute("aria-hidden", "true");
  svg.append(mk("path", { d: "M10 64 Q177 -30 344 64", stroke: "rgba(255,255,255,.4)", "stroke-width": 2, fill: "none", "stroke-dasharray": "4 5" }),
    mk("circle", { cx: 10, cy: 64, r: 4, fill: "#BFD7FF" }), mk("circle", { cx: 344, cy: 64, r: 4, fill: "#FFB38A" }),
    mk("circle", { id: "gSkyDot", r: 9, fill: "#FFD166", stroke: "rgba(255,255,255,.7)", "stroke-width": 2 }));
  gSkyMove(svg, tt);
  return svg;
}
function gSkyMove(root, tt) {
  const dot = root.querySelector ? root.querySelector("#gSkyDot") : null; if (!dot) return;
  const { f, up } = gSkyPos(new Date(), tt), [x, y] = gArcPt(f ?? 0);
  dot.setAttribute("cx", x.toFixed(1)); dot.setAttribute("cy", y.toFixed(1)); dot.setAttribute("fill", up ? "#FFD166" : "#E8E4FF");
}
/* His ask 25 Dec: the dates that matter now, not the next month. Dates live in the private settings (FASTS, EXIT_DAY, VISA_END). */
function gCountdowns(t0) {
  const W = typeof window !== "undefined" ? window : {}, get = (n, f) => { try { return f(); } catch { return W[n]; } };
  const fasts = get("FASTS", () => FASTS) || [], ram = fasts.find(f => /ramadan/i.test(f.name));
  const list = [ram && ["🌙", "Ramadan", ram.start], ["✈️", "Exit", get("EXIT_DAY", () => EXIT_DAY)], ["🛂", "Visa ends", get("VISA_END", () => VISA_END)]]
    .filter(x => x && x[2] instanceof Date && !isNaN(x[2]));
  if (!list.length) return null;
  const days = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t0) / 864e5);
  return gh("div", { class: "gcds" }, ...list.map(([e, n, d]) => { const k = days(d);
    return gh("span", { class: "gpill", title: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), text: e + " " + n + " " + (k > 0 ? k + "d" : k === 0 ? "today" : "passed") }); }));
}
function gSkyNow() {
  const nowD = new Date(), t0 = gToday(), tt = gTimes(t0);
  let next = tt ? [["Sihori", tt.sehri], ["Sunrise", tt.rise], ["Maghrib", tt.maghrib]].find(e => e[1] > nowD) : null;
  if (!next) { const tm = gTimes(gDayAdd(t0, 1)); if (tm) next = ["Sihori tomorrow", tm.sehri]; }
  const mins = next ? Math.max(1, Math.ceil((next[1] - nowD) / 6e4)) : 0;
  return { next, big: next ? "in " + (mins >= 60 ? Math.floor(mins / 60) + "h " : "") + (mins % 60) + "m" : "Times not set" };
}
/* Every minute: only the countdown text changes, so nothing he is typing is touched. A new day redraws once. */
function gSkyTick() {
  const b = document.getElementById("gSkyBig");
  if (!b) return;
  if (GOALS.skyDay && GOALS.skyDay !== gIso(gToday())) { if (!gTyping()) gRender(); return; }
  const { next, big } = gSkyNow();
  b.textContent = big;
  const n = document.getElementById("gSkyNext"); if (n) n.textContent = next ? next[0] + " · " + gHM(next[1]) : "";
  const sky = document.getElementById("gSky"), tt = gTimes(gToday());
  if (sky) { gSkyMove(sky, tt); sky.dataset.tone = gSkyPos(new Date(), tt).tone; }
}
const gRenderNow = gKept(function gRenderNow0() {
  const box = document.getElementById("gNow");
  if (!box) return;
  box.textContent = "";
  if (GOALS.err) { box.append(gh("div", { class: "gnl", text: "Today" }), gh("div", { text: "Couldn't read your goals sheet: " + GOALS.err })); return; }
  const nowD = new Date(), t0 = gToday(), fast = gFastToday(t0), today = gIso(t0);
  /* 1. sky */
  const { next, big } = gSkyNow();
  const date = nowD.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + (fast ? " · " + fast.f.name.split(" ")[0] + " " + fast.day : "");
  const tt = gTimes(t0);
  box.append(gh("div", { class: "gsky", id: "gSky", "data-tone": gSkyPos(nowD, tt).tone }, gh("small", { text: date }), gh("div", { class: "gbig2", id: "gSkyBig", text: big }),
    gh("div", { class: "gnext", id: "gSkyNext", text: next ? next[0] + " · " + gHM(next[1]) : "" }),
    tt ? gSkyArc(tt) : null,
    tt ? gh("div", { class: "garcl" }, gh("span", { text: "Sihori " + gHM(tt.sehri) }), gh("span", { text: "Maghrib " + gHM(tt.maghrib) })) : null,
    gCountdowns(t0)));
  GOALS.skyDay = today;
  /* 2. three rings: food money left, steps, calories. Never red. Tap opens a sheet. */
  box.append(gRings(today));
  /* 2b. today's Miqaats, Google events and bills, one slim line; tap opens the Calendar on today */
  const strip = gTodayStrip(t0); if (strip) box.append(strip);
  /* 3. one deck: Do now / catch-up Namaaz (its number stays on the switch) / Hifz / sabaks */
  box.append(gDeck(today));
  const gl = GOALS.grocery.filter(x => !x.done).length;
  if (gl) box.append(gh("button", { class: "glink", onclick: () => typeof showView === "function" && showView("add") }, "🛒 Grocery list · " + gl + " to buy ›"));
  /* Coming days stay quiet at the bottom: today first (his ask, 22 Dec). */
  const soon = GOALS.todo.filter(t => !t.done && t.day > today && t.day <= gIso(gDayAdd(t0, 6))).sort((x, y) => x.day.localeCompare(y.day));
  if (soon.length) box.append(gh("details", { class: "gsoon" }, gh("summary", { text: "📅 Coming days · " + soon.length }),
    ...soon.map(t => gh("div", { class: "gsoonr" }, gh("span", { class: "gsub", dir: "auto", text: new Date(t.day + "T12:00").toLocaleDateString("en-GB", { weekday: "short" }) + " · " + t.task }), gEditBtn(t)))));
  const done = GOALS.habits.filter(h => gDone(today, h.id)).length;
  const hg = gh("div", { class: "ghg ghg3" });
  GOALS.habits.forEach(h => { const on = gDone(today, h.id), wk = gWeek(h.id);
    hg.append(gh("button", { class: on ? "on" : "", style: "--c:" + h.color, title: h.covers, "aria-pressed": on ? "true" : "false", "aria-label": h.name + (on ? ", done today" : ", not done yet") + ", " + wk + " of 7 this week", onclick: () => gTick(h.id, !on) },
      gh("span", { text: (on ? "✓ " : "") + h.emoji }), gh("b", { text: gShort[h.id] || h.name.split(/ [&,]/)[0] }))); });
  /* Daily habits sit low (24 Dec, his ask): they have no goal or timeline yet, so they come after what he acts on. */
  box.append(gh("div", { class: "gnl", text: "Daily habits · " + done + " of " + GOALS.habits.length + " today (goals still to set)" }), hg,
    gh("details", { class: "gsoon ghcov" }, gh("summary", { text: "What each habit covers" }),
      ...GOALS.habits.map(h => gh("div", { class: "gsub", dir: "auto", text: h.emoji + " " + h.name + (h.covers ? ": " + h.covers : "") }))));
  const wrote = GOALS.journal.some(j => j.day === gIso(gToday()));
  box.append(gh("button", { class: "glink", onclick: () => { GOALS.diaryTab = "tonight"; if (typeof showView === "function") showView("goals"); gRender(); document.getElementById("gDiary")?.scrollIntoView({ behavior: "smooth" }); } }, wrote ? "📔 Diary · tonight's page saved ✓" : "📔 Diary · write tonight's line ›"));
});
/* ---------- Today, Style A (his pick 25 Dec) ---------- */
function gRingSvg(p, color) {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), C = 2 * Math.PI * 38;
  svg.setAttribute("viewBox", "0 0 96 96"); svg.setAttribute("aria-hidden", "true");
  const c = (st, dash) => { const e = document.createElementNS(ns, "circle"); e.setAttribute("cx", 48); e.setAttribute("cy", 48); e.setAttribute("r", 38); e.setAttribute("fill", "none"); e.setAttribute("stroke-width", 10); e.setAttribute("stroke", st);
    if (dash) { e.setAttribute("stroke-linecap", "round"); e.setAttribute("stroke-dasharray", C.toFixed(1)); e.setAttribute("stroke-dashoffset", (C * (1 - Math.max(0, Math.min(1, p)))).toFixed(1)); e.setAttribute("transform", "rotate(-90 48 48)"); } return e; };
  svg.append(c("rgba(255,255,255,.1)"), p > 0 ? c(color, true) : "");
  return svg;
}
function gRing(p, color, big, label, aria, onclick) {
  return gh("button", { class: "gring", "aria-label": aria, onclick }, gh("span", { class: "gringv" }, gRingSvg(p, color), gh("b", { text: big })), gh("small", { text: label }));
}
function gRings(today) {
  const fmt = v => Math.round(v).toLocaleString("en-GB"), row = gh("div", { class: "grings", id: "gRings" });
  /* food money: drawn from the ledger's own food rule */
  let fl = null, ft = 0;
  const loaded = (() => { try { return typeof rows === "undefined" || rows.length > 0; } catch { return true; } })(); /* before EXPENSES arrives, show "€ –", not a full budget */
  try { if (loaded && typeof foodSpent === "function" && typeof foodTarget === "function") { const n = new Date(); ft = foodTarget(); fl = ft - foodSpent(n.getFullYear(), n.getMonth()); } } catch {}
  row.append(fl != null && isFinite(fl)
    ? gRing(ft ? Math.max(0, fl) / ft : 0, "#4ADE80", (fl < 0 ? "+" : "") + "€" + fmt(Math.abs(fl)), fl < 0 ? "food over" : "food left", "Food money: " + (fl < 0 ? "€" + fmt(-fl) + " over" : "€" + fmt(fl) + " left") + " this month. Opens Money.", () => typeof showView === "function" && showView("money"))
    : gRing(0, "#4ADE80", "€ –", "food left", "Food money. Opens Money.", () => typeof showView === "function" && showView("money")));
  const auto = GOALS.autoSteps || {}, st = GOALS.steps.get(today) ?? auto[today], stT = GOALS.stepsTarget || 10000;
  row.append(gRing(st ? st / stT : 0, "#38BDF8", st != null ? fmt(st) : "–", "steps", "Steps today: " + (st != null ? fmt(st) + " of " + fmt(stT) : "none yet") + ". Opens steps.", () => gSheet("👣 Steps today", () => gStepsBox(today))));
  const kd = gKcalDay(today), kT = GOALS.kcalTarget || 2000;
  row.append(gRing(kd.est ? kd.sum / kT : 0, "#F59E0B", kd.est ? "≈" + fmt(kd.sum) : kd.n ? kd.n + " ate" : "–", "kcal", "Calories today: " + (kd.est ? "about " + fmt(kd.sum) + " of " + fmt(kT) : "none logged") + ". Opens the food diary.", () => gSheet("🍽️ Food today", () => { const c = gFoodCard("sheet-"); c.id = "gFoodSheet"; c.querySelector("h2")?.remove(); return c; })));
  return row;
}
/* Redraw only the rings: the ledger calls this after EXPENSES loads and after every save; steps from Google Health too. */
function gRenderRings() { const r = document.getElementById("gRings"); if (r && GOALS.habits) r.replaceWith(gRings(gIso(gToday()))); }
if (typeof window !== "undefined") window.gRenderRings = gRenderRings;
function gDeck(today) {
  const nz = gNamaazBox(today), hz = gHifzBox(today, true), sb = gSabakBox();
  const nzNext = (GOALS.namaaz || []).find(x => !x.done);
  const tabs = [["do", "Do now", () => gDoNow(today)], nz && ["nz", "Namaaz" + (nzNext ? " #" + nzNext.n : ""), () => nz], hz && ["hz", "Hifz", () => hz], sb && ["sb", "Sabaks", () => sb]].filter(Boolean);
  let cur = tabs.find(t => t[0] === GOALS.deck) ? GOALS.deck : "do";
  const body = gh("div", { class: "gdeckb" }), bar = gh("div", { class: "gchips gdeckt", role: "tablist" });
  const draw = () => {
    bar.replaceChildren(...tabs.map(t => gh("button", { class: t[0] === cur ? "on" : "", role: "tab", "aria-selected": String(t[0] === cur), text: t[1], onclick: () => { cur = GOALS.deck = t[0]; draw(); } })));
    const t = tabs.find(x => x[0] === cur), el = t[2](); if (t[0] !== "do") el.id = { nz: "gNz", hz: "gHz", sb: "gSb" }[t[0]];
    body.replaceChildren(el);
  };
  draw();
  return gh("div", { class: "gdeck" }, bar, body);
}
/* One bottom sheet at a time; it redraws with Today after a save, unless he is typing in it. */
function gSheet(title, build) {
  document.querySelector(".gsheet.gring-sheet")?.remove();
  const body = gh("div", { class: "gsheetbody" }, build());
  const close = () => { GOALS.sheet = null; wrap.remove(); gRender(); };
  const wrap = gh("div", { class: "gsheet gring-sheet", role: "dialog", "aria-modal": "true", "aria-label": title, onclick: e => { if (e.target === wrap) close(); } },
    gh("div", { class: "gsheetp" }, gh("div", { class: "gsheeth" }, gh("b", { text: title }), gh("button", { class: "gx", "aria-label": "Close", text: "✕", onclick: close })), body));
  GOALS.sheet = { body, build };
  document.body.append(wrap);
}
function gSheetRedraw() {
  const sh = GOALS.sheet; if (!sh || !sh.body.isConnected) return;
  const a = document.activeElement; if (sh.body.contains(a) && /^(INPUT|TEXTAREA)$/.test(a?.tagName || "") && a.value) return;
  sh.body.replaceChildren(sh.build());
}
/* Steps (25 Dec): one box, typed from his phone's step count; no health permission. */
function gStepsBox(today) {
  const auto = GOALS.autoSteps || {}, typed = GOALS.steps.get(today), fromH = typed == null && auto[today] != null;
  const n = typed ?? auto[today], tgt = GOALS.stepsTarget, fmt = v => v.toLocaleString("en-GB");
  const inp = gh("input", { type: "number", inputmode: "numeric", min: 0, max: 100000, "data-k": "steps", placeholder: n != null ? (fromH ? "Correct the count" : "Change steps") : "Steps so far", "aria-label": "Steps today" });
  const save = gh("button", { class: "gadd", text: "Save" });
  save.onclick = () => {
    const v = Math.round(+inp.value); if (!(v >= 0) || inp.value === "") return;
    const old = GOALS.steps.get(today); GOALS.steps.set(today, v); gClean(inp); inp.value = ""; gRender();
    gEnqueue(() => gCall("append_values", { range: "STEPS!A1", values: [[today, v, ""]] }))
      .catch(() => { if (old == null) GOALS.steps.delete(today); else GOALS.steps.set(today, old); gRender(); gBanner("err", "Couldn't save your steps. Try again."); });
  };
  inp.onkeydown = e => { if (e.key === "Enter") save.click(); };
  const yd = gIso(gDayAdd(gToday(), -1)), y = GOALS.steps.get(yd) ?? auto[yd];
  const H = window.ledgerSteps, on = !!H?.on(), err = GOALS.stepsErr || "";
  const why = { api: "Google Health isn't switched on for this website yet.", profile: "Google Health has no steps for you yet: open the Google Health app once and choose \"Just the app\".", denied: "Google Health wasn't allowed, so steps stay typed.", other: "Couldn't read Google Health just now. Your typed steps still work." }[err];
  const link = H && !on ? gh("button", { class: "glink", onclick: e => { e.target.disabled = true; H.connect().then(() => { GOALS.stepsErr = ""; gHealthSteps(); gRenderSteps(); }).catch(x => { GOALS.stepsErr = gStepsWhy(x); gRenderSteps(); }); } }, "Count steps automatically from Google Health ›") : null;
  return gh("div", { class: "gsteps", id: "gSteps" },
    gh("div", { class: "gkcal" }, gh("b", { text: "👣 " + (n != null ? fmt(n) + (tgt ? " of " + fmt(tgt) : "") + " steps today" : "Steps today" + (tgt ? " · goal " + fmt(tgt) : "")) }),
      fromH ? gh("span", { text: "from Google Health" }) : null,
      y != null ? gh("span", { text: "Yesterday " + fmt(y) }) : null),
    why ? gh("div", { class: "gsub" }, why, err === "api" ? gh("a", { href: H.apiPage, target: "_blank", rel: "noopener", text: " Open the switch ›" }) : null) : null,
    gh("div", { class: "gaddrow" }, inp, save), link,
    on ? gh("button", { class: "glink gquiet", onclick: () => { H.forget(); GOALS.autoSteps = null; GOALS.stepsErr = ""; gRenderSteps(); } }, "Stop reading Google Health") : null);
}
function gTodayStrip(t0) {
  if (typeof calItems !== "function") return null;
  let ev = [], bills = [];
  try { const c = calItems(t0); ev = [...c.timed, ...c.any].filter(x => x.kind === "deen" || x.kind === "gcal"); } catch {}
  try { bills = typeof calBills === "function" ? calBills(t0) : []; } catch {}
  const all = [...ev.map(x => (x.icon || "📌") + " " + (x.from ? gHM(x.from) + " " : "") + x.title), ...bills.map(x => (x.icon || "💳") + " " + x.title + " due")];
  if (!all.length) return null;
  return gh("button", { class: "gstrip", "aria-label": "Today in your calendar: " + all.join(", ") + ". Open the Calendar.", onclick: () => { if (typeof CAL !== "undefined") CAL.day = gToday(); if (typeof showView === "function") showView("calendar"); } },
    gh("span", { dir: "auto", text: all.slice(0, 3).join(" · ") + (all.length > 3 ? " · +" + (all.length - 3) : "") }), gh("span", { text: "›" }));
}
/* Do now: the first open to-do as a warm gold card, one "next up" line, and a quick add. */
function gDoNow(today) {
  const top = t => /^TOP\b/i.test(t.note || "") ? 0 : 1; /* NOTE starting "TOP" = his urgent ones, first (25 Dec) */
  const open = GOALS.todo.filter(t => !t.done && (!t.day || t.day <= today)).sort((a, b) => top(a) - top(b) || (a.day || "").localeCompare(b.day || ""));
  const doneN = GOALS.todo.filter(t => t.done && t.day === today).length, first = open[0], second = open[1];
  const card = gh("div", { class: "gdo" }, gh("div", { class: "gdl", text: "Do now" + (doneN ? " · " + doneN + " done today" : "") }));
  if (first) card.append(gh("div", { class: "gdor" }, gh("button", { class: "gdob", "aria-label": "Done: " + first.task, onclick: () => gTodoTick(first) }, gh("span", { class: "gbx" }), gh("span", { dir: "auto", text: first.task + (first.day && first.day < today ? " · from " + first.day.slice(8) + "/" + first.day.slice(5, 7) : "") })), gEditBtn(first)));
  else card.append(gh("div", { class: "gdob", text: "Nothing left for today. Alhamdulillah." }));
  if (second) card.append(gh("div", { class: "gdn", dir: "auto", text: "Next up: " + second.task }));
  const all = GOALS.todo.filter(t => (!t.done && (!t.day || t.day <= today)) || t.day === today);
  if (all.length > 1) { const d = gh("details", { class: "gall" }, gh("summary", { text: "All today's to-dos · " + all.length }), gTodoList(today, true)); if (GOALS.allOpen) d.open = true; d.ontoggle = () => { GOALS.allOpen = d.open; }; card.append(d); }
  card.append(gTodoAdd(today));
  return card;
}
/* To-dos: today's, plus older ones not done yet (they carry over), plus what was ticked today. */
function gTodoList(today, noAdd) {
  const list = GOALS.todo.filter(t => (!t.done && (!t.day || t.day <= today)) || (t.day === today)).sort((a, b) => a.done - b.done || (a.day || "").localeCompare(b.day || ""));
  const box = gh("div", { class: "gtodo" });
  list.forEach(t => box.append(gh("div", { class: "gtrow" }, gh("button", { class: t.done ? "on" : "", "aria-pressed": t.done ? "true" : "false", onclick: () => gTodoTick(t) },
    gh("span", { class: "gbx", text: t.done ? "✓" : "" }), gh("span", { class: "gtt", dir: "auto", text: t.task + (t.day && t.day < today && !t.done ? " · from " + t.day.slice(8) + "/" + t.day.slice(5, 7) : "") })), t.done ? null : gEditBtn(t))));
  if (!list.length) box.append(gh("div", { class: "gsub", style: "color:#fff;opacity:.8", text: "Nothing planned yet." }));
  if (!noAdd) box.append(gTodoAdd(today));
  return box;
}
function gTodoAdd(today, key) {
  /* Today / Tomorrow / Pick date, so a later to-do can be added right here. On a later Calendar day the chips are that day and the day after (#3). */
  const real = gIso(gToday()), realTmr = gIso(gDayAdd(gToday(), 1)), isNow = today === real;
  const tmr = gIso(gDayAdd(new Date(today + "T12:00"), 1));
  let day = GOALS.addDay && GOALS.addDay >= today ? GOALS.addDay : today;
  const nice = d => d === real ? "today" : d === realTmr ? "tomorrow" : new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const inp = gh("input", { type: "text", "data-k": key ? "todo-add-" + key : "todo-add", class: "gaddtxt", placeholder: "Add a to-do for " + nice(day), "aria-label": "Add a to-do", maxlength: 200 });
  const add = gh("button", { class: "gadd", text: "Add" });
  const pick = gh("input", { type: "date", class: "gpick", "aria-label": "Pick a date", min: today, value: day !== today && day !== tmr ? day : "" });
  const chips = gh("div", { class: "gchips" });
  const set = d => { day = d; GOALS.addDay = d === today ? "" : d; inp.placeholder = "Add a to-do for " + nice(d); draw(); };
  const draw = () => chips.replaceChildren(
    gh("button", { class: day === today ? "on" : "", "aria-pressed": String(day === today), text: isNow ? "Today" : new Date(today + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }), onclick: () => set(today) }),
    gh("button", { class: day === tmr ? "on" : "", "aria-pressed": String(day === tmr), text: isNow ? "Tomorrow" : "Day after", onclick: () => set(tmr) }),
    gh("label", { class: "gpickl" + (day !== today && day !== tmr ? " on" : "") }, gh("span", { text: day !== today && day !== tmr ? "📅 " + nice(day) : "📅 Pick date" }), pick));
  pick.onchange = () => { if (pick.value && pick.value >= today) set(pick.value); };
  draw();
  const go = async () => {
    const task = inp.value.trim(); if (!task) return;
    /* Shown at once; its sheet row comes from the append reply, so a tick never lands on another row. */
    const t = { row: 0, day, task, done: false, note: "" }; GOALS.todo.push(t); inp.value = ""; gClean(inp); gRender();
    gEnqueue(async () => {
      const res = await gCall("append_values", { range: "TODO!A1", values: [[t.day, task, 0, ""]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) t.row = +m[1];
      else { const r = await gCall("get_values", { range: "TODO!A2:B" }); const v = r?.payload?.values || []; for (let i = v.length - 1; i >= 0; i--) if (String(v[i][1] || "").trim() === task) { t.row = i + 2; break; } }
      if (!t.row) throw new Error("row not found");
      if (t.done) await gCall("update_values", { range: "TODO!C" + t.row, values: [[1]] });
    }).catch(() => { if (!t.row) GOALS.todo.splice(GOALS.todo.indexOf(t), 1); if (typeof banner === "function") gBanner("err", "Couldn't save that to-do. Try again."); }).finally(gRender);
  };
  add.onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
  return gh("div", { class: "gaddwrap" }, chips, gh("div", { class: "gaddrow" }, inp, add));
}
/* B1: change, move or cancel a to-do in a sheet over the page (redraws never touch it). */
const gEditBtn = t => gh("button", { class: "gedit", "aria-label": "Change: " + t.task, text: "⋯", onclick: e => { e.stopPropagation(); gTodoSheet(t); } });
function gTodoSheet(t) {
  document.querySelector(".gsheet")?.remove();
  const today = gIso(gToday()), tmr = gIso(gDayAdd(gToday(), 1));
  const close = () => { wrap.remove(); gRender(); };
  const txt = gh("input", { type: "text", value: t.task, maxlength: 200, "aria-label": "To-do text" });
  const date = gh("input", { type: "date", value: t.day || today, "aria-label": "Date" });
  const msg = gh("div", { class: "gsub", role: "status" });
  const write = (range, values) => gEnqueue(() => gCall("update_values", { range, values }));
  const needRow = () => { if (t.row) return true; msg.textContent = "Still saving this to-do. Try again in a moment."; return false; };
  const save = async (day, task) => {
    if (!needRow()) return;
    task = (task ?? txt.value).trim(); day = day || date.value || t.day;
    if (!task) { msg.textContent = "Write the to-do first."; return; }
    const old = { day: t.day, task: t.task };
    t.day = day; t.task = task; wrap.remove(); gRender();
    try { await write("TODO!A" + t.row + ":B" + t.row, [[day, task]]); }
    catch { t.day = old.day; t.task = old.task; gRender(); if (typeof banner === "function") gBanner("err", "Couldn't change that to-do. Try again."); }
  };
  const cancel = async () => {
    if (!needRow()) return;
    const oldNote = t.note || "", note = "cancelled " + today + (oldNote ? " · " + oldNote : ""), i = GOALS.todo.indexOf(t);
    GOALS.todo.splice(i, 1); wrap.remove(); gRender();
    try {
      await write("TODO!C" + t.row + ":D" + t.row, [[1, note]]);
      if (typeof banner === "function") gBanner("", "To-do cancelled: " + t.task, { label: "Undo", fn: async () => {
        gBanner("", "");
        try { await write("TODO!C" + t.row + ":D" + t.row, [[t.done ? 1 : 0, oldNote]]); GOALS.todo.splice(Math.min(i, GOALS.todo.length), 0, t); gRender(); }
        catch { gBanner("err", "Couldn't undo that. Try again."); }
      } });
    } catch { GOALS.todo.splice(i, 0, t); gRender(); if (typeof banner === "function") gBanner("err", "Couldn't cancel that to-do. Try again."); }
  };
  const wrap = gh("div", { class: "gsheet", role: "dialog", "aria-modal": "true", "aria-label": "Change this to-do", onclick: e => { if (e.target === wrap) close(); } },
    gh("div", { class: "gsheetp" },
      gh("div", { class: "gsheeth" }, gh("b", { text: "Change this to-do" }), gh("button", { class: "gx", "aria-label": "Close", text: "✕", onclick: close })),
      txt, gh("label", { class: "gsub" }, "Date ", date),
      gh("div", { class: "gsheetb" },
        gh("button", { class: "primary", text: "Save", onclick: () => save() }),
        gh("button", { text: "Move to tomorrow", onclick: () => save(tmr, txt.value) })),
      gh("button", { class: "gcancel", text: "Cancel this to-do", onclick: cancel }),
      gh("div", { class: "gsub", text: "Cancelled to-dos stay in your sheet, marked \"cancelled\" in NOTE. Undo comes up right after." }), msg));
  document.body.append(wrap); txt.focus({ preventScroll: true });
}
/* Only the next Namaaz in the list can be ticked; the last one ticked can be undone. */
function gNamaazBox(today) {
  /* His list is prayed strictly top to bottom, so every prayer is shown with its place: "#2 of 67 · Fajr".
     Several in a row can share a name (#1-#6 are all Fajr): the number is what moves on after a tick. */
  const all = GOALS.namaaz; if (!all.length) return null;
  const next = all.find(x => !x.done), last = [...all].reverse().find(x => x.done), left = all.filter(x => !x.done).length;
  const label = x => x.name + (x.qasr ? " (Qasr)" : "");
  const tag = x => "#" + x.n + " " + label(x);
  const box = gh("div", { class: "gtodo gnz" });
  box.append(gh("div", { class: "gsub", style: "color:#fff;font-weight:700", text: "🕌 Catch-up Namaaz · in your order" }));
  /* the line of the list around where he is: the last one done, the next, and the 3 after it */
  const at = next ? all.indexOf(next) : all.length;
  const strip = gh("div", { class: "gnzs", role: "list" });
  all.slice(Math.max(0, at - 1), at + 4).forEach(x => strip.append(gh("span", { role: "listitem", class: x.done ? "d" : x === next ? "n" : "", text: (x.done ? "✓ " : "") + tag(x) })));
  box.append(strip);
  if (next) {
    box.append(gh("button", { class: "gnzb", "aria-label": "Mark prayed: " + tag(next) + ", " + next.n + " of " + all.length, disabled: !!GOALS.nzBusy, onclick: () => gNamaazSet(next, true, today) },
      gh("span", { class: "gbx", text: "" }), gh("span", { class: "gtt" }, gh("b", { text: "Next: " + tag(next) }), gh("small", { text: " · " + next.n + " of " + all.length + " · tap when prayed" }))));
    const per = GOALS.catchup.find(c => c.id === "c01")?.per || 0, doneToday = all.filter(x => x.done && x.on === today).length;
    if (per > 0) { const rest = left - Math.max(0, per - doneToday), d = new Date(today + "T12:00:00"); d.setDate(d.getDate() + Math.max(0, Math.ceil(rest / per)));
      box.append(gh("div", { class: "gsub", style: "color:#fff;font-weight:600", text: (doneToday >= per ? "✓ " : "") + "Today " + doneToday + " of " + per + " · all done by " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " · " + left + " left" })); }
  } else box.append(gh("div", { class: "gsub", style: "color:#fff", text: "All " + all.length + " prayed. Alhamdulillah." }));
  /* what happened to the last tap, so a list of same-named prayers never looks unchanged */
  if (GOALS.nzMsg) box.append(gh("div", { class: "gnzm " + (GOALS.nzMsg.ok === false ? "bad" : GOALS.nzMsg.ok ? "ok" : ""), role: "status", text: GOALS.nzMsg.text }));
  if (last) box.append(gh("button", { class: "gundo", "aria-label": "Undo " + tag(last), disabled: !!GOALS.nzBusy, onclick: () => gNamaazSet(last, false, today) },
    gh("span", { class: "gbx", text: "↶" }), gh("span", { class: "gtt", text: "Undo " + tag(last) })));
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
function gHifzBox(today, compact) {
  const all = GOALS.hifz; if (!all.length) return null;
  const next = all.find(x => !x.done), last = [...all].reverse().find(x => x.done);
  if (compact) { if (!next) return null;
    return gh("div", { class: "gtodo" }, gh("button", { "aria-label": "Memorised: " + next.name, onclick: () => gHifzSet(next, true, today) }, gh("span", { class: "gbx", text: "" }),
      gh("span", { class: "gtt", text: "📖 Hifz · half a page today · Surah " + next.name + " (" + next.no + (next.part ? ", " + next.part : "") + ") · tick when memorised" }))); }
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
    .then(() => { if (!GOALS.pending) return gLoad().catch(() => {}); }).catch(() => { x.done = was.done; x.on = was.on; if (typeof banner === "function") gBanner("err", "Couldn't save that to your goals sheet. Try again."); })
    .finally(gRender);
}
function gNamaazSet(x, on, today) {
  const was = { done: x.done, on: x.on }, name = "#" + x.n + " " + x.name + (x.qasr ? " (Qasr)" : "");
  x.done = on; x.on = on ? today : ""; GOALS.nzBusy = true;
  GOALS.nzMsg = { text: (on ? "Saving " + name + " as prayed…" : "Taking back " + name + "…") }; gRender();
  gEnqueue(() => gCall("update_values", { range: "NAMAAZ!D" + x.row + ":E" + x.row, values: [[on ? 1 : 0, on ? today : ""]] }))
    .then(() => { GOALS.nzMsg = { ok: true, text: on ? "✓ " + name + " saved as prayed." : "↶ " + name + " is open again." }; })
    .catch(() => { x.done = was.done; x.on = was.on; GOALS.nzMsg = { ok: false, text: "Not saved: " + name + ". Check your connection or sign in, then tap again." };
      if (typeof banner === "function") gBanner("err", "Couldn't save that to your goals sheet. Try again."); })
    .finally(() => { GOALS.nzBusy = false; gRender(); });
}
async function gTodoTick(t) {
  t.done = !t.done; gRender();
  if (!t.row) return; /* still being added: its add job writes the tick once the row is known */
  const v = t.done; gWrite("TODO!C" + t.row, v ? 1 : 0, () => { t.done = !v; });
}
const gRender = gKept(function gRender0() {
  gRenderNow();
  gSheetRedraw();
  if (typeof calRender === "function") calRender();
  const p = document.querySelector('section[data-panel="myday"]');
  if (!p) return;
  p.textContent = "";
  if (GOALS.err) { p.append(gh("div", { class: "gcard" }, gh("h2", { text: "🌄 My day is loading…" }), gh("div", { class: "gsub", text: "Couldn't read your goals sheet: " + GOALS.err + ". Trying again every minute." }))); return; }
  /* Goals view (audit 22 Dec): 2 focus goals open, the other active goals as slim rows, to-dos, the week, Duas, Close the day last.
     The 24h dial is gone (Today's sky shows the next time); on phones a 4-week view replaces the year in pixels. */
  p.append(gThisWeek(), gDoneWeek(), gFocus(), gOthers(), gDiary(), gMuhasaba(), gFoodCard(), gScore(), gWeeks4(), gPixels(), gShelf(), gDuas(), gWall());
  gGrocery();
});
function gFocus() {
  const today = gIso(gToday()), wrap = gh("div", { class: "gfocus" });
  FOCUS.map(id => GOALS.goals.find(g => g.id === id)).filter(Boolean).forEach(g => {
    const due = g.deadline ? gParseDay(g.deadline) : "", left = due ? Math.round((new Date(due + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5) : null;
    const card = gh("div", { class: "gcard gfc", id: "g-" + g.id }, gh("h2", { text: g.emoji + " " + g.title }),
      gh("div", { class: "gsub", text: [g.target, left != null && left > 0 ? left + " days left" : ""].filter(Boolean).join(" · ") }),
      gNextStep(g));
    if (g.id === "g03" && GOALS.hifz.length) card.append(gh("div", { class: "gnow gin" }, gHifzBox(today)));
    else if (g.ms.length) { const ms = gh("div", { class: "gms" });
      g.ms.forEach((m, i) => { const on = i < g.msDone; ms.append(gh("button", { class: on ? "on" : "", onclick: () => gSetMs(g, on && i === g.msDone - 1 ? i : i + 1) }, gh("span", { text: on ? "🚩" : "⚪" }), gh("span", { text: m }))); });
      card.append(gh("div", { class: "gsub", text: "Milestones · tap the last one you've reached" }), ms); }
    wrap.append(card);
  });
  return wrap;
}
function gOthers() {
  const rows = gh("div", { class: "grows" });
  GOALS.goals.filter(g => g.list === "Active" && !FOCUS.includes(g.id)).forEach(g => {
    const sel = GOALS.sel === g.id;
    rows.append(gh("button", { class: "grow" + (sel ? " on" : ""), id: "g-" + g.id, "aria-expanded": sel ? "true" : "false", onclick: () => { GOALS.sel = sel ? null : g.id; gRender(); } },
      gh("span", { text: g.emoji }), gh("b", { text: g.title }), gh("small", { text: g.next ? "Next: " + g.next : "" }), gh("span", { text: sel ? "⌄" : "›" })));
    if (sel) rows.append(gDetail(g));
  });
  return gh("div", { class: "gcard" }, gh("h2", { text: "🏔️ Other active goals" }), rows);
}
/* B4: one calm line of how the week went, Monday to today. Food is this MONTH against the monthly target from APP_CONFIG. */
/* What I did this week (his pick 25 Dec): type x day grid, then each day's items in his words. A day with nothing is "not logged", never "missed". */
/* Hifz has three parts (his words 25 Dec): Murajaah, Juz Haali, Jadid; each gets its own row. */
const gTypeC = { "Ibadat": ["🕌", "#A78BFA"], "Hifz · Murajaah": ["🔁", "#38BDF8"], "Hifz · Juz Haali": ["📖", "#22D3EE"], "Hifz · Jadid": ["✨", "#60A5FA"], "Study": ["📚", "#4ADE80"], "Body": ["💪", "#F59E0B"], "Family & Khidmat": ["🤝", "#F472B6"] };
const gTc = t => gTypeC[t] || ["•", "#94A3B8"];
function gDoneWeek() {
  const t0 = gToday(), off = GOALS.wkOff || 0, mon = gDayAdd(t0, -((t0.getDay() + 6) % 7) + 7 * off), days = [...Array(7)].map((_, k) => gIso(gDayAdd(mon, k))), today = gIso(t0);
  const log = (GOALS.doneLog || []).filter(x => x.day >= days[0] && x.day <= days[6]);
  const types = [...Object.keys(gTypeC), ...new Set(log.map(x => x.type).filter(t => !gTypeC[t]))];
  const fmtD = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const card = gh("div", { class: "gcard gdw", id: "gDoneWeek" });
  const redraw = () => card.replaceWith(gDoneWeek());
  card.append(gh("div", { class: "gdwh" }, gh("button", { class: "gx", "aria-label": "Earlier week", text: "‹", onclick: () => { GOALS.wkOff = off - 1; GOALS.wkSel = null; redraw(); } }),
    gh("div", {}, gh("h2", { text: "✅ What I did · " + fmtD(days[0]) + " – " + fmtD(days[6]) }), gh("div", { class: "gsub", text: log.length ? log.length + " thing" + (log.length === 1 ? "" : "s") + " logged" : "Tell Claude what you did; it lands here." })),
    gh("button", { class: "gx", "aria-label": "Later week", text: "›", disabled: off >= 0, onclick: () => { GOALS.wkOff = Math.min(0, off + 1); GOALS.wkSel = null; redraw(); } })));
  const must = GOALS.must || [];
  if (must.length) { const short = m => ({ fajr: "Fajr", adiyat: "Adiyat", khazaain: "Khazaain", hifz: "Hifz", tasbeeh: "Tasbeeh", duakamil: "Dua Kamil", tajweed: "Tajweed", walk: "Walk" }[m.id] || m.name.split(" ")[0]);
    const mg = gh("div", { class: "gdwg gmust" }, gh("span"), ...days.map(d => gh("span", { class: "gdwd" + (d === today ? " on" : ""), text: new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "narrow" }) })));
    const did = (d, m) => log.some(x => x.day === d && x.must === m.id), left = [];
    must.forEach(m => { const n = days.filter(d => d <= today && did(d, m)).length;
      mg.append(gh("span", { class: "gdwt", title: m.name, text: m.e + " " + short(m) + (m.per ? " " + n + "/" + m.per : n ? " " + n : "") }));
      days.forEach(d => { if (d > today) return mg.append(gh("span", { class: "gdwc fut" }));
        const ok = did(d, m); if (d === today && !ok) left.push(m.e + " " + short(m));
        mg.append(gh("span", { class: "gdwc" + (ok ? " has" : d === today ? " pend" : ""), style: ok ? "--c:#6CC49B" : "", text: ok ? "✓" : "", role: "img", "aria-label": m.name + ", " + d + ": " + (ok ? "done" : d === today ? "still to do" : "not logged") })); }); });
    /* His ask 25 Dec: a day with a slip he told about gets a warning, a finished day without one a proud mark. Icons only: nothing of the diary shows.
       Days before his first diary night stay blank. "kept"/"clean"/"good"/"none" in HOW means no slip. */
    const mu = GOALS.mu || [], first = mu.length ? mu[0].day : null, slip = d => mu.some(x => x.day === d && x.how && !/^(kept|clean|good|none|no)$/i.test(x.how));
    if (first) { mg.append(gh("span", { class: "gdwt", title: "Akhlaaq", text: "🛡️ Akhlaaq" }));
      days.forEach(d => { const bad = slip(d), proud = !bad && d >= first && d < today;
        mg.append(gh("span", { class: "gdwc gak", text: bad ? "⚠️" : proud ? "🌟" : "", role: "img", "aria-label": d + ": " + (bad ? "warning" : proud ? "proud day" : "no mark yet") })); }); }
    card.append(gh("h3", { class: "gmusth", text: "🔒 Must-do · daily" }), mg);
    if (off === 0) card.append(gh("div", { class: "gsub gdwsel", text: left.length ? "Still to do today: " + left.join(" · ") : "✓ All must-dos done today" })); }
  const logged = new Set(log.map(x => x.day));
  const grid = gh("div", { class: "gdwg" }, gh("span"), ...days.map(d => gh("span", { class: "gdwd" + (d === today ? " on" : ""), text: new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "narrow" }) })));
  types.forEach(t => { const [e, c] = gTc(t);
    grid.append(gh("span", { class: "gdwt", title: t, text: e + " " + ({ "Hifz · Murajaah": "Murajaah", "Hifz · Juz Haali": "Juz Haali", "Hifz · Jadid": "Jadid", "Family & Khidmat": "Family" }[t] || t) }));
    days.forEach(d => { const n = log.filter(x => x.day === d && x.type === t).length;
      if (d > today) return grid.append(gh("span", { class: "gdwc fut" }));
      if (!logged.has(d)) return grid.append(gh("span", { class: "gdwc nolog", title: "Not logged" }));
      grid.append(gh("button", { class: "gdwc" + (n ? " has" : ""), style: n ? "--c:" + c + ";opacity:" + Math.min(1, .45 + n * .2) : "", text: n ? String(n) : "", "aria-label": t + ", " + d + ": " + (n ? n + " done" : "none"), onclick: () => { GOALS.wkSel = [d, t]; redraw(); } })); }); });
  card.append(grid);
  const sel = GOALS.wkSel; if (sel && sel[0] >= days[0] && sel[0] <= days[6]) { const it = log.filter(x => x.day === sel[0] && x.type === sel[1]);
    card.append(gh("div", { class: "gsub gdwsel", dir: "auto", text: new Date(sel[0] + "T12:00").toLocaleDateString("en-GB", { weekday: "short" }) + " · " + sel[1] + ": " + (it.length ? it.map(x => x.what).join(", ") : "nothing logged") })); }
  card.append(gh("div", { class: "gsub", text: "Dashed day = nothing logged, not missed." }));
  const list = gh("div", { class: "gdwl" });
  days.filter(d => d <= today).forEach(d => { const it = log.filter(x => x.day === d), dn = new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
    list.append(it.length ? gh("div", { class: "gdwday" }, gh("b", { text: dn }), gh("div", { class: "gdwchips" }, ...it.map(x => { const [e, c] = gTc(x.type); return gh("span", { dir: "auto", style: "--c:" + c, text: e + " " + x.what }); })))
      : gh("div", { class: "gdwday nolog" }, gh("b", { text: dn }), gh("span", { class: "gsub", text: " · nothing logged" }))); });
  card.append(list);
  return card;
}
function gThisWeek() {
  const t0 = gToday(), mon = gDayAdd(t0, -((t0.getDay() + 6) % 7)), from = gIso(mon), to = gIso(t0);
  const days = Math.round((t0 - mon) / 864e5) + 1, H = GOALS.habits.length || 1, inWk = d => d && d >= from && d <= to;
  let ticks = 0; for (let k = 0; k < days; k++) { const d = gIso(gDayAdd(mon, k)); GOALS.habits.forEach(h => { if (gDone(d, h.id)) ticks++; }); }
  const nz = GOALS.namaaz.filter(x => x.done && inWk(x.on)).length, hz = GOALS.hifz.filter(x => x.done && inWk(x.on)).length;
  const nights = new Set(GOALS.journal.filter(j => inWk(j.day)).map(j => j.day)).size;
  const parts = [["✅", "Habits " + Math.round(100 * ticks / (H * days)) + "%"]];
  if (GOALS.namaaz.length) parts.push(["🕌", "Catch-up Namaaz " + nz + " prayed"]);
  if (GOALS.hifz.length) parts.push(["📖", "Hifz " + hz + " surah" + (hz === 1 ? "" : "s")]);
  try { if (typeof foodSpent === "function" && typeof foodTarget === "function") { const n = new Date(), f = foodSpent(n.getFullYear(), n.getMonth()) /* months count 0-11 here, like app-main (#1) */;
    if (isFinite(f)) parts.push(["🍽️", "Food this month €" + Math.round(f) + " of €" + Math.round(foodTarget())]); } } catch {}
  parts.push(["📔", "Diary " + nights + " night" + (nights === 1 ? "" : "s")]);
  return gh("div", { class: "gcard gthisw" }, gh("h2", { text: "🗓️ This week" }), gh("div", { class: "gsub", text: "Monday to today" }),
    gh("div", { class: "gwkl" }, ...parts.map(([i, t]) => gh("span", {}, gh("b", { text: i }), " " + t))));
}
/* 4 weeks, a row a week: brighter = more bundles done that day (phones; the year view stays on wide screens). */
function gWeeks4() {
  const t = gToday(), H = GOALS.habits.length || 1, grid = gh("div", { class: "g4w", role: "img", "aria-label": "Last 4 weeks of habits" });
  const start = gDayAdd(t, -27);
  for (let k = 0; k < 28; k++) { const d = gDayAdd(start, k), key = gIso(d), c = GOALS.habits.filter(h => gDone(key, h.id)).length;
    grid.append(gh("i", { style: c ? "background:color-mix(in srgb,#7c5cff " + Math.round(25 + 75 * c / H) + "%,var(--sunk))" + (k === 27 ? ";outline:2px solid #fff" : "") : (k === 27 ? "outline:2px solid #fff" : ""), title: key + ": " + c + " of " + H }, gh("span", { text: d.getDate() }))); }
  return gh("div", { class: "gcard gphone" }, gh("h2", { text: "🟪 Last 4 weeks" }), gh("div", { class: "gsub", text: "Brighter = more habit bundles done that day." }), grid);
}
/* Grocery list (Add view). Ticking marks it bought in the goals sheet; it never records an expense. */
const gGrocery = gKept(function gGrocery0() {
  const box = document.getElementById("gGrocery");
  if (!box) return;
  box.textContent = "";
  const today = gIso(gToday()), list = GOALS.grocery.filter(x => !x.done || x.on === today);
  const ul = gh("div", { class: "gtodo" });
  list.forEach(x => ul.append(gh("button", { class: x.done ? "on" : "", "aria-pressed": x.done ? "true" : "false", onclick: () => gGroTick(x, today) }, gh("span", { class: "gbx", text: x.done ? "✓" : "" }), gh("span", { class: "gtt", text: x.item }))));
  if (!list.length) ul.append(gh("div", { class: "gsub", style: "color:#fff;opacity:.8", text: "Nothing to buy." }));
  const inp = gh("input", { type: "text", "data-k": "gro-add", placeholder: "Add to the grocery list", "aria-label": "Add to the grocery list", maxlength: 120 }), add = gh("button", { class: "gadd", text: "Add" });
  const go = () => { const item = inp.value.trim(); if (!item) return; const x = { row: 0, item, added: today, done: false, on: "" }; GOALS.grocery.push(x); inp.value = ""; gClean(inp); gGrocery();
    gEnqueue(async () => { const res = await gCall("append_values", { range: "GROCERY!A1", values: [[item, today, 0, "", ""]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) x.row = +m[1]; else { const r = await gCall("get_values", { range: "GROCERY!A2:A" }); const v = r?.payload?.values || []; for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0] || "").trim() === item) { x.row = i + 2; break; } }
      if (!x.row) throw new Error("row not found");
      if (x.done) await gCall("update_values", { range: "GROCERY!C" + x.row + ":D" + x.row, values: [[1, today]] });
    }).catch(() => { if (!x.row) GOALS.grocery.splice(GOALS.grocery.indexOf(x), 1); if (typeof banner === "function") gBanner("err", "Couldn't save that item. Try again."); }).finally(gGrocery); };
  add.onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
  box.append(gh("div", { class: "gnl", text: "🛒 Grocery list · " + GOALS.grocery.filter(x => !x.done).length + " to buy" }), ul, gh("div", { class: "gaddrow" }, inp, add),
    gh("div", { class: "gsub", style: "color:#fff;opacity:.75", text: "Ticking an item only marks it bought. The expense comes from your receipt." }));
});
function gGroTick(x, today) {
  x.done = !x.done; x.on = x.done ? today : ""; gGrocery(); if (typeof gRenderNow === "function") gRenderNow();
  if (!x.row) return;
  const v = x.done;
  gEnqueue(() => gCall("update_values", { range: "GROCERY!C" + x.row + ":D" + x.row, values: [[v ? 1 : 0, v ? today : ""]] }))
    .catch(() => { x.done = !v; x.on = x.done ? today : ""; if (typeof banner === "function") gBanner("err", "Couldn't save that. Try again."); }).finally(gGrocery);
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

const gAreaCol = { faith: "#7C5CFF", study: "#3A86FF", health: "#FF5E7E", family: "#FFB347", career: "#2EC4B6", money: "#06D6A0", other: "#8D99AE" };

async function gTick(id, on) {
  const day = gIso(gToday());
  GOALS.log.set(day + "|" + id, on);
  gRender();
  return gEnqueue(() => gCall("append_values", { range: "'HABIT LOG'!A1", values: [[day, id, on ? 1 : 0]] }))
    .catch(() => { GOALS.log.set(day + "|" + id, !on); gRender(); if (typeof banner === "function") gBanner("err", "Couldn't save that tick to your goals sheet. Try again."); });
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

const G_NEXT_LOCKED = ["g03"]; /* GOALS!I is a formula for these (Hifz reads the HIFZ tab): never written */
function gNextStep(g) {
  const box = gh("div", { class: "gnextstep" });
  const show = () => box.replaceChildren(...[g.next ? gh("div", { dir: "auto" }, gh("b", { text: "Next step: " }), g.next) : gh("div", { class: "gsub", text: "No next step yet." }),
    G_NEXT_LOCKED.includes(g.id) ? null : gh("button", { class: "gsmall", text: g.next ? "✏️ Edit next step" : "＋ Add next step", onclick: e => { e.stopPropagation(); edit(); } })].filter(Boolean));
  const edit = () => {
    const inp = gh("input", { type: "text", "data-k": "next-" + g.id, value: g.next, maxlength: 200, "aria-label": "Next step for " + g.title });
    const ok = gh("button", { class: "gadd", text: "Save" }), no = gh("button", { class: "gsmall", text: "Cancel", onclick: () => { gClean(inp); show(); } });
    ok.onclick = async () => {
      const v = inp.value.trim(), old = g.next; gClean(inp);
      if (v === old) return show();
      g.next = v; gRender();
      try { await gEnqueue(() => gCall("update_values", { range: "GOALS!I" + g.row, values: [[v]] })); }
      catch { g.next = old; gRender(); if (typeof banner === "function") gBanner("err", "Couldn't save the next step. Try again."); }
    };
    inp.onkeydown = e => { if (e.key === "Enter") ok.click(); };
    box.replaceChildren(gh("div", { class: "gaddrow" }, inp, ok), no); inp.focus({ preventScroll: true });
  };
  show(); return box;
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
    gNextStep(g), g.why ? gh("div", { class: "gsub", text: "Why: " + g.why }) : null,
    g.ms.length ? gh("div", { class: "gsub", text: "Milestones · tap the last one you've reached" }) : null, ms, row);
}
async function gWrite(range, value, undo) {
  return gEnqueue(() => gCall("update_values", { range, values: [[value]] }))
    .catch(() => { undo(); if (typeof banner === "function") gBanner("err", "Couldn't save to your goals sheet. Try again."); })
    .finally(gRender);
}
function gSetMs(g, n) { if (g.id === "g03" && GOALS.hifz.length) return; gSetMs2(g, n); }
function gSetMs2(g, n) { const old = g.msDone; g.msDone = n; gRender(); gWrite("GOALS!K" + g.row, n, () => { g.msDone = old; }); }
function gSetList(g, list) {
  if (list === "Active" && GOALS.goals.filter(x => x.list === "Active").length >= MAX_ACTIVE) {
    if (typeof banner === "function") gBanner("warn", "You already have " + MAX_ACTIVE + " active goals. Move one to Someday or mark it achieved first.");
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
    gh("button", { text: "Fulfilled · Alhamdulillah", onclick: () => { if (!d.row) { gBanner("warn", "Still saving that Dua. Try again in a moment."); return; } const old = d.status; d.status = "Fulfilled"; gRender(); gWrite("DUAS!D" + d.row, "Fulfilled", () => { d.status = old; }); } }))));
  const dua = gh("input", { type: "text", "data-k": "dua-add", placeholder: "＋ Add a Dua", "aria-label": "Add a Dua", maxlength: 160 });
  const words = gh("input", { type: "text", "data-k": "dua-words", placeholder: "Your words (optional)", "aria-label": "Your words for this Dua", maxlength: 300 });
  const add = gh("button", { class: "gadd", text: "Add" });
  add.onclick = () => {
    const title = dua.value.trim(); if (!title) return;
    const d = { row: 0, emoji: "🤲", title, words: words.value.trim(), status: "Dua" };
    GOALS.duas.push(d); dua.value = words.value = ""; gClean(dua, words); gRender();
    gEnqueue(async () => {
      const res = await gCall("append_values", { range: "DUAS!A1", values: [[d.emoji, d.title, d.words, "Dua"]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) d.row = +m[1];
      else { const r = await gCall("get_values", { range: "DUAS!A2:B" }); const v = r?.payload?.values || []; for (let i = v.length - 1; i >= 0; i--) if (String(v[i][1] || "").trim() === d.title) { d.row = i + 2; break; } }
      if (!d.row) throw new Error("row not found");
    }).catch(() => { GOALS.duas.splice(GOALS.duas.indexOf(d), 1); gRender(); if (typeof banner === "function") gBanner("err", "Couldn't save that Dua. Try again."); });
  };
  dua.onkeydown = e => { if (e.key === "Enter") add.click(); };
  return gh("div", { class: "gcard" }, gh("h2", { text: "🤲 My Duas" }), gh("div", { class: "gsub", text: "Held in Dua, with no deadline and no score." }), grid,
    gh("div", { class: "gform gduaadd" }, gh("div", { class: "gaddrow" }, dua, add), words));
}
function gWall() {
  const wall = gh("div", { class: "gwall" });
  GOALS.goals.filter(g => g.list === "Done").forEach(g => wall.append(gh("span", { text: "🏆 " + g.emoji + " " + g.title })));
  GOALS.duas.filter(d => d.status === "Fulfilled").forEach(d => wall.append(gh("span", { text: "✨ " + d.emoji + " " + d.title })));
  return gh("div", { class: "gcard" }, gh("h2", { text: "🏆 Achieved & fulfilled" }), wall);
}

const G_MOODS = ["", "😞", "😕", "😐", "🙂", "😄"];
function gWinIdeas(day) {
  /* Suggestions only from what was ticked today; nothing is saved until he taps one. */
  const out = [];
  GOALS.todo.filter(t => t.done && t.day === day).forEach(t => out.push("✅ " + t.task.replace(/\s*\(by [^)]*\)\s*$/, "")));
  GOALS.hifz.filter(h => h.done && h.on === day).forEach(h => out.push("📖 " + h.name + " memorised"));
  const nz = GOALS.namaaz.filter(n => n.done && n.on === day).length;
  if (nz) out.push("🕌 " + nz + " catch-up Namaaz prayed");
  const H = GOALS.habits.length, c = GOALS.habits.filter(h => gDone(day, h.id)).length;
  if (H && c === H) out.push("🌟 All " + H + " habits done");
  return out;
}
function gDiary() {
  const tab = GOALS.diaryTab || "tonight", day = gIso(gToday()), page = GOALS.journal.find(j => j.day === day);
  const card = gh("div", { class: "gcard gdiary", id: "gDiary" }, gh("h2", { text: "📔 Diary" }));
  const seg = gh("div", { class: "gseg", role: "tablist" });
  [["tonight", "Tonight"], ["all", "All days"], ["wins", "Wins"]].forEach(([k, t]) => seg.append(gh("button", { role: "tab", "aria-selected": String(k === tab), class: k === tab ? "on" : "", text: t, onclick: () => { GOALS.diaryTab = k; const kept = gKeep(); card.replaceWith(gDiary()); gRestore(kept); } })));
  card.append(seg);
  if (tab === "all") return card.append(...gDiaryAll()), card;
  if (tab === "wins") return card.append(...gDiaryWins()), card;
  /* Tonight: mood + one short line is enough to save. Shukr, wins and free thoughts sit behind "More". */
  const dr = GOALS.dDraft && GOALS.dDraft.day === day ? GOALS.dDraft : null;
  let mood = dr?.mood ?? page?.mood ?? 0;
  const keep = () => { GOALS.dDraft = { day, mood, wins: [...wins] }; };
  const moods = gh("div", { class: "gmood" });
  G_MOODS.slice(1).forEach((e, i) => { const b = gh("button", { text: e, "aria-pressed": String(mood === i + 1), "aria-label": "Mood " + (i + 1) + " of 5" }); b.onclick = () => { mood = i + 1; keep(); [...moods.children].forEach((x, k) => x.setAttribute("aria-pressed", String(k === i))); }; moods.append(b); });
  const line = gh("input", { type: "text", "data-k": "d-line", placeholder: "Today in a few words", "aria-label": "Today in a few words", value: page?.note || "" });
  const shukr = [0, 1, 2].map(n => gh("input", { type: "text", "data-k": "d-s" + n, placeholder: "Shukr for… (" + (n + 1) + ")", "aria-label": "Shukr " + (n + 1), value: page?.good[n] || "" }));
  const wins = [...(dr?.wins ?? page?.wins ?? [])];
  const winList = gh("div", { class: "gwins" }), ideas = gh("div", { class: "gideas" });
  const winIn = gh("input", { type: "text", "data-k": "d-win", placeholder: "Add a win…", "aria-label": "Add a win" });
  const drawWins = () => {
    winList.replaceChildren(...wins.map((w, i) => gh("div", { class: "gwin" }, gh("span", { dir: "auto", text: w }), gh("button", { class: "gx", "aria-label": "Remove " + w, text: "✕", onclick: () => { wins.splice(i, 1); keep(); drawWins(); } }))));
    ideas.replaceChildren(...gWinIdeas(day).filter(x => !wins.includes(x)).map(x => gh("button", { class: "gidea", text: "＋ " + x, onclick: () => { wins.push(x); keep(); drawWins(); } })));
  };
  drawWins();
  winIn.onkeydown = e => { if (e.key === "Enter" && winIn.value.trim()) { wins.push(winIn.value.trim().replace(/;/g, ",")); winIn.value = ""; gClean(winIn); keep(); drawWins(); } };
  const thoughts = gh("textarea", { rows: 4, "data-k": "d-th", placeholder: "Write freely, as much or as little as you like", "aria-label": "Thoughts" });
  thoughts.value = page?.thoughts || "";
  const more = gh("details", { class: "gmore" }, gh("summary", { text: "More: shukr, wins, thoughts (optional)" }),
    gh("div", { class: "gsub", text: "🙏 Shukr" }), gh("div", { class: "gform" }, ...shukr),
    gh("div", { class: "gsub", text: "🏆 Wins today" }), winList, ideas, winIn,
    gh("div", { class: "gsub", text: "💭 Thoughts" }), thoughts);
  if ((page && (page.good.length || page.wins.length || page.thoughts)) || (dr && dr.wins.length)) more.open = true;
  const save = gh("button", { class: "primary", text: page ? "Update tonight's page" : "Save tonight's page" });
  save.onclick = async () => {
    if (!mood) { save.textContent = "Pick a mood first"; return; }
    if (!line.value.trim()) { save.textContent = "Add a few words first"; line.focus(); return; }
    if (winIn.value.trim()) { wins.push(winIn.value.trim().replace(/;/g, ",")); winIn.value = ""; }
    save.disabled = true;
    const good = shukr.map(i => i.value.trim()), row = [day, mood, ...good, line.value.trim(), wins.join("; "), thoughts.value.trim()];
    try {
      await gEnqueue(() => gCall("append_values", { range: "JOURNAL!A1", values: [row] }));
      GOALS.journal = GOALS.journal.filter(j => j.day !== day).concat({ day, mood, good: good.filter(Boolean), note: row[5], wins: [...wins], thoughts: row[7] });
      GOALS.dDraft = null; gClean(line, winIn, thoughts, ...shukr); GOALS.diaryTab = "tonight"; gRender();
    } catch { save.disabled = false; if (typeof banner === "function") gBanner("err", "Couldn't save tonight's page. Try again."); }
  };
  card.append(gh("div", { class: "gsub", text: page ? "Saved for tonight " + G_MOODS[page.mood] + ". You can still change it." : "How was today? A mood and a few words are enough." }), moods, gh("div", { class: "gform" }, line), more, save);
  return card;
}
/* Food diary (24 Dec, his ask): what he ate, by meal. Fasting days (Mumineen dates in FASTS) use Sihori / Iftar / Dinner.
   One-tap ideas come only from what he logged before and his grocery list. It never records an expense. */
/* Calories logged for one day: only items with an estimate are added up. */
function gKcalDay(d) { const f = GOALS.food.filter(x => x.day === d), k = f.filter(x => x.kcal > 0); return { n: f.length, est: k.length, sum: k.reduce((s, x) => s + x.kcal, 0) }; }
function gFoodCard(pre = "") {
  const t0 = gToday(), day = gIso(t0), fast = !!gFastToday(t0);
  const meals = fast ? ["Sihori", "Iftar", "Dinner", "Snack"] : ["Breakfast", "Lunch", "Dinner", "Snack"];
  const h = new Date().getHours(), guess = fast ? (h < 9 ? "Sihori" : h < 19 ? "Iftar" : "Dinner") : (h < 11 ? "Breakfast" : h < 17 ? "Lunch" : "Dinner");
  let meal = GOALS.foodMeal && meals.includes(GOALS.foodMeal) ? GOALS.foodMeal : guess;
  const card = gh("div", { class: "gcard gfood", id: "gFood" }, gh("h2", { text: "🍽️ Food diary" }),
    gh("div", { class: "gsub", text: (fast ? "Fasting day · " : "") + "What you ate today. A few words are enough." }));
  const chips = gh("div", { class: "gchips gfchips" });
  const what = gh("input", { type: "text", "data-k": pre + "food-what", placeholder: "What did you eat?", "aria-label": "What did you eat", maxlength: 120 });
  const qty = gh("input", { type: "text", "data-k": pre + "food-qty", placeholder: "How much (optional)", "aria-label": "How much", maxlength: 40 });
  const kc = gh("input", { type: "number", inputmode: "numeric", min: 0, max: 5000, "data-k": pre + "food-kcal", placeholder: "kcal (optional)", "aria-label": "Calories, optional" });
  const add = gh("button", { class: "gadd", text: "Add" });
  const drawChips = () => chips.replaceChildren(...meals.map(m => gh("button", { class: m === meal ? "on" : "", "aria-pressed": String(m === meal), text: m, onclick: () => { meal = GOALS.foodMeal = m; drawChips(); } })));
  drawChips();
  const save = (w, q, k) => {
    w = String(w || "").trim(); if (!w) return;
    const x = { row: 0, day, meal, what: w, qty: String(q || "").trim(), kcal: k || 0 };
    GOALS.food.push(x); gClean(what, qty, kc); what.value = qty.value = kc.value = ""; gRender();
    gEnqueue(async () => {
      const res = await gCall("append_values", { range: "FOOD!A1", values: [[day, x.meal, x.what, x.qty, "", x.kcal || ""]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) x.row = +m[1];
      else { const all = await gCall("get_values", { range: "FOOD!A2:C" }).catch(() => null), v = all?.payload?.values || [];
        for (let i = v.length - 1; i >= 0; i--) if (gParseDay(v[i][0]) === day && String(v[i][2] || "").trim() === x.what) { x.row = i + 2; break; } }
    }).catch(() => { GOALS.food.splice(GOALS.food.indexOf(x), 1); gRender(); if (typeof banner === "function") gBanner("err", "Couldn't save that. Try again."); });
  };
  add.onclick = () => save(what.value, qty.value, Math.round(+kc.value) || 0);
  what.onkeydown = e => { if (e.key === "Enter") add.click(); };
  /* ideas: what he logs most, then grocery items; nothing typed in the public code */
  const count = new Map(); GOALS.food.forEach(f => count.set(f.what, (count.get(f.what) || 0) + 1));
  const ideas = [...[...count.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]), ...GOALS.grocery.map(g => g.item)]
    .filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 8);
  const todays = GOALS.food.filter(f => f.day === day);
  const list = gh("div", { class: "gflist" });
  meals.concat(todays.map(f => f.meal).filter(m => !meals.includes(m))).filter((v, i, a) => a.indexOf(v) === i).forEach(m => {
    const items = todays.filter(f => f.meal === m);
    if (items.length) list.append(gh("div", { class: "gfrow" }, gh("b", { text: m }), gh("span", { dir: "auto", text: items.map(f => f.what + (f.qty ? " (" + f.qty + ")" : "")).join(", ") })));
  });
  if (!todays.length) list.append(gh("div", { class: "gsub", text: "Nothing logged yet today." }));
  /* Calories (25 Dec): estimates only, so every number has "≈" and can be corrected here. No pass or fail, no red. */
  const kd = gKcalDay(day);
  const kText = () => { const k = gKcalDay(day); return k.est ? "≈ " + k.sum.toLocaleString("en-GB") + (GOALS.kcalTarget ? " of " + GOALS.kcalTarget.toLocaleString("en-GB") : "") + " kcal today" : "No calorie estimates yet today"; };
  if (todays.length) list.prepend(gh("div", { class: "gkcal" }, gh("b", { text: kText() }),
    kd.est < kd.n ? gh("span", { text: (kd.n - kd.est) + " without an estimate" }) : null));
  if (todays.length) list.append(gh("details", { class: "gmore gkfix", open: GOALS.kfixOpen ? "" : null, ontoggle: e => { GOALS.kfixOpen = e.target.open; } }, gh("summary", { text: "Correct the calories" }),
    ...todays.map(f => { const inp = gh("input", { type: "number", inputmode: "numeric", min: 0, max: 5000, "data-k": pre + "kc-" + (f.row || f.what), value: f.kcal || "", placeholder: "kcal", "aria-label": "Calories for " + f.what });
      inp.onchange = () => { const v = Math.max(0, Math.round(+inp.value) || 0), old = f.kcal; if (!f.row) { gBanner("warn", "Still saving that item. Try again in a moment."); return; } f.kcal = v; gClean(inp);
        const hd = inp.closest(".gfood")?.querySelector(".gkcal b"); if (hd) hd.textContent = kText(); gRenderRings();
        gEnqueue(() => gCall("update_values", { range: "FOOD!F" + f.row, values: [[v || ""]] })).then(gRender).catch(() => { f.kcal = old; gRender(); gBanner("err", "Couldn't save that. Try again."); }); };
      return gh("label", { class: "gkrow" }, gh("span", { dir: "auto", text: f.what }), inp, gh("small", { text: "≈ kcal" })); })));
  card.append(list, chips, gh("div", { class: "gaddrow" }, what, add), gh("div", { class: "gaddrow" }, qty, kc),
    ideas.length ? gh("div", { class: "gideas" }, ...ideas.map(w => gh("button", { class: "gidea", dir: "auto", text: "＋ " + w, onclick: () => save(w, "") }))) : null);
  /* the last 7 days, read-only, newest first */
  const past = [];
  for (let k = 1; k <= 7; k++) { const d = gIso(gDayAdd(t0, -k)), f = GOALS.food.filter(x => x.day === d); if (f.length) past.push([d, f]); }
  if (past.length) card.append(gh("details", { class: "gmore" }, gh("summary", { text: "Last 7 days" }),
    ...past.map(([d, f]) => gh("div", { class: "gfrow gfpast" }, gh("b", { text: new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }) + (gKcalDay(d).est ? " · ≈ " + gKcalDay(d).sum.toLocaleString("en-GB") + " kcal" : "") }),
      gh("span", { dir: "auto", text: f.map(x => x.meal + ": " + x.what).join(" · ") })))));
  return card;
}
/* Gunaah diary / muhasaba (24 Dec, his choice: kept in the private goals sheet). Closed each time the page opens; nothing from it
   goes to Today, the widget or This week. No score, no streak, no red. Details stay folded. */
function gMuhasaba() {
  const card = gh("div", { class: "gcard gmu", id: "gMu" });
  if (!GOALS.muOpen) {
    card.append(gh("button", { class: "gmulock", "aria-expanded": "false", onclick: () => { GOALS.muOpen = true; const kept = gKeep(); card.replaceWith(gMuhasaba()); gRestore(kept); } }, gh("span", { text: "🤍 Muhasaba · private" }), gh("span", { text: "Open ›" })));
    return card;
  }
  const day = gIso(gToday()), page = GOALS.mu.find(m => m.day === day);
  const dr = GOALS.muDraft && GOALS.muDraft.day === day ? GOALS.muDraft : null;
  let how = dr?.how ?? page?.how ?? "", tawba = dr?.tawba ?? page?.tawba ?? false;
  const keep = () => { GOALS.muDraft = { day, how, tawba }; };
  const hows = [["kept", "Kept away"], ["slipped", "Slipped"], ["unsure", "Not sure"]];
  const opts = gh("div", { class: "gchips gmuopts" });
  const drawOpts = () => opts.replaceChildren(...hows.map(([k, t]) => gh("button", { class: how === k ? "on" : "", "aria-pressed": String(how === k), text: t, onclick: () => { how = k; keep(); drawOpts(); } })));
  drawOpts();
  const tw = gh("button", { class: "gmutw" + (tawba ? " on" : ""), "aria-pressed": String(tawba), onclick: () => { tawba = !tawba; keep(); tw.className = "gmutw" + (tawba ? " on" : ""); tw.setAttribute("aria-pressed", String(tawba)); tw.firstChild.textContent = tawba ? "✓" : ""; } },
    gh("span", { class: "gbx", text: tawba ? "✓" : "" }), gh("span", { text: "I made tawba / istighfar" }));
  const next = gh("input", { type: "text", "data-k": "mu-next", value: page?.next || "", maxlength: 200, placeholder: "One thing to do differently tomorrow", "aria-label": "One thing to do differently tomorrow" });
  const det = gh("textarea", { rows: 3, "data-k": "mu-det", "aria-label": "Details, optional", placeholder: "Only if you want to" }); det.value = page?.det || "";
  const more = gh("details", { class: "gmore" }, gh("summary", { text: "Details (optional)" }), det);
  const save = gh("button", { class: "primary", text: page ? "Update tonight" : "Save tonight" });
  save.onclick = async () => {
    if (!how && !tawba && !next.value.trim()) { save.textContent = "Pick one, or tick tawba"; return; }
    save.disabled = true;
    const row = [day, how, tawba ? 1 : 0, next.value.trim(), det.value.trim()];
    try {
      await gEnqueue(() => gCall("append_values", { range: "MUHASABA!A1", values: [row] }));
      GOALS.mu = GOALS.mu.filter(m => m.day !== day).concat({ day, how, tawba, next: row[3], det: row[4] });
      GOALS.muDraft = null; gClean(next, det); gRender();
    } catch { save.disabled = false; if (typeof banner === "function") gBanner("err", "Couldn't save. Try again."); }
  };
  const past = GOALS.mu.filter(m => m.day < day).slice(-14).reverse();
  card.append(gh("div", { class: "gmuhead" }, gh("h2", { text: "🤍 Tonight's muhasaba" }), gh("button", { class: "gsmall", text: "Close", onclick: () => { GOALS.muOpen = false; const kept = gKeep(); card.replaceWith(gMuhasaba()); gRestore(kept); } })),
    gh("div", { class: "gsub", text: page ? "Saved for tonight. You can still change it." : "Just between you and Allah. One tap is enough." }),
    gh("div", { class: "gsub", text: "How was today?" }), opts, tw, next, more, save,
    past.length ? gh("details", { class: "gmore" }, gh("summary", { text: "Past nights" }),
      ...past.map(m => gh("div", { class: "gmuday" }, gh("span", { dir: "auto", text: new Date(m.day + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }) + (m.next ? " · " + m.next : "") }), gh("i", { text: m.tawba ? "tawba ✓" : "" })))) : null);
  return card;
}
function gDiaryAll() {
  const q = gh("input", { type: "search", placeholder: "🔎 Search your diary", "aria-label": "Search your diary", value: GOALS.diaryQ || "" });
  const list = gh("div", { class: "gdays" });
  const fmt = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const draw = () => {
    const t = q.value.trim().toLowerCase(); GOALS.diaryQ = q.value;
    const days = GOALS.journal.slice().reverse().filter(j => !t || [j.note, j.thoughts, ...j.good, ...j.wins].join(" ").toLowerCase().includes(t));
    list.replaceChildren(...(days.length ? days.slice(0, 60).map(j => {
      const [yy, mm, dd] = j.day.split("-").map(Number), f = gFastToday(new Date(yy, mm - 1, dd));
      return gh("div", { class: "gday" },
        gh("div", { class: "gdh" }, gh("b", { text: (G_MOODS[j.mood] || "") + " " + fmt(j.day) }), f ? gh("span", { text: f.f.name.split(" ")[0] + " " + f.day }) : null),
        j.note ? gh("p", { class: "gdl1", dir: "auto", text: j.note }) : null,
        j.thoughts ? gh("p", { dir: "auto", text: j.thoughts }) : null,
        j.wins.length || j.good.length ? gh("div", { class: "gchips" }, ...j.wins.map(w => gh("span", { dir: "auto", text: w })), j.good.length ? gh("span", { class: "s", dir: "auto", text: "🙏 " + j.good.join(" · ") }) : null) : null);
    }) : [gh("div", { class: "gsub", text: t ? "Nothing found for that." : "Your pages will show here, newest first." })]));
  };
  q.oninput = draw; draw();
  return [q, list];
}
function gDiaryWins() {
  const now = gToday(), y = now.getFullYear(), m = now.getMonth(), key = gIso(now).slice(0, 7);
  const month = GOALS.journal.filter(j => j.day.startsWith(key));
  const nWins = month.reduce((a, j) => a + j.wins.length, 0);
  const jm = new Map(GOALS.journal.map(j => [j.day, j]));
  const grid = gh("div", { class: "gmgrid", role: "img", "aria-label": "Mood for each day this month; a green ring marks a day with a win" });
  const dim = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= dim; d++) {
    const k = gIso(new Date(y, m, d)), j = jm.get(k);
    grid.append(gh("div", { class: (j?.wins.length ? "w" : "") + (k > gIso(now) ? " f" : ""), text: j ? G_MOODS[j.mood] || "·" : String(d) }));
  }
  const all = GOALS.journal.slice().reverse().flatMap(j => j.wins.map(w => ({ w, day: j.day }))).slice(0, 30);
  const mname = now.toLocaleDateString("en-GB", { month: "long" });
  return [gh("div", { class: "gstat2" }, gh("div", {}, gh("b", { text: String(nWins) }), gh("span", { text: "wins in " + mname })), gh("div", {}, gh("b", { text: String(month.length) }), gh("span", { text: "days written" }))),
    gh("div", { class: "gsub", text: mname + " · mood each day" }), grid,
    gh("div", { class: "gsub", text: "🏆 Recent wins" }),
    ...(all.length ? all.map(x => gh("div", { class: "gwin" }, gh("span", { dir: "auto", text: x.w + " · " + new Date(x.day + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }))) : [gh("div", { class: "gsub", text: "Wins you add at night show here." })])];
}
