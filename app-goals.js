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
const gClean = (...els) => els.forEach(e => { if (!e) return; e.dataset.dirty = ""; gStash.delete(e.dataset.k); gMicStop(e.dataset.k); });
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
/* Colours come from the tokens at the top of index.html. Glass (blur) only on the outer cards; rows inside are plain tint. */
.gx{display:grid;gap:14px}.gx[hidden]{display:none}
.gsky,.glist,.gfocs,.ghabs,.ggro,.gx .gcard{background:var(--glass);-webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);border:1px solid var(--glass-line);box-shadow:var(--glass-shadow);border-radius:22px;min-width:0}
/* ---- to-do rows ---- */
.gtodo{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}.gtodo>*{min-width:0}
.gtrow{display:flex;gap:6px;align-items:stretch}.gtrow>button:first-child{flex:1;min-width:0}
.gtodo>button,.gtrow>button:first-child{border:1px solid var(--line);border-radius:14px;padding:9px 11px;text-align:start;display:flex;gap:10px;align-items:center;font-size:14px;font-weight:600;min-height:44px;background:var(--tint)}
.gtodo button.on{font-weight:400;color:var(--muted)}.gtodo button.on .gtt{text-decoration:line-through}
.gtodo>button.gundo{background:none;font-weight:400;font-size:13px;color:var(--muted)}
.gtodo .gsub{color:var(--ink)}
.gtt{min-width:0;overflow-wrap:anywhere}
.gbx{flex:0 0 20px;width:20px;height:20px;border-radius:7px;border:2px solid var(--accent);display:grid;place-items:center;font-size:13px;font-weight:800;color:var(--accent-ink)}
.gtodo button.on .gbx{background:var(--accent)}.gundo .gbx{border-color:var(--edge);color:var(--ink)}
button:active>.gtt,button:active>span{opacity:.9}
.gedit{flex:0 0 42px;min-height:42px;border:1px solid var(--line);border-radius:14px;background:var(--tint);color:var(--muted);font-size:20px;font-weight:800;line-height:1;padding:0}
/* ---- The action list on Today: Do now, catch-up Namaaz, next to-dos ---- */
.glist{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:12px}.glist>*{min-width:0}
.gact{display:flex;gap:8px;align-items:center;min-height:48px;padding:2px 0 2px 10px}
.gact .gat{flex:1;min-width:0;font-size:15px;line-height:1.3;overflow-wrap:anywhere;border:0;background:none;padding:6px 0;text-align:start;color:inherit}
.gact .gat small{font-size:12.5px;font-weight:500;color:var(--muted)}
.gact .gedit{flex:0 0 36px;min-height:44px;border:0;background:none}
.gdone,.gpray{flex:none;min-height:44px;min-width:68px;border:1px solid var(--accent-line);border-radius:999px;background:transparent;color:var(--ink);font-size:14px;font-weight:700;padding:6px 12px}
.gact.top{border:1.5px solid var(--accent-line);background:var(--accent-soft);border-radius:16px;padding:7px 2px 7px 12px;min-height:58px}
.gact.top .gat{font-size:16px;font-weight:700}
.gact.top .gdone{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.gact.urgent .gat{font-weight:700}
.gact .gundo2{flex:none;min-height:44px;border:0;background:none;color:var(--muted);font-size:13px;font-weight:600;padding:6px 8px;white-space:nowrap}
.gall summary{cursor:pointer;list-style:none;font-size:13px;font-weight:600;min-height:40px;padding:0 10px;display:flex;justify-content:space-between;align-items:center;color:var(--muted)}.gall summary::-webkit-details-marker{display:none}
.gall summary::after{content:"⌄";font-size:16px}.gall[open] summary::after{transform:rotate(180deg)}.gall .gtodo{margin:2px 0 6px}
.gsoonr{display:flex;gap:6px;align-items:center;justify-content:space-between}.gsoonr .gedit{flex:0 0 36px;min-height:36px}
/* ---- add box, chips ---- */
.gaddwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:4px;min-width:0}
.gaddrow{display:flex;gap:8px;min-width:0}.gaddrow input{flex:1;min-width:0;border-radius:14px;padding:10px 12px;background:var(--tint);border:1px solid var(--edge)}
input::placeholder,textarea::placeholder{color:var(--muted);opacity:1}
.gadd{border:0;border-radius:14px;background:var(--accent);color:var(--accent-ink);font-weight:700;padding:10px 16px}
.gchips{display:flex;flex-wrap:wrap;gap:6px}
.gchips>button,.gchips>label{border:1px solid var(--edge);background:transparent;color:inherit;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;min-height:34px;display:inline-flex;gap:6px;align-items:center;position:relative;max-width:100%;text-align:start}
.gchips>.on{background:var(--accent-soft);border-color:var(--accent-line)}
.gchips .gpick{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
.gday .gchips>span{font-size:13px;background:var(--accent-soft);border:1px solid var(--accent-line);border-radius:999px;padding:4px 10px;max-width:100%;overflow-wrap:anywhere}.gday .gchips>span.s{background:color-mix(in srgb,var(--sand) 14%,transparent);border-color:color-mix(in srgb,var(--sand) 34%,transparent)}
/* ---- Today ---- */
.gtopgrid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:start;margin-top:12px}
.gtopgrid>.gleft{min-width:0}
.gtopgrid .bals{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:0}
.gtopgrid .dstrip{grid-template-columns:repeat(2,minmax(0,1fr))}.gtopgrid .dstrip .give{grid-column:span 2}
@media (max-width:900px){.gtopgrid{grid-template-columns:minmax(0,1fr)}.gtopgrid>.gnow{order:-1}}
.gnow{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}.gnow>*{min-width:0}
.gnow .gnl,.gnl{font-size:12px;letter-spacing:.04em;color:var(--muted)}
.gsky{position:relative;overflow:hidden;padding:11px 14px 12px;display:grid;grid-template-columns:minmax(0,1fr);gap:9px;--sky:var(--teal)}.gsky>*{min-width:0;position:relative;z-index:1}
.gsky[data-tone="night"]{--sky:var(--accent)}.gsky[data-tone="dawn"],.gsky[data-tone="dusk"]{--sky:var(--sand)}
/* Ambient Midnight Horizon (Tidemark-inspired): subtle time-of-day sky glow & drifting tide shimmer inside .gsky (no extra blur layer). */
.gsky-amb{position:absolute!important;inset:0;z-index:0!important;pointer-events:none;overflow:hidden;border-radius:inherit}
.gsky-glow{position:absolute;inset:-20% -10% auto;height:95%;opacity:.32;background:radial-gradient(65% 80% at 50% 0%,color-mix(in srgb,var(--sky) 55%,transparent),transparent 72%)}
.gsky[data-tone="night"] .gsky-glow{opacity:.26;background:radial-gradient(65% 80% at 72% 0%,color-mix(in srgb,var(--accent) 42%,transparent),transparent 72%)}
.gsky-wave{position:absolute;left:-25%;width:150%;bottom:-14px;height:46px;opacity:.22;animation:gwave 18s ease-in-out infinite alternate}
.gsky-stars{position:absolute;inset:0;opacity:0;transition:opacity .6s ease}
.gsky[data-tone="night"] .gsky-stars{opacity:.75}
.gsky-stars i{position:absolute;width:2.5px;height:2.5px;border-radius:50%;background:var(--ink);animation:gtwink 5s ease-in-out infinite alternate}
.gsky-stars i:nth-child(2){animation-delay:1.4s}.gsky-stars i:nth-child(3){animation-delay:2.9s}.gsky-stars i:nth-child(4){animation-delay:4.1s}
@keyframes gwave{from{transform:translate3d(-3%,0,0)}to{transform:translate3d(3%,0,0)}}
@keyframes gtwink{from{opacity:.2;transform:scale(.85)}to{opacity:.9;transform:scale(1.15)}}
.gsky i,.gquick i,.gcds i{font-style:normal}
.gtimes{display:flex;align-items:center;gap:10px;min-height:48px;font-variant-numeric:tabular-nums}.gtimes>span{white-space:nowrap}
.gts{display:grid;gap:1px}.gts:last-child{text-align:end}.gts small{font-size:13px;color:var(--muted)}.gts b{font-size:18px}.gts.nx small{color:var(--ink);font-weight:600}
.garc{flex:1 1 20px;min-width:0;height:44px;display:block}
.garc .path{stroke:color-mix(in srgb,var(--muted) 60%,transparent)}.garc #gSkyDot{fill:var(--sky)}.garc #gSkyHalo{fill:var(--sky);opacity:.26}
/* ---- Life OS Bento, 28-Day Sparkline, Tally Marks, Goal Rings & Badges ---- */
.gvbody.in>*{animation:rise .28s ease-out both}.gvbody.in>*:nth-child(2){animation-delay:.03s}.gvbody.in>*:nth-child(3){animation-delay:.06s}.gvbody.in>*:nth-child(4){animation-delay:.09s}
.gbento{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
@media (max-width:460px){.gbento{grid-template-columns:repeat(2,minmax(0,1fr))}}
.gbto{border:1px solid var(--line);border-radius:16px;background:var(--row);color:inherit;padding:10px 11px;min-height:76px;display:grid;align-content:space-between;gap:4px;text-align:start;min-width:0}
.gbto .gl{font-size:12px;color:var(--muted);display:flex;align-items:center;justify-content:space-between;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gbto .gv{font:800 22px/1.1 var(--f-display);color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gbto .gs{font-size:11.5px;color:var(--muted);display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.gspark-wrap{display:grid;gap:10px}
.gspark{width:100%;height:auto;display:block;overflow:visible}
.gspark .ln{fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--len,600);stroke-dashoffset:0;animation:gspdraw .75s ease-out}
@keyframes gspdraw{from{stroke-dashoffset:var(--len,600)}}
.gspark .pt{fill:var(--surface);stroke:var(--accent);stroke-width:2;cursor:pointer;transition:transform .2s var(--spring)}
.gspark .pt.off{fill:var(--muted);stroke:none;opacity:.55}
.gspark .pt.on{fill:var(--accent);stroke:var(--ink);stroke-width:2;opacity:1}
.gspark .hit{fill:transparent;cursor:pointer}
.gstkrow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.gstkbox{background:var(--tint);border:1px solid var(--line);border-radius:14px;padding:9px 11px;display:grid;gap:4px;align-content:start}
.gstkbox .gl{font-size:12px;color:var(--muted)}.gstkbox .gv{font:800 20px/1.1 var(--f-display);display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.gtally{display:inline-flex;align-items:center;gap:5px;vertical-align:middle}
.gtally svg{height:16px;width:auto;display:block}.gtally line{stroke:var(--accent);stroke-width:2;stroke-linecap:round}
.gstkbox.wide{grid-column:1/-1;color:inherit;font:inherit;text-align:start;min-width:0}
.gnzw{position:relative}.gnzo{display:grid;gap:4px;width:100%;border:0;background:none;padding:0;color:inherit;font:inherit;text-align:start;min-width:0}
.gnza{position:absolute;top:0;right:0;min-height:44px;padding:0 12px;border:0;background:none;color:var(--accent);font-size:13px;font-weight:600}
.gnzt{display:grid;gap:8px}.gnzt .gv{font:800 26px/1.1 var(--f-display);display:flex;align-items:baseline;gap:7px;flex-wrap:wrap}.gnzt .gv small{font-size:14px;font-weight:600;letter-spacing:0;color:var(--muted)}
.gtal{display:grid;grid-template-columns:repeat(auto-fill,36px);gap:9px 8px}.gtal svg{display:block;width:36px;height:29px}
.gtal path{fill:none;stroke:color-mix(in srgb,var(--muted) 38%,transparent);stroke-width:1.5;stroke-linecap:round}.gtal path.on{stroke:var(--accent);stroke-width:2.5}
.gtal path.draw{stroke-dasharray:1.02;animation:gstroke .6s ease-out both}@keyframes gstroke{from{stroke-dashoffset:1.02}to{stroke-dashoffset:0}}
.gnzm .gtal{display:inline-block;vertical-align:middle;margin-right:9px}.gnzm .gtal svg{width:30px;height:24px}
.gach{display:grid}.gachr{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:11px;align-items:center;padding:9px 0}.gachr+.gachr{border-top:1px solid var(--line)}
.gachr>i{font-style:normal;font-size:18px;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--accent-soft);border:1px solid var(--accent-line)}
.gachr b{display:block;font-size:14.5px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}.gachr small{font-size:12.5px;color:var(--muted)}.gachr>small{white-space:nowrap}
@media (prefers-reduced-motion:reduce){.gtal path.draw{animation:none!important}}
.gfc-hd{display:grid;grid-template-columns:68px minmax(0,1fr);gap:12px;align-items:center}
.gfc-ring{position:relative;width:68px;height:68px;display:grid;place-items:center}
.gfc-ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.gfc-ring circle{fill:none;stroke-width:6.5}.gfc-ring .trk{stroke:var(--track)}
.gfc-ring .arc{stroke:var(--bar);stroke-linecap:round;stroke-dasharray:var(--c);stroke-dashoffset:var(--o);animation:gwrr .8s ease-out}
.gfc-ring b{position:relative;font:800 15px/1 var(--f-display);font-variant-numeric:tabular-nums}
.gfc-meta{display:grid;gap:4px;min-width:0}
.grow-bar{grid-column:2;height:4px;border-radius:99px;background:var(--track);overflow:hidden;margin-top:4px}.grow-bar i{display:block;height:100%;border-radius:99px;background:var(--bar);transform-origin:left;transform:scaleX(var(--p))}
.gbadges{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.gbadge{border:1px solid var(--line);border-radius:16px;background:var(--tint);color:inherit;padding:11px 6px 9px;display:grid;gap:4px;justify-items:center;align-content:start;text-align:center;min-width:0}
.gbadge[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
.gbadge b{font-size:13px;line-height:1.2;overflow-wrap:anywhere;margin-top:3px}.gbadge small{font-size:11.5px;color:var(--muted);line-height:1.25;font-variant-numeric:tabular-nums}
/* Milestone coins: pure CSS metal (sheen + knurled edge) in three quiet tiers; a locked one is a plain disc with a slim progress ring. No blur here. */
.coin{--m:var(--accent);--hi:color-mix(in srgb,var(--m) 42%,#F4F8FC);--lo:color-mix(in srgb,var(--m) 58%,#18212E);position:relative;isolation:isolate;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;font-size:23px;line-height:1}
.coin.slate{--m:var(--muted)}.coin.sand{--m:var(--sand)}
.coin i{font-style:normal}
.coin::before,.coin::after{content:"";position:absolute;border-radius:50%}
.coin::before{inset:0;z-index:-2;background:repeating-conic-gradient(var(--lo) 0 3deg,var(--hi) 3deg 6deg);box-shadow:0 5px 10px -5px rgba(8,12,18,.6)}
.coin::after{inset:3.5px;z-index:-1;background:radial-gradient(circle,color-mix(in srgb,var(--m) 62%,var(--surface)) 0 44%,transparent 66%),conic-gradient(from 215deg,var(--lo),var(--m) 40deg,var(--hi) 80deg,var(--m) 125deg,var(--lo) 180deg,var(--m) 220deg,var(--hi) 262deg,var(--m) 305deg,var(--lo));box-shadow:inset 0 0 0 1px var(--hi),inset 0 0 0 2.5px var(--lo)}
.coin.lock::before{box-shadow:none;background:conic-gradient(var(--accent) calc(var(--p)*1turn),var(--track) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4.5px),#fff calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 4.5px),#fff calc(100% - 4px))}
.coin.lock::after{inset:7px;background:var(--tint2);box-shadow:inset 0 1px 0 var(--edge)}
.coin.lock i{filter:grayscale(.6);opacity:.8}
/* A new entry flies from its box to its row, then the row glows once. A win gets one soft ring and eight flecks. Only transform and opacity move. */
.gflyp{position:absolute;z-index:120;pointer-events:none;height:36px;display:flex;align-items:center;padding:0 14px;border-radius:999px;border:1px solid var(--accent-line);background:color-mix(in srgb,var(--glass-solid) 84%,transparent);box-shadow:var(--glass-shadow);color:var(--ink);font-size:14px;font-weight:600;will-change:transform,opacity}
.gflyp span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gland{position:relative}.gland>.gglow{position:absolute;inset:0;border-radius:inherit;background:var(--accent-soft);box-shadow:inset 0 0 0 1px var(--accent-line);pointer-events:none;opacity:0}
.gburst{position:fixed;z-index:110;width:0;height:0;pointer-events:none}
.gburst>*{position:absolute;border-radius:50%;opacity:0}
.gburst b{width:104px;height:104px;left:-52px;top:-52px;border:2px solid var(--accent);background:radial-gradient(closest-side,transparent 45%,var(--accent-soft));animation:gbloom .65s cubic-bezier(.25,.5,.4,1)}
.gburst i{width:6px;height:6px;left:-3px;top:-3px;background:var(--accent);box-shadow:0 0 7px var(--accent);animation:gfleck .65s cubic-bezier(.25,.5,.4,1)}
@keyframes gbloom{from{opacity:.95;transform:scale(.18)}to{opacity:0;transform:scale(1)}}
@keyframes gfleck{0%{opacity:0;transform:rotate(var(--a)) translateX(10px)}25%{opacity:1}to{opacity:0;transform:rotate(var(--a)) translateX(var(--r)) scale(.4)}}
/* Voice typing */
.gmic{position:relative;flex:none;width:44px;min-width:44px;height:44px;min-height:44px;align-self:center;padding:0;border-radius:14px;border:1px solid var(--edge);background:var(--tint);font-size:18px;line-height:1}
.gmic[aria-pressed="true"]{background:var(--accent);border-color:var(--accent)}
.gmic[aria-pressed="true"]::after{content:"";position:absolute;inset:-1px;border-radius:inherit;border:2px solid var(--accent);pointer-events:none;animation:gmicp 1.4s ease-out infinite}
@keyframes gmicp{from{opacity:.8;transform:scale(1)}to{opacity:0;transform:scale(1.28)}}
@media (prefers-reduced-motion:reduce){.gflyp,.gburst{display:none}.gmic::after{animation:none!important}}
@media (prefers-reduced-transparency:reduce){.gflyp{background:var(--glass-solid)}.coin.lock::after{background:var(--sunk)}}
/* Date, Hijri day and the three pills share one line; if his numbers or his text size need more room, the pills drop below. */
.gfacts{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 8px;font-size:13px;font-weight:600;color:var(--muted)}.gfacts>span{white-space:nowrap}
.gpills{display:flex;gap:5px;margin-left:auto}
.gpl{position:relative;display:inline-flex;gap:4px;align-items:center;border:1px solid var(--line);border-radius:999px;background:var(--tint);color:var(--ink);min-height:32px;padding:3px 9px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.gpl::after{content:"";position:absolute;inset:-6px -2px}
.gpl.over{border-color:color-mix(in srgb,var(--sand) 55%,transparent)}
/* ---- Home (31 Dec, his picture): plain tinted cards without blur. One column on phones, two from 640 px, three from 1100 px. */
.hgrid{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}.hc{display:contents}.hgrid>*,.hc>*{min-width:0}
.hcard{background:var(--glass);border:1px solid var(--glass-line);box-shadow:var(--glass-shadow);border-radius:22px;padding:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-content:start}.hcard>*{min-width:0}
.o1{order:1}.o2{order:2}.o3{order:3}.o4{order:4}.o5{order:5}.o6{order:6}.o7{order:7}.o8{order:8}.o9{order:9}.o10{order:10}.o11{order:11}.hmore{order:20}
.hh2{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.hh2 h2{font-size:17px}.hh2 span{font-size:14px;color:var(--muted)}.hh2 button{border:0;background:none;color:var(--accent);font-size:14px;font-weight:700;min-height:32px;padding:0 2px}
.hhead{display:flex;justify-content:space-between;align-items:center;gap:12px}.hhead h1{font-size:24px;line-height:1.2}.hhead .hj{font-size:15px;color:var(--sand)}
.hring{display:flex;align-items:center;gap:10px;border:0;background:none;padding:0;color:inherit}.hring>span{font-size:13px;line-height:1.3;color:var(--muted);text-align:end}
.hring>i{position:relative;width:64px;height:64px;flex:none;font-style:normal}.hring svg{width:64px;height:64px;transform:rotate(-90deg);display:block}.hring circle{fill:none;stroke:var(--track);stroke-width:3.4}
.hring .arc{stroke:var(--accent);stroke-linecap:round;stroke-dasharray:100;transition:stroke-dashoffset .6s ease-out}.hring b{position:absolute;inset:0;display:grid;place-items:center;font-size:16px;font-variant-numeric:tabular-nums}
.hnow{border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 17%,var(--surface));border-radius:24px;padding:18px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.hnow .gdow{font-size:15px;font-weight:700;color:var(--accent)}.hnw{display:flex;gap:14px;align-items:center}.hnw>i{font-style:normal;font-size:46px;line-height:1}.hnw>div{min-width:0}
.hnw b{display:block;font:800 24px/1.15 var(--f-display);overflow-wrap:anywhere}.hnw small{display:block;font-size:15px;color:color-mix(in srgb,var(--ink) 72%,transparent);margin-top:3px}
.hbtn{display:flex;gap:10px}.hbtn button{flex:1;min-height:52px;border-radius:16px;border:1px solid var(--muted);background:transparent;font-size:16px;font-weight:600}.hbtn .gdone{flex:2;background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-size:17px;font-weight:700}
.hthen{font-size:15px}
.hnz{display:flex}.hnz button{flex:1;min-width:0;min-height:66px;padding:0;border:0;background:none;display:grid;justify-items:center;gap:6px;font-size:14px;font-weight:600}
.hnz i,.hdw i{font-style:normal;width:40px;height:40px;border-radius:50%;border:2px solid var(--muted);display:grid;place-items:center;font-size:18px;font-weight:800}.hnz .on i,.hdw i.on{background:var(--sand);border-color:var(--sand);color:var(--bg)}
.htiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.htiles button{position:relative;min-width:0;min-height:86px;padding:10px 4px 8px;border-radius:18px;border:1px solid var(--edge);background:var(--tint);display:grid;justify-items:center;align-content:center;gap:6px;font-size:13px;font-weight:600;line-height:1.2;text-align:center}
.htiles i{font-style:normal;font-size:26px;line-height:1}.htiles span{max-width:100%;overflow-wrap:anywhere}
.htiles em{position:absolute;top:7px;right:7px;width:18px;height:18px;border-radius:50%;border:1.5px solid var(--muted);font:800 12px/15px var(--f-body);color:var(--accent-ink)}
.htiles .on{background:color-mix(in srgb,var(--accent) 32%,transparent);border-color:var(--accent)}.htiles .on em{background:var(--accent);border-color:var(--accent)}
.htiles .cu{border-style:dashed;border-color:var(--sand)}.htiles .cu.on{background:color-mix(in srgb,var(--sand) 22%,transparent)}.htiles .cu.on em{background:var(--sand);border-color:var(--sand);color:var(--bg)}
.hlr{display:flex;align-items:center;gap:10px}.hlr>i{font-style:normal;font-size:22px}.hlr>b{flex:1;font-size:16px}.hlr>span{font-size:15px;color:var(--muted);font-variant-numeric:tabular-nums}.hlr>button{min-width:58px;min-height:44px;border-radius:14px;border:1px solid var(--muted);background:transparent;font-weight:700}
.hlu{justify-self:end;border:0;background:none;color:var(--muted);font-size:13px;min-height:36px;padding:0 4px}
.hinf button{border:0;background:none;padding:0}.hinf button,.hton{display:flex;gap:12px;align-items:center;width:100%;text-align:start;min-height:46px}.hinf i,.hton i{font-style:normal;font-size:24px}.hinf button>span,.hton>span{min-width:0}.hinf span>b,.hton b{display:block;font-size:16px;overflow-wrap:anywhere}.hinf small,.hton small{font-size:14px;color:var(--muted)}.hinf small b{font-weight:500}
button.hcard{text-align:start;color:inherit;width:100%}button.hton{display:flex;padding:16px}
.hpl{display:flex;gap:4px}.hpl i{flex:1;height:10px;border-radius:99px;background:var(--track)}.hpl i.on{background:var(--sand)}
.hwk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;align-items:end}.hwk span{display:grid;justify-items:center;gap:4px;font-size:13px;color:var(--muted)}.hwk b{font-size:13px;color:var(--ink);min-height:18px}.hwk i{width:100%;border-radius:6px 6px 2px 2px;background:var(--bar);display:block}.hwk i.z{height:3px;background:var(--track)}
.hdw{display:grid;grid-template-columns:72px repeat(7,minmax(0,1fr));gap:6px;align-items:center;justify-items:center;font-size:13px}.hdw i{width:26px;height:26px;font-size:13px}.hdw i.f{border-color:var(--track)}.hdw b{justify-self:start}.hdw span{color:var(--muted)}.hdw span.on{color:var(--ink);font-weight:800}
.hmore{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}.hmore>*{min-width:0}
.gpills .gpl{min-height:44px;padding:6px 12px;font-size:14px;flex:1;justify-content:center}.gpl span{font-weight:500;color:var(--muted)}.gpills{margin:0}
.gdeen{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin-top:12px;align-items:start}
@media (min-width:640px){.hgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.hc{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.hc3{grid-column:1/-1;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch}.hc3>.gstrip{grid-column:1/-1}
 .hmore{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr))}.gdeen{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:1100px){.hgrid{grid-template-columns:minmax(0,1.25fr) minmax(0,1.4fr) minmax(0,.95fr)}.hc3{grid-column:auto;grid-template-columns:minmax(0,1fr)}.htiles{grid-template-columns:repeat(4,minmax(0,1fr))}.hnw b{font-size:28px}.hnw>i{font-size:54px}}
/* Three countdowns in one row; a tap adds their names underneath, so nothing can overlap. */
.gcds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;border:0;background:none;color:inherit;padding:0;width:100%}
.gcds>span{display:grid;justify-items:center;align-content:center;min-height:44px;padding:5px 6px;border:1px solid var(--line);border-radius:16px;background:var(--row);font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}
.gcds small{font-size:12px;font-weight:500;color:var(--muted);text-align:center}
.gquick{display:flex;gap:6px;margin-top:2px}.gquick>button{flex:1 1 0;min-width:0;min-height:52px;display:grid;justify-items:center;align-content:center;gap:2px;border:1px solid var(--line);border-radius:14px;background:var(--row);color:inherit;padding:4px 2px;font-size:14px;font-weight:700}.gquick small{font-size:11.5px;font-weight:500;color:var(--muted);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gquick .on{background:var(--accent-soft);border-color:var(--accent-line)}
/* Focus goals and habits */
.gfocs,.ghabs{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:12px}
.gfh{font-size:14px;font-weight:700;color:var(--accent);padding:0 2px}
.gfg{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 10px;align-items:baseline;width:100%;border:1px solid var(--line);border-radius:16px;background:var(--row);color:inherit;padding:11px 12px;text-align:start}
.gfg b{font-size:15px;overflow-wrap:anywhere}.gfg em{font-style:normal;font-size:13px;font-weight:700;color:var(--accent);white-space:nowrap}
.gfg small{grid-column:1/-1;font-size:13px;color:var(--muted);overflow-wrap:anywhere}
.gfbar{grid-column:1/-1;height:6px;border-radius:999px;background:var(--track);overflow:hidden}.gfbar i{display:block;height:100%;border-radius:999px;background:var(--bar);transform-origin:left;transform:scaleX(var(--p))}
.ghcov summary{list-style:none;display:flex;justify-content:flex-end;align-items:center;min-height:32px;color:var(--muted);cursor:pointer}.ghcov summary::-webkit-details-marker{display:none}.ghcov summary i{font-style:normal;font-size:17px;padding:4px 8px}.ghcov .gsub{margin:0 0 6px}
.gstrip,.glink{display:flex;justify-content:space-between;gap:8px;align-items:center;width:100%;border:1px solid var(--line);border-radius:16px;padding:10px 13px;min-height:46px;background:var(--row);font-size:14px;font-weight:600;text-align:start}
.gstrip span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ghg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.ghg button{border:1px solid var(--line);border-radius:999px;min-height:46px;padding:4px 6px;background:var(--row);display:flex;gap:5px;align-items:center;font-size:12px;line-height:1.2;text-align:start}
.ghg .ghr{flex:0 0 18px;width:18px;height:18px;border-radius:50%;border:2px solid var(--accent);display:grid;place-items:center;font-size:12px;font-weight:800;color:var(--accent-ink)}.ghg .on .ghr{background:var(--accent)}
.ghg button.on{background:var(--accent-soft);border-color:var(--accent-line)}
.ghg button b{font-weight:600;min-width:0;overflow-wrap:anywhere}
.gsoon{border-radius:16px;border:1px solid var(--line);background:var(--row);padding:6px 13px}.gsoon summary{font-size:14px;font-weight:600;min-height:34px;display:flex;align-items:center;cursor:pointer}.gsoon .gsub{margin-top:6px}
.gnow.gin{gap:6px}
.ggro{margin:12px 0;padding:14px}
.gnzs{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0}.gnzs span{font-size:13px;border-radius:999px;padding:4px 9px;background:var(--tint2)}.gnzs span.d{color:var(--muted);text-decoration:line-through}.gnzs span.n{background:var(--accent-soft);box-shadow:inset 0 0 0 1px var(--accent-line);font-weight:700}
.gnz .gnzb .gtt small{font-weight:500;color:var(--muted)}
.gnzm{font-size:14px;font-weight:600;border-radius:12px;padding:7px 11px;background:var(--tint2)}.gnzm.ok{background:var(--accent-soft)}.gnzm.bad{background:color-mix(in srgb,var(--bad) 20%,transparent)}
.gflash{animation:gflash 1.2s ease 2}@keyframes gflash{50%{box-shadow:0 0 0 3px var(--accent)}}
/* ---- bottom sheets ---- */
.gsheet{position:fixed;inset:0;z-index:99;background:rgba(8,12,18,.6);display:flex;align-items:flex-end;justify-content:center;animation:fadeIn .2s ease-out}
.gsheetp{width:min(520px,100%);background:color-mix(in srgb,var(--glass-solid) 90%,transparent);-webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);border:1px solid var(--glass-line);border-bottom:0;border-radius:24px 24px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;grid-template-columns:minmax(0,1fr);gap:10px;box-shadow:var(--glass-shadow);animation:sheetUp .32s cubic-bezier(.2,.9,.3,1)}
.gring-sheet .gsheetp{max-height:86vh;overflow:auto}.gring-sheet .gfood{background:none;border:0;box-shadow:none;padding:0;margin:0;display:grid;gap:10px}
.gsheetp input{width:100%;font-size:16px;padding:10px 12px;border-radius:14px;border:1px solid var(--edge);background:var(--tint)}
.gsheetp label.gsub{display:grid;gap:4px}.gsheeth{display:flex;justify-content:space-between;align-items:center}
button.gx{display:inline-grid;place-items:center;gap:0;min-width:38px;min-height:38px;padding:0;border:0;background:var(--tint);border-radius:12px}
.gsheetb{display:grid;grid-template-columns:1fr 1fr;gap:8px}.gsheetb button,.gsheetp .gcancel{min-height:46px;border-radius:14px;border:1px solid var(--edge);background:var(--tint);font-weight:700;font-size:14px}
.gsheetb .primary{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}.gsheetp .gcancel{color:var(--bad)}
/* ---- Growth (the Goals view) ---- */
.gx .gcard{padding:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.gx h2{display:flex;align-items:center;gap:8px}
.gsub{font-size:13px;color:var(--muted)}
/* Week / Goals / Health / Reflect. The pill slides: only its transform changes. */
.gviews{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:4px;border-radius:18px;background:var(--glass);-webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);border:1px solid var(--glass-line);box-shadow:var(--glass-shadow)}
.gviews i{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/4);border-radius:14px;background:var(--accent-soft);border:1px solid var(--accent-line);transform:translateX(calc(100%*var(--i)));transition:transform .34s cubic-bezier(.22,1.2,.36,1)}
.gviews button{position:relative;border:0;background:none;min-height:44px;padding:4px 2px;font-size:14px;font-weight:700;color:var(--muted)}.gviews button[aria-selected="true"]{color:var(--ink)}
.gvbody{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.gnextstep{display:grid;gap:8px}.gsmall{justify-self:start;border:1px solid var(--edge);background:transparent;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;min-height:34px}
.gwkl{display:flex;flex-wrap:wrap;gap:6px}.gwkl>span{background:var(--tint2);border-radius:999px;padding:6px 11px;font-size:13px}.gwkl b{filter:saturate(.7)}
.gdwh{display:grid;grid-template-columns:38px 1fr 38px;gap:8px;align-items:center}.gdwh h2{font-size:16px;margin:0}.gdwh .gx:disabled{opacity:.3}
.gdwg{display:grid;grid-template-columns:84px repeat(7,minmax(0,1fr));gap:5px;align-items:center;margin:6px 0;font-size:12px}
.gdwd{text-align:center;color:var(--muted)}.gdwd.on{color:var(--accent);font-weight:800}.gdwt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gdwc{height:28px;border-radius:8px;border:0;background:var(--tint2);padding:0;font-size:12px;font-weight:700;color:var(--ink)}.gdwc.has{background:color-mix(in srgb,var(--c) var(--n),transparent)}
.gdwc.nolog{background:none;border:1px dashed var(--edge)}.gdwc.fut{background:none}
.gdwc.pend{background:none;border:1.5px solid var(--accent)}
.gmusth{font-size:14px;margin:4px 0 0}.gmust .gdwc{display:grid;place-items:center}
.gdwc.gak{background:none;font-size:15px}.gdwc.gak.bad{background:var(--slip);color:#fff;font-weight:800}
.gdwg.gmust{grid-template-columns:112px repeat(7,minmax(0,1fr))}
.gdwsel{background:var(--tint2);color:var(--ink);border-radius:12px;padding:8px 11px}
.gdwl{display:grid;gap:8px}.gdwday{background:var(--tint);border-radius:14px;padding:9px 11px}.gdwday.nolog{background:none;border:1px dashed var(--edge)}
.gdwchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.gdwchips span{font-size:12.5px;border-radius:999px;padding:4px 10px;border:1px solid color-mix(in srgb,var(--c) 42%,transparent);background:color-mix(in srgb,var(--c) 13%,transparent);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.gscore{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center}
.gscore .gbig{font:800 56px/1 var(--f-display);color:var(--accent)}
.gweek{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end}
.gweek div{display:grid;gap:3px;justify-items:center;font-size:11px;color:var(--muted)}
.gweek i{display:block;width:100%;max-width:26px;height:9px;border-radius:4px;background:var(--track)}.gweek i.on{background:var(--accent)}
.g4w{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.g4w i{aspect-ratio:1;border-radius:10px;background:var(--tint2);display:grid;place-items:center;font-style:normal;font-size:12px}
.gpix{display:grid;grid-template-columns:28px repeat(31,minmax(0,1fr));gap:2px;font-size:10px;color:var(--muted)}
.gpix i{display:block;aspect-ratio:1;border-radius:2px;background:var(--tint2)}
.gfocus{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))}
.gfc h2{margin-bottom:2px}
.gms{display:grid;gap:6px}.gms button{display:flex;gap:10px;align-items:center;text-align:start;border-radius:14px;min-height:44px;background:var(--tint)}
.gms button.on{border-color:var(--accent-line);background:var(--accent-soft)}
.gms .dot{width:14px;height:14px;flex:none;border:2px solid var(--edge)}.gms .on .dot{background:var(--accent);border-color:var(--accent)}
.grows{display:grid;gap:7px}
.grow{display:grid;grid-template-columns:28px minmax(0,1fr) 20px;column-gap:10px;align-items:center;text-align:start;border-radius:14px;padding:10px 12px;min-height:50px;background:var(--tint)}
.grow.on{border-color:var(--accent-line)}
.grow>span:first-child{grid-row:1/4;font-size:20px}.grow>b{font-size:15px}.grow>small{grid-column:2;color:var(--muted);font-size:12.5px}.grow>span:last-child{grid-row:1/4;grid-column:3;color:var(--muted)}
.gdet{border-radius:16px;padding:14px;background:var(--tint);display:grid;gap:9px}
.gtabs{display:flex;flex-wrap:wrap;gap:6px}
.gtabs button{border-radius:999px;padding:6px 12px;font-size:13px;min-height:34px;background:transparent;border-color:var(--edge)}
.gtabs button[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent-line)}
.gduas{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,100%),1fr));gap:10px}
.gdua{border-radius:16px;padding:13px 14px;background:color-mix(in srgb,var(--sand) 9%,transparent);border:1px solid color-mix(in srgb,var(--sand) 26%,transparent);display:grid;gap:6px}
.gdua .gde{font-size:24px}.gdua b{font:700 15px/1.3 var(--f-display)}.gdua small{color:var(--muted)}
.gdua button{justify-self:start;border-radius:999px;background:transparent;border-color:color-mix(in srgb,var(--sand) 45%,transparent);font-size:12.5px;min-height:34px;padding:5px 12px}
.gwall{display:flex;flex-wrap:wrap;gap:8px}
.gwall span{display:inline-flex;gap:6px;align-items:center;border-radius:999px;padding:6px 12px;background:var(--accent-soft);border:1px solid var(--accent-line);font-size:13px}
.gform{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}.gform input{width:100%}.gduaadd .gaddrow input{width:0}
.gsteps{display:grid;gap:8px}.gsteps .gquiet{color:var(--muted);font-size:12.5px}.gsteps .gaddrow input{width:0}
.gkcal{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:10px 12px;border-radius:14px;background:var(--tint2)}.gkcal b{font-size:15px}.gkcal span{font-size:12.5px;color:color-mix(in srgb,var(--ink) 65%,var(--muted))}
.gkrow{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;gap:6px;align-items:center;font-size:13px;margin-top:6px}.gkrow input{min-width:0}.gkrow small{color:var(--muted)}
.gfood .gaddrow input{width:0}.gfood .gaddrow input[type=number]{flex:0 0 118px;width:118px}.gflist{display:grid;gap:8px}
.gfrow{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px;font-size:14px;align-items:baseline}.gfrow b{font-size:13px;color:var(--muted)}.gfpast{grid-template-columns:minmax(0,1fr);gap:2px}
/* ---- Diary ---- */
.gseg{display:flex;background:var(--tint);border-radius:14px;padding:4px;gap:4px}.gseg button{flex:1;border:1px solid transparent;background:none;padding:8px 4px;border-radius:11px;font-weight:600;min-height:40px;color:var(--muted)}.gseg button.on{background:var(--accent-soft);border-color:var(--accent-line);color:var(--ink)}
.gdiary input,.gdiary textarea{width:100%;background:var(--tint);border:1px solid var(--edge);border-radius:14px;padding:10px 12px;font:inherit;color:inherit}
.gmore{border-radius:14px;padding:6px 12px;background:var(--tint)}.gmore summary{cursor:pointer;font-weight:600;min-height:34px;display:flex;align-items:center}
.gwins{display:grid;gap:6px;margin:6px 0}.gwin{display:flex;gap:8px;align-items:center;justify-content:space-between;background:var(--accent-soft);border:1px solid var(--accent-line);border-radius:14px;padding:8px 11px;font-weight:600}.gwin span{min-width:0;overflow-wrap:anywhere}.gwin .gx{background:none}
.gideas{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.gidea{border:1px dashed var(--edge);background:none;border-radius:999px;padding:6px 11px;font-size:13px;min-height:36px;max-width:100%;text-align:start}
.gdays{display:grid;gap:14px;margin-top:6px}.gday{border-left:3px solid var(--accent-line);padding-left:12px}.gdh{display:flex;justify-content:space-between;gap:8px;font-size:14px}.gday p{margin:4px 0;line-height:1.45;overflow-wrap:anywhere}.gday .gdl1{font-weight:600}
.gstat2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gstat2>div{background:var(--tint);border-radius:16px;padding:12px;text-align:center}.gstat2 b{display:block;font-size:30px}.gstat2 span{font-size:13px;color:var(--muted)}
.gmgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.gmgrid div{aspect-ratio:1;border-radius:10px;background:var(--tint);display:grid;place-items:center;font-size:16px}.gmgrid div.w{box-shadow:inset 0 0 0 2px var(--accent)}.gmgrid div.f{opacity:.45}
.gmood{display:flex;gap:8px;flex-wrap:wrap}
.gmood button{font-size:25px;border-radius:14px;padding:4px 10px;background:var(--tint)}
.gmood button[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent-line)}
/* ---- Muhasaba (left as it was) ---- */
.gmulock{display:flex;justify-content:space-between;align-items:center;width:100%;border:0;background:none;color:inherit;font-size:16px;font-weight:700;padding:2px 0;min-height:40px}
.gmuhead{display:flex;justify-content:space-between;align-items:center;gap:8px}
.gmu .gmuopts>button{border-color:var(--edge);color:inherit}.gmu .gmuopts>.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.gmutw{display:flex;gap:10px;align-items:center;border:0;border-radius:12px;padding:11px 12px;background:var(--accent-soft);color:inherit;font-size:14px;text-align:start;min-height:44px}
.gmutw .gbx{width:22px;height:22px;flex:0 0 22px;border-radius:7px;border:2px solid var(--accent);display:grid;place-items:center;color:var(--accent-ink);font-weight:900}.gmutw.on .gbx{background:var(--accent)}
.gmu input,.gmu textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--sunk);color:var(--ink)}
.gmuday{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:6px 0;border-bottom:1px solid var(--line)}.gmuday i{font-style:normal;color:var(--accent);white-space:nowrap}
button.gjump{border:1px solid var(--accent-line);border-radius:999px;font-weight:700;background:var(--accent-soft)}
.gphone{display:none}
@media (max-width:760px){.gphone{display:grid}.gx .gcard:has(.gpix){display:none}}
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

/* ---------- calm motion and glass (30 Dec, his ask). Everything here is self-contained: no window bridge, no extra sheet read. ---------- */
const gCalm = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/* Where the finger was, read before the redraw takes the tapped button away. */
const gTapAt = () => { const b = window.event?.target?.closest?.("button"); return b ? b.getBoundingClientRect() : null; };
/* Quick add: `draw` redraws the list with the new item's row marked data-fresh; a small glass pill then flies there from the box.
   A redraw or a view change takes the row off the page, which ends the flight at once. Resolves when it is over. */
const gFresh = x => GOALS.fresh === x && x != null;
let gFlight = null;
function gFly(src, item, text, draw) {
  const a = src?.getBoundingClientRect(); gFlight?.(); GOALS.fresh = item;
  try { draw(); } finally { GOALS.fresh = null; }
  const seen = e => !!e?.getClientRects().length, marks = [...document.querySelectorAll(".gsheet [data-fresh]"), ...document.querySelectorAll("[data-fresh]")];
  const row = marks.map(e => seen(e) ? e : e.closest("details")?.querySelector("summary")).find(seen); /* folded away: land on the line that holds it */
  if (!row || !a?.width || gCalm() || !row.animate) return Promise.resolve();
  const b = row.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return Promise.resolve();
  return new Promise(done => {
    const w = Math.min(240, a.width), x = a.left + scrollX, y = a.top + scrollY + (a.height - 36) / 2, dx = Math.min(b.left + 6, innerWidth - w - 8) - a.left, dy = b.top + (b.height - 36) / 2 - (a.top + (a.height - 36) / 2);
    const pill = gh("div", { class: "gflyp", "aria-hidden": "true", style: `left:${x}px;top:${y}px;max-width:${w}px` }, gh("span", { class: wrCls(text), dir: "auto", text }));
    const anims = []; let over = false, glow = null;
    const end = () => { if (over) return; over = true; if (gFlight === end) gFlight = null; anims.forEach(n => n.cancel()); pill.remove(); glow?.remove(); row.classList.remove("gland"); done(); };
    const watch = () => { if (over) return; if (!row.isConnected || !seen(row)) end(); else requestAnimationFrame(watch); };
    gFlight = end; document.body.append(pill);
    const fly = pill.animate([{ opacity: 0, transform: "translate3d(0,0,0) scale(.96)" }, { opacity: 1, offset: .12 },
      { opacity: 1, transform: `translate3d(${dx * .8}px,${dy * .8 - 10}px,0) scale(1)`, offset: .7 }, { opacity: 0, transform: `translate3d(${dx}px,${dy}px,0) scale(.97)` }], { duration: 640, easing: "cubic-bezier(.35,.25,.3,1)", fill: "both" });
    anims.push(fly);
    fly.onfinish = () => {
      if (over) return; pill.remove(); glow = gh("span", { class: "gglow", "aria-hidden": "true" }); row.classList.add("gland"); row.append(glow);
      anims.push(row.animate([{ transform: "scale(1)" }, { transform: "scale(1.012)", offset: .35 }, { transform: "scale(1)" }], { duration: 480, easing: "ease-out" }));
      const g = glow.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 480, easing: "ease-out" }); anims.push(g); g.onfinish = end;
    };
    requestAnimationFrame(watch);
  });
}
/* A win: five catch-up Namaaz complete, a step of a focus goal, or the day's last habit or last to-do. One quiet ring, eight flecks, gone in 0.65 s. */
function gBurst(at) {
  if (!at?.width || gCalm()) return;
  const box = gh("div", { class: "gburst", "aria-hidden": "true", style: `left:${at.left + at.width / 2}px;top:${at.top + at.height / 2}px` }, gh("b"),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => gh("i", { style: `--a:${k * 45 + (k % 2 ? 9 : -6)}deg;--r:${k % 2 ? 44 : 58}px` })));
  document.body.append(box); setTimeout(() => box.remove(), 640);
}
/* Voice typing for to-dos, groceries and food only. Never add it to Muhasaba or the Diary: Chrome sends the sound to Google.
   The words go into the box as typed text (dirty, so redraws keep them); only his own tap on Add saves them. */
let gMicOn = null;
const gMicShow = k => document.querySelectorAll('[data-mic="' + k + '"]').forEach(b => { const on = gMicOn?.k === k; b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Listening. Tap to stop" : "Speak instead of typing"); });
function gMicStop(k) { const m = gMicOn; if (!m || (k && m.k !== k)) return; gMicOn = null; try { m.rec.abort(); } catch {} gMicShow(m.k); }
function gMic(inp) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, k = inp.dataset.k;
  if (!SR || document.featurePolicy?.allowsFeature?.("microphone") === false) return null; /* an embedded page without the microphone gets no dead button */
  const on = gMicOn?.k === k;
  return gh("button", { class: "gmic", type: "button", "data-mic": k, "aria-pressed": String(on), "aria-label": on ? "Listening. Tap to stop" : "Speak instead of typing", title: "Speak instead of typing (Chrome sends the sound to Google)", text: "🎤", onclick: () => {
    if (gMicOn?.k === k) { try { gMicOn.rec.stop(); } catch { gMicStop(); } return; } /* stop() still hands over the last words */
    gMicStop();
    const box = () => [...document.querySelectorAll('[data-k="' + k + '"]')].find(e => e.getClientRects().length), rec = new SR(), me = { k, rec }, had = (box()?.value || "").trim();
    rec.lang = navigator.language || "en-GB"; rec.interimResults = true; rec.continuous = false;
    rec.onresult = e => {
      if (gMicOn !== me) return; const el = box(); if (!el) return gMicStop();
      const said = [...e.results].map(r => r[0].transcript).join("").trim(); if (!said) return;
      el.value = (had ? had + " " : "") + said; if (el.maxLength > 0) el.value = el.value.slice(0, el.maxLength); el.dataset.dirty = "1";
    };
    rec.onerror = e => { if (gMicOn === me && /not-allowed|service-not-allowed|audio-capture|network/.test(e.error)) gBanner("warn", e.error === "network" ? "Voice typing needs the internet. Type it instead." : "The microphone is blocked. Allow it for this site in your browser, or type it instead."); };
    rec.onend = () => { if (gMicOn === me) { gMicOn = null; gMicShow(k); } };
    gMicOn = me; try { rec.start(); } catch { gMicOn = null; } gMicShow(k);
  } });
}
/* Curved-edge glass (Chrome only): the backdrop bends inward along a rounded bevel. One SVG filter per card size, kept in #glassDefs, only on
   outer cards, never inside another blurred one. Everywhere else, and above LENS.max px, the cards keep the plain CSS blur. */
const LENS = { sel: ".gsky,.glist,.gfocs,.ghabs,.ggro,.gx .gcard,.gviews,.dock", outer: ".card,.glass,.gsheetp,header.top,.quick,.cal", max: 1500, bend: 36, bevel: 22, n: 0, maps: new Map(), seen: new Set(), wait: 0, ro: null };
const gLensOk = () => !!window.CSS?.supports?.("backdrop-filter", "url(#a)") && /Chrome\//.test(navigator.userAgent) && !matchMedia("(prefers-reduced-transparency: reduce)").matches;
const gLensQueue = () => { LENS.wait ||= requestAnimationFrame(gLensPass); };
function gLensStart() {
  if (LENS.ro || !window.ResizeObserver || !window.CSS?.supports?.("backdrop-filter", "url(#a)")) return;
  LENS.ro = new ResizeObserver(gLensQueue);
  const main = document.querySelector("main"); if (main) new MutationObserver(gLensQueue).observe(main, { childList: true, subtree: true });
  matchMedia("(prefers-reduced-transparency: reduce)").addEventListener?.("change", gLensQueue);
  gLensQueue();
}
const gLensOff = e => { if (e.dataset.lens) { delete e.dataset.lens; e.classList.remove("lens"); e.style.removeProperty("backdrop-filter"); } };
function gLensPass() {
  LENS.wait = 0;
  const ok = gLensOk(), both = LENS.sel + "," + LENS.outer, cards = [...document.querySelectorAll(LENS.sel)].filter(e => !e.parentElement?.closest(both));
  LENS.seen.forEach(e => { if (!e.isConnected) { LENS.ro.unobserve(e); LENS.seen.delete(e); } });
  cards.forEach(e => { if (!LENS.seen.has(e)) { LENS.seen.add(e); LENS.ro.observe(e); } });
  /* all reads first, then all writes, so the page is laid out once */
  const size = ok ? cards.map(e => [e, e.offsetWidth, e.offsetHeight, Math.round(parseFloat(getComputedStyle(e).borderTopLeftRadius)) || 0]) : [], used = new Set();
  if (!ok) cards.forEach(gLensOff);
  size.forEach(([e, w, h, r]) => {
    if (!w || !h) { if (e.dataset.lens) used.add(e.dataset.lens); return; } /* on a hidden view: keep what it had */
    if (h > LENS.max) return gLensOff(e);
    const blur = e.matches(".dock") ? 8 : 12, key = [w, h, r, blur].join("_"), m = LENS.maps.get(key) || gLensMake(key, w, h, r, blur); used.add(key);
    if (!m.ready) return gLensOff(e); /* the pass after its picture has loaded puts it on */
    if (e.dataset.lens !== key) { e.dataset.lens = key; e.classList.add("lens"); e.style.setProperty("backdrop-filter", `url(#${m.id}) saturate(1.35)`); }
  });
  LENS.maps.forEach((m, key) => { if (!used.has(key)) { m.node.remove(); LENS.maps.delete(key); } });
}
/* Red and green say how far each pixel's backdrop is taken from, left-right and up-down; mid grey (the middle of the card) means not at all. */
function gLensMake(key, w, h, r, blur) {
  const ns = "http://www.w3.org/2000/svg", mk = (n, at, ...kids) => { const e = document.createElementNS(ns, n); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  let defs = document.getElementById("glassDefs");
  if (!defs) { defs = mk("svg", { id: "glassDefs", width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" }); document.body.append(defs); }
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2), cv = document.createElement("canvas"), bev = Math.min(LENS.bevel, w / 2, h / 2); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"), im = x.createImageData(W, H), d = im.data; r = Math.min(r, w / 2, h / 2);
  for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 4) {
    const px = (i + .5) * w / W - w / 2, py = (j + .5) * h / H - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r, mx = Math.max(qx, 0), my = Math.max(qy, 0), l = Math.hypot(mx, my);
    const inside = r - l - Math.min(Math.max(qx, qy), 0), t = Math.max(0, Math.min(1, 1 - inside / bev)), m = 127 * t * t; /* t: 1 at the rim, 0 where the bevel ends */
    const nx = l ? mx / l : qx > qy ? 1 : 0, ny = l ? my / l : qx > qy ? 0 : 1;
    d[o] = 128 - Math.sign(px) * nx * m; d[o + 1] = 128 - Math.sign(py) * ny * m; d[o + 2] = 128; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const href = cv.toDataURL(), id = "lens" + ++LENS.n, box = { x: 0, y: 0, width: w, height: h };
  const node = mk("filter", { id, ...box, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" }, mk("feGaussianBlur", { in: "SourceGraphic", stdDeviation: blur, result: "soft" }),
    mk("feImage", { href, ...box, preserveAspectRatio: "none", result: "bevel" }), mk("feDisplacementMap", { in: "soft", in2: "bevel", scale: LENS.bend, xChannelSelector: "R", yChannelSelector: "G" }));
  const m = { id, node, ready: false }; LENS.maps.set(key, m); defs.append(node);
  const img = new Image(); img.onload = () => { m.ready = true; gLensQueue(); }; img.src = href; /* a page that refuses the picture keeps the plain blur */
  return m;
}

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
  const [g, h, l, d, j, td, nz, cu, hz, gr, fd, mu, st, sp, dl, md, sy, wk, nd] = r.map(x => x?.payload?.values || []);
  /* DONE LOG (25 Dec, his way to rebuild goals from real days): DATE | TIME | WHAT HE DID | NOTE | TYPE | MUST DO ID | STATUS (blank = done, "missed") | MISSED ID, one item a row. Rows marked "undone" in NOTE stay in the sheet but are hidden. */
  GOALS.doneLog = (dl || []).map((v, i) => ({ row: i + 2, day: gParseDay(v[0]), time: String(v[1] || "").trim(), what: String(v[2] || "").trim(), note: String(v[3] || "").trim(), type: String(v[4] || "").trim() || "Other", must: String(v[5] || "").trim().toLowerCase(), status: String(v[6] || "").trim().toLowerCase(), missed: String(v[7] || "").trim().toLowerCase() })).filter(x => x.day && x.what && !/^undone\b/i.test(x.note));
  /* MUST DO (his non-negotiables, 25 Dec): ID | EMOJI | HABIT | DAYS A WEEK (blank = not set) | NOTE | ORDER. A day counts only from a DONE LOG row whose column F names the ID. */
  GOALS.must = (md || []).map(v => ({ id: String(v[0] || "").trim().toLowerCase(), e: v[1] || "•", name: String(v[2] || "").trim(), per: String(v[3] ?? "").trim() === "" ? null : +v[3] || 0, ord: +v[5] || 99 })).filter(x => x.id && x.name).sort((a, b) => a.ord - b.ord);
  /* STUDY: DATE | LANG | MINUTES | TOPIC | NOTE. WEEKLY: WEEK_START | TARGET_1..3 | REVIEW, the last row for a week wins. null = the tab couldn't be read. */
  GOALS.study = r[16] ? sy.map(v => ({ day: gParseDay(v[0]), lang: String(v[1] || "").trim() || "Study", min: Math.round(gNumber(v[2])) || 0 })).filter(x => x.day && x.min > 0) : null;
  GOALS.weekly = r[17] ? new Map(wk.map(v => [gParseDay(v[0]), [v[1], v[2], v[3]].map(x => String(x || "").trim())]).filter(x => x[0])) : null;
  /* NAMAAZ DAILY: DATE | NAMAAZ | DONE 1/0. Only grows; the last row for a day and Namaaz wins. Fajr is not kept here: it is the "fajr" must-do. null = the tab couldn't be read. */
  GOALS.nzDaily = r[18] ? new Map(nd.map(v => [gParseDay(v[0]) + "|" + String(v[1] || "").trim(), String(v[2] ?? "").trim() === "1"])) : null;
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
  GOALS.habits = h.map(v => ({ id: v[0], emoji: v[1] || "✅", name: v[2] || v[0], covers: v[3] || "", color: /^#[0-9a-f]{6}$/i.test(v[5] || "") ? v[5] : "var(--accent)" })).filter(x => x.id);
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
  const ranges = ["GOALS!A2:M", "HABITS!A2:F", "'HABIT LOG'!A2:C", "DUAS!A2:D", "JOURNAL!A2:H", "TODO!A2:D", "NAMAAZ!A2:E", "CATCHUP!A2:G", "HIFZ!A2:H", "GROCERY!A2:E", "FOOD!A2:F", "MUHASABA!A2:E", "SETTINGS!A2:C", "STEPS!A2:C", "'DONE LOG'!A2:H", "'MUST DO'!A2:F", "STUDY!A2:E", "WEEKLY!A2:E", "'NAMAAZ DAILY'!A2:C"];
  /* GOALS decides whether this account may see the page; a missing side tab only leaves that part empty. */
  const r = await Promise.all(ranges.map((range, i) => gCall("get_values", { range }).catch(e => { if (i === 0) throw e; return null; })));
  gParse(r);
  gHealthSteps(); /* not awaited: Google Health never holds up the page */
}
/* Steps from Google Health (website only, after his tap on "Count steps automatically"). A typed number for a day wins. */
function gHealthSteps() {
  const H = window.ledgerSteps; if (!H || !H.on()) return;
  H.days(14).catch(() => H.days(7)).then(m => /* 14 days: the Week in Review looks back over last week */ { GOALS.autoSteps = m; GOALS.stepsErr = ""; gRenderSteps(); })
    .catch(e => { GOALS.stepsErr = gStepsWhy(e); gRenderSteps(); });
}
const gStepsWhy = e => /disabled|not been used|SERVICE_DISABLED/i.test(e?.message || "") ? "api"
  : /profile|not found|NOT_FOUND|ACCOUNT_NOT_LINKED|not linked/i.test(e?.message || "") ? "profile"
  : e?.code === "denied" ? "denied" : e?.message === "busy" ? "" : "other";
/* The steps box stands in Health and in the sheet on Today; "sheet-" keeps their ids and typed text apart. */
function gRenderSteps() {
  gRenderRings();
  ["", "sheet-"].forEach(pre => { const old = document.getElementById(pre + "gSteps"); if (!old) return; const a = document.activeElement;
    if (old.contains(a) && a?.tagName === "INPUT" && a.value) return; old.replaceWith(gStepsBox(gIso(gToday()), pre)); });
}
const gDone = (day, id) => GOALS.log.get(day + "|" + id) === true;

/* Today shows the calendar line, so this month is read at the start, not only when he opens Calendar. */
function gCalQuiet() { if (typeof calLoad === "function") calLoad(gToday()).catch(() => {}); }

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
  gCalQuiet();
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
    grid.after(gh("div", { class: "gdeen", id: "gDeen", "data-v": "deen" }));
  }
  try { if (localStorage.getItem("tab") === "myday") showTab("myday"); } catch {}
  if (typeof calMount === "function") calMount();
  /* The app opens on Today (his ask, 24 Dec), unless he already tapped a button while it was loading. */
  if (typeof showView === "function") showView(window.viewPicked ? document.body.dataset.view : "today");
  gRender();
  gLensStart();
  gJump(); addEventListener("hashchange", gJump);
}
/* #week-review (Monday reminder) opens the Week in Review. Links from the My Day widget: #namaaz opens Today on that row, #sabak and #hifz open their sheet, #diary opens tonight's page. */
function gJump() {
  if (location.hash === "#week-review") {
    try { history.replaceState(null, "", location.pathname + location.search); } catch {} /* so a reload, or the same link again, works as expected */
    GOALS.sheet?.close(); gSetView("week"); if (typeof showView === "function") showView("goals");
    WR.off = null; gRender(); if ((GOALS.must || []).length) gReviewOpen();
    return;
  }
  const to = { "#namaaz": ["today", "gNz"], "#sabak": ["today", "gSb"], "#hifz": ["today", "gHz"], "#diary": ["goals", "gDiary"] }[location.hash];
  if (!to) return;
  if (to[1] === "gDiary") { GOALS.diaryTab = "tonight"; gSetView("reflect"); }
  if (typeof showView === "function") showView(to[0]);
  gRender();
  if (to[1] === "gHz") gHifzSheet(); else if (to[1] === "gSb") gSabakSheet();
  const go = (n = 0) => { const el = document.getElementById(to[1]); if (!el) return n < 20 && setTimeout(() => go(n + 1), 300);
    el.scrollIntoView({ block: "center" }); el.classList.add("gflash"); setTimeout(() => el.classList.remove("gflash"), 2400); };
  go();
}

/* ---------- rendering ---------- */
/* The tick just made pops once; redraws in the next moments still show it, later ones don't. */
const gPop = key => { GOALS.pop = { key, at: Date.now() }; };
const gPopCls = key => GOALS.pop?.key === key && Date.now() - GOALS.pop.at < 320 ? " pop" : "";
function gOpen(id) {
  if (typeof showView === "function") showView("goals"); else showTab("myday");
  if (id) { GOALS.sel = id; gSetView("goals"); }
  gRender();
  requestAnimationFrame(() => { const t = id && document.getElementById("g-" + id); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - (document.querySelector("header.top")?.offsetHeight || 0) - 8, behavior: "smooth" }); });
}
/* Short habit names for the Today grid (audit 22 Dec). */
const gShort = { fajr: "Fajr", namaaz: "Namaaz", quran: "Qur'an", study: "German", health: "Body", akhlaaq: "Akhlaaq" };
const gWeek = id => { let n = 0; for (let k = 0; k < 7; k++) if (gDone(gIso(gDayAdd(gToday(), -k)), id)) n++; return n; };
const FOCUS = ["g02", "g03"]; /* his two focus goals; both show a bar (27 Dec, his ask) */
/* Where the sun is between Sihori and Maghrib, 0..1, and the sky colour for that hour. */
function gSkyPos(nowD, tt) {
  if (!tt) return { f: null, tone: "night" };
  const a = +tt.sehri, b = +tt.maghrib, t = +nowD, f = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a);
  const tone = t < a || t > b + 36e5 ? "night" : t < +tt.rise + 36e5 ? "dawn" : t > b - 36e5 ? "dusk" : "day";
  return { f, tone, up: t > a && t < b };
}
/* Odometer digit roll (standalone in goals.js so the Claude artifact needs no extra window bridge). */
const gRollPrev = new Map();
/* M T W T F S S. The hidden marks behind each letter tell app-lang.js which day it is (T and S are there twice). */
/* The recap picture is a drawing, so its words are translated here. */
const gSay = t => typeof LANG === "undefined" ? t : LANG.say(String(t));
const WD7 = [..."MTWTFSS"].map((l, k) => l + "\u200b".repeat(k + 1)), gWd = d => WD7[((typeof d === "string" ? new Date(d + "T12:00") : d).getDay() + 6) % 7];
function gRoll(text, key) {
  const s = String(text ?? ""), calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const old = key ? gRollPrev.get(key) : null;
  if (key) gRollPrev.set(key, s);
  if (calm || old === s || !/\d/.test(s)) return s;
  const wrap = gh("span", { class: "roll", "aria-label": s }), reels = [];
  let di = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      const target = +ch, from = old ? (target + 8) % 10 : 0;
      const track = gh("span", { class: "rt", style: `--v:${from};--d:${Math.min(180, di * 28)}ms` }, ...[0,1,2,3,4,5,6,7,8,9].map(n => gh("i", { text: String(n) })));
      reels.push([track, target]);
      wrap.append(gh("span", { class: "rd", "aria-hidden": "true" }, track));
      di++;
    } else wrap.append(gh("span", { class: "rs", "aria-hidden": "true", text: ch }));
  }
  requestAnimationFrame(() => requestAnimationFrame(() => reels.forEach(([tr, v]) => tr.style.setProperty("--v", String(v)))));
  return wrap;
}
/* Five-group tally marks (Tidemark-inspired): compact SVG strokes for small weekly counts. */
function gTally(n) {
  const k = Math.max(0, Math.round(n || 0)); if (!k) return gh("span", { class: "gsub", text: "–" });
  const shown = Math.min(k, 20), groups = Math.ceil(shown / 5), w = groups * 24 - 4;
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${w} 16`); svg.setAttribute("aria-hidden", "true");
  const ln = (x1, y1, x2, y2) => { const e = document.createElementNS(ns, "line"); e.setAttribute("x1", x1); e.setAttribute("y1", y1); e.setAttribute("x2", x2); e.setAttribute("y2", y2); svg.append(e); };
  for (let g = 0; g < groups; g++) {
    const rem = Math.min(5, shown - g * 5), ox = g * 24;
    for (let i = 0; i < Math.min(4, rem); i++) ln(ox + 2 + i * 4.5, 2.5, ox + 2 + i * 4.5, 13.5);
    if (rem === 5) ln(ox + 0.5, 13, ox + 17, 3);
  }
  return gh("span", { class: "gtally", role: "img", "aria-label": String(k) }, svg, k > 20 ? gh("small", { class: "gsub", text: "+" + (k - 20) }) : null);
}
/* The whole catch-up list as tally marks, five to a bundle (28 Dec, his yes): a faint stroke is waiting, a bright one is prayed. The strokes lean a
   little, always the same way for the same number, so they look drawn by hand. The one just marked draws itself in; a redraw carries on from there. */
function gTallyMarks(list, label) {
  const ns = "http://www.w3.org/2000/svg", box = gh("span", { class: "gtal", ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" }) }), wob = (n, k) => Math.sin(n * 12.9 + k * 4.7) * .9;
  const now = GOALS.nzDraw, late = now ? Date.now() - now.at : 1e9;
  for (let g = 0; g < list.length; g += 5) {
    const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 30 24"); svg.setAttribute("aria-hidden", "true");
    list.slice(g, g + 5).forEach((x, i) => {
      const w = k => wob(x.n, k), at = (a, b) => a.toFixed(1) + " " + b.toFixed(1), e = document.createElementNS(ns, "path"), cx = 5.5 + i * 6;
      e.setAttribute("d", i < 4 ? "M" + at(cx + w(1), 3 + w(2)) + "Q" + at(cx + w(3) * 1.4, 12) + " " + at(cx + w(4), 21 + w(5)) : "M" + at(2, 18.5 + w(1)) + "Q" + at(15, 12.5 + w(2) * 1.6) + " " + at(28, 5 + w(3)));
      e.setAttribute("pathLength", "1");
      const draw = x.done && now?.n === x.n && late < 600;
      e.setAttribute("class", (x.done ? "on" : "") + (draw ? " draw" : "")); if (draw) e.style.animationDelay = -late + "ms";
      svg.append(e);
    });
    box.append(svg);
  }
  return box;
}
/* The count with its picture. Used in the catch-up list and on Goals > Week, which passes only the bundles to draw (`part`) when the list is long. */
function gNzTally(note, part) {
  const all = GOALS.namaaz, k = all.filter(x => x.done).length;
  return gh("div", { class: "gnzt" }, gh("div", { class: "gv" }, gRoll(String(k), "nz-all"), gh("small", { text: "of " + all.length + " prayed" + (note ? " · " + note : "") })), gTallyMarks(part || all, k + " of " + all.length + " prayed"));
}
/* Goals > Week: a list over 60 shows one row, six bundles around the one he is filling, until "Show all". The catch-up list always shows everything. */
const NZ_LONG = 60, NZ_ROW = 30;
function gNzWeek(week) {
  const all = GOALS.namaaz, long = all.length > NZ_LONG, i = all.findIndex(x => !x.done), at = i < 0 ? all.length : i;
  const from = Math.max(0, Math.min(Math.floor(at / 5) * 5 - 10, Math.ceil(all.length / 5) * 5 - NZ_ROW));
  const box = gh("div", { class: "gstkbox wide gnzw" }, gh("button", { class: "gnzo", type: "button", onclick: gNamaazSheet }, gh("span", { class: "gl", text: "🕌 Catch-up Namaaz" }),
    gNzTally(week + " this week", long && !GOALS.nzAll ? all.slice(from, from + NZ_ROW) : null)));
  if (long) box.append(gh("button", { class: "gnza", type: "button", "aria-expanded": String(!!GOALS.nzAll), "aria-label": GOALS.nzAll ? "Show fewer tally marks" : "Show all " + all.length + " tally marks", text: GOALS.nzAll ? "Show less" : "Show all",
    onclick: () => { GOALS.nzAll = !GOALS.nzAll; const b = gNzWeek(week); box.replaceWith(b); b.querySelector(".gnza").focus({ preventScroll: true }); } }));
  return box;
}
/* Ambient Midnight Horizon layer inside Today's sky card: pure SVG + CSS transform/opacity, zero nested blur. */
function gSkyHorizon() {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 360 46"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("class", "gsky-wave"); svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", "M0 24 Q45 10 90 24 T180 24 T270 24 T360 24 L360 46 L0 46 Z");
  p.setAttribute("fill", "var(--sky)"); svg.append(p);
  const stars = gh("div", { class: "gsky-stars" },
    gh("i", { style: "left:14%;top:18%" }), gh("i", { style: "left:44%;top:12%" }),
    gh("i", { style: "left:76%;top:22%" }), gh("i", { style: "left:88%;top:14%" }));
  return gh("div", { class: "gsky-amb", "aria-hidden": "true" }, gh("div", { class: "gsky-glow" }), stars, svg);
}
const gArcPt = f => { const x = 6 + 88 * f, u = (x - 50) / 44; return [x, 26 - 20 * (1 - u * u)]; };
function gSkyArc(tt) {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), mk = (n, at) => { const e = document.createElementNS(ns, n); for (const k in at) e.setAttribute(k, at[k]); return e; };
  svg.setAttribute("viewBox", "0 0 100 30"); svg.setAttribute("class", "garc"); svg.setAttribute("aria-hidden", "true");
  svg.append(mk("path", { d: "M6 26 Q50 -14 94 26", class: "path", "stroke-width": 1.5, fill: "none", "stroke-dasharray": "3 4" }),
    mk("circle", { id: "gSkyHalo", r: 7.5 }), mk("circle", { id: "gSkyDot", r: 3.8 }));
  gSkyMove(svg, tt);
  return svg;
}
function gSkyMove(root, tt) {
  const dot = root.querySelector ? root.querySelector("#gSkyDot") : null; if (!dot) return;
  const { f } = gSkyPos(new Date(), tt), [x, y] = gArcPt(f ?? 0);
  dot.setAttribute("cx", x.toFixed(1)); dot.setAttribute("cy", y.toFixed(1));
  const halo = root.querySelector("#gSkyHalo"); if (halo) { halo.setAttribute("cx", x.toFixed(1)); halo.setAttribute("cy", y.toFixed(1)); }
}
/* His ask 25 Dec: the dates that matter now, not the next month. Dates live in the private settings (FASTS, EXIT_DAY, VISA_END).
   He reads pictures: only the icon and the days. A tap writes each name under its own number; another tap takes them away. */
function gCdList(t0) {
  const W = typeof window !== "undefined" ? window : {}, get = (n, f) => { try { return f(); } catch { return W[n]; } };
  const fasts = get("FASTS", () => FASTS) || [], ram = fasts.find(f => /ramadan/i.test(f.name));
  const list = [ram && ["🌙", "Ramadan", ram.start], ["✈️", "Exit", get("EXIT_DAY", () => EXIT_DAY)], ["🛂", "Visa ends", get("VISA_END", () => VISA_END)]]
    .filter(x => x && x[2] instanceof Date && !isNaN(x[2]));
  return list.map(([e, n, d]) => ({ e, n, d, k: Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t0) / 864e5) }));
}
function gCountdowns(t0) {
  const list = gCdList(t0).map(x => [x.e, x.n, x.d]); if (!list.length) return null;
  const days = d => gCdList(t0).find(x => x.d === d).k;
  const left = k => k > 0 ? k + "d" : k === 0 ? "today" : "passed", on = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return gh("button", { class: "gcds", "aria-expanded": String(!!GOALS.cdNames), "aria-label": list.map(([, n, d]) => n + ": " + left(days(d)) + ", " + on(d)).join(". ") + ". Tap to show or hide the names.",
    onclick: e => { GOALS.cdNames = !GOALS.cdNames; e.currentTarget.replaceWith(gCountdowns(t0)); } },
    ...list.map(([e, n, d]) => gh("span", {}, gh("span", {}, gh("i", { text: e }), " ", gRoll(left(days(d)), "cd-" + n)), GOALS.cdNames ? gh("small", { text: n }) : null)));
}
/* The sky card in words: the last time and the next one, with the sun between Sihori and Maghrib. */
function gSkyLine() {
  const nowD = new Date(), t0 = gToday(), tt = gTimes(t0), tm = gTimes(gDayAdd(t0, 1));
  if (!tt) return gh("div", { class: "gtimes", id: "gTimes" }, gh("span", { class: "gsub", text: "Mumineen times not set for today" }));
  const left = d => { const m = Math.max(1, Math.ceil((d - nowD) / 6e4)); return (m >= 60 ? Math.floor(m / 60) + " h " : "") + (m % 60 ? m % 60 + " min" : ""); };
  const side = (text, d, nx) => gh("span", { class: "gts" + (nx ? " nx" : "") }, gh("small", { text }), gh("b", { text: d ? gHM(d) : "–" }));
  const [a, b] = nowD < tt.sehri ? [side("🥣 Sihori ends in " + left(tt.sehri), tt.sehri, 1), side("🌇 Maghrib", tt.maghrib)]
    : nowD < tt.maghrib ? [side("🥣 Sihori ended", tt.sehri), side("🌇 Maghrib in " + left(tt.maghrib), tt.maghrib, 1)]
    : [side("🌇 Maghrib was", tt.maghrib), side(tm ? "🥣 Sihori ends in " + left(tm.sehri) : "🥣 Sihori: no time yet", tm?.sehri, 1)];
  return gh("div", { class: "gtimes", id: "gTimes" }, a, gSkyArc(tt), b);
}
/* Every minute: only line 1 is redrawn, so nothing he is typing is touched. A new day, and the end of Sihori, redraw once. */
function gSkyTick() {
  const line = document.getElementById("gTimes");
  if (!line) return;
  if (GOALS.skyDay && (GOALS.skyDay !== gIso(gToday()) || GOALS.mustDay !== gMustDay())) { if (!gTyping()) { gRender(); gCalQuiet(); } return; }
  line.replaceWith(gSkyLine());
  const dn = document.getElementById("gDoNow"); if (dn && !dn.contains(document.activeElement)) dn.replaceWith(gDoNow()); /* sunrise and Maghrib change the order */
  const sky = document.getElementById("gSky"); if (sky) sky.dataset.tone = gSkyPos(new Date(), gTimes(gToday())).tone;
}
/* Daily must-dos, one tap to tick (appends to DONE LOG) and one tap to undo (marks NOTE "undone" and clears col F, never deletes). */
/* His must-do day ends when Sihori ends, not at midnight (the reports count it that way too), so a tick at 01:00 belongs to the evening before.
   Without a timetable for the day it falls back to the calendar day. */
function gMustDay(nowD = new Date()) { const t0 = gToday(), tt = gTimes(t0); return gIso(tt && nowD < tt.sehri ? gDayAdd(t0, -1) : t0); }
/* The clock time of a tick. After midnight it names the date, as the log always has: "00:51 (31 Dec)" in a row dated 30 Dec. */
const gMustTime = (day, d = new Date()) => gHM(d) + (day === gIso(d) ? "" : " (" + d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ")");
const gMustToday = (m, today) => [...(GOALS.doneLog || [])].reverse().find(x => x.day === today && x.must === m.id && x.status !== "missed" && !/^undone\b/i.test(x.note || ""));
function gMustType(m) {
  if (m.id === "hifz") return "Hifz · Jadid"; /* new verses; Murajaah is its own must-do since 31 Dec, and older hifz rows carry its type */
  const prev = [...(GOALS.doneLog || [])].reverse().find(x => x.must === m.id && x.type && x.type !== "Other");
  if (prev) return prev.type;
  const s = (m.id + " " + m.name).toLowerCase();
  if (/hifz|murajaah|juz|jadid/.test(s)) return "Hifz · Murajaah";
  if (/walk|step|gym|body|run|water|sleep|exercise/.test(s)) return "Body";
  if (/study|german|arabic|sabak|sabaq|read|class|tajweed/.test(s)) return "Study";
  if (/family|call|khidmat|parent/.test(s)) return "Family & Khidmat";
  return "Ibadat";
}
/* Sheets may show a typed "09:05" as "9:05" or "09:05:00". */
const gSameTime = (a, b) => { const n = t => String(t || "").trim().replace(/^0(?=\d:)/, "").replace(/^(\d+:\d\d):00$/, "$1"); return !n(b) || n(a) === n(b); };
async function gMustUndoRow(rec) {
  const r = await gCall("get_values", { range: "'DONE LOG'!A" + rec.row + ":F" + rec.row });
  const v = r?.payload?.values?.[0] || [];
  const same = v.length && gParseDay(v[0]) === rec.day && String(v[2] || "").trim() === rec.what &&
    String(v[5] || "").trim().toLowerCase() === rec.must &&
    gSameTime(v[1], rec.time) &&
    !/^undone\b/i.test(String(v[3] || "").trim());
  if (!same) throw Object.assign(new Error("changed"), { changed: true });
  const old = String(v[3] || "").trim(); /* a row written from his own words keeps them after "undone" */
  await gCall("update_values", { range: "'DONE LOG'!D" + rec.row + ":F" + rec.row, values: [["undone" + (old ? " · " + old : ""), v[4] ?? rec.type, ""]] });
  rec.note = "undone"; rec.must = "";
}
function gMustTick(m, today) {
  const log = GOALS.doneLog || (GOALS.doneLog = []), existing = gMustToday(m, today), at = gTapAt();
  if (existing) {
    const idx = log.indexOf(existing);
    if (idx >= 0) log.splice(idx, 1);
    gRender();
    if (!existing.row) { existing.wantUndo = true; return; } /* still appending: the queued append chains straight into undo once row is known */
    gEnqueue(() => gMustUndoRow(existing)).catch(e => {
      if (!log.includes(existing)) log.splice(Math.min(idx >= 0 ? idx : log.length, log.length), 0, existing);
      gRender();
      if (typeof banner === "function") gBanner("err", e?.changed ? "That row changed in the sheet, so it wasn't undone." : "Couldn't undo " + m.name + ". Try again.");
    });
    return;
  }
  const rec = { row: 0, day: today, time: gMustTime(today), what: m.name, note: "", type: gMustType(m), must: m.id, status: "", missed: "" };
  log.push(rec); gPop(m);
  if ((GOALS.must || []).length && GOALS.must.every(x => gMustToday(x, today))) gBurst(at);
  gRender();
  gEnqueue(async () => {
    const res = await gCall("append_values", { range: "'DONE LOG'!A1", values: [[rec.day, rec.time, rec.what, "", rec.type, rec.must]] });
    const mr = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
    if (mr) rec.row = +mr[1];
    else {
      const r = await gCall("get_values", { range: "'DONE LOG'!A2:F" });
      const vals = r?.payload?.values || [];
      for (let i = vals.length - 1; i >= 0; i--) {
        const v = vals[i];
        if (gParseDay(v[0]) === rec.day && gSameTime(v[1], rec.time) && String(v[2] || "").trim() === rec.what && String(v[5] || "").trim().toLowerCase() === rec.must) { rec.row = i + 2; break; }
      }
    }
    if (!rec.row) throw new Error("row not found");
    if (rec.wantUndo) await gMustUndoRow(rec);
  }).catch(e => {
    if (rec.wantUndo && rec.row) {
      if (!log.includes(rec)) log.push(rec);
      gRender();
      if (typeof banner === "function") gBanner("err", e?.changed ? "That row changed in the sheet, so it wasn't undone." : "Couldn't undo " + m.name + ". Try again.");
      return;
    }
    gDrop(log, rec); gRender();
    if (typeof banner === "function") gBanner("err", "Couldn't save " + m.name + ". Try again.");
  });
}
/* ---------- Home (31 Dec, his picture): date and ring, sky, Do now, Namaaz, must-dos, learning, today in words ---------- */
/* Names as he reads them on the widget: [Do now, tile]. Others lose the part in brackets or after ":". */
const MUST_SAY = { fajr: ["Fajr Namaaz", "Fajr"], khazaain: ["Khazaain page", "Khazaain page"], quran: ["1 page Qur'an", "1 page Qur'an"], hifz: ["Hifz, new verses", "Hifz, new"], iqtebasaat: ["Iqtebasaat page", "Iqtebasaat"], teeth: ["Brush your teeth", "Teeth, twice"] };
const gMustName = (m, k = 0) => MUST_SAY[m.id]?.[k] || m.name.split(/[(:,]/)[0].trim();
const gDayName = day => new Date(day + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
/* Open must-dos, the widget's order: after sunrise Fajr and Adiyat go last, after Maghrib teeth come first. "Later" moves one back for this visit only; nothing is saved. */
function gMustOpen() {
  const nowD = new Date(), day = gMustDay(nowD), tt = gTimes(gToday()), eve = day !== gIso(gToday());
  if (GOALS.later?.day !== day) GOALS.later = { day, n: 0, at: {} };
  const rank = m => (eve || (tt && nowD > tt.rise)) && (m.id === "fajr" || m.id === "adiyat") ? 2 : (eve || (tt && nowD > tt.maghrib)) && m.id === "teeth" ? -1 : 0, late = m => GOALS.later.at[m.id] || 0;
  return (GOALS.must || []).filter(m => !gMustToday(m, day)).sort((a, b) => late(a) - late(b) || rank(a) - rank(b) || a.ord - b.ord);
}
function gMustSub(m) {
  if (m.id === "hifz") { const x = GOALS.hifz.find(h => !h.done); if (x) return "Next: Surah " + x.name + (x.part ? ", " + x.part : ""); }
  if (m.id === "teeth") { const tt = gTimes(gToday()); return tt && new Date() > tt.maghrib ? "Second time, in the evening" : "Morning and evening"; }
  return { murajaah: "Recite from memory", tajweed: "5 minutes, listen and recite" }[m.id] || "One of your " + GOALS.must.length + " daily must-dos";
}
function gHomeHead(t0, day) {
  const must = GOALS.must || [], n = must.filter(m => gMustToday(m, day)).length, today = gIso(t0), fast = gFastToday(t0);
  const hijri = typeof calHijri === "function" ? calHijri(t0) : fast ? fast.day + " " + fast.f.name.split(" ")[0] : "";
  const off = 100 - (must.length ? n / must.length * 100 : 0), was = GOALS.ringOff ?? 100; GOALS.ringOff = off;
  const ring = gh("i", {}), word = day === today ? "must-dos" : "must-dos " + gDayName(day);
  ring.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.9"/>' + (n ? '<circle class="arc" cx="18" cy="18" r="15.9" pathLength="100"/>' : "") + "</svg>";
  const arc = ring.querySelector(".arc"); if (arc) { arc.style.strokeDashoffset = was; requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = off; })); }
  ring.append(gh("b", { text: n + "/" + must.length }));
  return gh("div", { class: "hhead o1" }, gh("div", {}, gh("h1", { text: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }).replace(/^(\w+) /, "$1, ") }),
      gh("div", { class: "hj", text: [hijri, fast ? "fasting day" : ""].filter(Boolean).join(" · ") })),
    must.length ? gh("button", { class: "hring", type: "button", "aria-label": n + " of " + must.length + " " + word + " done. Opens the week.", onclick: gGoWeek }, gh("span", {}, word, gh("br"), "done"), ring) : null);
}
function gGoWeek() { gSetView("week"); if (typeof showView === "function") showView("goals"); gRender(); window.scrollTo({ top: 0 }); }
function gDoNow() {
  const open = gMustOpen(), day = gMustDay(), m = open[0], today = gIso(gToday()), t = m ? null : gTodoOpen(today)[0];
  const card = (icon, name, sub, ...rest) => gh("div", { class: "hnow o3", id: "gDoNow" }, gh("div", { class: "gdow", text: m || t ? "Do now" : "Today" }), gh("div", { class: "hnw" }, gh("i", { text: icon }), gh("div", {}, gh("b", { dir: "auto", class: t ? wrCls(t.task) : null, text: name }), gh("small", { text: sub }))), ...rest);
  if (m) return card(m.e, gMustName(m), gMustSub(m),
    gh("div", { class: "hbtn" }, gh("button", { class: "gdone", type: "button", "aria-label": "Done: " + gMustName(m), text: "✓ Done", onclick: () => gMustTick(m, day) }),
      open.length > 1 ? gh("button", { type: "button", "aria-label": "Later: " + gMustName(m) + ". Shows the next one, saves nothing", text: "Later", onclick: () => { GOALS.later.at[m.id] = ++GOALS.later.n; gRender(); } }) : null),
    gh("div", { class: "hthen", text: open.length > 1 ? "Then: " + open.slice(1, 3).map(x => x.e + " " + gMustName(x, 1)).join(" · ") : "This is the last one today" }));
  if (t) return card("📝", t.task, "To-do" + gFrom(t, today), gh("div", { class: "hbtn" }, gh("button", { class: "gdone", type: "button", "aria-label": "Done: " + t.task, text: "✓ Done", onclick: () => gTodoTick(t) }), gh("button", { type: "button", "aria-label": "Change: " + t.task, text: "Change", onclick: () => gTodoSheet(t) })));
  return card("🌟", (GOALS.must || []).length ? "All must-dos done" : "Nothing left for today", "Alhamdulillah");
}
/* The five Namaaz of the day (the day ends at Sihori, as for must-dos). Fajr is the "fajr" must-do itself, so one tap shows in both places. */
const NZ5 = ["Fajr", "Zuhr", "Asr", "Maghrib", "Isha"], gFajr = () => (GOALS.must || []).find(m => m.id === "fajr");
const gNzOn = (n, day) => n === "Fajr" && gFajr() ? !!gMustToday(gFajr(), day) : GOALS.nzDaily?.get(day + "|" + n) === true;
function gNzTap(n, day) {
  if (n === "Fajr" && gFajr()) return gMustTick(gFajr(), day);
  if (!GOALS.nzDaily) return gBanner("err", "The tab NAMAAZ DAILY couldn't be read, so nothing was saved. Tap Refresh and try again.");
  const key = day + "|" + n, on = !gNzOn(n, day), at = gTapAt(), map = GOALS.nzDaily, seq = (GOALS.nzSeq ||= new Map()), id = (seq.get(key) || 0) + 1;
  seq.set(key, id); map.set(key, on); if (on) gPop(key); if (NZ5.every(x => gNzOn(x, day))) gBurst(at); gRender();
  gEnqueue(() => gCall("append_values", { range: "'NAMAAZ DAILY'!A1", values: [[day, n, on ? 1 : 0]] }))
    .catch(() => { if (seq.get(key) === id) (GOALS.nzDaily || map).set(key, !on); gRender(); gBanner("err", "Couldn't save " + n + ". Try again."); });
}
function gNamaazToday(day) {
  const n = NZ5.filter(x => gNzOn(x, day)).length;
  return gh("div", { class: "hcard o4", id: "gNz5" }, gh("div", { class: "hh2" }, gh("h2", { text: "🕌 Namaaz " + (day === gIso(gToday()) ? "today" : gDayName(day)) }), gh("span", { text: n + " of 5 prayed" })),
    gh("div", { class: "hnz" }, ...NZ5.map(x => { const on = gNzOn(x, day);
      return gh("button", { type: "button", class: on ? "on" : "", "aria-pressed": String(on), "aria-label": x + (on ? ", prayed. Tap to undo" : ", open. Tap when prayed"), onclick: () => gNzTap(x, day) }, gh("i", { class: gPopCls(day + "|" + x).trim(), text: on ? "✓" : "" }), x); })));
}
/* The must-dos as tiles (Fajr is a circle above) and, dashed, one catch-up Namaaz from his list. */
function gMustTiles(day) {
  const must = (GOALS.must || []).filter(m => m.id !== "fajr"), today = gIso(gToday()), all = GOALS.namaaz || [], next = all.find(x => !x.done), last = [...all].reverse().find(x => x.done), cu = last?.on === day ? last : null;
  if (!must.length && !all.length) return null;
  const tile = (cls, on, icon, name, aria, onclick, pop, off) => gh("button", { type: "button", class: cls + (on ? " on" : ""), "aria-pressed": String(on), "aria-label": aria, disabled: off, onclick }, gh("i", { text: icon }), gh("span", { text: name }), gh("em", { class: pop, "aria-hidden": "true", text: on ? "✓" : "" }));
  return gh("div", { class: "hcard o5", id: "gMust" }, gh("div", { class: "hh2" }, gh("h2", { text: "Must-dos" + (day === today ? "" : " for " + gDayName(day) + ", until Sihori") }), gh("span", { text: "tap to tick" })),
    gh("div", { class: "htiles", role: "group", "aria-label": "Daily must-dos" }, ...must.map(m => { const on = !!gMustToday(m, day);
        return tile("", on, m.e, gMustName(m, 1), m.name + (on ? ", done. Tap to undo" : ", open. Tap to tick"), () => gMustTick(m, day), on ? gPopCls(m).trim() : ""); }),
      cu || next ? tile("cu", !!cu, "↺", "1 catch-up Namaaz", cu ? "Catch-up Namaaz #" + cu.n + " " + cu.name + " prayed today. Tap to undo" : "Catch-up Namaaz, next is #" + next.n + " " + next.name + ". Tap when prayed", () => gNamaazSet(cu || next, !cu, day), "", !!GOALS.nzBusy) : null));
}
/* German and Arabic minutes. Each +5 is its own STUDY row; Undo sets the row this visit just wrote to 0 minutes, it never deletes. */
function gLearn(day) {
  const list = (GOALS.study || []).filter(x => x.day === day), sum = f => list.filter(x => f(x.lang)).reduce((s, x) => s + x.min, 0), de = l => /german|deutsch/i.test(l), ar = l => /arab/i.test(l);
  const both = sum(l => de(l) && ar(l)), last = GOALS.studyLast?.day === day ? GOALS.studyLast : null;
  const row = (icon, lang, min) => gh("div", { class: "hlr" }, gh("i", { text: icon }), gh("b", { text: lang }), gh("span", { text: GOALS.study ? min + " min today" : "not loaded" }),
    gh("button", { type: "button", disabled: !GOALS.study, "aria-label": "Add 5 minutes of " + lang, text: "+5", onclick: () => gStudyAdd(lang, day) }));
  return gh("div", { class: "hcard o6", id: "gLearn" }, gh("div", { class: "hh2" }, gh("h2", { text: "📚 Learning" })), row("🇩🇪", "German", sum(l => de(l) && !ar(l))), row("✍️", "Arabic", sum(l => ar(l) && !de(l))),
    both ? gh("div", { class: "gsub", text: "And " + both + " min German and Arabic together" }) : null,
    last ? gh("button", { class: "hlu", type: "button", text: "↶ Undo +5 " + last.lang, onclick: () => gStudyUndo(last) }) : null);
}
async function gStudyUndoRow(x) {
  const v = x.row ? (await gCall("get_values", { range: "STUDY!A" + x.row + ":E" + x.row }))?.payload?.values?.[0] || [] : [];
  if (gParseDay(v[0]) !== x.day || String(v[1] || "").trim() !== x.lang || gNumber(v[2]) !== 5) throw new Error("changed");
  await gCall("update_values", { range: "STUDY!C" + x.row + ":E" + x.row, values: [[0, v[3] || "", "undone"]] });
}
function gStudyAdd(lang, day) {
  const x = { day, lang, min: 5, row: 0 }; GOALS.study.push(x); GOALS.studyLast = x; gRender();
  x.saved = gEnqueue(async () => {
    const res = await gCall("append_values", { range: "STUDY!A1", values: [[day, lang, 5, "", "+5 in the app"]] });
    const mr = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
    if (mr) x.row = +mr[1];
    else {
      const r = await gCall("get_values", { range: "STUDY!A2:E" });
      const vals = r?.payload?.values || [];
      for (let i = vals.length - 1; i >= 0; i--) {
        const v = vals[i];
        if (gParseDay(v[0]) === x.day && String(v[1] || "").trim() === x.lang && gNumber(v[2]) === 5) { x.row = i + 2; break; }
      }
    }
    if (!x.row) throw new Error("row not found");
    if (x.wantUndo) await gStudyUndoRow(x);
  });
  x.saved.catch(() => {
    if (x.wantUndo && x.row) {
      if (!GOALS.study.includes(x)) GOALS.study.push(x);
      gRender(); gBanner("err", "Couldn't undo the 5 minutes. Try again, or change the row in STUDY.");
      return;
    }
    gDrop(GOALS.study, x); if (GOALS.studyLast === x) GOALS.studyLast = null; gRender();
    gBanner("err", "Couldn't save 5 minutes of " + lang + ". Try again.");
  });
}
function gStudyUndo(x) {
  GOALS.studyLast = null; const shown = GOALS.study.includes(x) ? x : GOALS.study.find(y => y.day === x.day && y.lang === x.lang && y.min === 5); /* a reload replaces the objects */
  if (shown) gDrop(GOALS.study, shown); gRender();
  if (!x.row) { x.wantUndo = true; return; } /* still appending: the queued append chains straight into undo once row is known */
  gEnqueue(() => gStudyUndoRow(x)).catch(() => { if (shown && !GOALS.study.includes(shown)) GOALS.study.push(shown); gRender(); gBanner("err", "Couldn't undo the 5 minutes. Try again, or change the row in STUDY."); });
}
/* Today in words: one to-do, food money, the next milestone. */
function gHomeInfo(today) {
  const t0 = gToday(), open = gTodoOpen(today), t = open.find(x => x.day === today || /^TOP\b/i.test(x.note || "")), f = gFoodMonth(), eur = v => "€" + v.toFixed(2);
  const row = (icon, head, sub, onclick, at = {}, hCls = null) => gh("button", { type: "button", onclick, ...at }, gh("i", { text: icon }), gh("span", {}, gh("b", { dir: "auto", class: hCls }, head), gh("small", {}, ...[].concat(sub))));
  const n = new Date(), end = new Date(n.getFullYear(), n.getMonth() + 1, 0), days = end.getDate() - n.getDate() + 1;
  const next = gCdList(t0).filter(x => x.k >= 0).sort((a, b) => a.k - b.k)[0];
  return gh("div", { class: "hcard hinf o7", id: "gInfo" },
    row("📝", t ? t.task : "No to-do for today", t ? "To-do for today" : open.length ? open.length + " older ones are waiting" : "Tap to add one", () => document.getElementById("gTodos")?.scrollIntoView({ block: "center", behavior: gCalm() ? "auto" : "smooth" }), {}, t ? wrCls(t.task) : null),
    row("💶", f ? (f.left >= 0 ? eur(f.left) + " left for food this month" : eur(-f.left) + " over this month's food money") : "Food money is loading", f && f.left > 0 ? (days > 1 ? ["About ", gh("b", { style: "display:inline;font-size:inherit", text: eur(f.left / days) }), " a day, " + days + " days left"] : "Today is the last day of the month") : "Tap to open Money", () => typeof showView === "function" && showView("money"), { "data-ring": "food" }),
    next ? row(next.e, (next.n === "Ramadan" ? "Ramadan starts" : next.n) + (next.k ? " in " + next.k + " day" + (next.k > 1 ? "s" : "") : " today"), "Next milestone", () => { if (typeof showView === "function") showView("calendar"); }) : null);
}
function gHomeHifz() {
  const all = GOALS.hifz, next = all.find(x => !x.done); if (!all.length) return null;
  if (!next) return gh("button", { class: "hcard o9", type: "button", onclick: gHifzSheet }, gh("div", { class: "hh2" }, gh("h2", { text: "🧠 Hifz" })), gh("div", { class: "gsub", text: "Your whole list is memorised. Alhamdulillah." }));
  const su = new Map(); all.filter(x => x.juz === next.juz).forEach(x => su.set(x.no, (su.get(x.no) ?? true) && x.done)); const k = [...su.values()].filter(Boolean).length;
  return gh("button", { class: "hcard o9", type: "button", "aria-label": "Hifz, Juz " + next.juz + ": " + k + " of " + su.size + " surahs memorised. Opens Hifz.", onclick: gHifzSheet }, gh("div", { class: "hh2" }, gh("h2", { text: "🧠 Hifz" }), gh("span", { text: "Juz " + next.juz })),
    gh("div", { class: "hpl" }, ...[...su.values()].map(d => gh("i", { class: d ? "on" : "" }))), gh("div", { class: "gsub", text: k + " of " + su.size + " surahs memorised. Next: " + next.name + "." }));
}
function gHomeWeek(day) {
  const ids = new Set((GOALS.must || []).map(m => m.id)); if (!ids.size) return null;
  const d0 = new Date(day + "T12:00"), mon = gDayAdd(d0, -((d0.getDay() + 6) % 7)), days = WD7.map((l, k) => { const d = gIso(gDayAdd(mon, k)); return { l, d, n: new Set((GOALS.doneLog || []).filter(x => x.day === d && x.status !== "missed" && ids.has(x.must)).map(x => x.must)).size }; });
  return gh("button", { class: "hcard o10", type: "button", "aria-label": "Must-dos a day this week: " + days.filter(x => x.d <= day).map(x => gDayName(x.d) + " " + x.n).join(", ") + ". Opens the week.", onclick: gGoWeek }, gh("div", { class: "hh2" }, gh("h2", { text: "This week" }), gh("span", { text: "must-dos a day" })),
    gh("div", { class: "hwk" }, ...days.map(x => gh("span", {}, gh("b", { text: x.n || "" }), gh("i", { class: x.n ? "" : "z", style: x.n ? "height:" + Math.round(x.n / ids.size * 84) + "px" : "" }), x.l))));
}
function gHomeNight(today) {
  const wrote = GOALS.journal.some(j => j.day === today);
  return gh("button", { class: "hcard hton o11", type: "button", onclick: () => { GOALS.diaryTab = "tonight"; gSetView("reflect"); if (typeof showView === "function") showView("goals"); gRender(); document.getElementById("gDiary")?.scrollIntoView({ behavior: gCalm() ? "auto" : "smooth" }); } },
    gh("i", { text: "🌙" }), gh("span", {}, gh("b", { text: wrote ? "Tonight's page is saved" : "Tonight: close the day" }), gh("small", { text: wrote ? "Tap to read or change it" : "Write a few words in your diary" })));
}
const gRenderNow = gKept(function gRenderNow0() {
  const box = document.getElementById("gNow");
  if (!box) return;
  box.textContent = "";
  if (GOALS.err) { box.append(gh("div", { class: "gnl", text: "Today" }), gh("div", { text: "Couldn't read your goals sheet: " + GOALS.err })); return; }
  const t0 = gToday(), today = gIso(t0), day = gMustDay();
  const sky = gh("div", { class: "gsky o2", id: "gSky", "data-tone": gSkyPos(new Date(), gTimes(t0)).tone }, gSkyHorizon(), gSkyLine()), col = (c, ...k) => gh("div", { class: "hc " + c }, ...k.filter(Boolean));
  GOALS.skyDay = today; GOALS.mustDay = day;
  const strip = gTodayStrip(t0); strip?.classList.add("o8");
  box.append(...[gReviewPill()].filter(Boolean), gh("div", { class: "hgrid" },
    col("hc1", gHomeHead(t0, day), sky, gDoNow(), gLearn(day)),
    col("hc2", gNamaazToday(day), gMustTiles(day), gHomeNight(today)),
    col("hc3", gHomeInfo(today), strip, gHomeHifz(), gHomeWeek(day)),
    /* everything Today had before stays, below the new cards */
    gh("div", { class: "hmore" }, ...[gActions(today), gh("div", { class: "gnow" }, ...[gCountdowns(t0), gPills(today), gFocusToday(today), gHabits(today)].filter(Boolean))])));
});
/* The Deen page: the week's five Namaaz, his catch-up list, Hifz and sabaks. Same boxes and same saves as the sheets on Today. */
const gDeen = gKept(function gDeen0() {
  const box = document.getElementById("gDeen"); if (!box) return; box.textContent = "";
  if (GOALS.err) { box.append(gh("div", { class: "hcard" }, gh("h2", { text: "Deen" }), gh("div", { class: "gsub", text: "Couldn't read your goals sheet: " + GOALS.err }))); return; }
  const day = gMustDay(), d0 = new Date(day + "T12:00"), mon = gDayAdd(d0, -((d0.getDay() + 6) % 7)), days = [...Array(7)].map((_, k) => gIso(gDayAdd(mon, k)));
  const card = (title, body) => body ? gh("div", { class: "hcard" }, gh("h2", { text: title }), body) : null, now = gNamaazToday(day); now.id = "gNz5d"; now.classList.remove("o4");
  const week = gh("div", { class: "hdw", role: "img", "aria-label": "Namaaz this week: " + days.filter(d => d <= day).map(d => gDayName(d) + " " + NZ5.filter(n => gNzOn(n, d)).length + " of 5").join(", ") }, gh("span"), ...WD7.map((l, k) => gh("span", { class: days[k] === day ? "on" : "", text: l })),
    ...NZ5.flatMap(n => [gh("b", { text: n }), ...days.map(d => { const on = gNzOn(n, d); return gh("i", { class: on ? "on" : d > day ? "f" : "", text: on ? "✓" : "" }); })]));
  box.append(...[now, card("🗓️ Namaaz this week", gh("div", { style: "display:grid;gap:10px" }, week, gh("div", { class: "gsub", text: "An empty circle only means it wasn't ticked here." }))), card("↺ Catch-up Namaaz", gNamaazBox(gIso(gToday()))), card("🧠 Hifz", gHifzBox(gIso(gToday()))), card("🎧 Pending sabaks", gSabakBox())].filter(Boolean));
});
/* This month's own food money, or null until EXPENSES has arrived: an unread sheet must never look like a full budget.
   The artifact passes `rows` on window; if that is ever left out, this shows "€ –" instead of a wrong figure. */
function gFoodMonth() {
  try {
    if (typeof foodSpent !== "function" || typeof foodTarget !== "function" || typeof rows === "undefined" || !rows.length) return null;
    const n = new Date(), spent = foodSpent(n.getFullYear(), n.getMonth()), cap = foodTarget(); /* months count 0-11 here, like app-main (#1) */
    return isFinite(spent) && isFinite(cap) ? { spent, cap, left: cap - spent } : null;
  } catch { return null; }
}
/* Steps and calories today, in words. Food money has its own line in gHomeInfo. */
function gPills(today) {
  const fmt = v => Math.round(v).toLocaleString("en-GB"), row = gh("div", { class: "gpills", id: "gPills" });
  const pill = (key, icon, val, word, aria, onclick) => gh("button", { class: "gpl", type: "button", "aria-label": aria, onclick }, gh("i", { text: icon }), val ? gh("b", {}, gRoll(val, "pill-" + key)) : null, gh("span", { text: word }));
  const st = GOALS.steps.get(today) ?? (GOALS.autoSteps || {})[today], stT = GOALS.stepsTarget || 10000;
  row.append(pill("steps", "👣", st != null ? fmt(st) : "", st != null ? "steps today" : "Add steps", "Steps today: " + (st != null ? fmt(st) + " of " + fmt(stT) : "none yet") + ". Opens steps.", () => gSheet("👣 Steps today", () => gStepsBox(today, "sheet-"))));
  const kd = gKcalDay(today), kT = GOALS.kcalTarget || 2000;
  row.append(pill("kcal", "🍽️", kd.est ? fmt(kd.sum) : kd.n ? String(kd.n) : "", kd.est ? "kcal eaten" : kd.n ? "foods eaten" : "Add food", "Calories today: " + (kd.est ? "about " + fmt(kd.sum) + " of " + fmt(kT) : "none logged") + ". Opens the food diary.",
    () => gSheet("🍽️ Food today", () => { const c = gFoodCard("sheet-"); c.id = "gFoodSheet"; c.querySelector("h2")?.remove(); return c; })));
  return row;
}
/* Redraw only what shows food money: the ledger calls this after EXPENSES loads and after every save; steps from Google Health too.
   The Week card has no text boxes, so nothing typed can be lost. */
function gRenderRings() {
  if (!GOALS.habits) return;
  document.getElementById("gPills")?.replaceWith(gPills(gIso(gToday())));
  document.getElementById("gInfo")?.replaceWith(gHomeInfo(gIso(gToday())));
  document.getElementById("gBento")?.replaceWith(gBento());
}
if (typeof window !== "undefined") window.gRenderRings = gRenderRings;
/* The ledger calls this when receipts arrive, so an open Week in Review fills in its food figure and Recently achieved its food weeks. */
if (typeof window !== "undefined") window.gFoodReady = () => { if (GOALS.sheet?.build === wrDeck) gSheetRedraw(); document.getElementById("gAch")?.replaceWith(gAchieved()); };
const gFrom = (t, today) => t.day && t.day < today ? " · from " + t.day.slice(8) + "/" + t.day.slice(5, 7) : "";
/* His to-dos and the catch-up row, under the home cards. The first must-do or to-do itself stands in "Do now". */
const gTodoOpen = today => { const top = t => /^TOP\b/i.test(t.note || "") ? 0 : t.day === today ? 1 : 2; /* NOTE starting "TOP" = his urgent ones, then today's, then older ones */
  return GOALS.todo.filter(t => !t.done && (!t.day || t.day <= today)).sort((a, b) => top(a) - top(b) || (a.day || "").localeCompare(b.day || "")); };
function gActions(today) {
  const lead = gMustOpen().length ? null : gTodoOpen(today)[0], open = gTodoOpen(today).filter(t => t !== lead), done = GOALS.todo.filter(t => t.done && t.day === today);
  const box = gh("div", { class: "glist", id: "gTodos" }, gh("div", { class: "hh2" }, gh("h2", { text: "📝 To-dos" }), gh("span", { text: open.length ? open.length + " open" : "none open" })));
  const row = t => gh("div", { class: "gact", "data-fresh": gFresh(t) }, gh("span", { class: "gat" + (wrCls(t.task) ? " money" : ""), dir: "auto", text: t.task + gFrom(t, today) }),
    gh("button", { class: "gdone", "aria-label": "Done: " + t.task, text: "Done", onclick: () => gTodoTick(t) }), gEditBtn(t));
  const more = open.slice(3);
  box.append(...open.slice(0, 3).map(row));
  if (done.length || more.length) {
    const d = gh("details", { class: "gall" }, gh("summary", {}, gh("span", { class: GOALS.pop?.key?.task ? gPopCls(GOALS.pop.key).trim() : "", text: [done.length ? "✓ " + done.length + " done today" : "", more.length ? more.length + " more" : ""].filter(Boolean).join(" · ") })), gTodoRows([...more, ...done], today));
    if (GOALS.allOpen) d.open = true; d.ontoggle = () => { GOALS.allOpen = d.open; }; box.append(d);
  }
  box.append(gTodoAdd(today), ...[gNamaazRow(today)].filter(Boolean), ...gQuick(today));
  return box;
}
/* Catch-up Namaaz: only the next in his order can be marked, only the last can be undone. A tap on the words opens the whole box. */
function gNamaazRow(today) {
  const all = GOALS.namaaz || []; if (!all.length) return null;
  const next = all.find(x => !x.done), last = [...all].reverse().find(x => x.done), name = x => x.name + (x.qasr ? " (Qasr)" : "");
  const row = gh("div", { class: "gact" }, gh("button", { class: "gat", "aria-label": "Catch-up Namaaz" + (next ? ", next is number " + next.n + ", " + name(next) + ", of " + all.length : ", all prayed") + ". Opens the list.", onclick: gNamaazSheet },
      ...(next ? [gh("b", { text: "🕌 ↻ Next #" + next.n }), gh("small", { text: " " + name(next) })] : ["🕌 All " + all.length + " prayed. Alhamdulillah."])),
    last ? gh("button", { class: "gundo2", "aria-label": "Undo #" + last.n + " " + name(last), disabled: !!GOALS.nzBusy, text: "↶ Undo", onclick: () => gNamaazSet(last, false, today) }) : null,
    next ? gh("button", { class: "gpray", "aria-label": "Prayed: #" + next.n + " " + name(next), disabled: !!GOALS.nzBusy, text: "Prayed", onclick: () => gNamaazSet(next, true, today) }) : null);
  const m = GOALS.nzMsg; /* what happened to the last tap, so same-named prayers never look unchanged */
  /* the bundle of five the tapped prayer is in, so both Prayed and Undo show the stroke that changed */
  const g = m ? Math.floor(all.findIndex(x => x.n === m.n) / 5) * 5 : -1;
  return gh("div", { id: "gNz" }, row, m ? gh("div", { class: "gnzm " + (m.ok === false ? "bad" : m.ok ? "ok" : ""), role: "status" }, g >= 0 && m.ok !== false ? gTallyMarks(all.slice(g, g + 5)) : null, m.text) : null);
}
const gNamaazSheet = () => gSheet("🕌 Catch-up Namaaz", () => gNamaazBox(gIso(gToday())));
const gHifzSheet = () => GOALS.hifz.length && gSheet("📖 Hifz", () => { const b = gHifzBox(gIso(gToday())); b.id = "gHz"; return b; });
const gSabakSheet = () => gSabakBox() && gSheet("🎧 Pending sabaks", () => { const b = gSabakBox(); b.id = "gSb"; return b; });
/* The website's extras: Hifz, sabaks, grocery list, coming days (today first, his ask 22 Dec, so folded), diary. */
function gQuick(today) {
  const buy = GOALS.grocery.filter(x => !x.done).length, wrote = GOALS.journal.some(j => j.day === today), sb = GOALS.catchup.find(x => x.id === "c02");
  const soon = GOALS.todo.filter(t => !t.done && t.day > today && t.day <= gIso(gDayAdd(gToday(), 6))).sort((x, y) => x.day.localeCompare(y.day));
  const b = (icon, n, word, aria, onclick, open, fresh) => gh("button", { class: open ? "on" : "", "data-fresh": fresh, "aria-label": aria, "aria-expanded": open == null ? null : String(open), onclick }, gh("span", {}, gh("i", { text: icon }), n === "" ? null : " " + n), gh("small", { text: word }));
  const row = gh("div", { class: "gquick" }, /* a to-do for a later day lands on "Coming" */
    GOALS.hifz.length ? b("📖", "", "Hifz", "Hifz: opens the next surah", gHifzSheet) : null,
    sb ? b("🎧", sb.total != null ? Math.max(0, sb.total - sb.done) : "", "Sabaks", "Pending sabaks" + (sb.total != null ? ": " + Math.max(0, sb.total - sb.done) + " left" : ""), gSabakSheet) : null,
    b("🛒", buy, "Grocery", "Grocery list: " + buy + " to buy", () => typeof showView === "function" && showView("add")),
    b("📅", soon.length, "Coming", "Coming days: " + soon.length + " to-dos", () => { GOALS.soonOpen = !GOALS.soonOpen; gRender(); }, !!GOALS.soonOpen, soon.some(gFresh)),
    b("📔", wrote ? "✓" : "", "Diary", wrote ? "Diary: tonight's page saved" : "Diary: write tonight's line", () => { GOALS.diaryTab = "tonight"; gSetView("reflect"); if (typeof showView === "function") showView("goals"); gRender(); document.getElementById("gDiary")?.scrollIntoView({ behavior: "smooth" }); }));
  const list = GOALS.soonOpen ? gh("div", { class: "gsoon" }, gh("b", { text: "Coming days" }), soon.length ? null : gh("div", { class: "gsub", text: "Nothing planned for the next 6 days." }),
    ...soon.map(t => gh("div", { class: "gsoonr" }, gh("span", { class: "gsub" + (wrCls(t.task) ? " money" : ""), dir: "auto", text: new Date(t.day + "T12:00").toLocaleDateString("en-GB", { weekday: "short" }) + " · " + t.task }), gEditBtn(t)))) : null;
  return [row, list].filter(Boolean);
}
/* His two focus goals, as on the widget. Both show a bar (27 Dec). A tap opens the goal with its milestones. */
function gFocusToday(today) {
  const list = FOCUS.map(id => GOALS.goals.find(g => g.id === id)).filter(Boolean); if (!list.length) return null;
  return gh("div", { class: "gfocs" }, gh("div", { class: "gfh", text: "Focus goals" }), ...list.map(g => {
    const due = g.deadline ? gParseDay(g.deadline) : "", left = due ? Math.round((new Date(due + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5) : 0;
    const { of, k, p, unit } = gProgress(g);
    return gh("button", { class: "gfg", onclick: () => gOpen(g.id) }, gh("b", { dir: "auto", class: wrCls(g.title), text: g.emoji + " " + g.title }), left > 0 ? gh("em", { text: left + " d left" }) : null,
      of ? gh("span", { class: "gfbar", role: "img", "aria-label": k + " of " + of + " " + unit, style: "--p:" + Math.max(.02, p).toFixed(3) }, gh("i")) : null,
      gh("small", { dir: "auto", class: wrCls(g.next), text: "Next: " + (g.next || "set a next step") })); }));
}
/* Daily habits sit low (24 Dec, his ask): they have no goal or timeline yet, so they come after what he acts on. */
function gHabits(today) {
  const H = GOALS.habits; if (!H.length) return null;
  const grid = gh("div", { class: "ghg" });
  H.forEach(h => { const on = gDone(today, h.id), wk = gWeek(h.id);
    grid.append(gh("button", { class: on ? "on" : "", title: h.covers, "aria-pressed": on ? "true" : "false", "aria-label": h.name + (on ? ", done today" : ", not done yet") + ", " + wk + " of 7 this week", onclick: () => gTick(h.id, !on) },
      gh("span", { class: "ghr" + (on ? gPopCls(h.id) : ""), text: on ? "✓" : "" }), gh("b", { text: h.emoji + " " + (gShort[h.id] || h.name.split(/ [&,]/)[0]) }))); });
  return gh("div", { class: "ghabs" }, gh("div", { class: "gfh", text: "Daily habits · " + H.filter(h => gDone(today, h.id)).length + " of " + H.length }), grid,
    gh("details", { class: "ghcov" }, gh("summary", { "aria-label": "What each habit covers" }, gh("i", { text: "ⓘ" })),
      ...H.map(h => gh("div", { class: "gsub", dir: "auto", text: h.emoji + " " + h.name + (h.covers ? ": " + h.covers : "") })), gh("div", { class: "gsub", text: "Goals for these are still to be set." })));
}
/* One bottom sheet at a time; it redraws with Today after a save, unless he is typing in it. */
function gSheet(title, build, keepTyped) { /* keepTyped: unsaved typing waits in gStash after closing */
  document.querySelector(".gsheet.gring-sheet")?.remove();
  const body = gh("div", { class: "gsheetbody" }, build());
  const close = () => { const k = keepTyped ? gKeep() : null; GOALS.sheet = null; wrap.remove(); if (k) gRestore(k); gRender(); };
  const wrap = gh("div", { class: "gsheet gring-sheet", role: "dialog", "aria-modal": "true", "aria-label": title, onclick: e => { if (e.target === wrap) close(); } },
    gh("div", { class: "gsheetp" }, gh("div", { class: "gsheeth" }, gh("b", { text: title }), gh("button", { class: "gx", "aria-label": "Close", text: "✕", onclick: close })), body));
  GOALS.sheet = { body, build, close };
  document.body.append(wrap);
}
function gSheetRedraw() {
  const sh = GOALS.sheet; if (!sh || !sh.body.isConnected) return;
  const a = document.activeElement; if (sh.body.contains(a) && /^(INPUT|TEXTAREA)$/.test(a?.tagName || "") && a.value) return;
  sh.body.replaceChildren(sh.build());
}
/* Steps (25 Dec): one box, typed from his phone's step count; no health permission. */
function gStepsBox(today, pre = "") {
  const auto = GOALS.autoSteps || {}, typed = GOALS.steps.get(today), fromH = typed == null && auto[today] != null;
  const n = typed ?? auto[today], tgt = GOALS.stepsTarget, fmt = v => v.toLocaleString("en-GB");
  const inp = gh("input", { type: "number", inputmode: "numeric", min: 0, max: 100000, "data-k": pre + "steps", placeholder: n != null ? (fromH ? "Correct the count" : "Change steps") : "Steps so far", "aria-label": "Steps today" });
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
  return gh("div", { class: "gsteps", id: pre + "gSteps" },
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
/* To-dos: today's, plus older ones not done yet (they carry over), plus what was ticked today. */
function gTodoRows(list, today) {
  const box = gh("div", { class: "gtodo" });
  list.forEach(t => box.append(gh("div", { class: "gtrow", "data-fresh": gFresh(t) }, gh("button", { class: t.done ? "on" : "", "aria-pressed": t.done ? "true" : "false", onclick: () => gTodoTick(t) },
    gh("span", { class: "gbx" + (t.done ? gPopCls(t) : ""), text: t.done ? "✓" : "" }), gh("span", { class: "gtt" + (wrCls(t.task) ? " money" : ""), dir: "auto", text: t.task + (t.done ? "" : gFrom(t, today)) })), t.done ? null : gEditBtn(t))));
  return box;
}
/* Take one item back out after a failed save. A reload may already have replaced the list: then there is nothing to remove. */
const gDrop = (list, x) => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); };
function gTodoAdd(today, key) {
  /* Today / Tomorrow / Pick date, so a later to-do can be added right here. On a later Calendar day the chips are that day and the day after (#3). */
  const real = gIso(gToday()), realTmr = gIso(gDayAdd(gToday(), 1)), isNow = today === real;
  const tmr = gIso(gDayAdd(new Date(today + "T12:00"), 1));
  /* The Calendar box starts on the day shown and keeps its own choice; it never takes over the date picked on Today, or the other way round. */
  const cal = key === "cal"; if (cal && GOALS.calAdd?.from !== today) GOALS.calAdd = null;
  const kept = cal ? GOALS.calAdd?.day : GOALS.addDay;
  let day = kept && kept >= today ? kept : today;
  const nice = d => d === real ? "today" : d === realTmr ? "tomorrow" : new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const inp = gh("input", { type: "text", "data-k": key ? "todo-add-" + key : "todo-add", class: "gaddtxt", placeholder: "Add a to-do for " + nice(day), "aria-label": "Add a to-do", maxlength: 200 });
  const add = gh("button", { class: "gadd", text: "Add" });
  const pick = gh("input", { type: "date", class: "gpick", "aria-label": "Pick a date", min: today, value: day !== today && day !== tmr ? day : "" });
  const chips = gh("div", { class: "gchips" });
  const set = d => { day = d; if (cal) GOALS.calAdd = { from: today, day: d }; else GOALS.addDay = d === today ? "" : d; inp.placeholder = "Add a to-do for " + nice(d); draw(); };
  const draw = () => chips.replaceChildren(
    gh("button", { class: day === today ? "on" : "", "aria-pressed": String(day === today), text: isNow ? "Today" : new Date(today + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }), onclick: () => set(today) }),
    gh("button", { class: day === tmr ? "on" : "", "aria-pressed": String(day === tmr), text: isNow ? "Tomorrow" : "Day after", onclick: () => set(tmr) }),
    gh("label", { class: "gpickl" + (day !== today && day !== tmr ? " on" : "") }, gh("span", { text: day !== today && day !== tmr ? "📅 " + nice(day) : "📅 Pick date" }), pick));
  pick.onchange = () => { if (pick.value && pick.value >= today) set(pick.value); };
  draw();
  const go = async () => {
    const task = inp.value.trim(); if (!task) return;
    /* Shown at once; its sheet row comes from the append reply, so a tick never lands on another row. */
    const t = { row: 0, day, task, done: false, note: "" }; GOALS.todo.push(t); if (cal) GOALS.calAdd = null; inp.value = ""; gClean(inp);
    const landed = cal ? gRender() : gFly(inp, t, task, gRender);
    gEnqueue(async () => {
      const res = await gCall("append_values", { range: "TODO!A1", values: [[t.day, task, 0, ""]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) t.row = +m[1];
      else { const r = await gCall("get_values", { range: "TODO!A2:B" }); const v = r?.payload?.values || []; for (let i = v.length - 1; i >= 0; i--) if (String(v[i][1] || "").trim() === task) { t.row = i + 2; break; } }
      if (!t.row) throw new Error("row not found");
      if (t.done) await gCall("update_values", { range: "TODO!C" + t.row, values: [[1]] });
    }).catch(() => { if (!t.row) gDrop(GOALS.todo, t); if (typeof banner === "function") gBanner("err", "Couldn't save that to-do. Try again."); }).finally(() => Promise.resolve(landed).then(gRender)); /* its own redraw waits for the pill to land */
  };
  add.onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
  return gh("div", { class: "gaddwrap" }, chips, gh("div", { class: "gaddrow" }, inp, cal ? null : gMic(inp), add));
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
  box.append(gNzTally("in your order"));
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
      box.append(gh("div", { class: "gsub", style: "font-weight:600", text: (doneToday >= per ? "✓ " : "") + "Today " + doneToday + " of " + per + " · all done by " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " · " + left + " left" })); }
  } else box.append(gh("div", { class: "gsub", text: "All " + all.length + " prayed. Alhamdulillah." }));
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
    const inp = gh("input", { type: "number", "data-k": "sabaks", min: 1, max: 9999, inputmode: "numeric", placeholder: "How many sabaks are pending?", "aria-label": "How many sabaks are pending?" });
    const save = gh("button", { class: "gadd", text: "Save" });
    save.onclick = () => { const n = Math.round(+inp.value); if (!(n > 0)) return; c.total = n; gClean(inp); gRender(); gWrite("CATCHUP!D" + c.row, n, () => { c.total = null; }); };
    box.append(gh("div", { class: "gaddrow" }, inp, save));
    return box;
  }
  const left = Math.max(0, c.total - c.done);
  box.append(gh("div", { class: "gsub", style: "font-weight:600", text: left ? left + " left of " + c.total : "All " + c.total + " listened. Alhamdulillah." }));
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
    box.append(gh("div", { class: "gsub", style: "font-weight:600", text: "Juz " + next.juz + (next.due ? " by " + dm(next.due) + " (" + days(next.due) + " days)" : "") + " · " + leftJuz + " of " + inJuz.length + " surahs left in it" }));
  } else box.append(gh("div", { class: "gsub", text: "Juz 25 to 29 memorised. Alhamdulillah." }));
  const steps = [30, 29, 28, 27, 26, 25].map(j => j === 30 || (all.some(x => x.juz === j) && all.filter(x => x.juz === j).every(x => x.done)) ? "✓ " + j : String(j));
  const end = all.at(-1).due;
  box.append(gh("div", { class: "gsub", text: "Juz " + steps.join(" · ") + (end ? " · " + days(end) + " days to " + dm(end) : "") }));
  if (last) box.append(gh("button", { class: "gundo", "aria-label": "Undo: " + last.name, onclick: () => gHifzSet(last, false, today) },
    gh("span", { class: "gbx", text: "↶" }), gh("span", { class: "gtt", text: "Undo " + last.name })));
  return box;
}
function gHifzSet(x, on, today) {
  const was = { done: x.done, on: x.on }, at = gTapAt();
  x.done = on; x.on = on ? today : ""; gRender(); if (on) gBurst(at); /* a surah is the step of this focus goal's bar */
  gEnqueue(() => gCall("update_values", { range: "HIFZ!F" + x.row + ":G" + x.row, values: [[on ? 1 : 0, on ? today : ""]] }))
    .then(() => { if (!GOALS.pending) return gLoad().catch(() => {}); }).catch(() => { x.done = was.done; x.on = was.on; if (typeof banner === "function") gBanner("err", "Couldn't save that to your goals sheet. Try again."); })
    .finally(gRender);
}
function gNamaazSet(x, on, today) {
  const at = gTapAt(), was = { done: x.done, on: x.on }, name = "#" + x.n + " " + x.name + (x.qasr ? " (Qasr)" : "");
  x.done = on; x.on = on ? today : ""; GOALS.nzBusy = true; GOALS.nzDraw = on ? { n: x.n, at: Date.now() } : null;
  GOALS.nzMsg = { n: x.n, text: (on ? "Saving " + name + " as prayed…" : "Taking back " + name + "…") }; gRender();
  const i = Math.floor(GOALS.namaaz.indexOf(x) / 5) * 5, five = GOALS.namaaz.slice(i, i + 5); if (on && five.length === 5 && five.every(n => n.done)) gBurst(at);
  gEnqueue(() => gCall("update_values", { range: "NAMAAZ!D" + x.row + ":E" + x.row, values: [[on ? 1 : 0, on ? today : ""]] }))
    .then(() => { GOALS.nzMsg = { n: x.n, ok: true, text: on ? "✓ " + name + " saved as prayed." : "↶ " + name + " is open again." }; })
    .catch(() => { x.done = was.done; x.on = was.on; GOALS.nzMsg = { n: x.n, ok: false, text: "Not saved: " + name + ". Check your connection or sign in, then tap again." };
      if (typeof banner === "function") gBanner("err", "Couldn't save that to your goals sheet. Try again."); })
    .finally(() => { GOALS.nzBusy = false; gRender(); });
}
async function gTodoTick(t) {
  const at = gTapAt(), today = gIso(gToday()), due = x => !x.day || x.day <= today;
  t.done = !t.done; if (t.done) gPop(t); gRender();
  if (t.done && due(t) && !GOALS.todo.some(x => !x.done && due(x))) gBurst(at);
  if (!t.row) return; /* still being added: its add job writes the tick once the row is known */
  const v = t.done; gWrite("TODO!C" + t.row, v ? 1 : 0, () => { t.done = !v; });
}
const gRender = gKept(function gRender0() {
  gRenderNow();
  gDeen();
  gSheetRedraw();
  if (typeof calRender === "function") calRender();
  const p = document.querySelector('section[data-panel="myday"]');
  if (!p) return;
  p.textContent = "";
  if (GOALS.err) { p.append(gh("div", { class: "gcard" }, gh("h2", { text: "🌄 My day is loading…" }), gh("div", { class: "gsub", text: "Couldn't read your goals sheet: " + GOALS.err + ". Trying again every minute." }))); return; }
  p.append(gViews(), gViewBody());
  gGrocery();
});
/* Growth (25 Dec, his ask): four short pages instead of one long scroll. The choice is kept in GOALS.gTab and on this phone. */
const G_VIEWS = [["week", "Week", () => [gReviewCard(), gBento(), gDoneWeek(), gSparkCard(), gScore(), gWeeks4(), gPixels()]], ["goals", "Goals", () => [gFocus(), gOthers(), gAchieved(), gBadges(), gShelf(), gDuas()]],
  ["health", "Health", () => [gStepsCard(), gFoodCard()]], ["reflect", "Reflect", () => [gDiary(), gMuhasaba()]]];
try { GOALS.gTab = localStorage.getItem("goals.tab"); } catch {}
const gViewAt = () => Math.max(0, G_VIEWS.findIndex(v => v[0] === GOALS.gTab));
function gSetView(k) { GOALS.gTab = k; try { localStorage.setItem("goals.tab", k); } catch {} }
function gViews() {
  const nav = gh("div", { class: "gviews", role: "tablist", "aria-label": "Goals pages", style: "--i:" + gViewAt() }, gh("i"));
  const pick = k => {
    if (G_VIEWS[gViewAt()][0] === k) return;
    gSetView(k); nav.style.setProperty("--i", gViewAt());
    [...nav.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-selected", String(i === gViewAt())));
    const kept = gKeep(), body = gViewBody(); body.classList.add("in"); setTimeout(() => body.classList.remove("in"), 420);
    nav.nextElementSibling.replaceWith(body); gRestore(kept); window.scrollTo({ top: 0 });
  };
  nav.append(...G_VIEWS.map(([k, t], i) => gh("button", { role: "tab", "aria-selected": String(i === gViewAt()), text: t, onclick: () => pick(k) })));
  return nav;
}
const gViewBody = () => gh("div", { class: "gvbody", role: "tabpanel" }, ...G_VIEWS[gViewAt()][2]().filter(Boolean));
const gStepsCard = () => gh("div", { class: "gcard" }, gh("h2", { text: "👣 Steps" }), gStepsBox(gIso(gToday())));
function gFocus() {
  const today = gIso(gToday()), wrap = gh("div", { class: "gfocus" }), circ = 2 * Math.PI * 28;
  FOCUS.map(id => GOALS.goals.find(g => g.id === id)).filter(Boolean).forEach(g => {
    const due = g.deadline ? gParseDay(g.deadline) : "", left = due ? Math.round((new Date(due + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5) : null;
    const { of, k, p, unit } = gProgress(g), pct = of ? Math.round(p * 100) : null;
    const ring = gh("div", { class: "gfc-ring", role: "img", "aria-label": pct != null ? pct + " percent complete" : "In progress", style: `--c:${circ.toFixed(1)};--o:${(circ * (1 - (of ? p : 0))).toFixed(1)}` });
    ring.innerHTML = '<svg viewBox="0 0 68 68" aria-hidden="true"><circle class="trk" cx="34" cy="34" r="28"/>' + (of && p > 0 ? '<circle class="arc" cx="34" cy="34" r="28"/>' : "") + "</svg>";
    ring.append(gh("b", {}, pct != null ? gRoll(pct + "%", "gfc-" + g.id) : "—"));
    const meta = gh("div", { class: "gfc-meta" }, gh("h2", { class: wrCls(g.title), text: g.emoji + " " + g.title }),
      gh("div", { class: "gsub" + (wrCls(g.target) ? " money" : ""), text: [g.target, left != null && left > 0 ? left + " days left" : ""].filter(Boolean).join(" · ") }),
      of ? gh("div", { class: "gsub", text: k + " of " + of + " " + unit }) : null);
    const card = gh("div", { class: "gcard gfc", id: "g-" + g.id }, gh("div", { class: "gfc-hd" }, ring, meta), gNextStep(g));
    if (g.id === "g03" && GOALS.hifz.length) card.append(gh("div", { class: "gnow gin" }, gHifzBox(today)));
    else if (g.ms.length) { const ms = gh("div", { class: "gms" });
      g.ms.forEach((m, i) => { const on = i < g.msDone; ms.append(gh("button", { class: on ? "on" : "", onclick: () => gSetMs(g, on && i === g.msDone - 1 ? i : i + 1) }, gh("span", { class: "dot" }), gh("span", { class: wrCls(m), text: m }))); });
      card.append(gh("div", { class: "gsub", text: "Milestones · tap the last one you've reached" }), ms); }
    wrap.append(card);
  });
  return wrap;
}
function gOthers() {
  const rows = gh("div", { class: "grows" });
  GOALS.goals.filter(g => g.list === "Active" && !FOCUS.includes(g.id)).forEach(g => {
    const sel = GOALS.sel === g.id, { of, p } = gProgress(g);
    rows.append(gh("button", { class: "grow" + (sel ? " on" : ""), id: "g-" + g.id, "aria-expanded": sel ? "true" : "false", onclick: () => { GOALS.sel = sel ? null : g.id; gRender(); } },
      gh("span", { text: g.emoji }), gh("b", { class: wrCls(g.title), text: g.title }), gh("small", { class: wrCls(g.next), text: g.next ? "Next: " + g.next : "" }),
      of ? gh("div", { class: "grow-bar", "aria-hidden": "true" }, gh("i", { style: "--p:" + Math.max(.02, p).toFixed(3) })) : null,
      gh("span", { text: sel ? "⌄" : "›" })));
    if (sel) rows.append(gDetail(g));
  });
  return gh("div", { class: "gcard" }, gh("h2", { text: "🏔️ Other active goals" }), rows);
}
/* B4: one calm line of how the week went, Monday to today. Food is this MONTH against the monthly target from APP_CONFIG. */
/* What I did this week (his pick 25 Dec): type x day grid, then each day's items in his words. A day with nothing is "not logged", never "missed". */
/* Hifz has three parts (his words 25 Dec): Murajaah, Juz Haali, Jadid; each gets its own row. */
const gTypeC = { "Ibadat": ["🕌", "var(--good)"], "Hifz · Murajaah": ["🔁", "var(--teal)"], "Hifz · Juz Haali": ["📖", "var(--teal)"], "Hifz · Jadid": ["✨", "var(--teal)"], "Study": ["📚", "var(--good)"], "Body": ["💪", "var(--sand)"], "Family & Khidmat": ["🤝", "var(--sand)"] };
const gTc = t => gTypeC[t] || ["•", "var(--muted)"];
/* His ask 25 Dec: a day with a slip he told about gets a warning, a finished day without one a proud mark. Icons only: nothing of the diary shows.
   Days before his first diary night stay blank, and so does "Not sure". "kept"/"clean"/"good"/"none" in HOW means no slip. */
function gAkh(d, today) {
  const mu = GOALS.mu || [], x = mu.find(x => x.day === d); if (!mu.length || /^unsure$/i.test(x?.how || "")) return "";
  if (x?.how && !/^(kept|clean|good|none|no)$/i.test(x.how)) return "bad";
  return d >= mu[0].day && d < today ? "proud" : "";
}
const gMustShort = m => ({ fajr: "Fajr", adiyat: "Adiyat", khazaain: "Khazaain", hifz: "Hifz", tasbeeh: "Tasbeeh", duakamil: "Dua Kamil", tajweed: "Tajweed", walk: "Walk" }[m.id] || m.name.split(" ")[0]);
function gDoneWeek() {
  const t0 = gToday(), off = GOALS.wkOff || 0, mon = gDayAdd(t0, -((t0.getDay() + 6) % 7) + 7 * off), days = [...Array(7)].map((_, k) => gIso(gDayAdd(mon, k))), today = gIso(t0);
  const all = (GOALS.doneLog || []).filter(x => x.day >= days[0] && x.day <= days[6]), log = all.filter(x => x.status !== "missed"); /* a "missed" row is a note, never something done */
  const types = [...Object.keys(gTypeC), ...new Set(log.map(x => x.type).filter(t => !gTypeC[t]))];
  const fmtD = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const card = gh("div", { class: "gcard gdw", id: "gDoneWeek" });
  const redraw = () => card.replaceWith(gDoneWeek());
  card.append(gh("div", { class: "gdwh" }, gh("button", { class: "gx", "aria-label": "Earlier week", text: "‹", onclick: () => { GOALS.wkOff = off - 1; GOALS.wkSel = null; redraw(); } }),
    gh("div", {}, gh("h2", { text: "✅ What I did · " + fmtD(days[0]) + " – " + fmtD(days[6]) }), gh("div", { class: "gsub", text: log.length ? log.length + " thing" + (log.length === 1 ? "" : "s") + " logged" : "Tell Claude what you did; it lands here." })),
    gh("button", { class: "gx", "aria-label": "Later week", text: "›", disabled: off >= 0, onclick: () => { GOALS.wkOff = Math.min(0, off + 1); GOALS.wkSel = null; redraw(); } })));
  const must = GOALS.must || [];
  if (must.length) { const short = gMustShort;
    const mg = gh("div", { class: "gdwg gmust" }, gh("span"), ...days.map(d => gh("span", { class: "gdwd" + (d === today ? " on" : ""), text: gWd(d) })));
    const did = (d, m) => log.some(x => x.day === d && x.must === m.id), left = [];
    must.forEach(m => { const n = days.filter(d => d <= today && did(d, m)).length;
      mg.append(gh("span", { class: "gdwt", title: m.name, text: m.e + " " + short(m) + (m.per ? " " + n + "/" + m.per : n ? " " + n : "") }));
      days.forEach(d => { if (d > today) return mg.append(gh("span", { class: "gdwc fut" }));
        const ok = did(d, m); if (d === today && !ok) left.push(m.e + " " + short(m));
        mg.append(gh("span", { class: "gdwc" + (ok ? " has" : d === today ? " pend" : ""), style: ok ? "--c:var(--accent);--n:55%" : "", text: ok ? "✓" : "", role: "img", "aria-label": m.name + ", " + d + ": " + (ok ? "done" : d === today ? "still to do" : "not logged") })); }); });
    if ((GOALS.mu || []).length) { mg.append(gh("span", { class: "gdwt", title: "Akhlaaq", text: "🛡️ Akhlaaq" }));
      days.forEach(d => { const a = gAkh(d, today), bad = a === "bad", proud = a === "proud";
        mg.append(gh("span", { class: "gdwc gak" + (bad ? " bad" : ""), text: bad ? "!" : proud ? "🌟" : "", role: "img", "aria-label": d + ": " + (bad ? "warning" : proud ? "proud day" : "no mark yet") })); }); }
    card.append(gh("h3", { class: "gmusth", text: "🔒 Must-do · daily" }), mg);
    if (off === 0) card.append(gh("div", { class: "gsub gdwsel", text: left.length ? "Still to do today: " + left.join(" · ") : "✓ All must-dos done today" })); }
  const logged = new Set(all.map(x => x.day));
  const grid = gh("div", { class: "gdwg" }, gh("span"), ...days.map(d => gh("span", { class: "gdwd" + (d === today ? " on" : ""), text: gWd(d) })));
  types.forEach(t => { const [e, c] = gTc(t);
    grid.append(gh("span", { class: "gdwt", title: t, text: e + " " + ({ "Hifz · Murajaah": "Murajaah", "Hifz · Juz Haali": "Juz Haali", "Hifz · Jadid": "Jadid", "Family & Khidmat": "Family" }[t] || t) }));
    days.forEach(d => { const n = log.filter(x => x.day === d && x.type === t).length;
      if (d > today) return grid.append(gh("span", { class: "gdwc fut" }));
      if (!logged.has(d)) return grid.append(gh("span", { class: "gdwc nolog", title: "Not logged" }));
      grid.append(gh("button", { class: "gdwc" + (n ? " has" : ""), style: n ? "--c:" + c + ";--n:" + Math.min(70, 26 + n * 14) + "%" : "", text: n ? String(n) : "", "aria-label": t + ", " + d + ": " + (n ? n + " done" : "none"), onclick: () => { GOALS.wkSel = [d, t]; redraw(); } })); }); });
  card.append(grid);
  const sel = GOALS.wkSel; if (sel && sel[0] >= days[0] && sel[0] <= days[6]) { const it = log.filter(x => x.day === sel[0] && x.type === sel[1]);
    card.append(gh("div", { class: "gsub gdwsel", dir: "auto", text: new Date(sel[0] + "T12:00").toLocaleDateString("en-GB", { weekday: "short" }) + " · " + sel[1] + ": " + (it.length ? it.map(x => x.what).join(", ") : "nothing logged") })); }
  card.append(gh("div", { class: "gsub", text: "Dashed day = nothing logged, not missed." }));
  const list = gh("div", { class: "gdwl" });
  days.filter(d => d <= today).forEach(d => { const it = log.filter(x => x.day === d), dn = new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
    list.append(it.length ? gh("div", { class: "gdwday" }, gh("b", { text: dn }), gh("div", { class: "gdwchips" }, ...it.map(x => { const [e, c] = gTc(x.type); return gh("span", { dir: "auto", style: "--c:" + c, text: e + " " + x.what }); })))
      : gh("div", { class: "gdwday nolog" }, gh("b", { text: dn }), gh("span", { class: "gsub", text: logged.has(d) ? " · nothing marked done" : " · nothing logged" }))); });
  card.append(list);
  return card;
}
/* ---------- Week in Review (28 Dec, his ask) ----------
   A card at the top of Goals > Week opens five slides about one Monday-to-Sunday week. Everything is worked out from tabs already read:
   MUST DO + DONE LOG (must-dos, streaks), JOURNAL (only the wins he typed), STEPS, STUDY, NAMAAZ, HIFZ, WEEKLY, and food money from RECEIPTS.
   Diary thoughts and Muhasaba words are never shown here or in the picture; the clean days are a count only. */
(function reviewCss() {
  const s = document.createElement("style");
  s.textContent = `
.gwrh{cursor:pointer}.gwrh .gdwh h2{text-align:center}.gwrh .gdwh .gsub{text-align:center}
.gwrm{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap}
.gwrm .gbig{font:800 44px/1 var(--f-display);color:var(--accent);letter-spacing:-.02em}
.gwrt{font-size:14px;font-weight:700;color:var(--ink)}
.gwrm .gadd{min-height:46px;border-radius:999px}
.gwrp{display:flex;align-items:center;border:1px solid var(--accent-line);border-radius:16px;background:var(--accent-soft)}
.gwrp button{border:0;background:none;min-height:44px;padding:4px 13px;font-size:14px;font-weight:600;text-align:start}.gwrp button:first-child{flex:1;min-width:0}.gwrp button:last-child{color:var(--muted)}
/* The deck stands in the one bottom sheet, which is the only blurred layer; everything inside is plain tint. */
.gwr{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;touch-action:pan-y}
.gwrseg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
.gwrseg button{border:0;background:none;padding:0;min-height:32px;display:grid;align-items:center}
.gwrseg i{display:block;height:5px;border-radius:99px;background:var(--track);overflow:hidden}.gwrseg i::after{content:"";display:block;height:100%;border-radius:99px;background:var(--bar);transform-origin:left;transform:scaleX(0)}
.gwrseg .on i::after{transform:none}.gwr.go .gwrseg .now i::after{animation:gwrx .4s ease-out}
.gwrs{height:min(560px,58vh);overflow:hidden auto;overscroll-behavior:contain;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-content:start;padding:2px}
.gwrs>*{min-width:0}.gwrs h3{text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink)}
.gwr.go .gwrs{animation:gwrin .28s ease-out}.gwr.go.back .gwrs{animation-name:gwrout}
@keyframes gwrin{from{opacity:0;transform:translateX(26px)}}@keyframes gwrout{from{opacity:0;transform:translateX(-26px)}}
@keyframes gwrx{from{transform:scaleX(0)}}@keyframes gwry{from{transform:scaleY(0)}}@keyframes gwrr{from{stroke-dashoffset:var(--c)}}
.gwrnav{display:grid;grid-template-columns:1fr 1.4fr;gap:8px}.gwrnav button{min-height:48px;border-radius:14px;font-weight:700;background:var(--tint)}.gwrnav .primary{background:var(--accent)}.gwrnav button:disabled{opacity:.35}
.gwro{display:grid;grid-template-columns:132px minmax(0,1fr);gap:14px;align-items:center}
.gwrring{position:relative;width:132px;height:132px}.gwrring svg{display:block;width:100%;height:100%;transform:rotate(-90deg)}
.gwrring circle{fill:none;stroke-width:10;stroke:var(--track)}.gwrring .v{stroke:var(--bar);stroke-linecap:round;stroke-dasharray:var(--c);stroke-dashoffset:var(--o)}.gwr.go .gwrring .v{animation:gwrr .9s ease-out}
.gwrring div{position:absolute;inset:0;display:grid;place-content:center;text-align:center}.gwrring b{font:800 32px/1 var(--f-display)}.gwrring small{font-size:12px;color:var(--muted)}
.gwrf{display:grid;gap:8px;font-size:14px}.gwrf>div{background:var(--tint);border-radius:14px;padding:8px 11px;overflow-wrap:anywhere}
.gwrb{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.gwrb button{border:1px solid transparent;background:none;border-radius:12px;padding:5px 0 4px;display:grid;justify-items:center;gap:4px;font-size:12px;font-weight:600;color:var(--muted)}
.gwrb button[aria-pressed="true"]{border-color:var(--accent-line);background:var(--accent-soft);color:var(--ink)}
.gwrb b{font-size:13px;color:var(--ink)}.gwrb .c{height:84px;width:22px;display:flex;align-items:flex-end}
.gwrb .c i{display:block;width:100%;height:calc(100%*var(--p));border-radius:4px 4px 0 0;background:var(--bar);transform-origin:bottom}.gwr.go .gwrb .c i{animation:gwry .5s ease-out}
.gwrd{background:var(--tint);border-radius:14px;padding:10px 12px}.gwrd .gdwchips span{white-space:normal}.gwrd .gdwchips .no{border-style:dashed;background:none;color:var(--muted)}
.gwr4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gwr4>div{background:var(--tint);border-radius:16px;padding:11px 12px;display:grid;gap:2px;align-content:start}
.gwr4 b{font:800 21px/1.2 var(--f-display);overflow-wrap:anywhere}.gwr4 span{font-size:12.5px;color:var(--muted)}
.gwrn{display:grid;gap:6px;width:100%;border:1px solid var(--line);border-radius:14px;background:var(--row);color:inherit;padding:9px 12px;text-align:start}
.gwrn .t{display:flex;justify-content:space-between;gap:8px;font-size:14px;font-weight:600}.gwrn .t span{min-width:0;overflow-wrap:anywhere}.gwrn .t b{white-space:nowrap;font-variant-numeric:tabular-nums}
.gwrbar{display:block;height:8px;border-radius:99px;background:var(--track);overflow:hidden}.gwrbar i{display:block;height:100%;border-radius:99px;background:var(--k,var(--bar));transform-origin:left;transform:scaleX(var(--p))}.gwr.go .gwrbar i{animation:gwrx .5s ease-out}
.gwrn .m{font-size:13px;color:var(--muted);display:grid;gap:5px}
.gwrdots{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}.gwrdots i{font-style:normal;border-radius:8px;padding:3px 0;background:var(--tint2);font-size:12px}.gwrdots i.on{background:var(--accent-soft);color:var(--ink);font-weight:700}
.gwr input[type=text]{width:100%;font-size:16px;padding:11px 12px;border-radius:14px;border:1px solid var(--edge);background:var(--tint)}
.gwr .gadd{min-height:46px}.gwrimg{width:100%;max-width:260px;justify-self:center;border-radius:14px;border:1px solid var(--line)}
@media (max-height:640px){.gwrs{height:52vh}}
@media (prefers-reduced-motion:reduce){.gwr.go .gwrs,.gwr.go .gwrseg i::after,.gwr.go .v,.gwr.go i{animation:none!important}}
`;
  document.head.append(s);
})();
const WR = { off: null, slide: 0, day: "", open: "", go: "", msg: null, img: "" };
const WR_TITLES = ["Overview", "Achieved", "Needs cover", "Priority goals", "Next week"];
const wrMonday = (off = 0) => { const t = gToday(); return gDayAdd(t, -((t.getDay() + 6) % 7) + 7 * off); };
const wrFmt = d => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const wrDow = (d, weekday = "short") => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { weekday });
/* The week worth reviewing: last week, until Sunday 18:00, when this one is nearly complete. */
const wrDefault = (n = new Date()) => n.getDay() === 0 && n.getHours() >= 18 ? 0 : -1;
const wrOff = () => WR.off ?? wrDefault();
/* Any text that names an amount is blurred with the money figures under the 👁 button. */
const WR_MONEY = /[€$₹£]|\b(EUR|AED|INR|USD|Rs|euros?|dirhams?|rupees?)\b/i;
const wrCls = t => WR_MONEY.test(t) ? "money" : null;

/* Must-dos by day. A DONE LOG row counts by its MUST DO id; "missed" rows carry theirs in column H (or F, if it was typed there) and never count as done. */
function wrMarks() {
  const done = new Set(), missed = new Set(); let start = "";
  const known = new Set((GOALS.must || []).map(m => m.id));
  (GOALS.doneLog || []).forEach(x => {
    const no = x.status === "missed", id = no ? x.missed || x.must : x.must; if (!known.has(id)) return;
    (no ? missed : done).add(x.day + "|" + id);
    if (!start || x.day < start) start = x.day;
  });
  return { done, missed, start };
}
/* A day stays open until Sihori ends the next morning: until then a blank there is "not told yet", not a blank day. */
function wrOpen(day) {
  const t0 = gToday(), today = gIso(t0);
  if (day >= today) return true;
  if (day !== gIso(gDayAdd(t0, -1))) return false;
  const tt = gTimes(t0); return !!tt && new Date() < tt.sehri;
}
/* His fair rule (27 Dec): one blank day pauses a streak, two blank days in a row or a "missed" end it. */
function wrStreak(id, end, M, each) { /* each(length, day): called for every day the streak grows */
  let cur = 0, best = 0, blank = 0;
  if (M.start) for (let d = new Date(M.start + "T12:00:00"), k = gIso(d); k <= end; d = gDayAdd(d, 1), k = gIso(d)) {
    if (M.done.has(k + "|" + id)) { cur++; blank = 0; best = Math.max(best, cur); each?.(cur, k); }
    else if (M.missed.has(k + "|" + id)) { cur = 0; blank = 0; }
    else if (!wrOpen(k) && ++blank >= 2) cur = 0;
  }
  return { cur, best, paused: cur > 0 && blank === 1 };
}
/* The must-do share of a week. Days before the log began are left out, and today joins once something is logged for it. */
function wrShare(off, M = wrMarks()) {
  const mon = wrMonday(off), days = [...Array(7)].map((_, k) => gIso(gDayAdd(mon, k))), today = gIso(gToday()), must = GOALS.must || [];
  const byDay = days.map(d => must.filter(m => M.done.has(d + "|" + m.id)).length);
  const live = days.map((d, i) => !!M.start && d >= M.start && (d < today || (d === today && byDay[i] > 0)));
  const n = live.filter(Boolean).length, sum = byDay.reduce((s, v, i) => s + (live[i] ? v : 0), 0);
  return { days, byDay, live, n, sum, pct: n && must.length ? Math.round(100 * sum / (n * must.length)) : null };
}
/* DONE LOG lines that read like something finished, not a daily tick. */
const WR_MILE = /\ball of (?:juz|surah) [\w-]+|\bjuz \d+ (?:done|complete)|\b(?:paper|exam|imtihan)s? (?:done|given|passed)|\b(?:memori[sz]ed|completed|finished|passed|khatam)\b/i;
function wrMiles(log) {
  const seen = new Set();
  return log.filter(x => {
    if (x.status === "missed" || /\b(not|left|missed)\b/i.test(x.what)) return false;
    const m = x.what.match(WR_MILE), key = m && (/^all of/i.test(m[0]) ? m[0].toLowerCase() : x.what.toLowerCase());
    return !!m && !seen.has(key) && !!seen.add(key);
  });
}
function wrWins(w) {
  const inW = d => d >= w.days[0] && d <= w.days[6];
  const mine = GOALS.journal.filter(j => inW(j.day)).flatMap(j => j.wins.map(t => ({ t, day: j.day })));
  const miles = wrMiles((GOALS.doneLog || []).filter(x => inW(x.day))).map(x => ({ t: gTc(x.type)[0] + " " + x.what, day: x.day }));
  const out = []; for (let i = 0; i < Math.max(mine.length, miles.length); i++) [mine[i], miles[i]].forEach(x => x && out.push(x));
  /* A quiet week still has something to show: its own numbers. */
  if (w.nz) out.push({ t: "🕌 " + w.nz + " catch-up Namaaz prayed" });
  if (w.sabak) out.push({ t: "🎧 " + w.sabak + " pending sabak" + (w.sabak === 1 ? "" : "s") + " done" });
  const top = Math.max(0, ...w.byDay); if (top) { const i = w.byDay.lastIndexOf(top); out.push({ t: "🌟 Best day: " + top + " of " + w.of + " must-dos", day: w.days[i] }); }
  return out.slice(0, 3);
}
/* Pending sabaks in one log line: "1 pending sabak viewed (#3)" is 1, "2 pending sabaqs done" is 2. The line must say pending or catch-up, so
   an ordinary sabak or class isn't counted, and "5 pending sabaks left" is a count of what remains, not something done. */
function wrSabaks(t) {
  if (!/\b(pending|catch-?up)\b/i.test(t) || !/\bsaba[kq]s?\b/i.test(t) || /\bsaba[kq]s?\s+(are\s+|still\s+)*(left|remaining|to go)\b/i.test(t)) return 0;
  const m = t.match(/(?:^|[^#\d])(\d{1,2})\s+(?:pending\s+|catch-?up\s+)?saba[kq]/i); return m ? +m[1] : 1;
}
/* A week's own food money and its share of the monthly target; null while the ledger hasn't loaded. */
function wrFood(days) {
  let food = null, cap = null;
  try { if (typeof foodBetween === "function") food = foodBetween(days[0], days[6]); } catch {}
  try { if (typeof foodTarget === "function") cap = days.reduce((a, d) => a + foodTarget() / new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate(), 0); } catch {}
  return { food, cap };
}
function wrWeek(off) {
  const M = wrMarks(), s = wrShare(off, M), prev = wrShare(off - 1, M), today = gIso(gToday()), days = s.days;
  const inW = d => d >= days[0] && d <= days[6], log = (GOALS.doneLog || []).filter(x => inW(x.day)), must = GOALS.must || [];
  const w = { ...s, off, M, log, of: must.length, end: days[6] < today ? days[6] : today, sofar: days[6] >= today,
    diff: s.pct != null && prev.pct != null ? s.pct - prev.pct : null, clean: days.filter(d => gAkh(d, today) === "proud").length,
    /* out of the finished days since his first diary night: today can't be a clean day yet, so it isn't counted against him */
    cleanOf: (GOALS.mu || []).length ? days.filter(d => d < today && d >= GOALS.mu[0].day).length : 0 };
  w.items = must.map(m => ({ m, n: days.filter((d, i) => s.live[i] && M.done.has(d + "|" + m.id)).length, ...wrStreak(m.id, w.end, M) })).sort((a, b) => a.n - b.n || a.m.ord - b.m.ord);
  const st = days.filter(d => d <= today).map(d => [d, GOALS.steps.get(d) ?? (GOALS.autoSteps || {})[d]]).filter(x => x[1] != null);
  w.steps = st.length ? { sum: st.reduce((a, x) => a + x[1], 0), n: st.length, best: st.reduce((a, x) => x[1] > a[1] ? x : a) } : null;
  const sy = (GOALS.study || []).filter(x => inW(x.day)), lang = new Map(); sy.forEach(x => lang.set(x.lang, (lang.get(x.lang) || 0) + x.min));
  w.study = GOALS.study ? { sum: sy.reduce((a, x) => a + x.min, 0), lang: [...lang] } : null;
  w.nz = GOALS.namaaz.filter(x => x.done && inW(x.on)).length; w.hz = GOALS.hifz.filter(x => x.done && inW(x.on)).length;
  w.sabak = log.reduce((a, x) => a + (x.status === "missed" ? 0 : wrSabaks(x.what)), 0);
  /* Food money comes from the ledger's dated receipts at the moment of drawing; it is never saved in the goals sheet. */
  Object.assign(w, wrFood(days));
  w.wins = wrWins(w);
  return w;
}
const wrRange = w => wrFmt(w.days[0]) + " – " + wrFmt(w.days[6]);
const wrTrend = w => w.pct == null ? "Nothing logged yet" : w.diff == null ? "First week logged" : w.diff === 0 ? "Same as the week before" : (w.diff > 0 ? "▲ " : "▼ ") + Math.abs(w.diff) + " vs week before";
const wrEur = v => "€" + v.toFixed(2);

/* ---- the card on Goals > Week, and the line on Today ---- */
function gReviewCard() {
  if (!(GOALS.must || []).length) return null;
  const off = wrOff(), w = wrWeek(off), card = gh("div", { class: "gcard gwrh", id: "gReview", onclick: () => gReviewOpen(off) });
  const step = n => e => { e.stopPropagation(); WR.off = Math.min(0, off + n); card.replaceWith(gReviewCard()); };
  const trendEl = w.diff ? gh("div", { class: "gwrt", style: "display:flex;align-items:center;gap:6px;flex-wrap:wrap" },
    gh("span", { class: "delta " + (w.diff > 0 ? "up" : "dn"), text: (w.diff > 0 ? "▲ +" : "▼ ") + Math.abs(w.diff) + "%" }))
    : gh("div", { class: "gwrt", text: wrTrend(w) });
  card.append(gh("div", { class: "gdwh" }, gh("button", { class: "gx", "aria-label": "Earlier week", text: "‹", onclick: step(-1) }),
    gh("div", {}, gh("h2", { style: "display:block", text: "✨ Week in Review" }), gh("div", { class: "gsub", text: wrRange(w) + (w.sofar ? " · so far" : "") })),
    gh("button", { class: "gx", "aria-label": "Later week", text: "›", disabled: off >= 0, onclick: step(1) })),
    gh("div", { class: "gwrm" }, gh("div", { class: "gbig" }, w.pct == null ? "–" : gRoll(w.pct + "%", "wr-pct-" + off)),
      gh("div", { style: "flex:1;min-width:0" }, trendEl, gh("div", { class: "gsub", text: w.diff ? "vs week before" : "Must-dos" + (w.n && w.n < 7 ? " · " + w.n + " day" + (w.n === 1 ? "" : "s") + " logged" : "") })),
      gh("button", { class: "gadd", text: "Replay week ›", onclick: e => { e.stopPropagation(); gReviewOpen(off); } })));
  return card;
}
/* From Sunday 18:00 to Monday noon, once per week: opening or closing it puts it away on this device. */
function gReviewPill() {
  const n = new Date(); if (!(GOALS.must || []).length || !((n.getDay() === 0 && n.getHours() >= 18) || (n.getDay() === 1 && n.getHours() < 12))) return null;
  const off = wrDefault(n), s = wrShare(off); let seen = ""; try { seen = localStorage.getItem("wr.seen") || ""; } catch {}
  if (s.pct == null || seen === s.days[0]) return null;
  return gh("div", { class: "gwrp", id: "gReviewPill" }, gh("button", { text: "✨ Your week in review is ready ›", onclick: () => gReviewOpen(off) }),
    gh("button", { "aria-label": "Hide this", text: "✕", onclick: () => { wrSeen(s.days[0]); gRender(); } }));
}
const wrSeen = day => { try { localStorage.setItem("wr.seen", day); } catch {} document.getElementById("gReviewPill")?.remove(); };

/* ---- the deck ---- */
function gReviewOpen(off = wrDefault()) {
  Object.assign(WR, { off, slide: 0, day: "", open: "", go: "go", msg: null, img: "" });
  if (off === wrDefault()) wrSeen(gIso(wrMonday(off)));
  gSheet("✨ Week in Review", wrDeck, true);
  gRestore(gKeep()); /* priorities typed earlier and not saved come back */
  const wrap = document.querySelector(".gsheet.gring-sheet");
  wrap.onkeydown = e => { if (e.key === "Escape") return GOALS.sheet?.close(); if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === "ArrowRight") wrGo(WR.slide + 1); if (e.key === "ArrowLeft") wrGo(WR.slide - 1); };
  wrap.querySelector(".gwrnav .primary")?.focus({ preventScroll: true });
}
/* Redraws only the deck. gSheetRedraw() steps aside while a box has the focus; a tap on Next must not. */
const wrDraw = gKept(() => { const sh = GOALS.sheet; if (sh?.build === wrDeck && sh.body.isConnected) sh.body.replaceChildren(wrDeck()); });
function wrGo(n) {
  if (n < 0 || n > 4 || n === WR.slide) return;
  WR.go = n > WR.slide ? "go" : "go back"; WR.slide = n; WR.msg = null; WR.img = "";
  document.activeElement?.blur?.(); wrDraw();
  document.querySelector(".gwrnav .primary")?.focus({ preventScroll: true });
}
/* A tap inside a slide redraws it in place: same scroll, no replayed animation. */
function wrTap(fn) {
  const y = document.querySelector(".gwrs")?.scrollTop || 0; fn(); wrDraw();
  const s = document.querySelector(".gwrs"); if (s) s.scrollTop = y;
}
function wrDeck() {
  const w = wrWeek(wrOff()), go = WR.go; WR.go = "";
  const deck = gh("div", { class: ("gwr " + go).trim() });
  deck.append(gh("div", { class: "gwrseg", role: "group", "aria-label": "Slides" }, ...WR_TITLES.map((t, i) => gh("button", { class: (i <= WR.slide ? "on" : "") + (i === WR.slide ? " now" : ""), "aria-label": "Slide " + (i + 1) + " of 5: " + t, "aria-current": i === WR.slide ? "step" : null, onclick: () => wrGo(i) }, gh("i")))),
    gh("div", { class: "gsub" }, gh("b", { text: ["Overview", "Achieved 🏆", "Needs cover", "Priority goals", "Next week · 3 priorities"][WR.slide] }), " · " + wrRange(w) + (w.sofar ? " · so far" : "")),
    gh("div", { class: "gwrs" }, ...[wrOverview, wrAchieved, wrCover, wrGoals, wrNext][WR.slide](w).filter(Boolean)),
    gh("div", { class: "gwrnav" }, gh("button", { text: "‹ Back", disabled: WR.slide === 0, onclick: () => wrGo(WR.slide - 1) }),
      gh("button", { class: "primary", text: WR.slide === 4 ? "Done" : "Next ›", onclick: () => WR.slide === 4 ? GOALS.sheet?.close() : wrGo(WR.slide + 1) })));
  let p = null;
  deck.addEventListener("touchstart", e => { p = e.touches.length === 1 && !e.target.closest("input") ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  deck.addEventListener("touchend", e => { if (!p) return; const dx = e.changedTouches[0].clientX - p[0], dy = e.changedTouches[0].clientY - p[1]; p = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) wrGo(WR.slide + (dx < 0 ? 1 : -1)); }, { passive: true });
  return deck;
}
function wrRing(pct) {
  const c = 2 * Math.PI * 45, box = gh("div", { class: "gwrring", role: "img", "aria-label": "Must-dos " + (pct == null ? "not logged yet" : pct + " percent done") });
  box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/>' + (pct ? '<circle class="v" cx="50" cy="50" r="45"/>' : "") + "</svg>";
  box.style.cssText = "--c:" + c.toFixed(1) + ";--o:" + (c * (1 - (pct || 0) / 100)).toFixed(1);
  box.append(gh("div", {}, gh("b", { text: pct == null ? "–" : pct + "%" }), gh("small", { text: "must-dos" })));
  return box;
}
function wrOverview(w) {
  const today = gIso(gToday());
  const bars = gh("div", { class: "gwrb" }, ...w.days.map((d, i) => gh("button", { "aria-pressed": String(WR.day === d), "aria-label": wrDow(d, "long") + " " + wrFmt(d) + ": " + (w.live[i] ? w.byDay[i] + " of " + w.of + " must-dos" : d > today ? "still to come" : "nothing logged") + ". Shows the day.",
    onclick: () => wrTap(() => { WR.day = WR.day === d ? "" : d; }) }, gh("b", { text: w.live[i] ? String(w.byDay[i]) : "·" }), gh("span", { class: "c" }, gh("i", { style: "--p:" + (w.of ? w.byDay[i] / w.of : 0).toFixed(3) })), gh("span", { text: wrDow(d) }))));
  const it = WR.day ? w.log.filter(x => x.day === WR.day) : [];
  const day = WR.day ? gh("div", { class: "gwrd" }, gh("b", { text: wrDow(WR.day, "long") + " " + wrFmt(WR.day) }), it.length ? gh("div", { class: "gdwchips" }, ...it.map(x => { const [e, c] = gTc(x.type); return gh("span", { dir: "auto", class: [x.status === "missed" ? "no" : "", wrCls(x.what) || ""].join(" ").trim() || null, style: "--c:" + c, text: e + " " + x.what }); })) : gh("div", { class: "gsub", text: "Nothing logged." })) : gh("div", { class: "gsub", text: "Tap a day to see what was logged." });
  return [gh("div", { class: "gwro" }, wrRing(w.pct), gh("div", { class: "gwrf" }, gh("div", { class: "gwrt", text: wrTrend(w) }),
      w.cleanOf ? gh("div", { role: "img", "aria-label": w.clean + " of " + w.cleanOf + " clean days", text: "🌟 " + w.clean + " of " + w.cleanOf }) : null,
      gh("div", {}, "🛒 ", gh("b", { class: "money", text: w.food == null ? "€ –" : wrEur(w.food) }), gh("span", { class: "gsub", text: " food" })))),
    gh("h3", { text: "Must-dos each day, out of " + w.of }), bars, day];
}
function wrTiles(w) {
  const nf = v => Math.round(v).toLocaleString("en-GB");
  return [["👣 Steps", w.steps ? nf(w.steps.sum) : "–", w.steps ? "Best " + wrDow(w.steps.best[0]) + " " + nf(w.steps.best[1]) : "No steps saved"],
    ["📚 Study", w.study ? nf(w.study.sum) + " min" : "–", w.study?.lang.length ? w.study.lang.map(([l, m]) => l + " " + m).join(" · ") : "Nothing logged"],
    ["↺ Catch-up", "🕌 " + w.nz + " · 🎧 " + w.sabak + " · 📖 " + w.hz, "Namaaz · sabaks · Hifz"],
    ["🛒 Food", w.food == null ? "€ –" : wrEur(w.food), w.cap ? "of " + wrEur(w.cap) + " for the week" : "", true]];
}
function wrAchieved(w) {
  return [gh("h3", { text: "Top wins" }), w.wins.length ? gh("div", { class: "gwins" }, ...w.wins.map((x, i) => gh("div", { class: "gwin" }, gh("span", { dir: "auto", class: wrCls(x.t), text: ["🥇", "🥈", "🥉"][i] + " " + x.t }), x.day ? gh("small", { class: "gsub", text: wrDow(x.day) }) : null))) : gh("div", { class: "gsub", text: "Wins you write in the Diary show here." }),
    gh("div", { class: "gwr4" }, ...wrTiles(w).map(([t, v, s, money]) => gh("div", {}, gh("span", { text: t }), gh("b", { class: money ? "money" : null, style: v.length > 12 ? "font-size:16px;line-height:1.6" : null, text: v }), gh("span", { class: money ? "money" : null, text: s })))),
    gh("div", { class: "gsub", text: "Food counts dated receipts only, without giving or household items." })];
}
/* 5-7 of 7 is steady, 3-4 is building, 0-2 needs cover. A week with fewer logged days is judged on the same share. */
const wrBand = (n, of) => { const v = of ? 7 * n / of : 0; return v >= 5 ? ["var(--accent)", "steady", "#6CA6D9"] : v >= 3 ? ["var(--sand)", "building", "#C8B892"] : ["var(--bad)", "needs cover", "#D9968B"]; };
function wrCover(w) {
  if (!w.n) return [gh("div", { class: "gsub", text: "No must-dos logged for this week." })];
  return [gh("div", { class: "gsub", text: "Weakest first. Tap one for its streak." }), ...w.items.map(x => {
    const [k, word] = wrBand(x.n, w.n), on = WR.open === x.m.id;
    return gh("button", { class: "gwrn", "aria-expanded": String(on), onclick: () => wrTap(() => { WR.open = on ? "" : x.m.id; }) },
      gh("span", { class: "t" }, gh("span", { dir: "auto", text: x.m.e + " " + x.m.name }), gh("b", { text: x.n + "/" + w.n })),
      gh("span", { class: "gwrbar", style: "--k:" + k + ";--p:" + (x.n / w.n).toFixed(3) }, gh("i")),
      on ? gh("span", { class: "m" }, gh("span", { class: "gwrdots" }, ...w.days.map((d, i) => { const ok = w.M.done.has(d + "|" + x.m.id); return gh("i", { class: ok ? "on" : null, text: wrDow(d, "narrow") + (ok ? " ✓" : w.live[i] ? " –" : "") }); })),
        gh("span", { text: "🔥 Streak " + x.cur + (x.paused ? " (paused, not lost)" : "") + " · best " + x.best + " · " + word }), gh("span", { text: "One blank day pauses a streak. Two in a row, or a missed day, start it again." })) : null);
  })];
}
/* Hifz counts the surahs of his HIFZ list, other goals count milestones. Shared with the focus goals on Today. */
function gProgress(g) {
  const hz = g.id === "g03" ? GOALS.hifz : [], of = hz.length || g.ms.length, k = hz.length ? hz.filter(x => x.done).length : g.msDone;
  return { of, k, p: of ? Math.min(1, k / of) : 0, unit: hz.length ? "surahs memorised" : "milestones reached" };
}
function wrGoals() {
  const today = gIso(gToday()), left = g => { const due = gParseDay(g.deadline); return due ? Math.round((new Date(due + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5) : null; };
  const focus = FOCUS.map(id => GOALS.goals.find(g => g.id === id)).filter(Boolean);
  const dated = GOALS.goals.filter(g => g.list === "Active" && !FOCUS.includes(g.id) && g.deadline && (left(g) == null || left(g) >= 0)).sort((a, b) => (left(a) ?? 1e6) - (left(b) ?? 1e6));
  const card = g => { const { of, k, p, unit } = gProgress(g), n = left(g);
    return gh("button", { class: "gwrn", onclick: () => { GOALS.sheet?.close(); gOpen(g.id); } },
      gh("span", { class: "t" }, gh("span", { dir: "auto", class: wrCls(g.title), text: g.emoji + " " + g.title }), gh("b", { text: n != null ? (n > 0 ? n + " d left" : n === 0 ? "today" : "") : g.deadline ? String(g.deadline) : "" })),
      of ? gh("span", { class: "gwrbar", style: "--p:" + Math.max(.02, p).toFixed(3) }, gh("i")) : null,
      gh("span", { class: "m" }, of ? gh("span", { text: k + " of " + of + " " + unit }) : null, gh("span", { dir: "auto", class: wrCls(g.next), text: "Next: " + (g.next || "set a next step") + " ›" }))); };
  return [gh("h3", { text: "Focus goals" }), ...focus.map(card), dated.length ? gh("h3", { text: "Coming deadlines" }) : null, ...dated.map(card), focus.length || dated.length ? null : gh("div", { class: "gsub", text: "No focus goals yet." })];
}
/* The 3 priorities live in WEEKLY: WEEK_START | TARGET_1..3 | REVIEW. The last row for a week wins, like the log tabs. */
function wrNext(w) {
  const wk = gIso(gDayAdd(new Date(w.days[0] + "T12:00:00"), 7)), end = gIso(gDayAdd(new Date(wk + "T12:00:00"), 6)), saved = GOALS.weekly?.get(wk) || ["", "", ""], key = i => "wr-" + wk + "-" + i;
  const out = [gh("div", { class: "gsub", text: "For " + wrFmt(wk) + " – " + wrFmt(end) })];
  if (end < gIso(gToday())) out.push(...(saved.some(Boolean) ? saved.filter(Boolean).map((t, i) => gh("div", { class: "gwin" }, gh("span", { dir: "auto", class: wrCls(t), text: (i + 1) + ". " + t }))) : [gh("div", { class: "gsub", text: "No priorities were set for that week." })]));
  else if (!GOALS.weekly) out.push(gh("div", { class: "gsub", text: "Couldn't read the WEEKLY tab of your goals sheet. Refresh to try again." }));
  else {
    const inp = saved.map((t, i) => gh("input", { type: "text", class: wrCls(t), "data-k": key(i), value: t, maxlength: 160, placeholder: "Priority " + (i + 1), "aria-label": "Priority " + (i + 1) + " for next week" }));
    const save = gh("button", { class: "gadd", text: WR.saving ? "Saving…" : "Save priorities", disabled: !!WR.saving, onclick: () => wrSave(wk, inp.map(x => x.value.trim()), key) });
    inp.forEach(x => { x.onkeydown = e => { if (e.key === "Enter") save.click(); }; });
    out.push(...inp, save);
  }
  if (WR.msg) out.push(gh("div", { class: "gnzm " + (WR.msg.ok ? "ok" : "bad"), role: "status", text: WR.msg.text }));
  out.push(gh("button", { class: "gwrsave", style: "min-height:46px;border-radius:14px;font-weight:700", text: "⬇ Save Weekly Recap Image", onclick: () => wrImage(w, wk) }));
  /* A picture drawn with its amounts showing blurs with the other money figures; one drawn under the 👁 button has none to hide. */
  if (WR.img) out.push(gh("img", { class: "gwrimg" + (WR.imgMoney ? " money" : ""), src: WR.img, alt: "Your weekly recap picture" }), gh("div", { class: "gsub", style: "text-align:center", text: "No download? Press and hold the picture to save it." }));
  return out;
}
async function wrSave(wk, t, key) {
  if (WR.saving) return;
  WR.saving = true; WR.msg = null; wrTap(() => {});
  try {
    await gEnqueue(async () => {
      /* Read the rows again first: the Monday report writes to this tab too. */
      const v = (await gCall("get_values", { range: "WEEKLY!A2:A" }))?.payload?.values || []; let row = 0;
      v.forEach((x, i) => { if (gParseDay(x[0]) === wk) row = i + 2; });
      if (row) await gCall("update_values", { range: "WEEKLY!B" + row + ":D" + row, values: [t] });
      else await gCall("append_values", { range: "WEEKLY!A1", values: [[wk, ...t, ""]] });
    });
    GOALS.weekly.set(wk, t); WR.msg = { ok: true, text: "✓ Saved for next week." };
    /* Typing that went on during the save stays. */
    t.forEach((x, i) => { const e = document.querySelector('[data-k="' + key(i) + '"]'); if (e ? e.value.trim() === x : gStash.get(key(i))?.v.trim() === x) { gStash.delete(key(i)); if (e) gClean(e); } });
  } catch { WR.msg = { ok: false, text: "Not saved. Your words are still here: check your connection or sign in, then tap Save again." }; }
  WR.saving = false; wrTap(() => {});
}

/* ---- the picture: 780 x 1040, always the dark palette, drawn on this device only ---- */
const WR_PNG = { bg: "#0E131B", bg2: "#131A24", box: "#1A2431", line: "rgba(255,255,255,.10)", ink: "#EAF0F6", muted: "#8E9EB2", accent: "#6CA6D9", track: "#2A3647" };
function wrCanvas(w, pr) {
  const P = WR_PNG, c = document.createElement("canvas"); c.width = 780; c.height = 1040;
  const x = c.getContext("2d"), hush = document.body.classList.contains("hush"), F = '"IBM Plex Sans",system-ui,sans-serif', D = '"Archivo","Helvetica Neue",Arial,sans-serif';
  const safe = t => hush && WR_MONEY.test(t) ? "•••" : t;
  const fit = (t, max) => { t = String(t); if (x.measureText(t).width <= max) return t; const a = [...t]; while (a.length && x.measureText(a.join("") + "…").width > max) a.pop(); return a.join("").trimEnd() + "…"; };
  const ar = typeof LANG !== "undefined" && LANG.code === "ar";
  const text = (t, X, Y, font, color, max = 700, align = "left") => { t = gSay(t); x.font = font; x.fillStyle = color; x.direction = ar && /[\u0600-\u06ff]/.test(t) ? "rtl" : "ltr"; x.textAlign = align; x.fillText(fit(t, max), X, Y); };
  /* His own words may be Arabic: those lines run from the right edge of their box. */
  const own = (t, X, Y, font, max) => { x.font = font; x.fillStyle = P.ink; const rtl = /^[^A-Za-z]*[\u0590-\u08FF]/.test(t); x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left"; x.fillText(fit(t, max), rtl ? X + max : X, Y); };
  const rr = (X, Y, W, H, r, fill) => { x.beginPath(); x.roundRect(X, Y, W, H, r); x.fillStyle = fill; x.fill(); };
  const box = (X, Y, W, H) => { rr(X, Y, W, H, 22, P.box); x.strokeStyle = P.line; x.lineWidth = 1; x.stroke(); };
  const g = x.createLinearGradient(0, 0, 0, 1040); g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2); x.fillStyle = g; x.fillRect(0, 0, 780, 1040);
  text("✨ Week in Review", 40, 66, "800 34px " + D, P.ink); text(wrRange(w) + (w.sofar ? " · so far" : ""), 40, 98, "500 19px " + F, P.muted);
  /* ring and days */
  box(32, 120, 716, 236);
  x.lineWidth = 16; x.lineCap = "round"; x.strokeStyle = P.track; x.beginPath(); x.arc(142, 226, 72, 0, 7); x.stroke();
  if (w.pct) { x.strokeStyle = P.accent; x.beginPath(); x.arc(142, 226, 72, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * w.pct / 100); x.stroke(); }
  text(w.pct == null ? "–" : w.pct + "%", 142, 235, "800 38px " + D, P.ink, 130, "center"); text("must-dos", 142, 260, "500 15px " + F, P.muted, 120, "center");
  text(wrTrend(w), 142, 336, "600 15px " + F, P.muted, 200, "center");
  w.days.forEach((d, i) => { const X = 290 + i * 62, h = w.of ? 130 * w.byDay[i] / w.of : 0; rr(X, 302, 34, 2, 0, P.track);
    if (h) rr(X, 302 - h, 34, h, [6, 6, 0, 0], P.accent);
    text(w.live[i] ? String(w.byDay[i]) : "·", X + 17, 292 - h, "700 17px " + F, P.ink, 50, "center"); text(wrDow(d), X + 17, 328, "500 15px " + F, P.muted, 60, "center"); });
  /* four numbers */
  wrTiles(w).forEach(([t, v, s, money], i) => { const X = 32 + i * 182; box(X, 372, 170, 104);
    text(t, X + 14, 400, "600 15px " + F, P.muted, 142); text(money && hush ? "€ •••" : v, X + 14, 432, "800 " + (i === 2 ? 17 : 23) + "px " + D, P.ink, 144); text(money && hush ? "hidden" : s, X + 14, 459, "500 13px " + F, P.muted, 144); });
  /* wins */
  box(32, 492, 716, 146); text("🏆 Achieved", 52, 524, "700 18px " + D, P.accent);
  if (w.wins.length) w.wins.forEach((y, i) => own(safe(y.t), 52, 556 + i * 30, "500 18px " + F, 676)); else text("A quiet week.", 52, 556, "500 18px " + F, P.muted);
  /* must-dos, weakest first, in two columns */
  box(32, 654, 716, 200); text("Must-dos, weakest first", 52, 686, "700 18px " + D, P.accent);
  const half = Math.ceil(Math.min(10, w.items.length) / 2);
  if (w.n) w.items.slice(0, 10).forEach((y, i) => { const X = i < half ? 52 : 404, Y = 714 + (i % half) * 29; own(y.m.e + " " + gSay(gMustShort(y.m)), X, Y, "500 15px " + F, 180);
    rr(X + 192, Y - 10, 90, 9, 5, P.track); if (y.n) rr(X + 192, Y - 10, Math.max(9, 90 * y.n / w.n), 9, 5, wrBand(y.n, w.n)[2]); text(y.n + "/" + w.n, X + 324, Y, "700 15px " + F, P.ink, 40, "right"); });
  /* next week */
  box(32, 870, 716, 138); text("Next week · 3 priorities", 52, 902, "700 18px " + D, P.accent);
  pr = pr.filter(Boolean);
  if (pr.length) pr.forEach((t, i) => own((i + 1) + ". " + safe(t), 52, 932 + i * 28, "500 17px " + F, 676)); else text("Not set yet.", 52, 932, "500 17px " + F, P.muted);
  return c;
}
async function wrImage(w, wk) {
  /* The picture shows what is in the three boxes right now, saved or not. */
  const pr = (GOALS.weekly?.get(wk) || ["", "", ""]).map((t, i) => document.querySelector('[data-k="wr-' + wk + "-" + i + '"]')?.value.trim() ?? t);
  try {
    await Promise.all(["800 34px Archivo", "700 18px Archivo", '500 18px "IBM Plex Sans"', '700 15px "IBM Plex Sans"'].map(f => document.fonts.load(f))).catch(() => {});
    const url = wrCanvas(w, pr).toDataURL("image/png"), a = gh("a", { href: url, download: "week-in-review-" + w.days[0] + ".png" });
    document.body.append(a); a.click(); a.remove(); WR.img = url; WR.imgMoney = !document.body.classList.contains("hush"); WR.msg = null;
  } catch { WR.msg = { ok: false, text: "Couldn't make the picture on this device." }; }
  wrTap(() => {}); document.querySelector(".gwrimg")?.scrollIntoView({ block: "nearest" });
}
/* ---- Life OS Bento, 28-Day Sparkline, Tally Marks & Milestone Badges (computed on-device from already-loaded tabs) ---- */
function gStreakSummary(w) {
  if (w?.items?.length) {
    const curTop = w.items.reduce((a, b) => b.cur > a.cur ? b : a, w.items[0]);
    const bestTop = w.items.reduce((a, b) => b.best > a.best ? b : a, w.items[0]);
    return {
      cur: curTop.cur || 0, curSub: gMustShort(curTop.m) + (curTop.paused ? " · paused" : ""),
      best: bestTop.best || 0, bestSub: gMustShort(bestTop.m)
    };
  }
  /* Fallback when MUST_DOS is empty: longest streak of days with >=1 habit bundle ticked. */
  const t0 = gToday(), H = GOALS.habits || [];
  let cur = 0, best = 0, run = 0;
  for (let k = 0; k < 180; k++) {
    const d = gIso(gDayAdd(t0, -k)), any = H.some(h => gDone(d, h.id));
    if (any) { run++; if (k === run - 1 || (k === 1 && run === 1)) cur = run; if (run > best) best = run; }
    else if (k > 0) run = 0;
  }
  return { cur, curSub: "habit bundles", best, bestSub: "habit bundles" };
}
function gBento() {
  const w = wrWeek(0), st = gStreakSummary(w), nf = v => Math.round(v).toLocaleString("en-GB");
  const tdDone = (GOALS.todo || []).filter(x => x.done).length, tdTot = (GOALS.todo || []).length, tdOpen = tdTot - tdDone;
  const tile = (lbl, val, sub, opts = {}) => gh("button", { class: "gbto", onclick: opts.on || null, type: "button" },
    gh("span", { class: "gl", text: lbl }),
    gh("span", { class: "gv" + (opts.money ? " money" : "") }, val),
    gh("span", { class: "gs" + (opts.money ? " money" : "") }, ...(Array.isArray(sub) ? sub : [sub])));
  const mustSub = w.diff ? [gh("span", { class: "delta " + (w.diff > 0 ? "up" : "dn"), text: (w.diff > 0 ? "▲ +" : "▼ ") + Math.abs(w.diff) + "%" }), "vs last wk"]
    : (w.n ? w.n + " day" + (w.n === 1 ? "" : "s") + " logged" : "this week");
  const food = gFoodMonth();
  const foodVal = !food ? "€ –" : food.left >= 0 ? gRoll("€" + Math.round(food.left), "bto-fd") : "€" + Math.round(-food.left) + " over";
  const foodSub = food ? "of €" + Math.round(food.cap) + " month" : "this month";
  const goTab = k => () => { gSetView(k); gRender(); };
  const tiles = [
    tile("✓ Tasks", gRoll(tdDone + "/" + tdTot, "bto-td"), tdOpen ? tdOpen + " open" : (tdTot ? "all clear" : "no tasks"), { on: () => { if (typeof showView === "function") showView("today"); } }),
    tile("◎ Must-dos", w.pct != null ? gRoll(w.pct + "%", "bto-ms") : "–", mustSub, { on: () => { if ((GOALS.must || []).length) gReviewOpen(0); } }),
    tile("🔥 Streak", gRoll(st.cur + " d", "bto-sk"), st.curSub || "active", { on: () => document.getElementById("gSparkCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" }) }),
    tile("👣 Steps · wk", w.steps ? gRoll(nf(w.steps.sum), "bto-st") : "–", w.steps ? "avg " + nf(w.steps.sum / w.steps.n) + "/d" : "tap Health", { on: goTab("health") }),
    tile("📚 Study · wk", w.study ? gRoll(nf(w.study.sum) + "m", "bto-sy") : "–", w.study?.lang.length ? w.study.lang.map(([l, m]) => l + " " + m + "m").join(" · ") : "this week"),
    tile("🍽️ Food left", foodVal, foodSub, { money: true, on: goTab("health") })
  ];
  return gh("div", { class: "gcard", id: "gBento" }, gh("h2", { text: "📊 Week at a glance" }), gh("div", { class: "gbento" }, ...tiles), gWeekLine());
}
function gSparkCard() {
  const t0 = gToday(), start = gDayAdd(t0, -27), w = wrWeek(0), M = w.M, st = gStreakSummary(w);
  const useMust = (GOALS.must || []).length > 0 && (GOALS.doneLog || []).length > 0;
  const mDays = useMust ? new Set([...M.done, ...M.missed].map(k => k.split("|")[0])) : null;
  const hDays = useMust ? null : new Set([...(GOALS.log?.keys() || [])].map(k => k.split("|")[0]));
  const pts = [];
  for (let k = 0; k < 28; k++) {
    const dObj = gDayAdd(start, k), d = gIso(dObj);
    let done = 0, of = 1, logged = false;
    if (useMust) {
      of = GOALS.must.length; logged = mDays.has(d);
      done = logged ? GOALS.must.filter(m => M.done.has(d + "|" + m.id)).length : 0;
    } else {
      of = GOALS.habits.length || 1;
      done = GOALS.habits.filter(h => gDone(d, h.id)).length;
      logged = done > 0 || hDays.has(d);
    }
    const p = of ? done / of : 0;
    pts.push({ k, d, x: +(10 + 300 * k / 27).toFixed(1), y: +(78 - 64 * p).toFixed(1), done, of, pct: Math.round(p * 100), logged });
  }
  const ns = "http://www.w3.org/2000/svg", mk = (n, at) => { const e = document.createElementNS(ns, n); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const svg = mk("svg", { viewBox: "0 0 320 96", class: "gspark", role: "img", "aria-label": "28-day consistency sparkline" });
  const defs = mk("defs", {}), grad = mk("linearGradient", { id: "gSpGrad", x1: "0", y1: "0", x2: "0", y2: "1" });
  grad.append(mk("stop", { offset: "0%", "stop-color": "var(--accent)", "stop-opacity": "0.26" }), mk("stop", { offset: "100%", "stop-color": "var(--accent)", "stop-opacity": "0" }));
  defs.append(grad); svg.append(defs);
  [14, 46, 78].forEach(y => svg.append(mk("line", { x1: "10", y1: y, x2: "310", y2: y, stroke: "var(--edge)", "stroke-dasharray": "2 4", "stroke-width": "1" })));
  /* A day with nothing logged is unknown, not 0%: the line breaks there and only a faint dot marks the day. */
  const runs = [];
  pts.forEach((p, i) => { if (!p.logged) return; if (i && pts[i - 1].logged) runs[runs.length - 1].push(p); else runs.push([p]); });
  runs.filter(r => r.length > 1).forEach(r => {
    const poly = r.map(p => p.x + "," + p.y).join(" ");
    let len = 0;
    for (let i = 1; i < r.length; i++) len += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y);
    svg.append(mk("polygon", { points: r[0].x + ",78 " + poly + " " + r[r.length - 1].x + ",78", fill: "url(#gSpGrad)" }));
    const line = mk("polyline", { points: poly, class: "ln" });
    line.style.setProperty("--len", Math.ceil(len + 10));
    svg.append(line);
  });
  [0, 13, 27].forEach(idx => {
    const lbl = mk("text", { x: pts[idx].x, y: "92", "text-anchor": idx === 0 ? "start" : idx === 27 ? "end" : "middle", fill: "var(--muted)", "font-size": "9" });
    lbl.textContent = wrFmt(pts[idx].d); svg.append(lbl);
  });
  let selIdx = pts.length - 1;
  for (let i = pts.length - 1; i >= 0; i--) { if (pts[i].logged) { selIdx = i; break; } }
  const info = gh("div", { class: "gsub", role: "status" });
  const circles = [];
  const select = idx => {
    selIdx = idx;
    circles.forEach((c, i) => c.classList.toggle("on", i === idx));
    const p = pts[idx], unit = useMust ? "must-dos" : "habit bundles";
    info.textContent = wrDow(p.d) + " " + wrFmt(p.d) + " · " + (p.logged ? p.done + " of " + p.of + " " + unit + " (" + p.pct + "%)" : "not logged");
  };
  pts.forEach((p, i) => {
    const dot = mk("circle", { cx: p.x, cy: p.y, r: p.logged ? "3.2" : "1.6", class: "pt" + (p.logged ? "" : " off") + (i === selIdx ? " on" : "") });
    const hit = mk("circle", { cx: p.x, cy: p.y, r: "8", class: "hit" });
    hit.addEventListener("click", () => select(i));
    dot.addEventListener("click", () => select(i));
    circles.push(dot); svg.append(dot, hit);
  });
  select(selIdx);
  const stats = gh("div", { class: "gstkrow" },
    gh("div", { class: "gstkbox" }, gh("span", { class: "gl", text: "🔥 Best active streak" }), gh("div", { class: "gv" }, gRoll(st.cur + " d", "sp-cur")), gh("span", { class: "gsub", text: st.curSub || "active" })),
    gh("div", { class: "gstkbox" }, gh("span", { class: "gl", text: "🏅 All-time best" }), gh("div", { class: "gv" }, gRoll(st.best + " d", "sp-best")), gh("span", { class: "gsub", text: st.bestSub || "in log" })),
    GOALS.namaaz.length ? gNzWeek(w.nz) : null,
    gh("div", { class: "gstkbox wide" }, gh("span", { class: "gl", text: "🎧 Catch-up Sabaks" }), gh("div", { class: "gv" }, w.sabak ? gTally(w.sabak) : null, gh("span", { text: String(w.sabak) })), gh("span", { class: "gsub", text: "this week" }))
  );
  return gh("div", { class: "gcard", id: "gSparkCard" },
    gh("h2", { text: "📈 28-day rhythm" }),
    gh("div", { class: "gsub", text: (useMust ? "Must-do consistency" : "Habit bundles") + " · tap any point · faint dot = nothing logged" }),
    gh("div", { class: "gspark-wrap" }, svg, info, stats));
}
function gBadges() {
  const t0 = gToday(), w = wrWeek(0), st = gStreakSummary(w);
  const mDaysCount = new Set([...w.M.done, ...w.M.missed].map(k => k.split("|")[0])).size;
  const hDaysCount = new Set([...(GOALS.log?.keys() || [])].map(k => k.split("|")[0])).size;
  const daysLogged = (GOALS.must || []).length && (GOALS.doneLog || []).length ? mDaysCount : hDaysCount;
  const nzDone = (GOALS.namaaz || []).filter(x => x.done).length;
  const hzDone = (GOALS.hifz || []).filter(x => x.done).length;
  const studyTot = (GOALS.study || []).reduce((a, x) => a + (x.min || 0), 0);
  let steps7 = 0;
  for (let k = 0; k < 7; k++) { const d = gIso(gDayAdd(t0, -k)); steps7 += GOALS.steps.get(d) ?? (GOALS.autoSteps || {})[d] ?? 0; }
  /* Counts distinct diary dates only — never reads or displays private journal or Muhasaba text. */
  const diaryDays = new Set((GOALS.journal || []).map(j => j.day).filter(Boolean)).size;
  const msDone = (GOALS.goals || []).reduce((a, g) => a + (g.msDone || 0), 0);
  const defs = [
    ["🌱", "First Rhythm", "Log 3 days", daysLogged, 3, "days", "steel"],
    ["🔥", "7-Day Flame", "7-day streak", st.best, 7, "days", "slate"],
    ["🏔️", "21-Day Anchor", "21-day streak", st.best, 21, "days", "sand"],
    ["🕌", "Catch-Up Steady", "10 catch-up Namaaz", nzDone, 10, "prayed", "slate"],
    ["📖", "Hifz Journey", "5 surahs memorised", hzDone, 5, "surahs", "sand"],
    ["📚", "Deep Study", "300 study minutes", Math.round(studyTot), 300, "min", "slate"],
    ["👣", "50k Stride", "50,000 steps in 7d", Math.round(steps7), 50000, "steps", "sand"],
    ["📔", "Night Writer", "7 diary nights", diaryDays, 7, "nights", "steel"],
    ["🎯", "Milestone Maker", "5 goal milestones", msDone, 5, "milestones", "steel"]
  ];
  const unlocked = defs.filter(x => x[3] >= x[4]).length;
  const detail = gh("div", { class: "gdwsel", role: "status", style: "display:none" });
  const grid = gh("div", { class: "gbadges" });
  let picked = -1;
  const btns = [];
  defs.forEach(([ic, title, desc, cur, goal, unit, tier], idx) => {
    const on = cur >= goal, p = Math.min(1, goal ? cur / goal : 0);
    const btn = gh("button", { class: "gbadge" + (on ? " on" : ""), type: "button", "aria-pressed": "false", onclick: () => {
      picked = picked === idx ? -1 : idx;
      btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === picked)));
      if (picked < 0) { detail.style.display = "none"; return; }
      detail.style.display = "block";
      detail.textContent = ic + " " + title + " · " + (on ? "Unlocked (" + cur.toLocaleString("en-GB") + " " + unit + ")" : cur.toLocaleString("en-GB") + " of " + goal.toLocaleString("en-GB") + " " + unit + " so far");
    } },
      gh("span", { class: "coin " + (on ? tier : "lock"), "aria-hidden": "true", style: on ? null : "--p:" + p.toFixed(3) }, gh("i", { text: ic })),
      gh("b", { text: title }),
      gh("small", { text: on ? "✓ " + desc : cur.toLocaleString("en-GB") + " / " + goal.toLocaleString("en-GB") }));
    btns.push(btn); grid.append(btn);
  });
  return gh("div", { class: "gcard", id: "gBadges" },
    gh("h2", { text: "🏅 Milestones · " + unlocked + " of " + defs.length }),
    gh("div", { class: "gsub", text: "Earned automatically from your logs · tap any coin for progress." }),
    grid, detail);
}
/* What only the old "This week" card showed, Monday to today: one line under Week at a glance (28 Dec). */
function gWeekLine() {
  const t0 = gToday(), mon = gDayAdd(t0, -((t0.getDay() + 6) % 7)), from = gIso(mon), to = gIso(t0);
  const days = Math.round((t0 - mon) / 864e5) + 1, H = GOALS.habits.length || 1, inWk = d => d && d >= from && d <= to;
  let ticks = 0; for (let k = 0; k < days; k++) { const d = gIso(gDayAdd(mon, k)); GOALS.habits.forEach(h => { if (gDone(d, h.id)) ticks++; }); }
  const hz = GOALS.hifz.filter(x => x.done && inWk(x.on)).length, nights = new Set(GOALS.journal.filter(j => inWk(j.day)).map(j => j.day)).size;
  const parts = [["✅", "Habits " + Math.round(100 * ticks / (H * days)) + "%"]];
  if (GOALS.hifz.length) parts.push(["📖", "Hifz " + hz + " surah" + (hz === 1 ? "" : "s")]);
  parts.push(["📔", "Diary " + nights + " night" + (nights === 1 ? "" : "s")]);
  return gh("div", { class: "gwkl", role: "group", "aria-label": "This week, Monday to today" }, ...parts.map(([i, t]) => gh("span", {}, gh("b", { text: i }), " " + t)));
}
/* 4 weeks, a row a week: brighter = more bundles done that day (phones; the year view stays on wide screens). */
function gWeeks4() {
  const t = gToday(), H = GOALS.habits.length || 1, grid = gh("div", { class: "g4w", role: "img", "aria-label": "Last 4 weeks of habits" });
  const start = gDayAdd(t, -27);
  for (let k = 0; k < 28; k++) { const d = gDayAdd(start, k), key = gIso(d), c = GOALS.habits.filter(h => gDone(key, h.id)).length;
    grid.append(gh("i", { style: c ? "background:color-mix(in srgb,var(--accent) " + Math.round(12 + 48 * c / H) + "%,transparent)" + (k === 27 ? ";outline:2px solid var(--ink)" : "") : (k === 27 ? "outline:2px solid var(--ink)" : ""), title: key + ": " + c + " of " + H }, gh("span", { text: d.getDate() }))); }
  return gh("div", { class: "gcard gphone" }, gh("h2", { text: "🌿 Last 4 weeks" }), gh("div", { class: "gsub", text: "Brighter = more habit bundles done that day." }), grid);
}
/* Grocery list (Add view). Ticking marks it bought in the goals sheet; it never records an expense. */
const gGrocery = gKept(function gGrocery0() {
  const box = document.getElementById("gGrocery");
  if (!box) return;
  box.textContent = "";
  const today = gIso(gToday()), list = GOALS.grocery.filter(x => !x.done || x.on === today);
  const ul = gh("div", { class: "gtodo" });
  list.forEach(x => ul.append(gh("button", { class: x.done ? "on" : "", "data-fresh": gFresh(x), "aria-pressed": x.done ? "true" : "false", onclick: () => gGroTick(x, today) }, gh("span", { class: "gbx" + (x.done ? gPopCls(x) : ""), text: x.done ? "✓" : "" }), gh("span", { class: "gtt", text: x.item }))));
  if (!list.length) ul.append(gh("div", { class: "gsub", text: "Nothing to buy." }));
  const inp = gh("input", { type: "text", "data-k": "gro-add", placeholder: "Add to the grocery list", "aria-label": "Add to the grocery list", maxlength: 120 }), add = gh("button", { class: "gadd", text: "Add" });
  const go = () => { const item = inp.value.trim(); if (!item) return; const x = { row: 0, item, added: today, done: false, on: "" }; GOALS.grocery.push(x); inp.value = ""; gClean(inp); const landed = gFly(inp, x, item, gGrocery);
    gEnqueue(async () => { const res = await gCall("append_values", { range: "GROCERY!A1", values: [[item, today, 0, "", ""]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) x.row = +m[1]; else { const r = await gCall("get_values", { range: "GROCERY!A2:A" }); const v = r?.payload?.values || []; for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0] || "").trim() === item) { x.row = i + 2; break; } }
      if (!x.row) throw new Error("row not found");
      if (x.done) await gCall("update_values", { range: "GROCERY!C" + x.row + ":D" + x.row, values: [[1, today]] });
    }).catch(() => { if (!x.row) gDrop(GOALS.grocery, x); if (typeof banner === "function") gBanner("err", "Couldn't save that item. Try again."); }).finally(() => landed.then(gGrocery)); };
  add.onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
  box.append(gh("div", { class: "gnl", text: "🛒 Grocery list · " + GOALS.grocery.filter(x => !x.done).length + " to buy" }), ul, gh("div", { class: "gaddrow" }, inp, gMic(inp), add),
    gh("div", { class: "gsub", text: "Ticking an item only marks it bought. The expense comes from your receipt." }));
});
function gGroTick(x, today) {
  x.done = !x.done; x.on = x.done ? today : ""; if (x.done) gPop(x); gGrocery(); if (typeof gRenderNow === "function") gRenderNow();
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

const gAreaCol = { faith: "var(--accent-line)", study: "var(--accent-line)", career: "var(--accent-line)" };

async function gTick(id, on) {
  const day = gIso(gToday()), at = gTapAt();
  GOALS.log.set(day + "|" + id, on); if (on) gPop(id);
  gRender();
  if (on && GOALS.habits.every(h => gDone(day, h.id))) gBurst(at);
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
    H.forEach(h => col.append(gh("i", { class: gDone(gIso(d), h.id) ? "on" : "", title: h.name })));
    col.append(gh("span", { text: gWd(d) }));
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
  const show = () => box.replaceChildren(...[g.next ? gh("div", { dir: "auto" }, gh("b", { text: "Next step: " }), gh("span", { class: wrCls(g.next), text: g.next })) : gh("div", { class: "gsub", text: "No next step yet." }),
    G_NEXT_LOCKED.includes(g.id) ? null : gh("button", { class: "gsmall", text: g.next ? "✏️ Edit next step" : "＋ Add next step", onclick: e => { e.stopPropagation(); edit(); } })].filter(Boolean));
  const edit = () => {
    const inp = gh("input", { type: "text", class: wrCls(g.next), "data-k": "next-" + g.id, value: g.next, maxlength: 200, "aria-label": "Next step for " + g.title });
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
    ms.append(gh("button", { class: on ? "on" : "", onclick: () => gSetMs(g, on && i === g.msDone - 1 ? i : i + 1) }, gh("span", { class: "dot" }), gh("span", { class: wrCls(m), text: m })));
  });
  const row = gh("div", { class: "row" });
  if (g.list === "Active") row.append(gh("button", { text: "Move to Someday", onclick: () => gSetList(g, "Someday") }), gh("button", { text: "🏆 Achieved", onclick: () => gSetList(g, "Done") }));
  else if (g.list !== "Done") row.append(gh("button", { class: "primary", text: "Make active", onclick: () => gSetList(g, "Active") }));
  return gh("div", { class: "gdet" }, gh("h2", { class: wrCls(g.title), text: g.emoji + " " + g.title }),
    g.target ? gh("div", {}, gh("b", { text: "Target: " }), gh("span", { class: wrCls(g.target), text: g.target })) : null, g.now ? gh("div", {}, gh("b", { text: "Now: " }), gh("span", { class: wrCls(g.now), text: g.now })) : null,
    gNextStep(g), g.why ? gh("div", { class: "gsub" + (wrCls(g.why) ? " money" : ""), text: "Why: " + g.why }) : null,
    g.ms.length ? gh("div", { class: "gsub", text: "Milestones · tap the last one you've reached" }) : null, ms, row);
}
async function gWrite(range, value, undo) {
  return gEnqueue(() => gCall("update_values", { range, values: [[value]] }))
    .catch(() => { undo(); if (typeof banner === "function") gBanner("err", "Couldn't save to your goals sheet. Try again."); })
    .finally(gRender);
}
function gSetMs(g, n) { if (g.id === "g03" && GOALS.hifz.length) return; gSetMs2(g, n); }
function gSetMs2(g, n) { const old = g.msDone, at = gTapAt(); g.msDone = n; gRender(); if (n > old && FOCUS.includes(g.id)) gBurst(at); gWrite("GOALS!K" + g.row, n, () => { g.msDone = old; }); }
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
  const moodCol = ["", "var(--bad)", "var(--sand)", "var(--muted)", "var(--teal)", "var(--good)"];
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
      if (c) style = "background:color-mix(in srgb,var(--accent) " + Math.round(12 + 48 * c / H) + "%,transparent)";
      if (j && j.mood) style += ";box-shadow:inset 0 0 0 2px " + moodCol[j.mood];
      if (key === t) style += ";outline:2px solid var(--ink)";
      grid.append(gh("i", { style, title: key + ": " + c + " of " + H + " bundles" + (j?.mood ? " · mood " + j.mood + "/5" : "") }));
    }
  }
  return gh("div", { class: "gcard" }, gh("h2", { text: "🌿 " + y + " in pixels" }), gh("div", { class: "gsub", text: "Brighter = more bundles done that day. A coloured edge = your mood from Close the day." }), grid);
}

function gShelf() {
  const lists = [["Someday", "🌈"], ["Paused", "⏸️"], ["Character", "💎"], ["Giving", "🤲"], ["Habit", "🌱"]];
  const tabs = gh("div", { class: "gtabs" });
  lists.forEach(([l, ic]) => { const n = GOALS.goals.filter(g => g.list === l).length; tabs.append(gh("button", { "aria-pressed": GOALS.shelf === l ? "true" : "false", text: ic + " " + l + " · " + n, onclick: () => { GOALS.shelf = l; GOALS.sel = null; gRender(); document.getElementById("gShelf")?.scrollIntoView({ block: "nearest" }); } })); });
  const chips = gh("div", { class: "gchips" });
  GOALS.goals.filter(g => g.list === GOALS.shelf).forEach(g => chips.append(gh("button", { style: "border-color:" + (gAreaCol[g.area] || "var(--edge)"), onclick: () => { GOALS.sel = GOALS.sel === g.id ? null : g.id; gRender(); document.getElementById("gShelf")?.scrollIntoView({ block: "nearest" }); } }, gh("span", { class: wrCls(g.title), text: g.emoji + " " + g.title }))));
  const card = gh("div", { class: "gcard", id: "gShelf" }, gh("h2", { text: "📚 Everything else" }), gh("div", { class: "gsub", text: "Not forgotten, just not now. Tap one to see it or make it active." }), tabs, chips);
  const g = GOALS.goals.find(x => x.id === GOALS.sel && x.list === GOALS.shelf);
  if (g) card.append(gDetail(g));
  return card;
}

function gDuas() {
  const grid = gh("div", { class: "gduas" });
  GOALS.duas.filter(d => d.status !== "Fulfilled").forEach(d => grid.append(gh("div", { class: "gdua" }, gh("span", { class: "gde", text: d.emoji }), gh("b", { class: wrCls(d.title), text: d.title }), d.words ? gh("small", { class: wrCls(d.words), text: d.words }) : null,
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
    }).catch(() => { gDrop(GOALS.duas, d); gRender(); if (typeof banner === "function") gBanner("err", "Couldn't save that Dua. Try again."); });
  };
  dua.onkeydown = e => { if (e.key === "Enter") add.click(); };
  return gh("div", { class: "gcard" }, gh("h2", { text: "🤲 My Duas" }), gh("div", { class: "gsub", text: "Held in Dua, with no deadline and no score." }), grid,
    gh("div", { class: "gform gduaadd" }, gh("div", { class: "gaddrow" }, dua, add), words));
}
/* Recently achieved (28 Dec, his yes): real wins with their day, newest first, worked out from tabs already read. Nothing here is typed or saved, so
   an undone tick or a corrected log line leaves the list by itself. Diary wins, thoughts and Muhasaba are not used. */
function gAchList() {
  const out = [], log = (GOALS.doneLog || []).filter(x => x.status !== "missed"), add = (day, icon, t, sub) => day && out.push({ day, icon, t, sub });
  const perDay = (list, n) => { const m = new Map(); list.forEach(x => { const v = n(x); if (v) m.set(x.day || x.on, [...(m.get(x.day || x.on) || []), v]); }); return m; };
  perDay(log, x => wrSabaks(x.what)).forEach((v, day) => { const n = v.reduce((a, b) => a + b, 0); add(day, "🎧", n === 1 ? "Pending sabak finished" : n + " pending sabaks finished"); });
  const surahs = perDay(GOALS.hifz.filter(x => x.done && x.on), x => x.name + (x.part ? " (" + x.part + ")" : ""));
  surahs.forEach((v, day) => add(day, "📖", v.join(", ") + " memorised"));
  /* Papers, a whole Juz and the like, in his logged words; a repeat shows once, on its latest day. */
  wrMiles(log.filter(x => !wrSabaks(x.what) && !(x.type === "Hifz · Jadid" && surahs.has(x.day))).sort((a, b) => b.day.localeCompare(a.day))).forEach(x => add(x.day, gTc(x.type)[0], x.what));
  /* A full bundle of the tally, and the whole list. */
  const nz = GOALS.namaaz.filter(x => x.done && x.on).sort((a, b) => a.on.localeCompare(b.on) || a.n - b.n), before = GOALS.namaaz.filter(x => x.done && !x.on).length;
  nz.forEach((x, i) => { const k = before + i + 1; if (k === GOALS.namaaz.length) add(x.on, "🕌", "All " + k + " catch-up Namaaz prayed"); else if (k % 5 === 0) add(x.on, "🕌", k + " catch-up Namaaz prayed"); });
  /* Must-do streaks at 3 (first time only), 7, 14, 21 and every 30 days, by the same fair rule as the Week in Review. */
  const M = wrMarks(), today = gIso(gToday()), runs = new Map();
  (GOALS.must || []).forEach(m => { let three = false; wrStreak(m.id, today, M, (n, day) => {
    if (n === 3 ? three : !(n === 7 || n === 14 || n === 21 || n % 30 === 0)) return;
    if (n === 3) three = true;
    const key = day + "|" + n; runs.set(key, [...(runs.get(key) || []), gMustShort(m)]); }); });
  runs.forEach((v, key) => { const [day, n] = key.split("|"); add(day, "🔥", n + "-day streak", v.join(" · ")); });
  /* Finished weeks inside the food target. A week without a food receipt says nothing, so it isn't called a win. */
  for (let off = -1; off >= -6; off--) { const mon = wrMonday(off), days = [...Array(7)].map((_, k) => gIso(gDayAdd(mon, k))), { food, cap } = wrFood(days);
    if (food > 0 && cap && food <= cap) add(days[6], "🍽️", "Food week under target", wrEur(food) + " of " + wrEur(cap)); }
  return out.filter(x => x.day <= today).sort((a, b) => b.day.localeCompare(a.day));
}
function gAchieved() {
  const all = gAchList(), shown = all.slice(0, GOALS.achAll ? 30 : 5), today = gIso(gToday()), yd = gIso(gDayAdd(gToday(), -1));
  const card = gh("div", { class: "gcard", id: "gAch" }, gh("h2", { text: "🏆 Recently achieved" }));
  card.append(shown.length ? gh("div", { class: "gach", role: "list" }, ...shown.map(x => gh("div", { class: "gachr", role: "listitem" }, gh("i", { "aria-hidden": "true", text: x.icon }),
    gh("div", {}, gh("b", { dir: "auto", class: wrCls(x.t), text: x.t }), x.sub ? gh("small", { class: wrCls(x.sub), text: x.sub }) : null),
    gh("small", { text: x.day === today ? "Today" : x.day === yd ? "Yesterday" : wrDow(x.day) + " " + wrFmt(x.day) }))))
    : gh("div", { class: "gsub", text: "A finished sabak, a 3-day streak or a week under your food target shows here by itself." }));
  if (all.length > 5) card.append(gh("button", { class: "glink", "aria-expanded": String(!!GOALS.achAll), text: GOALS.achAll ? "Show fewer" : "Show " + (Math.min(all.length, 30) - 5) + " more", onclick: () => { GOALS.achAll = !GOALS.achAll; card.replaceWith(gAchieved()); } }));
  /* Finished goals and fulfilled Duas have no date in the sheet, so they stay as chips. */
  const wall = [...GOALS.goals.filter(g => g.list === "Done").map(g => "🏆 " + g.emoji + " " + g.title), ...GOALS.duas.filter(d => d.status === "Fulfilled").map(d => "✨ " + d.emoji + " " + d.title)];
  if (wall.length) card.append(gh("div", { class: "gfh", text: "Goals achieved & Duas fulfilled" }), gh("div", { class: "gwall" }, ...wall.map(t => gh("span", { dir: "auto", class: wrCls(t), text: t }))));
  return card;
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
  const save = (w, q, k, src) => {
    w = String(w || "").trim(); if (!w) return;
    const x = { row: 0, day, meal, what: w, qty: String(q || "").trim(), kcal: k || 0 };
    GOALS.food.push(x); gClean(what, qty, kc); what.value = qty.value = kc.value = ""; gFly(src || what, x, x.what, gRender);
    gEnqueue(async () => {
      const res = await gCall("append_values", { range: "FOOD!A1", values: [[day, x.meal, x.what, x.qty, "", x.kcal || ""]] });
      const m = String(res?.payload?.updates?.updatedRange || res?.payload?.content?.updates?.updatedRange || "").match(/![A-Z]+(\d+)/);
      if (m) x.row = +m[1];
      else { const all = await gCall("get_values", { range: "FOOD!A2:C" }).catch(() => null), v = all?.payload?.values || [];
        for (let i = v.length - 1; i >= 0; i--) if (gParseDay(v[i][0]) === day && String(v[i][2] || "").trim() === x.what) { x.row = i + 2; break; } }
    }).catch(() => { gDrop(GOALS.food, x); gRender(); if (typeof banner === "function") gBanner("err", "Couldn't save that. Try again."); });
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
    if (items.length) list.append(gh("div", { class: "gfrow", "data-fresh": items.some(gFresh) }, gh("b", { text: m }), gh("span", { dir: "auto", text: items.map(f => f.what + (f.qty ? " (" + f.qty + ")" : "")).join(", ") })));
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
  card.append(list, chips, gh("div", { class: "gaddrow" }, what, gMic(what), add), gh("div", { class: "gaddrow" }, qty, kc),
    ideas.length ? gh("div", { class: "gideas" }, ...ideas.map(w => gh("button", { class: "gidea", dir: "auto", text: "＋ " + w, onclick: e => save(w, "", 0, e.currentTarget) }))) : null);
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
  const grid = gh("div", { class: "gmgrid", role: "img", "aria-label": "Mood for each day this month; a ring marks a day with a win" });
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
