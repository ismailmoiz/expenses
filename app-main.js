/* Google file ids come from LEDGER_IDS in the private ledger-config.js (set in app-start.js). */
let MASTER = "", ITEMSHEET = "", PHOTO_FOLDER = "";

const SERVER = "Google Sheets";

const RATE = 4.2;

function renderDaily() {
  const box = document.getElementById("dstrip");
  if (!box) return;
  box.textContent = "";
  const now = new Date, y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), dim = new Date(y, m + 1, 0).getDate();
  /* one food rule everywhere: FOOD* + GIFT, his own rows, never GIVING */
  const month = foodSpent(y, m);
  const t0 = new Date(y, m, d);
  const today = receipts.filter((r => r.date && +new Date(r.date.getFullYear(), r.date.getMonth(), r.date.getDate()) === +t0 && isOwnFoodReceipt(r))).reduce(((s, r) => s + (r.eur || 0)), 0);
  const TGT = foodTarget(), perDay = TGT / dim, allowed = perDay * d, diff = month - allowed, left = TGT - month, restDays = dim - d + 1;
  const e2 = n => "€" + Math.abs(n).toFixed(2);
  const chip = (cls, lab, val, sub) => {
    const c = document.createElement("div");
    c.className = "ds " + cls;
    [ [ "dl", lab ], [ "dv", val ], [ "dd", sub ] ].forEach((([k, t]) => {
      const x = document.createElement("div");
      x.className = k;
      x.textContent = t;
      c.append(x);
    }));
    box.append(c);
  };
  chip("td", "🛒 Today", e2(today), "food + gifts with receipts");
  chip("tgt", "🎯 Target / day", e2(perDay), "€" + TGT + " ÷ " + dim + " days");
  chip(diff > 0 ? "over" : "ok", diff > 0 ? "⚠ Over so far" : "✓ Under so far", (diff > 0 ? "+" : "−") + e2(diff), "spent " + e2(month) + " vs " + e2(allowed) + " by day " + d);
  chip(left < 0 ? "over" : "ok", "💶 Left this month", (left < 0 ? "−" : "") + e2(left), left > 0 ? e2(left / restDays) + "/day for " + restDays + " days" : "over the €" + TGT);
  const isSmallGive = r => r.cat === "GIVING" && /SADAQA|NAZAR|QARD/.test(up(r.desc));
  const given = rows.filter((r => r.year === y && r.mon === m && isFinite(r.amt) && isSmallGive(r))).reduce(((s, r) => s + r.amt), 0) / RATE;
  /* No giving target (owner's rule): giving is noted when it happens. Show only what was given. */
  chip("give", "🤲 Giving this month", e2(given), given > 0 ? "✓ given and noted, thank you" : "nothing noted yet this month");
}

function renderBalances() {
  const box = document.getElementById("bals");
  if (!box) return;
  box.textContent = "";
  const f0 = n => Math.round(n).toLocaleString("en-US"), f2 = n => n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const expA = BAL.exp * 4.2, spendE = BAL.exp + BAL.emo / 4.2;
  const card = (cls, icon, name, val, sub, ok) => {
    const c = document.createElement("div");
    c.className = "bal " + cls;
    const d = document.createElement("span");
    d.className = "vf " + (ok ? "ok" : "wait");
    d.textContent = ok ? "✓" : "!";
    d.title = ok ? "Confirmed from your statement" : "Not confirmed yet: send a screenshot";
    c.append(d);
    const n = document.createElement("div");
    n.className = "bn";
    n.textContent = icon + " " + name;
    const v = document.createElement("div");
    v.className = "bv";
    v.append(rollNode(val, "bal-" + cls));
    const s2 = document.createElement("div");
    s2.className = "bs";
    s2.textContent = sub;
    c.append(n, v, s2);
    box.append(c);
  };
  card("b-1", "🇩🇪", WHO.acctMain, "€" + f2(BAL.exp), "AED " + f0(expA) + " · " + BAL.asOf, VERIFIED.exp);
  card("b-2", "💳", WHO.acctWallet, "AED " + f2(BAL.emo), "€" + f0(BAL.emo / 4.2) + " · subscriptions", VERIFIED.emo);
  card("b-3", "🇮🇳", WHO.acctHome, "₹" + Math.round(BAL.zha).toLocaleString("en-IN"), "as of " + BAL.zhaAsOf, VERIFIED.zha);
  const allE = spendE + (BAL.zha - BAL.zhaLoans) / 25.6 / 4.2;
  card("b-tot", "∑", "All our money", "€" + f0(allE), "spendable", ["exp", "emo", "zha"].every(k => VERIFIED[k]));
  let lg = document.getElementById("vlegend");
  if (!lg) {
    lg = document.createElement("div");
    lg.id = "vlegend";
    lg.className = "vlegend";
    box.after(lg);
  }
  lg.innerHTML = '<span><i class="ok"></i>Confirmed from your statement</span><span><i class="wait"></i>Waiting for your screenshot</span>';
}

function renderCountdown() {
  const box = document.getElementById("cdown");
  if (!box) return;
  box.textContent = "";
  const today = new Date;
  today.setHours(0, 0, 0, 0);
  const dd = d => Math.round((d - today) / 864e5);
  const M3 = [ "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" ], fmtD = d => d.getDate() + " " + M3[d.getMonth()];
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const tile = ({theme: theme, icon: icon, frac: frac, pct: pct, big: big, unit: unit, title: title, sub: sub, on: on, times: times}) => {
    const c = mk("div", "cd t-" + theme + (on ? " on" : ""));
    const top = mk("div", "top"), rw = mk("div", "rw");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("class", "ring");
    const R = 27, C = 2 * Math.PI * R;
    const trk = document.createElementNS(NS, "circle");
    [ [ "cx", 32 ], [ "cy", 32 ], [ "r", R ], [ "fill", "none" ], [ "stroke-width", 6 ], [ "class", "trk" ] ].forEach((([k, v]) => trk.setAttribute(k, v)));
    const arc = document.createElementNS(NS, "circle");
    [ [ "cx", 32 ], [ "cy", 32 ], [ "r", R ], [ "fill", "none" ], [ "stroke-width", 6 ], [ "class", "arc" ], [ "transform", "rotate(-90 32 32)" ], [ "stroke-dasharray", C.toFixed(2) ], [ "stroke-dashoffset", C.toFixed(2) ] ].forEach((([k, v]) => arc.setAttribute(k, v)));
    svg.append(trk, arc);
    rw.append(svg, mk("div", "ic", icon));
    top.append(rw, mk("span", "pct", pct));
    const num = mk("div", "num");
    num.append(mk("b", "", String(big)), mk("span", "", unit));
    c.append(top, num, mk("div", "ttl", title), mk("div", "sub", sub));
    if (times) {
      const tm = mk("div", "times");
      if (!times.nofast) tm.append(mk("div", "fastlen", "⏱ " + times.len + " fast" + (times.label ? " · " + times.label : ""))); else tm.append(mk("div", "fastlen", "🍽 " + (times.label || "no fast · normal food budget")));
      const chips = times.nofast ? [ [ "🌅", "Sunrise", times.rise ], [ "🌇", "Maghrib", times.iftar ] ] : [ [ "🌌", "Sihori ends" + (times.est ? " ~est." : ""), times.sehri ], [ "🌅", "Sunrise", times.rise ], [ "🌇", "Maghrib · iftar", times.iftar ] ];
      const g = mk("div", "tgrid" + (times.nofast ? " two" : ""));
      chips.forEach((([i, l, v]) => {
        const x = mk("div", "tchip");
        x.append(mk("span", "ti", i), mk("b", "", v), mk("small", "", l));
        g.append(x);
      }));
      tm.append(g);
      c.append(tm);
    }
    if (theme === "visa") c.append(mk("div", "flag"));
    requestAnimationFrame((() => requestAnimationFrame((() => arc.setAttribute("stroke-dashoffset", (C * (1 - Math.max(.02, Math.min(1, frac)))).toFixed(2))))));
    box.append(c);
  };
  const journey = target => (today - ARRIVED_DE) / (target - ARRIVED_DE);
  FASTS.forEach(((f, i) => {
    const a = dd(f.start), end = new Date(f.start);
    end.setDate(end.getDate() + f.days - 1);
    if (f.theme !== "ramadan" || a <= 0) return;
    const theme = f.theme, icon = {
      rajab: "🌙",
      shaban: "🌱",
      ramadan: "🏮"
    }[f.theme];
    const t1 = fastTimes(f.start), tl = fastTimes(end);
    t1.label = "day 1 → " + tl.len + " on last day";
    if (a > 0) tile({
      theme: theme,
      icon: icon,
      frac: journey(f.start),
      pct: fmtD(f.start),
      big: a,
      unit: a === 1 ? "day" : "days",
      title: "to " + f.name,
      sub: f.days + " fasting days · " + fmtD(f.start) + " – " + fmtD(end) + " · food €" + FOOD_FAST_DAY + "/day",
      times: t1
    }); else if (-a < f.days) {
      const tt = fastTimes(today);
      tt.label = "today";
      tile({
        theme: theme,
        icon: icon,
        frac: (1 - a) / f.days,
        pct: "fasting now",
        big: 1 - a,
        unit: "/ " + f.days,
        title: f.name + " · day " + (1 - a),
        sub: f.days + a - 1 + " days left · food €" + FOOD_FAST_DAY + "/day",
        on: true,
        times: tt
      });
    } else tile({
      theme: theme,
      icon: "✨",
      frac: 1,
      pct: "done",
      big: "✓",
      unit: "",
      title: f.name,
      sub: "Mubarak — completed"
    });
  }));
  const sm = dd(SIX_MONTHS);
  tile({
    theme: "six",
    icon: "🛂",
    frac: journey(SIX_MONTHS),
    pct: Math.round(Math.min(1, journey(SIX_MONTHS)) * 100) + "% done",
    big: Math.max(0, sm),
    unit: "days",
    title: WHO.sixTitle || "to the 6-month mark",
    sub: WHO.arrivedSub
  });
  const ve = dd(VISA_END);
  tile({
    theme: "visa",
    icon: "🇩🇪",
    frac: journey(VISA_END),
    pct: WHO.visaUntil,
    big: Math.max(0, ve),
    unit: "days",
    title: "to visa end",
    sub: WHO.visaSub,
    on: ve < 120
  });
}

const MONTHS = [ "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC" ];

const DEFAULT_CATS = [ "FOOD-SUPERMARKET", "FOOD-SNACKS", "FOOD-BREAKFAST", "FOOD-LUNCH", "FOOD-DINNER", "FOOD-TREAT", "FOOD-DESSERTS", "UTILITIES", "PERSONAL", "MEDICAL", "TRANSPORT", "TRAVEL", "RENT", "MOBILE", "KIDS", "GIVING", "ENTERTAINMENT", "CLOTHING", "GIFT", "STUDY" ];

const GIVING_IS_POSITIVE = true;

const isContrib = r => /WAJEBAAT/.test(up(r.desc)) || GIVING_IS_POSITIVE && r.cat === "GIVING";

const isTransfer = r => r.cat === "TRANSFER";

const ITEM_TYPES = [ "food", "drink", "household", "personal care", "medicine", "clothing", "electronics", "other" ];

const $ = s => document.querySelector(s);

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k in n) n[k] = v; else n.setAttribute(k, v);
  }
  for (const c of kids) if (c != null) n.append(c);
  return n;
};

/* Text with its money amounts in <span class="money">, so the 👁 button can blur just those. */
const cash = t => String(t).split(/([€₹]\s?[\d.,]*\d|AED\s?[\d.,]*\d)/).map((x, i) => i % 2 ? el("span", { class: "money", text: x }) : x);

/* Odometer digit roll: animates digits vertically only when a figure first appears or changes; respects prefers-reduced-motion. */
const rollPrev = new Map();
function rollNode(text, key) {
  const s = String(text ?? ""), calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const old = key ? rollPrev.get(key) : null;
  if (key) rollPrev.set(key, s);
  if (calm || old === s || !/\d/.test(s)) return s;
  const wrap = el("span", { class: "roll", "aria-label": s }), reels = [];
  let di = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      const target = +ch, from = old ? (target + 8) % 10 : 0;
      const track = el("span", { class: "rt", style: `--v:${from};--d:${Math.min(180, di * 28)}ms` }, ...[0,1,2,3,4,5,6,7,8,9].map(n => el("i", { text: String(n) })));
      reels.push([track, target]);
      wrap.append(el("span", { class: "rd", "aria-hidden": "true" }, track));
      di++;
    } else wrap.append(el("span", { class: "rs", "aria-hidden": "true", text: ch }));
  }
  requestAnimationFrame(() => requestAnimationFrame(() => reels.forEach(([tr, v]) => tr.style.setProperty("--v", String(v)))));
  return wrap;
}

const fmt = (n, d = 0) => (isFinite(n) ? n : 0).toLocaleString("en-US", {
  minimumFractionDigits: d,
  maximumFractionDigits: d
});

const num = v => {
  if (typeof v === "number") return v;
  const s = String(v ?? "").replace(/[−–]/g, "-").replace(/[,\s€$₹]|AED|EUR|INR/gi, "").replace(/^\((.*)\)$/, "-$1");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const n = Number(s);
  return isFinite(n) ? n : NaN;
};

const up = s => String(s ?? "").trim().toUpperCase();

let mcp = null, sample = null;

let rows = [];

let income = {};

let receipts = [], items = [];
/* An empty tab that was read is not the same as one still loading. */
let receiptsLoaded = false, itemsLoaded = false;

let lastSync = null;

let now = new Date;

let selYear = now.getFullYear(), selMon = now.getMonth();

function fillPickers() {
  const sm = $("#selMonth");
  sm.textContent = "";
  MONTHS.forEach(((m, i) => sm.append(el("option", {
    value: i,
    text: m
  }))));
  sm.value = selMon;
  const years = new Set([ now.getFullYear() ]);
  rows.forEach((r => r.year && years.add(r.year)));
  const sy = $("#selYear");
  sy.textContent = "";
  [ ...years ].sort(((a, b) => b - a)).forEach((y => sy.append(el("option", {
    value: y,
    text: y
  }))));
  sy.value = selYear;
}

$("#selMonth").onchange = e => {
  selMon = +e.target.value;
  renderAll();
};

$("#selYear").onchange = e => {
  selYear = +e.target.value;
  renderAll();
};

document.querySelectorAll("nav.tabs button").forEach((b => b.onclick = () => showTab(b.dataset.tab)));

function showTab(t) {
  document.querySelectorAll("nav.tabs button").forEach((b => b.setAttribute("aria-selected", b.dataset.tab === t)));
  document.querySelectorAll("section.panel").forEach((p => p.hidden = p.dataset.panel !== t));
  try {
    localStorage.setItem("tab", t);
  } catch {}
  if ((t === "spend" || t === "waj") && typeof renderSpend === "function") try {
    renderSpend();
  } catch {}
}

try {
  const t = localStorage.getItem("tab");
  if (t) showTab(t);
} catch {}

function banner(kind, msg, action) {
  const b = $("#banner");
  /* The minute refresh calls banner() with nothing: it clears sync messages but leaves an Undo or a goals message up (#7). */
  if (!arguments.length && +(b.dataset.keepUntil || 0) > Date.now()) return;
  b.dataset.keepUntil = "";
  b.textContent = "";
  if (!msg) return;
  const box = el("div", {
    class: "banner " + (kind || "")
  }, el("span", {
    text: msg
  }));
  if (action) box.append(el("button", {
    text: action.label,
    onclick: action.fn
  }));
  b.append(box);
}

function errCopy(e) {
  switch (e?.code) {
   case "needs_reauth":
    return window.LEDGER_SITE ? "Your Google sign-in has run out. Sign in with Google again, then press Refresh." : "Your Google Sheets sign-in has expired. Reconnect Google Sheets in claude.ai Settings → Connectors, then press Refresh.";

   case "server_not_connected":
    return window.LEDGER_SITE ? "This Google account can't open the ledger sheet. Sign in with the account that owns it." : "Google Sheets isn't connected for you. Add it in claude.ai Settings → Connectors, then press Refresh.";

   case "selection_required":
    return "You have more than one Google Sheets connector. Choose one in the prompt claude.ai shows, then press Refresh.";

   case "not_in_manifest":
    return "This page isn't allowed to use Google Sheets. Allow it in the page's Permissions menu.";

   case "approval_required":
    return "This page needs your OK to read your Google Sheets.";

   case "blocked_by_policy":
    return "Your organization blocks this Google Sheets action.";

   case "server_unavailable":
    return "Google Sheets didn't answer in time. Press Refresh to try again.";

   case "tool_error":
    return "Google Sheets refused the request: " + (e.message || "").slice(0, 200);

   default:
    return "Couldn't reach Google Sheets (" + (e?.code || "unknown") + "). Press Refresh to try again.";
  }
}

function monIndex(v) {
  const s = up(v).slice(0, 3);
  const i = MONTHS.indexOf(s);
  return i;
}

function parseExpenses(values) {
  const out = [];
  (values || []).forEach(((v, i) => {
    const amt = num(v[0]);
    const year = parseInt(num(v[4]));
    out.push({
      r: i + 2,
      amt: amt,
      desc: String(v[1] ?? "").trim(),
      cat: up(v[2]),
      resp: String(v[3] ?? "").trim(),
      year: isFinite(year) ? year : null,
      mon: monIndex(v[5]),
      paid: String(v[6] ?? "").trim(),
      raw: v.slice(0, 7)
    });
  }));
  return out;
}

function parseIncome(values) {
  const o = {};
  (values || []).forEach((v => {
    const y = parseInt(num(v[0]));
    const inc = num(v[1]);
    if (isFinite(y) && isFinite(inc)) o[y] = inc;
  }));
  return o;
}

function parseDate(v) {
  if (!v) return null;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/);
  if (m) {
    const day = +m[1], mon = +m[2], d = new Date(+m[3], mon - 1, day);
    return d.getMonth() === mon - 1 && d.getDate() === day ? d : null;  // day first (Europe); no roll-over
  }
  const n = num(s);
  if (isFinite(n) && n > 3e4 && n < 8e4) return new Date(Date.UTC(1899, 11, 30) + n * 864e5);
  const d = new Date(s);
  return isNaN(d) ? null : d;
}

const iso = d => d ? d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") : "";

const mkey = (y, m) => y * 12 + m;

function monthTotals() {
  const t = new Map;
  for (const r of rows) if (!isContrib(r) && !isTransfer(r) && r.year && r.mon >= 0 && isFinite(r.amt)) t.set(mkey(r.year, r.mon), (t.get(mkey(r.year, r.mon)) || 0) + r.amt);
  return t;
}

function baselineFor(totals, key) {
  let s = 0, n = 0;
  for (let k = key - 12; k < key; k++) if (totals.has(k)) {
    s += totals.get(k);
    n++;
  }
  return n ? s / n : NaN;
}

function inMonth(y, m) {
  return rows.filter((r => r.year === y && r.mon === m && isFinite(r.amt)));
}

function spendInMonth(y, m) {
  return inMonth(y, m).filter((r => !isContrib(r) && !isTransfer(r)));
}

/* Payouts still to arrive from month k to PAY_LAST: a month whose payout is marked done in DUE (APP_CONFIG) is already in the balance (#19, audit 24 Dec). */
function payoutsToCome(k) {
  const done = m => typeof DUE !== "undefined" && DUE.some(d => d.amt < 0 && (d.done || []).includes(m));
  let n = 0; for (let m = k; m <= PAY_LAST; m++) if (!done(m)) n++; return n;
}

function renderAll() {
  now = new Date;
  const failed = [];
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error(name, e); failed.push(name); } };
  fillPickers();
  safe("renderBalances", renderBalances);
  safe("renderHousehold", renderHousehold);
  safe("renderCountdown", renderCountdown);
  safe("renderPlan", renderPlan);
  safe("quick add", () => { fillQuickCats(); showQuick(); });
  [ renderKpis, renderSpend, renderEntries, renderItems, fillCats ].forEach((f => safe(f.name, f)));
  safe("rings", () => typeof window.gRenderRings === "function" && window.gRenderRings()); /* Style A: the food ring replaced the pulse line */
  if (failed.length) banner("err", "Part of the page couldn't be drawn (" + failed.join(", ") + "). Tap refresh; if it stays, tell Claude.");
  const unread = rows.filter((r => String(r.raw?.[0] ?? "").trim() !== "" && !isFinite(r.amt)));
  if (unread.length) banner("warn", unread.length + " EXPENSES row(s) have an amount the app can't read and are left out of totals (first: row " + unread[0].r + ", \"" + unread[0].raw[0] + "\"). Fix the amount in the sheet.");
}

function renderKpis() {
  const totals = monthTotals();
  const key = mkey(selYear, selMon);
  const cur = totals.get(key) || 0;
  const base = baselineFor(totals, key);
  const ytd = rows.filter((r => r.year === selYear && isFinite(r.amt) && !isContrib(r) && !isTransfer(r))).reduce(((s, r) => s + r.amt), 0);
  const contribYtd = rows.filter((r => r.year === selYear && isFinite(r.amt) && isContrib(r))).reduce(((s, r) => s + r.amt), 0);
  const contribMon = inMonth(selYear, selMon).filter(isContrib).reduce(((s, r) => s + r.amt), 0);
  const inc = income[selYear];
  const k = $("#kpis");
  k.textContent = "";
  const diff = isFinite(base) && base ? (cur - base) / base : NaN;
  const pillCls = !isFinite(diff) ? "" : diff > .1 ? "bad" : diff < -.1 ? "good" : "warn";
  k.append(el("div", {
    class: "kpi"
  }, el("div", {
    class: "lab",
    text: MONTHS[selMon] + " " + selYear
  }), el("div", {
    class: "val",
    text: "AED " + fmt(cur)
  }), el("div", {
    class: "sub"
  }, isFinite(diff) ? el("span", {
    class: "pill " + pillCls,
    text: (diff >= 0 ? "+" : "") + fmt(diff * 100) + "% vs usual"
  }) : el("span", {
    text: "No baseline yet"
  }), isFinite(base) ? el("span", {
    text: "  usual AED " + fmt(base)
  }) : "")), foodKpi(), el("div", {
    class: "kpi"
  }, el("div", {
    class: "lab",
    text: selYear + " to date vs income"
  }), el("div", {
    class: "val",
    text: "AED " + fmt(ytd)
  }), el("div", {
    class: "sub"
  }, inc ? el("span", {
    class: "pill " + (ytd > inc ? "bad" : ytd > inc * .9 ? "warn" : "good"),
    text: fmt(ytd / inc * 100) + "% of AED " + fmt(inc) + " income"
  }) : el("span", {
    text: "No income figure in SUMMARY"
  }))), wajKpi(contribYtd));
}

function foodKpi() {
  const food = foodSpent(selYear, selMon);
  const cap = foodTarget(), fdays = fastDaysIn(selYear, selMon);
  const band = food <= cap ? [ "good", "✓ Within €" + cap ] : food <= cap + 50 ? [ "warn", "⚠ Above €" + cap ] : [ "bad", "✕ Over €" + (cap + 50) + ": check" ];
  return el("button", {
    class: "kpi click",
    style: "grid-template-columns:1fr",
    title: "Your own food and gifts this month (giving not counted), converted at 4.2. Tap for the gauge.",
    onclick: () => {
      showTab("spend");
      $("#gauge")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }
  }, el("div", {}, el("div", {
    class: "lab"
  }, ...cash("Food · " + MONTHS[selMon] + " · cap €" + cap + (fdays ? " (" + fdays + " fasting days)" : ""))), el("div", {
    class: "val",
    text: "€ " + fmt(food)
  }), el("div", {
    class: "sub"
  }, el("span", {
    class: "pill " + band[0],
    text: band[1]
  }))));
}

function wajKpi(contribYtd) {
  const w = wajFor(selYear);
  const b = el("button", {
    class: "kpi click",
    title: "Compulsory religious obligation, kept separate from spending. Tap for every year.",
    onclick: () => showTab("waj")
  });
  if (!w) {
    b.append(ring(0, 56), el("div", {}, el("div", {
      class: "lab",
      text: "Wajebaat · " + selYear
    }), el("div", {
      class: "val",
      text: waj.length ? "—" : "…"
    }), el("div", {
      class: "sub",
      text: "Giving this year: AED " + fmt(contribYtd) + " · tap for details"
    })));
    return b;
  }
  const pct = w.due ? (w.paid || 0) / w.due * 100 : 0;
  b.append(ring(pct, 56), el("div", {}, el("div", {
    class: "lab",
    text: "Wajebaat · " + w.year
  }), el("div", {
    class: "val",
    text: "AED " + fmt(w.paid || 0)
  }), el("div", {
    class: "sub"
  }, w.pend ? el("span", {
    class: "pill good",
    text: "AED " + fmt(w.planned) + " set aside" + (WHO.pendWhen ? " · " + WHO.pendWhen : "")
  }) : el("span", {
    class: "pill good",
    text: pct >= 100 ? "✓ Fulfilled" : fmt(pct) + "% fulfilled"
  }), el("span", {
    text: "  of AED " + fmt(w.due) + " due · tap for details"
  }))));
  return b;
}

function barList(container, entries, total) {
  container.textContent = "";
  if (!entries.length) {
    container.append(el("div", {
      class: "empty",
      text: "Nothing recorded for this month yet."
    }));
    return;
  }
  const max = Math.max(...entries.map((e => e[1])));
  for (const [name, v, extra] of entries) {
    container.append(el("div", {
      class: "bar"
    }, el("span", {
      class: "name",
      text: name,
      title: name
    }), el("span", {
      class: "track"
    }, el("span", {
      class: "fill",
      style: "display:block;width:" + (v / max * 100).toFixed(1) + "%"
    })), el("span", {
      class: "num",
      text: fmt(v) + (total ? "  " + fmt(v / total * 100) + "%" : "") + (extra || "")
    })));
  }
}

const NS = "http://www.w3.org/2000/svg";

const svgEl = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};

const svgText = (parent, x, y, txt, attrs = {}) => {
  const t = svgEl("text", Object.assign({
    x: x,
    y: y
  }, attrs), parent);
  t.textContent = txt;
  return t;
};

const svgTitle = (node, txt) => {
  const t = svgEl("title", {}, node);
  t.textContent = txt;
};

const kfmt = v => Math.abs(v) >= 1e3 ? fmt(v / 1e3, Math.abs(v) >= 1e4 ? 0 : 1) + "k" : fmt(v);

const ICONS = {
  "FOOD-SUPERMARKET": "🛒",
  FOOD: "🍽️",
  RENT: "🏠",
  TRANSPORT: "🚆",
  TRAVEL: "✈️",
  UTILITIES: "💡",
  PERSONAL: "👤",
  MEDICAL: "💊",
  MOBILE: "📱",
  KIDS: "🧒",
  ENTERTAINMENT: "🎬",
  CLOTHING: "👕",
  GIFT: "🎁",
  STUDY: "📚",
  GIVING: "🤲"
};

const iconFor = cat => ICONS[cat] || (cat.startsWith("FOOD") ? ICONS.FOOD : "📦");

const COLOR = {
  RENT: "--c2",
  TRANSPORT: "--c1",
  TRAVEL: "--c7",
  UTILITIES: "--c3",
  PERSONAL: "--c5",
  MEDICAL: "--c8",
  KIDS: "--c6"
};

const colorFor = cat => "var(" + (cat.startsWith("FOOD") ? "--c4" : COLOR[cat] || "--c0") + ")";

const tileName = cat => cat === "FOOD-SUPERMARKET" ? "Groceries" : cat.startsWith("FOOD") ? "Eating out" : cat.charAt(0) + cat.slice(1).toLowerCase();

const tileKey = cat => cat.startsWith("FOOD") && cat !== "FOOD-SUPERMARKET" ? "FOOD-OUT" : cat || "OTHER";

const isHome = r => /INDIA WELFARE/.test(up(r.desc)) || FAMILY.test(up(r.resp));

/* ONE food rule for the whole site (AI HANDBOOK section 5): CATEGORY FOOD-* plus GIFT, his own rows only, never GIVING,
   against DAILY_TARGET (EUR 119 a month). The daily strip, Budgets, the gauge, the KPI and warnings all use these. */
const isOwnFood = r => (/^FOOD/.test(up(r.cat)) || up(r.cat).trim() === "GIFT") && !isHome(r) && !/GIVING/.test(up(r.cat));
const foodTarget = () => typeof DAILY_TARGET === "number" ? DAILY_TARGET : 119;
/* PAID BY (handbook section 3): card saves default to WHO.defaultCard (APP_CONFIG); he can switch to the wallet card or cash. */
const defaultCard = () => WHO.defaultCard || "";
const paidOf = v => v === "cash" ? "CASH" : v === "wallet" ? (WHO.walletCard || "") : defaultCard();
function fillPaySelect(sel) {
  if (!sel || sel.dataset.filled) return;
  sel.dataset.filled = "1"; sel.textContent = "";
  [["card", (WHO.acctMain || "Main") + " card"], ["wallet", (WHO.acctWallet || "Wallet") + " card"], ["cash", "Cash"]].forEach(([v, t]) => sel.append(el("option", { value: v, text: t })));
}
const foodSpent = (y, m) => spendInMonth(y, m).filter(r => isFinite(r.amt) && isOwnFood(r)).reduce((s, r) => s + r.amt, 0) / RATE;

const isIndiaHome = r => /INDIA WELFARE/.test(up(r.desc)) || INDIA_FAM.test(up(r.resp));

const isParents = r => !isIndiaHome(r) && PARENTS.test(up(r.resp));

const SUBS_RE = /CHATGPT|CLAUDE|GEMINI|LINKEDIN|NETFLIX|SPOTIFY|TARTEEL|YOUTUBE|ICLOUD|AMAZON PRIME/;

const GROUPS = [ [ "Groceries", "🛒", r => r.cat === "FOOD-SUPERMARKET" ], [ "Eating out", "🍽️", r => r.cat.startsWith("FOOD") ], [ "India home", "🏡", isIndiaHome ], [ "Parents", "👴", isParents ], [ "Rent here", "🏠", r => r.cat === "RENT" ], [ "Subscriptions", "🔁", r => SUBS_RE.test(up(r.desc)) ], [ "Transport", "🚆", r => r.cat === "TRANSPORT" ], [ "Home items", "🧺", r => r.cat === "UTILITIES" ], [ "Medical", "💊", r => r.cat === "MEDICAL" ], [ "Personal", "👤", r => r.cat === "PERSONAL" ], [ "Travel", "✈️", r => r.cat === "TRAVEL" ], [ "Other", "📦", () => true ] ];

function groupOf(r) {
  for (const [n, , f] of [ GROUPS[2], GROUPS[3], GROUPS[5], ...GROUPS.filter(((g, i) => i !== 2 && i !== 3 && i !== 5)) ]) if (f(r)) return n;
  return "Other";
}

/* A refund is a row with a minus amount: every spending total counts it. Charts only draw groups above zero. */
function groupTotals(y, m) {
  const o = {};
  spendInMonth(y, m).forEach((r => {
    const g = groupOf(r);
    o[g] = (o[g] || 0) + r.amt / RATE;
  }));
  for (const g in o) if (!(o[g] > 0)) delete o[g];
  return o;
}

const prevMonth = (y, m, k) => {
  const t = y * 12 + m - k;
  return [ Math.floor(t / 12), t % 12 ];
};

const eur = v => "€" + fmt(v);

function renderRunway() {
  const box = $("#runway");
  if ($("#runwayTitle")) $("#runwayTitle").textContent = (typeof WHO !== "undefined" && WHO.runwayTitle) || "Runway";
  if (!box) return;
  box.textContent = "";
  const key = mkey(selYear, selMon), nowKey = mkey(now.getFullYear(), now.getMonth());
  const inMonths = key >= PAY_FIRST && key <= PAY_LAST;
  const list = inMonth(selYear, selMon);
  const giving = list.filter(isContrib).reduce(((s, r) => s + r.amt), 0) / RATE;
  const spend = list.filter((r => !isContrib(r) && !isTransfer(r)));
  const home = spend.filter(isHome).reduce(((s, r) => s + r.amt), 0) / RATE;
  const living = spend.filter((r => !isHome(r))).reduce(((s, r) => s + r.amt), 0) / RATE;
  const out = living + home, left = PAYOUT - out;
  const left_n = payoutsToCome(nowKey), toCome = left_n * PAYOUT;
  const days = Math.max(0, Math.ceil((DECIDE - now) / 864e5));
  const safeHome = Math.max(0, PAYOUT - Math.max(living, CORE) - CUSHION);
  const max = Math.max(PAYOUT, Math.max(0, living) + Math.max(0, home) + Math.max(0, giving)) * 1.04, pct = v => (v / max * 100).toFixed(2) + "%";
  const bar = el("div", {
    class: "rbar",
    role: "img",
    "aria-label": "Spent " + eur(out) + " of " + eur(PAYOUT) + ", giving " + eur(giving) + " shown apart"
  });
  [ [ "living", living, "var(--c1)", "My living" ], [ "home", home, "var(--c5)", "Sent home" ], [ "giving", giving, "var(--c6)", "Giving fulfilled" ] ].forEach((([k, v, c, n]) => {
    if (v > 0) bar.append(el("span", {
      style: `width:${pct(v)};background:${c}`,
      title: n + ": " + eur(v)
    }));
  }));
  bar.append(el("i", {
    class: "rline",
    style: `left:${pct(PAYOUT)}`,
    title: "Monthly payout " + eur(PAYOUT)
  }));
  const status = !inMonths ? [ "", "Outside the payout months (" + monLabel(PAY_FIRST) + " – " + monLabel(PAY_LAST) + ")" ] : left >= CUSHION ? [ "good", "✓ " + eur(left) + " left from this month's €" + fmt(PAYOUT) ] : left >= 0 ? [ "warn", "⚠ Only " + eur(left) + " left this month" ] : [ "bad", "✕ " + eur(-left) + " more than this month's " + eur(PAYOUT) ];
  box.append(el("div", {
    class: "rhead"
  }, el("div", {}, el("div", {
    class: "lab",
    text: "Spent in " + MONTHS[selMon] + " " + selYear + " (giving shown apart)"
  }), el("div", {
    class: "big",
    text: eur(out)
  }), el("span", {
    class: "pill " + status[0],
    text: status[1]
  })), el("div", {
    class: "rstats"
  }, el("div", {}, el("b", {
    text: String(left_n)
  }), el("span", {
    text: "payouts left (to " + monLabel(PAY_LAST) + ")"
  })), el("div", {}, el("b", {
    text: eur(toCome)
  }), el("span", {
    text: "still to come"
  })), el("div", {}, el("b", {
    text: String(days)
  }), el("span", {
    text: "days to your exit date"
  })))), bar, el("div", {
    class: "legend"
  }, el("span", {}, el("i", {
    style: "background:var(--c1)"
  }), "My living " + eur(living)), el("span", {}, el("i", {
    style: "background:var(--c5)"
  }), "Sent home " + eur(home)), el("span", {}, el("i", {
    style: "background:var(--c6)"
  }), "Giving fulfilled ✓ " + eur(giving)), el("span", {}, el("i", {
    style: "background:var(--ink);width:2px"
  }), eur(PAYOUT) + " payout")), el("p", {
    class: "note",
    text: "Safe to send home in a month like this: about " + eur(safeHome) + " (payout − your living, at least " + eur(CORE) + " − " + eur(CUSHION) + " cushion; giving is not counted)." + (home > safeHome ? " This month " + eur(home) + " went home." : "")
  }));
}

function monLabel(k) {
  return MONTHS[k % 12] + " " + Math.floor(k / 12);
}

function monthOut(y, m) {
  return spendInMonth(y, m).reduce(((s, r) => s + r.amt), 0) / RATE;
}

function renderHero() {
  const box = $("#hero");
  if (!box) return;
  box.textContent = "";
  const out = monthOut(selYear, selMon), left = PAYOUT - out;
  const isNow = selYear === now.getFullYear() && selMon === now.getMonth();
  const dim = new Date(selYear, selMon + 1, 0).getDate(), daysLeft = isNow ? dim - now.getDate() + 1 : 0;
  const glow = left < 0 ? "var(--bad)" : left < 150 ? "var(--warn)" : "var(--good)";
  box.style.setProperty("--glow", glow);
  const word = left < 0 ? "Over the payout" : left < 150 ? "Tight" : "On track";
  box.append(el("div", {
    class: "lab",
    text: (left >= 0 ? "Left to spend · " : "Over this month · ") + MONTHS[selMon] + " " + selYear + " · " + word
  }), el("div", {
    class: "huge"
  }, rollNode((left < 0 ? "−" : "") + eur(Math.abs(left)), "hero-" + selYear + "-" + selMon)), el("div", {
    class: "per",
    text: left >= 0 ? isNow ? eur(left / daysLeft) + " a day for the " + daysLeft + " days left" : "left over from this month's " + eur(PAYOUT) : "spent beyond this month's " + eur(PAYOUT) + " payout"
  }), el("div", {
    class: "meter",
    title: "Spent " + eur(out) + " of " + eur(PAYOUT)
  }, el("i", {
    style: `width:${Math.max(0, Math.min(100, out / PAYOUT * 100)).toFixed(1)}%`
  })), el("div", {
    class: "row2"
  }, el("span", {}, "Spent ", el("b", {
    text: eur(out)
  }), " of " + eur(PAYOUT)), el("span", {}, el("b", {
    text: String(payoutsToCome(mkey(now.getFullYear(), now.getMonth())))
  }), " payouts left"), el("span", {}, el("b", {
    text: String(Math.max(0, Math.ceil((DECIDE - now) / 864e5)))
  }), " days to exit date")));
  const sd = sameDayLine();
  box.append(el("div", {
    class: "row2",
    style: "margin-top:6px"
  }, el("span", {
    text: sd ? "Dated entries · " + sd.text : "Same-day comparison starts once you use Quick add (it records the day)."
  })));
}

function renderBurn() {
  const box = $("#burn");
  if (!box) return;
  box.textContent = "";
  const lg = $("#burnLegend");
  lg.textContent = "";
  const nowKey = mkey(now.getFullYear(), now.getMonth());
  const keys = [];
  for (let k = PAY_FIRST; k <= PAY_LAST; k++) keys.push(k);
  const outs = keys.map((k => k <= nowKey ? monthOut(Math.floor(k / 12), k % 12) : null));
  const done = outs.filter((v => v !== null)), recent = done.slice(-3), pace = recent.length ? recent.reduce(((s, v) => s + v), 0) / recent.length : 0;
  let ci = 0, co = 0;
  const cin = [], cout = [], fc = [];
  keys.forEach(((k, i) => {
    ci += PAYOUT;
    cin.push(ci);
    if (outs[i] !== null) {
      co += outs[i];
      cout.push(co);
      fc.push(i === done.length - 1 ? co : null);
    } else {
      co += pace;
      cout.push(null);
      fc.push(co);
    }
  }));
  const W = Math.max(320, box.clientWidth || 900), H = 230, pl = 6, pr = 8, pt = 16, pb = 24, max = Math.max(ci, co) * 1.05;
  const x = i => pl + i * (W - pl - pr) / (keys.length - 1), y = v => pt + (H - pt - pb) * (1 - v / max);
  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    class: "chart",
    role: "img",
    "aria-label": "Money in vs money out"
  });
  [ .5, 1 ].forEach((f => svgEl("line", {
    x1: pl,
    x2: W - pr,
    y1: y(max * f / 1.05),
    y2: y(max * f / 1.05),
    stroke: "var(--line)"
  }, svg)));
  const path = (arr, attrs) => {
    let d = "";
    arr.forEach(((v, i) => {
      if (v === null) return;
      d += (d ? "L" : "M") + x(i) + "," + y(v);
    }));
    if (d) svgEl("path", Object.assign({
      d: d,
      fill: "none",
      "stroke-width": 3,
      "stroke-linejoin": "round",
      "stroke-linecap": "round"
    }, attrs), svg);
  };
  path(cin, {
    stroke: "var(--good)"
  });
  path(cout, {
    stroke: "var(--c8)"
  });
  const fcFull = fc.map(((v, i) => v === null && i === done.length - 1 ? cout[i] : v));
  path(fcFull, {
    stroke: "var(--c8)",
    "stroke-dasharray": "6 6",
    opacity: .8
  });
  keys.forEach(((k, i) => {
    svgText(svg, x(i), H - 6, MONTHS[k % 12].slice(0, 1) + (i === 0 && W > 500 || k % 12 === 0 ? "'" + String(Math.floor(k / 12)).slice(2) : ""), {
      "text-anchor": i === 0 ? "start" : i === keys.length - 1 ? "end" : "middle",
      style: k === nowKey ? "fill:var(--ink);font-weight:700" : ""
    });
    const hit = svgEl("rect", {
      x: x(i) - W / keys.length / 2,
      y: 0,
      width: W / keys.length,
      height: H,
      fill: "transparent"
    }, svg);
    svgTitle(hit, MONTHS[k % 12] + " " + Math.floor(k / 12) + " · in so far " + eur(cin[i]) + " · out " + (cout[i] !== null ? eur(cout[i]) : "≈ " + eur(fc[i] || 0) + " (forecast)"));
  }));
  if (done.length) {
    const i = done.length - 1;
    svgEl("circle", {
      cx: x(i),
      cy: y(cout[i]),
      r: 5,
      fill: "var(--c8)",
      stroke: "var(--surface)",
      "stroke-width": 2
    }, svg);
    svgText(svg, x(i) + 8, y(cout[i]) - 8, "out " + eur(cout[i]), {
      style: "fill:var(--ink);font:600 12px var(--f-mono)"
    });
  }
  svgText(svg, x(keys.length - 1) - 4, y(ci) - 8, "in " + eur(ci), {
    "text-anchor": "end",
    style: "fill:var(--good);font:600 12px var(--f-mono)"
  });
  box.append(svg);
  const cover = pace ? PAYOUT / pace : 1;
  $("#burnQ").textContent = done.length ? "Your last " + recent.length + " months averaged " + eur(pace) + " a month out. The " + eur(PAYOUT) + " payout covers " + fmt(Math.min(cover, 9.99) * 100) + "% of that." + (pace > PAYOUT ? " Dotted line = where you end up if this pace continues." : "") : "No months recorded yet.";
  [ [ "Money in (payouts)", "var(--good)" ], [ "Money out (spending + home, giving not counted)", "var(--c8)" ], [ "Forecast at your pace", "var(--c8)", true ] ].forEach((([n, c, d]) => lg.append(el("span", {}, el("i", {
    style: `background:${c};${d ? "opacity:.5" : ""}`
  }), n))));
}

function renderBubbles() {
  const box = $("#bubbles");
  if (!box) return;
  box.textContent = "";
  const cur = groupTotals(selYear, selMon), prev = [ 1, 2, 3 ].map((k => groupTotals(...prevMonth(selYear, selMon, k))));
  $("#bubblesTitle").replaceChildren(el("span", {}, ...cash("Where it went in " + MONTHS[selMon] + " · " + eur(monthOut(selYear, selMon)))));
  const names = Object.keys(cur).filter((n => cur[n] >= 1)).sort(((a, b) => cur[b] - cur[a]));
  if (!names.length) {
    box.append(el("div", {
      class: "empty",
      text: "Nothing recorded for this month yet."
    }));
    return;
  }
  names.forEach((n => {
    const v = cur[n], ps = prev.map((p => p[n] || 0)).filter((x => x > 0)), usual = ps.length ? ps.reduce(((s, x) => s + x), 0) / ps.length : 0;
    const ratio = usual ? v / usual : 1, col = !usual ? "var(--c0)" : ratio > 1.3 ? "var(--bad)" : ratio > 1.1 ? "var(--warn)" : "var(--good)";
    const svg = svgEl("svg", {
      viewBox: "0 0 78 78",
      width: 78,
      height: 78,
      "aria-hidden": "true"
    });
    const r = 34, C = 2 * Math.PI * r;
    svgEl("circle", {
      cx: 39,
      cy: 39,
      r: r,
      fill: "color-mix(in srgb," + col + " 12%,var(--surface))",
      stroke: "var(--sunk)",
      "stroke-width": 6
    }, svg);
    svgEl("circle", {
      cx: 39,
      cy: 39,
      r: r,
      fill: "none",
      stroke: col,
      "stroke-width": 6,
      "stroke-linecap": "round",
      "stroke-dasharray": `${C * Math.min(ratio, 1.5) / 1.5} ${C}`,
      transform: "rotate(-90 39 39)"
    }, svg);
    const ic = GROUPS.find((g => g[0] === n))[1];
    const tip = n + ": " + eur(v) + (usual ? " · usual " + eur(usual) + " (" + (ratio >= 1 ? "+" : "−") + fmt(Math.abs(ratio - 1) * 100) + "%)" : " · new this month");
    box.append(el("button", {
      class: "bubble",
      title: tip,
      "aria-label": tip,
      onclick: () => {
        const f = GROUPS.find((g => g[0] === n));
        $("#entFilter").value = "";
        showTab("entries");
        renderEntries(n);
      }
    }, el("div", {
      class: "ring"
    }, svg, el("span", {
      text: ic
    })), el("b", {
      text: n
    }), el("em", {
      text: eur(v)
    }), el("small", {
      text: usual ? (ratio >= 1.1 ? "▲ " : ratio <= .9 ? "▼ " : "≈ ") + "usual " + eur(usual) : "new"
    })));
  }));
}

function renderChips() {
  const chips = $("#chips"), txt = $("#chipText");
  if (!chips) return;
  chips.textContent = "";
  txt.textContent = "";
  const items = [ ...$("#alerts").children ];
  let open = 0;
  const show = i => {
    open = i;
    txt.textContent = "";
    txt.append(items[i].cloneNode(true));
    [ ...chips.children ].forEach(((c, j) => c.setAttribute("aria-pressed", String(j === i))));
  };
  items.forEach(((a, i) => {
    const cls = a.classList.contains("bad") ? "bad" : a.classList.contains("good") ? "good" : "warn";
    chips.append(el("button", {
      class: "chip " + cls,
      title: a.textContent,
      "aria-label": a.textContent,
      onclick: () => show(i)
    }, a.querySelector(".ic").textContent));
  }));
  if (items.length) show(0);
}

const isWelfare = r => !isContrib(r) && /INDIA WELFARE/.test(up(r.desc));

const isFees = r => !isContrib(r) && /\bFEES?\b/.test(up(r.desc));

let sinceKey = now.getFullYear() * 12 + now.getMonth() - 12; /* app-start.js applies WHO.sinceKey from APP_CONFIG */

try {
  const v = +localStorage.getItem("sinceKey");
  if (v > 2e3 * 12) sinceKey = v;
} catch (e) {}

const isSchool = r => /SCHOOL\s*FEES?/.test(up(r.desc)) && !isWelfare(r);

const SINCE_PARTS = [ [ "w", "India Welfare", "var(--c5)" ], [ "f", "School fees", "var(--c7)" ], [ "t", "Kids' trips & visas", "var(--c3)" ], [ "o", "Other for the kids", "var(--c2)" ] ];

const sinceBucket = r => isWelfare(r) ? "w" : isSchool(r) ? "f" : isKid(r) ? /TRAVEL/.test(up(r.cat)) ? "t" : "o" : null;

function renderSince() {
  const box = $("#since");
  if (!box) return;
  box.textContent = "";
  const sm = $("#sinceMon"), sy = $("#sinceYear");
  if (!sm.options.length) {
    MONTHS.forEach(((m, i) => sm.append(el("option", {
      value: i,
      text: m
    }))));
    for (let y = 2006; y <= (new Date).getFullYear(); y++) sy.append(el("option", {
      value: y,
      text: y
    }));
    const ch = () => {
      sinceKey = +sy.value * 12 + +sm.value;
      try {
        localStorage.setItem("sinceKey", sinceKey);
      } catch (e) {}
      renderSince();
    };
    sm.onchange = ch;
    sy.onchange = ch;
  }
  sm.value = sinceKey % 12;
  sy.value = Math.floor(sinceKey / 12);
  const now = new Date, nowKey = now.getFullYear() * 12 + now.getMonth();
  const ok = r => r.year && r.mon >= 0 && isFinite(r.amt) && mkey(r.year, r.mon) >= sinceKey && mkey(r.year, r.mon) <= nowKey;
  const byYear = {}, sums = {
    w: 0,
    f: 0,
    t: 0,
    o: 0
  };
  let n = 0;
  rows.forEach((r => {
    if (!ok(r)) return;
    const a = sinceBucket(r);
    if (!a) return;
    const y = r.year;
    byYear[y] = byYear[y] || {
      w: 0,
      f: 0,
      t: 0,
      o: 0
    };
    byYear[y][a] += r.amt;
    sums[a] += r.amt;
    n++;
  }));
  const tot = sums.w + sums.f + sums.t + sums.o, months = Math.max(1, nowKey - sinceKey + 1);
  box.append(el("div", {
    class: "lab",
    text: "Sent home · " + MONTHS[sinceKey % 12] + " " + Math.floor(sinceKey / 12) + " → today (" + months + " months)"
  }), el("div", {
    class: "sincebig",
    text: inr(tot * INR_PER_AED)
  }), el("div", {
    class: "sincesub",
    text: "AED " + fmt(tot) + " · ≈ " + eur(tot / RATE) + " · about " + inr(tot / months * INR_PER_AED) + " (AED " + fmt(tot / months) + ") a month · " + n + " rows"
  }), el("div", {
    class: "istats"
  }, ...SINCE_PARTS.map((([k, lab, col], i) => el("div", {
    class: "istat" + (i ? "" : " main")
  }, el("div", {
    class: "lab"
  }, el("i", {
    class: "dot",
    style: "background:" + col
  }), lab), el("div", {
    class: "v",
    text: "AED " + fmt(sums[k])
  }), el("div", {
    class: "s",
    text: inr(sums[k] * INR_PER_AED) + " · " + Math.round(sums[k] / Math.max(1, tot) * 100) + "%"
  }))))));
  const ys = Object.keys(byYear).sort();
  const yt = y => SINCE_PARTS.reduce(((s, [k]) => s + byYear[y][k]), 0);
  const max = Math.max(1, ...ys.map((y => SINCE_PARTS.reduce(((s, [k]) => s + Math.max(0, byYear[y][k])), 0))));
  ys.forEach((y => {
    const v = byYear[y];
    box.append(el("div", {
      class: "syr",
      title: y + ": " + SINCE_PARTS.map((([k, lab]) => lab + " AED " + fmt(v[k]))).join(" · ")
    }, el("span", {
      text: y
    }), el("div", {
      class: "tr"
    }, ...SINCE_PARTS.filter((([k]) => v[k] > 0)).map((([k, , col]) => el("i", {
      style: `width:${(v[k] / max * 100).toFixed(1)}%;background:${col}`
    })))), el("b", {
      text: inr(yt(y) * INR_PER_AED)
    })));
  }));
  box.append(el("div", {
    class: "legend"
  }, ...SINCE_PARTS.map((([, lab, col]) => el("span", {}, el("i", {
    style: "background:" + col
  }), lab))), el("span", {
    text: "₹ at 25.6 per AED, your sheet's rate"
  })));
}

function renderParents() {
  const box = $("#parents");
  if (!box) return;
  box.textContent = "";
  const key = mkey(selYear, selMon);
  const okR = r => r.year && r.mon >= 0 && isFinite(r.amt) && !isContrib(r) && isParents(r);
  const sumK = (k, f = (() => true)) => rows.filter((r => okR(r) && mkey(r.year, r.mon) === k && f(r))).reduce(((s, r) => s + r.amt), 0);
  const avg = n => {
    let t = 0;
    for (let k = key - n + 1; k <= key; k++) t += sumK(k);
    return t / n;
  };
  const who = r => {
    const u = up(r.resp);
    return WHO.father.test(u) && WHO.mother.test(u) ? "Both" : WHO.father.test(u) ? "Father" : "Mother";
  };
  const yr = rows.filter((r => okR(r) && r.year === selYear));
  const per = {
    Father: 0,
    Mother: 0,
    Both: 0
  };
  yr.forEach((r => per[who(r)] += r.amt));
  const cur = sumK(key), a3 = avg(3), a12 = avg(12), plan = PLAN.parentsAed;
  const st = (cls, lab, v, sub) => el("div", {
    class: "istat " + cls
  }, el("div", {
    class: "lab",
    text: lab
  }), el("div", {
    class: "v",
    text: "AED " + fmt(v)
  }), el("div", {
    class: "s",
    text: sub
  }));
  box.append(el("div", {
    class: "istats"
  }, st("main", MONTHS[selMon] + " " + selYear, cur, "≈ " + eur(cur / RATE) + " · plan AED " + fmt(plan) + (cur > plan + 1 ? " · over by " + fmt(cur - plan) : "")), st("", "Average · last 3 months", a3, "≈ " + eur(a3 / RATE) + " a month"), st("", "Average · last 12 months", a12, "≈ " + eur(a12 / RATE) + " a month"), st("", selYear + " so far", per.Father + per.Mother + per.Both, "Father " + fmt(per.Father) + " · Mother " + fmt(per.Mother) + " · both " + fmt(per.Both))));
  const ks = [];
  for (let k = key - 11; k <= key; k++) ks.push(k);
  const max = Math.max(plan, ...ks.map((k => sumK(k))));
  const bars = el("div", {
    class: "ibars",
    role: "img",
    "aria-label": "Parents, last 12 months"
  });
  ks.forEach((k => {
    const v = sumK(k), m = k % 12, y = Math.floor(k / 12);
    const b = el("button", {
      class: "ibar",
      title: MONTHS[m] + " " + y + ": AED " + fmt(v) + " (≈ " + eur(v / RATE) + ")",
      onclick: () => {
        selYear = y;
        selMon = m;
        $("#entFilter").value = "";
        showTab("entries");
        renderAll();
      }
    });
    if (v > 0) b.append(el("i", {
      style: `height:${(v / max * 100).toFixed(1)}%;background:var(--c3)`
    }));
    bars.append(b);
  }));
  box.append(bars, el("div", {
    class: "ilab"
  }, ...ks.map((k => el("span", {
    text: MONTHS[k % 12].slice(0, 1) + (k % 12 === 0 ? "'" + String(Math.floor(k / 12)).slice(2) : ""),
    style: k === key ? "color:var(--ink);font-weight:700" : ""
  })))));
  const top = {};
  yr.forEach((r => {
    const d = r.desc.trim() || "—";
    top[d] = (top[d] || 0) + r.amt;
  }));
  const tl = Object.entries(top).sort(((a, b) => b[1] - a[1])).slice(0, 5);
  if (tl.length) box.append(el("div", {
    class: "note",
    text: "Biggest in " + selYear + ": " + tl.map((([d, v]) => d + " " + fmt(v))).join(" · ")
  }));
}

const TRIP_TARGET = 8, WEEK_CAP = 50;

/* Shop names live in APP_CONFIG (STORE_NAMES, GROCERY_STORES), not in this public file. */
const storeNames = () => (typeof STORE_NAMES !== "undefined" && Array.isArray(STORE_NAMES) ? STORE_NAMES : []);
const groceryRe = () => new RegExp([...(typeof GROCERY_STORES !== "undefined" && Array.isArray(GROCERY_STORES) ? GROCERY_STORES : []), "GROCERY", "SUPERMARKT", "MILK", "EGG", "BANANA", "YOG", "WATER", "VEG", "FRUIT", "MEAT", "CHICKEN"].join("|"));

function storeOf(r) {
  const d = up(r.desc);
  const hits = storeNames().filter((s => d.includes(s)));
  if (hits.length) return hits.map((s => s === "NURI" ? "Nuri Markt" : s.charAt(0) + s.slice(1).toLowerCase())).join(" + ");
  return r.cat === "FOOD-SUPERMARKET" ? "Other shops" : "Eating out";
}

function renderFood() {
  const sb = $("#stores");
  if (!sb) return;
  sb.textContent = "";
  $("#trips").textContent = "";
  $("#week").textContent = "";
  const own = spendInMonth(selYear, selMon).filter((r => r.cat.startsWith("FOOD") && !isHome(r))); /* refunds lower a shop's total but are not a trip */
  const total = foodSpent(selYear, selMon); /* same rule as the budget: includes GIFT and refunds */
  $("#foodTitle").replaceChildren(el("span", {}, ...cash("🛒 Food in " + MONTHS[selMon] + ": " + eur(total) + " · where and how often")));
  const trips = own.filter((r => r.amt > 0 && r.cat === "FOOD-SUPERMARKET")).length;
  const dots = el("div", {
    class: "dots",
    "aria-hidden": "true"
  });
  for (let i = 0; i < Math.max(trips, TRIP_TARGET); i++) dots.append(el("i", {
    class: i >= trips ? "free" : i >= TRIP_TARGET ? "over" : ""
  }));
  $("#trips").append(el("div", {
    class: "fbox"
  }, el("div", {
    class: "lab",
    text: "Shop trips this month"
  }), el("div", {
    class: "v",
    style: trips > TRIP_TARGET ? "color:var(--bad)" : "color:var(--good)",
    text: trips + " of " + TRIP_TARGET
  }), dots, el("div", {
    class: "s",
    text: trips > TRIP_TARGET ? trips - TRIP_TARGET + " trips over your 2-a-week plan · about " + eur(trips ? own.filter((r => r.cat === "FOOD-SUPERMARKET")).reduce(((s, r) => s + r.amt), 0) / RATE / trips : 0) + " per trip" : TRIP_TARGET - trips + " trips left this month (2 a week)"
  })));
  const monday = d => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - (x.getDay() + 6) % 7);
    return x;
  };
  const wk0 = monday(now);
  const weeks = [ 3, 2, 1, 0 ].map((k => {
    const s = new Date(wk0);
    s.setDate(s.getDate() - 7 * k);
    const e = new Date(s);
    e.setDate(e.getDate() + 7);
    return {
      s: s,
      v: receipts.filter((r => r.date && r.date >= s && r.date < e && isFinite(r.eur) && isOwnFoodReceipt(r))).reduce(((a, r) => a + r.eur), 0)
    };
  }));
  const cur = weeks[3].v, has = receipts.some((r => r.date));
  const wkBox = el("div", {
    class: "fbox"
  }, el("div", {
    class: "lab"
  }, ...cash("This week · cap €" + WEEK_CAP)), el("div", {
    class: "v",
    style: cur > WEEK_CAP ? "color:var(--bad)" : "color:var(--good)",
    text: eur(cur) + " of €" + WEEK_CAP
  }));
  const wk = el("div", {
    class: "wk"
  });
  const mx = Math.max(WEEK_CAP, ...weeks.map((w => w.v)));
  weeks.forEach(((w, i) => wk.append(el("div", {
    title: "Week of " + w.s.toLocaleDateString() + ": " + eur(w.v)
  }, el("i", {
    style: `height:${Math.max(2, w.v / mx * 52)}px;background:${w.v > WEEK_CAP ? "var(--bad)" : "var(--good)"}`
  }), el("span", {
    text: i === 3 ? "this wk" : w.s.getDate() + "/" + (w.s.getMonth() + 1)
  })))));
  wkBox.append(wk, el("div", {
    class: "s",
    text: has ? "From receipts saved in Add receipt (they carry a date)." : "Starts filling once you save receipts in Add receipt. The main sheet has month only, no dates."
  }));
  $("#week").append(wkBox);
  if (!own.length) {
    sb.append(el("div", {
      class: "empty",
      text: "No food rows this month yet."
    }));
    return;
  }
  const by = {};
  own.forEach((r => {
    const k = storeOf(r);
    by[k] = by[k] || {
      v: 0,
      n: 0
    };
    by[k].v += r.amt / RATE;
    if (r.amt > 0) by[k].n++;
  }));
  const list = Object.entries(by).filter((([, o]) => o.v > 0)).sort(((a, b) => b[1].v - a[1].v));
  if (!list.length) {
    sb.append(el("div", {
      class: "empty",
      text: "Refunds cover all food this month."
    }));
    return;
  }
  const top = list[0][1].v;
  const W = sb.clientWidth || 900, maxD = Math.min(170, Math.max(120, W / 4));
  list.forEach((([k, o]) => {
    const d = Math.max(96, Math.sqrt(o.v / top) * maxD);
    sb.append(el("button", {
      class: "store" + (k === "Eating out" ? " out" : k === "Other shops" ? " misc" : ""),
      style: `width:${d}px;height:${d}px`,
      title: k + ": " + eur(o.v) + " in " + o.n + " trips (" + eur(o.v / o.n) + " each)",
      onclick: () => {
        $("#entFilter").value = k === "Eating out" || k === "Other shops" ? "FOOD-" : k.split(" + ")[0].toUpperCase();
        showTab("entries");
        renderEntries();
      }
    }, el("b", {
      text: k
    }), el("em", {
      text: eur(o.v)
    }), el("small", {
      text: o.n + " trip" + (o.n > 1 ? "s" : "") + " · " + eur(o.v / o.n) + " each"
    })));
  }));
}

const INR_PER_AED = 25.6;

const inr = v => "₹" + Math.round(v).toLocaleString("en-IN");

const QUICK_CATS = [ [ /DONER|DÖNER|LUNCH|DINNER|PIZZA|BURGER|KEBAB|CAFE|COFFEE|RESTAURANT|SHAWARMA|BREAKFAST/, "FOOD-LUNCH" ], [ /TICKET|BUS|TRAIN|\bDB\b|UBER|TAXI|BOLT|FLIXBUS/, "TRANSPORT" ], [ /PHARMACY|APOTHEKE|DOCTOR|ARZT|MEDIC/, "MEDICAL" ], [ /INDIA WELFARE|WELFARE|FEES|SCHOOL/, "RENT" ], [ /SADAQA|SALAAM|NIYAZ|FMB|WAJEBAAT|MUWASAAT|NAZARAL/, "GIVING" ], [ /MOBILE|RECHARGE|SIM/, "PERSONAL" ], [ /CHATGPT|CLAUDE|GEMINI|NETFLIX|SPOTIFY/, "UTILITIES" ], [ /IKEA|ACTION|TEDI|WOOLWORTHS|DM\b|ROSSMANN/, "UTILITIES" ] ];


let qParsed = null;

function parseQuick(s) {
  const t = String(s || "").trim();
  if (!t) return null;
  const m = t.match(/(₹|rs\.?|inr|aed|€|eur)?\s*(\d+(?:[.,]\d{1,2})?)\s*(₹|rs\.?|inr|aed|€|eur)?/i);
  if (!m) return null;
  const amt = parseFloat(m[2].replace(",", "."));
  if (!(amt > 0)) return null;
  const cur = (m[1] || m[3] || "").toLowerCase();
  const currency = /₹|rs|inr/.test(cur) ? "INR" : /aed/.test(cur) ? "AED" : "EUR";
  const words = up(t.replace(m[0], " ").replace(/\s+/g, " ")).trim();
  const st = storeNames().find((x => words.includes(x)));
  const store = st ? st === "NURI" ? "NURI MARKT" : st : words.split(" ")[0] || "MISC";
  const rest = words.replace(st || store, "").trim();
  let cat = "PERSONAL";
  for (const [re, c] of QUICK_CATS) if (re.test(words)) {
    cat = c;
    break;
  }
  if (cat === "PERSONAL" && groceryRe().test(words)) cat = "FOOD-SUPERMARKET";
  if (/INDIA WELFARE|WELFARE/.test(words)) {
    return {
      amt: amt,
      currency: currency,
      store: "INDIA WELFARE",
      note: rest.replace(/INDIA|WELFARE/g, "").trim(),
      cat: "RENT",
      resp: WHO.family
    };
  }
  return {
    amt: amt,
    currency: currency,
    store: store,
    note: rest,
    cat: cat,
    resp: WHO.me
  };
}

const toAed = (amt, cur) => cur === "AED" ? amt : cur === "INR" ? amt / INR_PER_AED : amt * RATE;

function showQuick() {
  const p = qParsed = parseQuick($("#qIn").value);
  const pv = $("#qPrev"), sel = $("#qCat");
  $("#qSave").disabled = !p || !mcp;
  if (!p) {
    pv.textContent = $("#qIn").value ? "Start with an amount, e.g. 2.49 shop milk" : "Type the amount and the store the moment you pay. It saves with today's date. On a phone, tap the 🎤 on your keyboard to speak it.";
    return;
  }
  if (sel.dataset.auto !== "0" || !sel.value) sel.value = p.cat;
  const aed = toAed(p.amt, p.currency);
  pv.textContent = "";
  pv.append(el("b", {
    text: p.store
  }), " · " + (p.currency === "EUR" ? "€" + fmt(p.amt, 2) : p.currency === "INR" ? inr(p.amt) : "AED " + fmt(p.amt, 2)) + " = AED " + fmt(aed, 2) + " · " + MONTHS[now.getMonth()] + " " + now.getFullYear() + " · today " + iso(now) + (p.note ? " · note: " + p.note.toLowerCase() : "") + (p.resp !== WHO.me ? " · for family" : ""));
}

function fillQuickCats() {
  const sel = $("#qCat");
  if (!sel) return;
  const v = sel.value;
  sel.textContent = "";
  allCats().forEach((c => sel.append(el("option", {
    value: c,
    text: c
  }))));
  if (v) sel.value = v;
}

$("#qIn").oninput = () => {
  $("#qCat").dataset.auto = "1";
  showQuick();
};

$("#qIn").onkeydown = e => {
  if (e.key === "Enter" && !$("#qSave").disabled) $("#qSave").click();
};

$("#qCat").onchange = () => {
  $("#qCat").dataset.auto = "0";
};

$("#qSave").onclick = async () => {
  const p = qParsed;
  if (!p || !mcp) return;
  const btn = $("#qSave");
  btn.disabled = true;
  const aed = Math.round(toAed(p.amt, p.currency) * 100) / 100, eurV = Math.round(aed / RATE * 100) / 100, cat = $("#qCat").value || p.cat, dateS = iso(now), year = now.getFullYear(), mon = MONTHS[now.getMonth()];
  const id = "Q-" + dateS.replace(/-/g, "") + "-" + p.store.replace(/[^A-Z0-9]/g, "").slice(0, 10) + "-" + Math.round(eurV * 100) + "-" + Date.now().toString(36).slice(-4);
  const pv = $("#qPrev");
  const done = [];
  try {
    pv.textContent = "Saving…";
    await mcp.callTool(SERVER, "append_values", {
      spreadsheetId: MASTER,
      range: "EXPENSES!A1",
      values: [ [ aed, p.store, cat, p.resp, year, mon, paidOf($("#qPay")?.value || "card") ] ]
    });
    done.push("EXPENSES");
    await mcp.callTool(SERVER, "append_values", {
      spreadsheetId: ITEMSHEET,
      range: "RECEIPTS!A1",
      values: [ [ id, dateS, p.store, "", eurV, aed, cat, p.resp, "'" + mon + " " + year, $("#qPay")?.value || "card", "quick line: " + $("#qIn").value.trim(), "" ] ]
    });
    done.push("RECEIPTS");
    pv.textContent = "✓ Saved " + p.store + " AED " + fmt(aed, 2) + " (" + eur(eurV) + ") for today.";
    $("#qIn").value = "";
    qParsed = null;
    selYear = year;
    selMon = now.getMonth();
    await refresh(true);
  } catch (e) {
    pv.textContent = (done.length ? "Saved to " + done.join(", ") + " only. Check the sheet before trying again. " : "Nothing was saved. ") + errCopy(e);
  } finally {
    btn.disabled = !qParsed;
  }
};

function renderBudgets() {
  const box = $("#budgets");
  if (!box) return;
  box.textContent = "";
  const list = spendInMonth(selYear, selMon);
  const isNow = selYear === now.getFullYear() && selMon === now.getMonth(), dim = new Date(selYear, selMon + 1, 0).getDate();
  const frac = isNow ? now.getDate() / dim : 1, daysLeft = isNow ? dim - now.getDate() : 0;
  $("#budTitle").textContent = "Budgets · " + MONTHS[selMon] + (isNow ? " · " + daysLeft + " days to go" : "");
  BUDGETS.forEach((([n, ic, f, cap0]) => {
    const isFood = n === "Food", cap = isFood ? foodTarget() : cap0;
    const used = isFood ? foodSpent(selYear, selMon) : list.filter(f).reduce(((s, r) => s + r.amt), 0) / RATE, pct = used / cap;
    const col = pct > 1 ? "var(--bad)" : pct > frac + .1 ? "var(--warn)" : "var(--good)";
    const msg = pct > 1 ? "over by " + eur(used - cap) : isNow ? fmt(pct * 100) + "% used · " + eur(cap - used) + " left" : fmt(pct * 100) + "% used";
    box.append(el("div", {
      class: "bud",
      title: n + ": " + eur(used) + " of " + eur(cap) + (isNow ? " · by today you'd be at " + eur(cap * frac) + " if spending evenly" : "")
    }, el("span", {
      text: ic + " " + n
    }), el("div", {
      class: "btrack"
    }, el("i", {
      style: `width:${Math.max(0, Math.min(100, pct * 100)).toFixed(1)}%;background:${col}`
    }), isNow ? el("span", {
      class: "today",
      style: `left:${(frac * 100).toFixed(1)}%`
    }) : ""), el("span", {
      class: "r",
      style: pct > 1 ? "color:var(--bad)" : "",
      text: eur(used) + " / " + eur(cap) + " · " + msg
    })));
  }));
}

let debts = [];

function parseDebts(values) {
  return (values || []).map((v => ({
    date: v[0],
    person: String(v[1] || "").trim(),
    type: up(v[2]),
    amt: num(v[3]),
    cur: up(v[4]) || "AED",
    aed: num(v[5]),
    note: v[6] || ""
  }))).filter((d => d.person && isFinite(d.aed)));
}

function renderDebts() {
  const box = $("#debts");
  if (!box) return;
  box.textContent = "";
  if (!debts.length) {
    box.append(el("div", {
      class: "empty",
      text: "No debts recorded. If someone lends you money, add it below so the repayment is planned."
    }));
    return;
  }
  const by = {};
  debts.forEach((d => {
    const k = d.person.toUpperCase();
    by[k] = by[k] || {
      name: d.person,
      owe: 0,
      owed: 0,
      n: 0,
      last: d.date
    };
    if (d.type.startsWith("BORROW")) by[k].owe += d.aed; else if (d.type.startsWith("REPAID")) by[k].owe -= d.aed; else if (d.type.startsWith("LENT")) by[k].owed += d.aed; else if (d.type.startsWith("GOT")) by[k].owed -= d.aed;
    by[k].n++;
    by[k].last = d.date;
  }));
  const list = Object.values(by).map((o => ({
    ...o,
    net: o.owe - o.owed
  })));
  const give = list.filter((o => o.net > .5)).reduce(((s, o) => s + o.net), 0), take = list.filter((o => o.net < -.5)).reduce(((s, o) => s - o.net), 0);
  box.append(el("div", {
    class: "gt"
  }, el("div", {
    class: "gtb give"
  }, el("div", {
    class: "lab",
    text: "I have to give"
  }), el("div", {
    class: "v",
    text: "AED " + fmt(give)
  }), el("div", {
    class: "s",
    text: eur(give / RATE) + " · " + inr(give * INR_PER_AED)
  })), el("div", {
    class: "gtb take"
  }, el("div", {
    class: "lab",
    text: "I have to take"
  }), el("div", {
    class: "v",
    text: "AED " + fmt(take)
  }), el("div", {
    class: "s",
    text: eur(take / RATE) + " · " + inr(take * INR_PER_AED)
  }))));
  list.sort(((a, b) => Math.abs(b.net) - Math.abs(a.net))).forEach((o => {
    const net = o.net;
    let open = false;
    const extra = el("div", {
      class: "dx",
      hidden: true
    }, el("small", {
      text: "≈ " + eur(Math.abs(net) / RATE) + " · " + inr(Math.abs(net) * INR_PER_AED) + " · " + o.n + " entries · last " + (o.last || "—")
    }), Math.abs(net) > .5 ? clearDebtBtn(o.name, net) : "");
    const row = el("button", {
      class: "drow",
      title: "Tap for details"
    }, el("span", {
      class: "dn",
      text: (net > .5 ? "↑ " : net < -.5 ? "↓ " : "✓ ") + o.name
    }), el("span", {
      class: "da",
      style: net > .5 ? "color:var(--bad)" : net < -.5 ? "color:var(--good)" : "",
      text: Math.abs(net) > .5 ? "AED " + fmt(Math.abs(net)) : "Settled"
    }));
    row.onclick = () => {
      open = !open;
      extra.hidden = !open;
    };
    box.append(el("div", {}, row, extra));
  }));
}

function clearDebtBtn(name, net) {
  const b = el("button", {
    class: "clr dclr",
    text: net > 0 ? "✓ I paid it all" : "✓ Got it all back"
  });
  let armed = false, t;
  b.onclick = async () => {
    if (!armed) {
      armed = true;
      b.textContent = "Tap again: clear AED " + fmt(Math.abs(net));
      b.classList.add("armed");
      t = setTimeout((() => {
        armed = false;
        b.classList.remove("armed");
        b.textContent = net > 0 ? "✓ I paid it all" : "✓ Got it all back";
      }), 4e3);
      return;
    }
    clearTimeout(t);
    if (!mcp) {
      $("#dStatus").textContent = "Google Sheets isn't available in this view.";
      return;
    }
    b.disabled = true;
    b.textContent = "Saving…";
    try {
      await mcp.callTool(SERVER, "append_values", {
        spreadsheetId: MASTER,
        range: "DEBTS!A1",
        values: [ [ iso(now), name, net > 0 ? "REPAID" : "GOT BACK", Math.round(Math.abs(net) * 100) / 100, "AED", Math.round(Math.abs(net) * 100) / 100, "Cleared in one press" ] ]
      });
      const r = await mcp.callTool(SERVER, "get_values", {
        spreadsheetId: MASTER,
        range: "DEBTS!A2:G"
      });
      debts = parseDebts(r.payload?.values);
      renderDebts();
      $("#dStatus").textContent = "✓ " + name + " is settled.";
    } catch (e) {
      b.disabled = false;
      b.textContent = "Not saved, tap to retry";
      armed = false;
      $("#dStatus").textContent = "Not saved. " + errCopy(e);
    }
  };
  return b;
}

$("#dToggle").onclick = () => {
  const f = $("#dForm");
  f.hidden = !f.hidden;
  $("#dToggle").textContent = f.hidden ? "＋ Add a give / take" : "Close";
};

$("#dClear").onclick = () => {
  [ "#dPerson", "#dAmt", "#dNote" ].forEach((id => $(id).value = ""));
  $("#dType").selectedIndex = 0;
  $("#dCur").selectedIndex = 0;
  $("#dStatus").textContent = "";
};

$("#qClear").onclick = () => {
  $("#qIn").value = "";
  $("#qCat").dataset.auto = "1";
  showQuick();
  $("#qIn").focus();
};

$("#entClear").onclick = () => {
  $("#entFilter").value = "";
  renderEntries();
};

$("#dSave").onclick = async () => {
  const person = $("#dPerson").value.trim(), amt = num($("#dAmt").value), cur = $("#dCur").value, type = $("#dType").value, st = $("#dStatus");
  if (!person || !(amt > 0)) {
    st.textContent = "Enter a person and an amount.";
    return;
  }
  if (!mcp) {
    st.textContent = "Google Sheets isn't available in this view.";
    return;
  }
  const aed = Math.round(toAed(amt, cur) * 100) / 100;
  $("#dSave").disabled = true;
  try {
    await mcp.callTool(SERVER, "append_values", {
      spreadsheetId: MASTER,
      range: "DEBTS!A1",
      values: [ [ iso(now), person, type, amt, cur, aed, $("#dNote").value.trim() ] ]
    });
    st.textContent = "✓ Added: " + type.toLowerCase() + " " + cur + " " + fmt(amt, 2) + " · " + person;
    $("#dAmt").value = "";
    $("#dNote").value = "";
    const r = await mcp.callTool(SERVER, "get_values", {
      spreadsheetId: MASTER,
      range: "DEBTS!A2:G"
    });
    debts = parseDebts(r.payload?.values);
    renderDebts();
  } catch (e) {
    st.textContent = "Not saved. " + errCopy(e);
  } finally {
    $("#dSave").disabled = false;
  }
};

const CARD_KEY = "cards.v1";

let cardPrefs = {
  small: {},
  hidden: [],
  order: {}
};

try {
  const v = JSON.parse(localStorage.getItem(CARD_KEY) || "null");
  if (v) cardPrefs = {
    small: v.small || {},
    hidden: v.hidden || [],
    order: v.order || {}
  }; else cardPrefs.first = true;
} catch (e) {}

const saveCards = () => {
  try {
    localStorage.setItem(CARD_KEY, JSON.stringify({
      small: cardPrefs.small,
      hidden: cardPrefs.hidden,
      order: cardPrefs.order
    }));
  } catch (e) {}
};

const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);

function cardsIn() {
  return [ ...document.querySelectorAll('[data-panel="spend"] .card') ].filter((c => c.querySelector(":scope>h3")));
}

function setupCards() {
  const cards = cardsIn();
  cards.forEach((c => {
    if (!c.id) {
      const h3 = c.querySelector(":scope>h3");
      c.id = "c-" + (h3.id || slug(h3.textContent));
    }
    c.classList.add("cc");
    const h = c.querySelector(":scope>h3");
    if (h.querySelector(".ctl")) return;
    h.prepend(el("span", {
      class: "chev",
      text: "▾"
    }));
    const mv = d => ev => {
      ev.stopPropagation();
      const sib = d < 0 ? c.previousElementSibling : c.nextElementSibling;
      if (!sib || !sib.classList.contains("card")) return;
      d < 0 ? c.parentNode.insertBefore(c, sib) : c.parentNode.insertBefore(sib, c);
      saveOrder(c.parentNode);
    };
    const hide = ev => {
      ev.stopPropagation();
      if (!cardPrefs.hidden.includes(c.id)) cardPrefs.hidden.push(c.id);
      saveCards();
      applyCards();
    };
    h.append(el("span", {
      class: "ctl"
    }, el("button", {
      class: "mn",
      title: "Minimise / maximise",
      "aria-label": "Minimise or maximise",
      text: "–",
      onclick: ev => {
        ev.stopPropagation();
        h.click();
      }
    }), el("button", {
      title: "Move up",
      "aria-label": "Move up",
      text: "↑",
      onclick: mv(-1)
    }), el("button", {
      title: "Move down",
      "aria-label": "Move down",
      text: "↓",
      onclick: mv(1)
    }), el("button", {
      title: "Hide this card",
      "aria-label": "Hide",
      text: "✕",
      onclick: hide
    })));
    h.onclick = () => {
      cardPrefs.small[c.id] = !c.classList.contains("small");
      saveCards();
      applyCards();
      if (!cardPrefs.small[c.id]) try {
        renderSpend();
      } catch (e) {}
    };
  }));
  if (cardPrefs.first) {
    cards.forEach((c => cardPrefs.small[c.id] = ![ "c-budTitle", "debtCard" ].includes(c.id)));
    delete cardPrefs.first;
    saveCards();
  }
  const parents = new Set(cards.map((c => c.parentNode)));
  parents.forEach((p => {
    const key = p.dataset.panel || p.id || p.className;
    const ord = cardPrefs.order[key];
    if (!ord) return;
    ord.forEach((id => {
      const c = document.getElementById(id);
      if (c && c.parentNode === p) p.appendChild(c);
    }));
    [ ...p.children ].filter((x => !x.classList.contains("card") || !ord.includes(x.id))).forEach((x => {
      if (x.classList.contains("cardbar") || x.id === "hero") p.insertBefore(x, p.firstChild);
    }));
  }));
  const bar = document.querySelector(".cardbar"), hero = $("#hero"), hb = document.querySelector('.minbar[data-for="hero"]');
  if (bar && hero && bar.parentNode === hero.parentNode) {
    const P = bar.parentNode;
    P.insertBefore(hero, P.firstChild);
    if (hb) P.insertBefore(hb, hero);
    P.insertBefore(bar, hero.nextSibling);
  }
  applyCards();
}

function saveOrder(p) {
  const key = p.dataset.panel || p.id || p.className;
  cardPrefs.order[key] = [ ...p.children ].filter((x => x.classList.contains("card") && x.id)).map((x => x.id));
  saveCards();
}

function applyCards() {
  document.querySelectorAll(".minbar").forEach((b => {
    const id = b.dataset.for, sm = !!cardPrefs.small["top-" + id], t = document.getElementById(id);
    if (t) t.classList.toggle("minhide", sm);
    b.classList.toggle("small", sm);
    b.querySelector(".mi").textContent = sm ? "＋" : "–";
    b.setAttribute("aria-expanded", String(!sm));
  }));
  cardsIn().forEach((c => {
    const mn = c.querySelector(":scope>h3 .ctl .mn");
    if (mn) mn.textContent = cardPrefs.small[c.id] ? "＋" : "–";
  }));
  cardsIn().forEach((c => {
    c.classList.toggle("small", !!cardPrefs.small[c.id]);
    c.classList.toggle("gone", cardPrefs.hidden.includes(c.id));
  }));
  const sh = $("#showHidden");
  if (sh) {
    sh.hidden = !cardPrefs.hidden.length;
    sh.textContent = "Show " + cardPrefs.hidden.length + " hidden card" + (cardPrefs.hidden.length === 1 ? "" : "s");
  }
}

document.querySelectorAll(".minbar").forEach((b => b.onclick = () => {
  const k = "top-" + b.dataset.for;
  cardPrefs.small[k] = !cardPrefs.small[k];
  saveCards();
  applyCards();
  if (!cardPrefs.small[k]) try {
    renderAll();
  } catch (e) {}
}));

$("#allSmall").onclick = () => {
  cardsIn().forEach((c => cardPrefs.small[c.id] = true));
  saveCards();
  applyCards();
};

$("#allBig").onclick = () => {
  cardsIn().forEach((c => cardPrefs.small[c.id] = false));
  saveCards();
  applyCards();
  try {
    renderSpend();
  } catch (e) {}
};

$("#showHidden").onclick = () => {
  cardPrefs.hidden = [];
  saveCards();
  applyCards();
  try {
    renderSpend();
  } catch (e) {}
};

setupCards();

{
  let pend = 0;
  const panel = document.querySelector('[data-panel="spend"]');
  if (panel && window.MutationObserver) new MutationObserver((muts => {
    if (pend) return;
    if (!muts.some((m => m.target.tagName === "H3" || m.target.parentNode && m.target.parentNode.tagName === "H3"))) return;
    pend = requestAnimationFrame((() => {
      pend = 0;
      try {
        setupCards();
      } catch (e) {}
    }));
  })).observe(panel, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

function sameDayLine() {
  const d = now.getDate(), y = now.getFullYear(), m = now.getMonth();
  const [py, pm] = prevMonth(y, m, 1);
  const sum = (yy, mm) => receipts.filter((r => r.date && r.date.getFullYear() === yy && r.date.getMonth() === mm && r.date.getDate() <= d && isFinite(r.eur))).reduce(((s, r) => s + r.eur), 0);
  const a = sum(y, m), b = sum(py, pm);
  if (!a && !b) return null;
  return {
    a: a,
    b: b,
    text: "1–" + d + " " + MONTHS[m] + ": " + eur(a) + " vs 1–" + d + " " + MONTHS[pm] + ": " + eur(b) + (b ? " (" + (a >= b ? "▲ +" : "▼ −") + eur(Math.abs(a - b)) + ")" : "")
  };
}

function renderCompare() {
  const box = $("#compare");
  if (!box) return;
  box.textContent = "";
  const ms = [ 2, 1, 0 ].map((k => prevMonth(selYear, selMon, k)));
  const tot = ms.map((([y, m]) => groupTotals(y, m)));
  $("#compareQ").textContent = ms.map((([y, m]) => MONTHS[m])).join(" · ") + " " + selYear + ", in euro. Arrow = this month vs last month.";
  const names = GROUPS.map((g => g[0])).filter((n => tot.some((t => t[n] > .5)))).sort(((a, b) => (tot[2][b] || 0) - (tot[2][a] || 0)));
  if (!names.length) {
    box.append(el("div", {
      class: "empty",
      text: "Nothing recorded in these months."
    }));
    return;
  }
  const max = Math.max(...names.flatMap((n => tot.map((t => t[n] || 0)))));
  box.append(el("div", {
    class: "cmp head"
  }, el("span"), ...ms.map((([y, m], i) => el("span", {
    class: "cm" + i,
    text: MONTHS[m]
  }))), el("span")));
  names.forEach((n => {
    const ic = GROUPS.find((g => g[0] === n))[1];
    const v = tot.map((t => t[n] || 0));
    const d = v[2] - v[1];
    const arrow = Math.abs(d) < 5 || Math.abs(d) < v[1] * .1 ? el("span", {
      class: "chg",
      text: "≈ same"
    }) : el("span", {
      class: "chg " + (d > 0 ? "up" : "down"),
      text: (d > 0 ? "▲ +" : "▼ −") + eur(Math.abs(d))
    });
    box.append(el("div", {
      class: "cmp"
    }, el("span", {
      class: "nm",
      text: ic + " " + n
    }), ...v.map(((x, i) => el("span", {
      class: "cell",
      title: n + " · " + MONTHS[ms[i][1]] + ": " + eur(x) + " (AED " + fmt(x * RATE) + ")"
    }, el("i", {
      class: "cm" + i,
      style: `width:${(x / max * 62).toFixed(1)}%`
    }), el("em", {
      text: x ? eur(x) : "–"
    })))), arrow));
  }));
  const totals = ms.map((([y, m]) => monthOut(y, m)));
  box.append(el("div", {
    class: "cmp tot"
  }, el("span", {
    class: "nm",
    text: "Total"
  }), ...totals.map((x => el("span", {
    class: "cell"
  }, el("em", {
    text: eur(x)
  })))), el("span")));
}

function renderAlerts() {
  const box = $("#alerts");
  if (!box) return;
  box.textContent = "";
  const cur = groupTotals(selYear, selMon);
  const p1 = groupTotals(...prevMonth(selYear, selMon, 1)), p2 = groupTotals(...prevMonth(selYear, selMon, 2));
  const out = [];
  const total = monthOut(selYear, selMon);
  const key = mkey(selYear, selMon);
  if (key >= PAY_FIRST && key <= PAY_LAST && total > PAYOUT) out.push([ "bad", "💶", "Spent " + eur(total) + " in " + MONTHS[selMon] + ", that is " + eur(total - PAYOUT) + " more than the " + eur(PAYOUT) + " payout." ]);
  const food = foodSpent(selYear, selMon);
  const fcap = foodTarget();
  if (food > fcap + 50) out.push([ "bad", "🛒", "Food " + eur(food) + ": over your €" + (fcap + 50) + " limit." ]); else if (food > fcap) out.push([ "warn", "🛒", "Food " + eur(food) + ": above your €" + fcap + " cap" + (fastDaysIn(selYear, selMon) ? " for a fasting month." : ".") ]);
  Object.keys(cur).forEach((n => {
    const v = cur[n], ps = [ p1[n] || 0, p2[n] || 0 ].filter((x => x > 0));
    if (!ps.length || n === "Groceries" || n === "Eating out") return;
    const avg = ps.reduce(((s, x) => s + x), 0) / ps.length;
    if (v > avg * 1.25 && v - avg > 20) out.push([ v - avg > 100 ? "bad" : "warn", GROUPS.find((g => g[0] === n))[1], n + " " + eur(v) + " this month, up " + eur(v - avg) + " on the last " + (ps.length > 1 ? "2 months' average" : "month") + " (" + eur(avg) + ")." ]);
  }));
  const subs = {};
  spendInMonth(selYear, selMon).filter((r => SUBS_RE.test(up(r.desc)) && r.amt > 0)).forEach((r => {
    const k = up(r.desc).replace(/\s+/g, " ").trim();
    subs[k] = (subs[k] || []).concat(r.amt);
  }));
  Object.entries(subs).filter((([, a]) => a.length > 1)).forEach((([k, a]) => out.push([ "warn", "🔁", k.charAt(0) + k.slice(1).toLowerCase() + " charged " + a.length + " times this month (" + a.map((x => eur(x / RATE))).join(" + ") + "). Check for a double charge." ])));
  const subT = Object.values(subs).flat().reduce(((s, x) => s + x), 0) / RATE;
  if (subT > 30) out.push([ "warn", "🔁", "Subscriptions " + eur(subT) + " this month: " + Object.keys(subs).map((k => k.charAt(0) + k.slice(1).toLowerCase())).join(", ") + "." ]);
  if (!out.length) {
    box.append(el("div", {
      class: "alert good"
    }, el("span", {
      class: "ic",
      text: "✓"
    }), el("span", {
      text: "Nothing unusual in " + MONTHS[selMon] + ". Every group is near its usual level."
    })));
    return;
  }
  out.sort(((a, b) => (a[0] === "bad" ? 0 : 1) - (b[0] === "bad" ? 0 : 1))).forEach((([c, ic, t]) => box.append(el("div", {
    class: "alert " + c
  }, el("span", {
    class: "ic",
    text: ic
  }), el("span", {
    text: t
  })))));
}

function renderSpend() {
  try {
    renderDaily();
  } catch (e) {
    console.error(e);
  }
  renderHero();
  renderBudgets();
  try {
    renderDue();
  } catch (e) {
    console.error(e);
  }
  renderDebts();
  renderFood();
  try {
    renderSince();
  } catch (e) {
    console.error(e);
  }
  try {
    renderParents();
  } catch (e) {
    console.error(e);
  }
  renderIndia();
  renderAlerts();
  renderChips();
  renderBurn();
  renderBubbles();
  renderRunway();
  renderCompare();
  renderRiver();
  renderGauge();
  renderLights();
  renderTiles();
  renderSubs();
  renderYearChart();
  renderWaj();
  try {
    setupCards();
  } catch (e) {}
}

function renderRiver() {
  const box = $("#river");
  box.textContent = "";
  const lg = $("#riverLegend");
  lg.textContent = "";
  const yr = selYear;
  const ys = rows.filter((r => r.year === yr && isFinite(r.amt)));
  const giving = ys.filter(isContrib).reduce(((s, r) => s + r.amt), 0);
  const spend = ys.filter((r => !isContrib(r) && !isTransfer(r)));
  const fam = spend.filter((r => FAMILY.test(r.resp.toUpperCase())));
  const mine = spend.filter((r => !FAMILY.test(r.resp.toUpperCase())));
  const famT = fam.reduce(((s, r) => s + r.amt), 0);
  const partsDef = [ [ "Rent & home", r => r.cat === "RENT", "--c2" ], [ "Food", r => r.cat.startsWith("FOOD"), "--c4" ], [ "Transport", r => r.cat === "TRANSPORT", "--c1" ], [ "Travel", r => r.cat === "TRAVEL", "--c7" ], [ "Medical", r => r.cat === "MEDICAL", "--c8" ] ];
  const used = new Set;
  const parts = partsDef.map((([n, f, c]) => {
    const v = mine.filter((r => f(r))).reduce(((s, r) => (used.add(r), s + r.amt)), 0);
    return {
      n: n,
      v: v,
      c: c
    };
  }));
  parts.push({
    n: "Other",
    v: mine.filter((r => !used.has(r))).reduce(((s, r) => s + r.amt), 0),
    c: "--c0"
  });
  const mineT = parts.reduce(((s, p) => s + p.v), 0);
  const out = giving + famT + mineT;
  const inc = income[yr] || 0;
  const kept = inc - out;
  const groups = [ {
    n: "Wajebaat & giving",
    v: giving,
    c: "--c6"
  }, {
    n: "Family",
    v: famT,
    c: "--c5"
  }, {
    n: "My living",
    v: mineT,
    c: "--c1",
    hub: true
  } ];
  if (kept > 0) groups.push({
    n: "Kept / saved",
    v: kept,
    c: "--c3"
  });
  const vis = groups.filter((g => g.v > 0)), hub = vis.find((g => g.hub));
  /* Refunds can push one group below zero: draw to the sum of what is shown, so no stream is wider than its bar. */
  const src = Math.max(inc, out, vis.reduce(((s, g) => s + g.v), 0));
  $("#riverQ").textContent = yr + (inc ? ": earned AED " + fmt(inc) + (kept >= 0 ? ", kept AED " + fmt(kept) : ", spent AED " + fmt(-kept) + " more than earned") : ": no income figure in SUMMARY for this year") + ". Thicker stream = more money.";
  if (out <= 0 || src <= 0) {
    box.append(el("div", {
      class: "empty",
      text: out < 0 ? "Refunds cover everything spent in " + yr + "." : "Nothing recorded for " + yr + " yet."
    }));
    return;
  }
  const W = Math.max(320, box.clientWidth || 900), narrow = W < 560, H = narrow ? 420 : 380, nw = 14, gap = 10, labW = narrow ? 112 : 170;
  const x0 = 0, x1 = Math.round((W - labW - nw) * (narrow ? .42 : .45)), x2 = W - labW - nw;
  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    class: "chart",
    role: "img",
    "aria-label": "Money river for " + yr
  });
  const subs = hub ? parts.filter((p => p.v > 0)) : [];
  const sc = (H - gap * (Math.max(vis.length, subs.length) - 1)) / src;
  const band = (xa, ya, xb, yb, h, color, tip) => {
    const mx = (xa + xb) / 2;
    const p = svgEl("path", {
      d: `M${xa},${ya} C${mx},${ya} ${mx},${yb} ${xb},${yb} L${xb},${yb + h} C${mx},${yb + h} ${mx},${ya + h} ${xa},${ya + h} Z`,
      fill: `var(${color})`,
      "fill-opacity": .35
    }, svg);
    svgTitle(p, tip);
  };
  const subSc = hub ? sc * Math.min(1, hub.v / subs.reduce(((s, p) => s + p.v), 0)) : sc;
  const srcH = src * sc;
  svgEl("rect", {
    x: x0,
    y: 0,
    width: nw,
    height: srcH,
    rx: 3,
    fill: "var(--good)"
  }, svg);
  let ys0 = 0, y1 = 0;
  const pos = {};
  vis.forEach((g => {
    const h = g.v * sc;
    band(x0 + nw, ys0, x1, y1, h, g.c, g.n + ": AED " + fmt(g.v) + " (" + fmt(g.v / src * 100) + "%)");
    pos[g.n] = y1;
    ys0 += h;
    y1 += h + gap;
  }));
  let yh = hub ? pos[hub.n] : 0, y2 = Math.max(0, yh + (hub ? hub.v * sc / 2 : 0) - (subs.reduce(((s, p) => s + p.v * subSc), 0) + gap * (subs.length - 1)) / 2);
  y2 = Math.min(y2, H - (subs.reduce(((s, p) => s + p.v * subSc), 0) + gap * (subs.length - 1)));
  const subPos = [];
  subs.forEach((p => {
    const h = p.v * subSc;
    band(x1 + nw, yh, x2, y2, h, p.c, p.n + ": AED " + fmt(p.v) + " (" + fmt(p.v / src * 100) + "% of " + (inc ? "earnings" : "spending") + ")");
    subPos.push([ p, y2, h ]);
    yh += h;
    y2 += h + gap;
  }));
  const label = (x, y, h, name, v, anchor) => {
    const cy = y + h / 2;
    const a = {
      "text-anchor": anchor || "start",
      style: "paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round"
    };
    if (narrow && anchor === "end") {
      svgText(svg, x, y + h / 2 + 4, name, {
        "text-anchor": "end",
        style: "paint-order:stroke;stroke:var(--surface);stroke-width:4px;fill:var(--ink);font:600 12px var(--f-body)"
      });
      return;
    }
    if (h >= 26) {
      svgText(svg, x, cy - 2, name, Object.assign({
        style: a.style + ";fill:var(--ink);font:600 13px var(--f-body)"
      }, {
        "text-anchor": a["text-anchor"]
      }));
      svgText(svg, x, cy + 13, "AED " + kfmt(v) + " · " + fmt(v / src * 100) + "%", a);
    } else svgText(svg, x, cy + 4, name + " · " + kfmt(v), Object.assign({
      style: a.style + ";fill:var(--ink);font:600 12px var(--f-body)"
    }, {
      "text-anchor": a["text-anchor"]
    }));
  };
  vis.forEach((g => {
    const h = g.v * sc;
    const r = svgEl("rect", {
      x: x1,
      y: pos[g.n],
      width: nw,
      height: Math.max(2, h),
      rx: 3,
      fill: `var(${g.c})`
    }, svg);
    svgTitle(r, g.n + ": AED " + fmt(g.v));
    if (!g.hub) label(x1 + nw + 6, pos[g.n], h, g.n, g.v); else label(x1 - 6, pos[g.n], h, g.n, g.v, "end");
  }));
  subPos.forEach((([p, y, h]) => {
    const r = svgEl("rect", {
      x: x2,
      y: y,
      width: nw,
      height: Math.max(2, h),
      rx: 3,
      fill: `var(${p.c})`
    }, svg);
    svgTitle(r, p.n + ": AED " + fmt(p.v));
    label(x2 + nw + 6, y, h, p.n, p.v);
  }));
  box.append(svg);
  [ [ "Earned", "--good" ], ...vis.map((g => [ g.n, g.c ])) ].forEach((([n, c]) => lg.append(el("span", {}, el("i", {
    style: `background:var(${c})`
  }), n))));
}

function renderGauge() {
  const box = $("#gauge");
  box.textContent = "";
  const food = foodSpent(selYear, selMon), gc = foodTarget();
  const max = Math.max(gc * 2, Math.ceil(food / 50) * 50), W = 300, H = 178, cx = 150, cy = 150, R = 118, th = 22;
  const ang = v => Math.PI * (1 - Math.min(v, max) / max);
  const pt = (v, r) => [ cx + r * Math.cos(ang(v)), cy - r * Math.sin(ang(v)) ];
  const arc = (a, b, color) => {
    const [xa, ya] = pt(a, R), [xb, yb] = pt(b, R);
    svgEl("path", {
      d: `M${xa},${ya} A${R},${R} 0 0 1 ${xb},${yb}`,
      stroke: `var(${color})`,
      "stroke-width": th,
      fill: "none"
    }, svg);
  };
  const svg = svgEl("svg", {
    viewBox: `-24 0 ${W + 48} ${H}`,
    class: "chart",
    role: "img",
    "aria-label": "Food spending gauge",
    style: "max-width:340px;margin:0 auto"
  });
  const q = $("#gaugeQ");
  if (q) q.textContent = "Your own food and gifts this month, in euro (giving not counted). Blue up to €" + gc + ", amber to €" + (gc + 50) + ", red above.";
  svg.setAttribute("aria-label", "Food spending gauge: " + eur(food) + " of " + eur(gc));
  arc(0, gc - 1, "--good");
  arc(gc + 1, gc + 49, "--warn");
  arc(gc + 51, max, "--bad");
  [ ...new Set([ 0, gc, gc + 50, max ]) ].forEach((v => {
    const [x, y] = pt(v, R + th / 2 + 10);
    svgText(svg, x, y + 4, "€" + v, {
      "text-anchor": "middle"
    });
  }));
  const [nx, ny] = pt(food, R - 4);
  svgEl("line", {
    x1: cx,
    y1: cy,
    x2: nx,
    y2: ny,
    stroke: "var(--ink)",
    "stroke-width": 4,
    "stroke-linecap": "round"
  }, svg);
  svgEl("circle", {
    cx: cx,
    cy: cy,
    r: 8,
    fill: "var(--ink)"
  }, svg);
  svgText(svg, cx, cy - 34, "€ " + fmt(food), {
    "text-anchor": "middle",
    style: "fill:var(--ink);font:700 28px var(--f-display)"
  });
  box.append(svg);
  const isNow = selYear === now.getFullYear() && selMon === now.getMonth();
  const daysLeft = isNow ? new Date(selYear, selMon + 1, 0).getDate() - now.getDate() : 0;
  const st = food <= gc ? [ "good", "✓ Within target" ] : food <= gc + 50 ? [ "warn", "⚠ Above €" + gc ] : [ "bad", "✕ Over €" + (gc + 50) + ": check" ];
  const msg = food <= gc ? "€" + fmt(gc - food) + " left before €" + gc + (isNow ? " · " + daysLeft + " days to go" : "") : "€" + fmt(food - gc) + " over the €" + gc + " cap";
  box.append(el("div", {
    class: "row",
    style: "justify-content:center"
  }, el("span", {
    class: "pill " + st[0],
    text: st[1]
  }), el("span", {
    class: "note",
    text: msg
  })));
}

function renderLights() {
  const box = $("#lights");
  box.textContent = "";
  const totals = monthTotals();
  const nowKey = mkey(now.getFullYear(), now.getMonth());
  for (let m = 0; m < 12; m++) {
    const key = mkey(selYear, m), v = totals.get(key) || 0, base = baselineFor(totals, key);
    let c = "n", tip = MONTHS[m] + " " + selYear + ": ";
    if (key > nowKey || !v) tip += key > nowKey ? "not yet" : "nothing recorded"; else {
      const d = isFinite(base) && base ? v / base - 1 : 0;
      c = d > .3 ? "r" : d > .1 ? "a" : "g";
      tip += "AED " + fmt(v) + (isFinite(base) ? " · usual AED " + fmt(base) + " (" + (d >= 0 ? "+" : "") + fmt(d * 100) + "%)" : "");
    }
    box.append(el("button", {
      class: "light " + c + (m === selMon ? " sel" : ""),
      title: tip,
      "aria-label": tip,
      onclick: () => {
        selMon = m;
        renderAll();
      }
    }, el("b", {
      text: MONTHS[m].slice(0, 3)
    }), el("span", {
      text: v ? kfmt(v) : "–"
    })));
  }
}

function squarify(items, x, y, w, h) {
  const out = [];
  const total = items.reduce(((s, i) => s + i.v), 0);
  if (!total) return out;
  let rest = items.slice(), area = w * h, k = area / total;
  while (rest.length) {
    const short = Math.min(w, h);
    let row = [], best = Infinity;
    while (rest.length) {
      const cand = row.concat(rest[0]);
      const sum = cand.reduce(((s, i) => s + i.v * k), 0);
      const mx = Math.max(...cand.map((i => i.v * k))), mn = Math.min(...cand.map((i => i.v * k)));
      const worst = Math.max(short * short * mx / (sum * sum), sum * sum / (short * short * mn));
      if (worst > best) break;
      best = worst;
      row = cand;
      rest.shift();
    }
    const sum = row.reduce(((s, i) => s + i.v * k), 0);
    const len = sum / short;
    let off = 0;
    row.forEach((i => {
      const l = i.v * k / len;
      if (w >= h) out.push({
        ...i,
        x: x,
        y: y + off,
        w: len,
        h: l
      }); else out.push({
        ...i,
        x: x + off,
        y: y,
        w: l,
        h: len
      });
      off += l;
    }));
    if (w >= h) {
      x += len;
      w -= len;
    } else {
      y += len;
      h -= len;
    }
  }
  return out;
}

function renderTiles() {
  const box = $("#tiles");
  box.textContent = "";
  const list = spendInMonth(selYear, selMon);
  const total = list.reduce(((s, r) => s + r.amt), 0);
  $("#tilesTitle").replaceChildren(el("span", {}, ...cash(MONTHS[selMon] + " " + selYear + " in pictures · AED " + fmt(total) + " spent")));
  const by = {};
  list.forEach((r => {
    const k = tileKey(r.cat);
    by[k] = by[k] || {
      k: k,
      cat: r.cat,
      v: 0,
      n: 0
    };
    by[k].v += r.amt;
    by[k].n++;
  }));
  const tiles = Object.values(by).filter((t => t.v > 0)).sort(((a, b) => b.v - a.v));
  if (!tiles.length) {
    box.style.height = "auto";
    box.append(el("div", {
      class: "empty",
      text: list.length ? "Refunds cover everything spent this month." : "Nothing recorded for this month yet."
    }));
    return;
  }
  box.style.height = "";
  const shown = tiles.reduce(((s, t) => s + t.v), 0);
  const W = box.clientWidth || 900, H = box.clientHeight || 340;
  squarify(tiles, 0, 0, W, H).forEach((t => {
    const name = t.k === "FOOD-OUT" ? "Eating out" : tileName(t.cat);
    const size = t.w * t.h;
    const b = el("button", {
      class: "tile" + (size < 9e3 ? " small" : "") + (t.w < 54 || t.h < 44 ? " tiny" : ""),
      title: name + ": AED " + fmt(t.v) + " (" + fmt(t.v / shown * 100) + "%) · " + t.n + " entries",
      style: `left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px;background:color-mix(in srgb,${colorFor(t.cat)} 24%,var(--surface));border-left:5px solid ${colorFor(t.cat)};color:var(--ink)`,
      onclick: () => {
        $("#entFilter").value = t.k === "FOOD-OUT" ? "FOOD-" : t.cat;
        showTab("entries");
        renderEntries();
      }
    }, el("span", {
      class: "ic",
      text: t.k === "FOOD-OUT" ? "🍽️" : iconFor(t.cat)
    }), el("b", {
      text: name
    }), el("span", {
      class: "num",
      text: "AED " + fmt(t.v)
    }), el("span", {
      class: "muted",
      text: fmt(t.v / shown * 100) + "%"
    }));
    box.append(b);
  }));
}

function renderSubs() {
  const box = $("#subs");
  box.textContent = "";
  const key = mkey(selYear, selMon);
  const recent = rows.filter((r => !isContrib(r) && !isTransfer(r) && r.year && r.mon >= 0 && isFinite(r.amt) && mkey(r.year, r.mon) <= key && mkey(r.year, r.mon) > key - 6));
  const by = {};
  recent.forEach((r => {
    const d = up(r.desc).replace(/\s+/g, " ");
    if (!d) return;
    by[d] = by[d] || {
      months: new Set,
      sum: 0,
      cat: r.cat
    };
    by[d].months.add(mkey(r.year, r.mon));
    by[d].sum += r.amt;
  }));
  const rec = Object.entries(by).filter((([, o]) => o.months.size >= 3)).map((([d, o]) => [ d, o.sum / o.months.size, o ])).sort(((a, b) => b[1] - a[1])).slice(0, 12);
  if (!rec.length) {
    box.append(el("div", {
      class: "empty",
      text: "Nothing repeats in the last 6 months."
    }));
    return;
  }
  rec.forEach((([d, m, o]) => box.append(el("div", {
    class: "sub-card",
    title: d + " · seen in " + o.months.size + " of the last 6 months"
  }, el("span", {
    class: "ic",
    text: iconFor(o.cat)
  }), el("b", {
    text: d.charAt(0) + d.slice(1).toLowerCase()
  }), el("span", {
    text: "€" + fmt(m / RATE) + "/mo · AED " + kfmt(m * 12) + "/yr"
  })))));
}

function renderYearChart() {
  const c = $("#yearChart");
  if (!c) return;
  c.textContent = "";
  const byY = {};
  rows.forEach((r => {
    if (r.year && isFinite(r.amt) && !isContrib(r) && !isTransfer(r)) byY[r.year] = (byY[r.year] || 0) + r.amt;
  }));
  const ys = Object.keys(byY).map(Number).filter((y => y >= 2014 && y <= now.getFullYear())).sort().slice((c.clientWidth || 900) < 560 ? -5 : -9);
  if (!ys.length) {
    c.append(el("div", {
      class: "empty",
      text: "No yearly data yet."
    }));
    return;
  }
  const W = Math.max(320, c.clientWidth || 900), H = 240, pl = 8, pt = 26, pb = 24, gw = (W - pl) / ys.length;
  const max = Math.max(1, ...ys.map((y => Math.max(byY[y], income[y] || 0)))) * 1.05;
  const yv = v => pt + (H - pt - pb) * (1 - v / max);
  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    class: "chart",
    role: "img",
    "aria-label": "Earning vs spending per year"
  });
  svgEl("line", {
    x1: 0,
    x2: W,
    y1: yv(0),
    y2: yv(0),
    stroke: "var(--line)"
  }, svg);
  ys.forEach(((y, i) => {
    const inc = income[y] || 0, sp = byY[y], bw = Math.min(26, gw * .3), cx = pl + i * gw + gw / 2;
    if (inc) {
      const r = svgEl("rect", {
        x: cx - bw - 1,
        y: yv(inc),
        width: bw,
        height: yv(0) - yv(inc),
        rx: 4,
        fill: "var(--good)"
      }, svg);
      svgTitle(r, y + " earned: AED " + fmt(inc));
    }
    const r2 = svgEl("rect", {
      x: cx + 1,
      y: yv(Math.max(0, sp)),
      width: bw,
      height: yv(0) - yv(Math.max(0, sp)),
      rx: 4,
      fill: "var(--c1)"
    }, svg);
    svgTitle(r2, y + " spent: AED " + fmt(sp));
    if (inc) {
      const k = inc - sp;
      svgText(svg, cx, yv(Math.max(inc, sp)) - 7, (k >= 0 ? "+" : "−") + kfmt(Math.abs(k)), {
        "text-anchor": "middle",
        style: `fill:var(${k >= 0 ? "--good" : "--bad"});font:600 12px var(--f-mono)`
      });
    }
    svgText(svg, cx, H - 6, "'" + String(y).slice(2), {
      "text-anchor": "middle",
      style: y === selYear ? "fill:var(--ink);font-weight:700" : ""
    });
  }));
  c.append(svg);
  c.append(el("div", {
    class: "legend"
  }, el("span", {}, el("i", {
    style: "background:var(--good)"
  }), "Earned"), el("span", {}, el("i", {
    style: "background:var(--c1)"
  }), "Spent (giving not included)"), el("span", {
    text: "+ number = kept that year"
  })));
}

let waj = [];

function parseWaj(values) {
  return (values || []).map((v => ({
    year: parseInt(num(v[0])),
    hijri: String(v[1] ?? "").trim(),
    salary: num(v[2]),
    due: num(v[3]),
    paid: num(v[4]),
    bal: num(v[5]),
    note: String(v[6] ?? "")
  }))).map((w => /PENDING/i.test(w.note) ? {
    ...w,
    pend: true,
    planned: w.paid,
    paid: 0
  } : w)).filter((w => isFinite(w.year) && w.year > 2e3 && isFinite(w.due)));
}

function wajFor(y) {
  return waj.find((w => w.year === y)) || waj.filter((w => w.year <= y)).slice(-1)[0];
}

function ring(pct, size = 64) {
  const svg = svgEl("svg", {
    viewBox: "0 0 64 64",
    width: size,
    height: size,
    role: "img",
    "aria-label": fmt(pct) + "% fulfilled"
  });
  const r = 26, C = 2 * Math.PI * r;
  svgEl("circle", {
    cx: 32,
    cy: 32,
    r: r,
    fill: "none",
    stroke: "var(--sunk)",
    "stroke-width": 8
  }, svg);
  svgEl("circle", {
    cx: 32,
    cy: 32,
    r: r,
    fill: "none",
    stroke: "var(--good)",
    "stroke-width": 8,
    "stroke-linecap": "round",
    "stroke-dasharray": `${C * Math.min(pct, 100) / 100} ${C}`,
    transform: "rotate(-90 32 32)"
  }, svg);
  svgText(svg, 32, 36, pct >= 100 ? "✓" : fmt(pct) + "%", {
    "text-anchor": "middle",
    style: "fill:var(--ink);font:700 " + (pct >= 100 ? 18 : 13) + "px var(--f-body)"
  });
  return svg;
}

function renderWaj() {
  const kb = $("#wajKpis"), yb = $("#wajYears"), tb = $("#wajTrend");
  if (!kb) return;
  kb.textContent = "";
  yb.textContent = "";
  tb.textContent = "";
  if (!waj.length) {
    yb.append(el("div", {
      class: "empty",
      text: "Reading your WAJEBAAT tab…"
    }));
    return;
  }
  const past = waj.filter((w => w.year <= now.getFullYear()));
  const due = past.reduce(((s, w) => s + w.due), 0), paid = past.reduce(((s, w) => s + (w.paid || 0)), 0);
  const pending = past.reduce(((s, w) => s + (isFinite(w.bal) ? Math.max(0, w.bal) : Math.max(0, w.due - (w.paid || 0)))), 0);
  const full = past.filter((w => (w.paid || 0) >= w.due)).length;
  const best = past.slice().sort(((a, b) => (b.paid || 0) - (a.paid || 0)))[0];
  [ [ "Paid since " + past[0].year, "AED " + fmt(paid), fmt(paid / due * 100) + "% of all that was due" ], [ "Still to fulfil", "AED " + fmt(pending), "Across all years so far" ], [ "Years fully fulfilled", full + " of " + past.length, best ? "Most paid: " + best.year + " (AED " + fmt(best.paid) + ")" : "" ] ].forEach((([l, v, s]) => kb.append(el("div", {
    class: "kpi"
  }, el("div", {
    class: "lab",
    text: l
  }), el("div", {
    class: "val",
    text: v
  }), el("div", {
    class: "sub",
    text: s
  })))));
  const maxDue = Math.max(...waj.map((w => Math.max(w.due, w.paid || 0))));
  waj.slice().reverse().forEach((w => {
    const pct = w.due ? (w.paid || 0) / w.due * 100 : 0, future = w.year > now.getFullYear();
    const track = el("div", {
      class: "wtrack",
      title: w.year + ": due AED " + fmt(w.due) + ", paid AED " + fmt(w.paid || 0)
    });
    track.append(el("div", {
      style: `position:absolute;inset:0 auto 0 0;width:${w.due / maxDue * 100}%;background:color-mix(in srgb,var(--good) 14%,var(--sunk));border-radius:4px`
    }));
    track.append(el("div", {
      class: "wfill",
      style: `width:${Math.min(w.paid || 0, maxDue) / maxDue * 100}%`
    }));
    yb.append(el("div", {
      class: "wyear"
    }, el("span", {}, el("b", {
      text: String(w.year)
    }), el("span", {
      class: "muted",
      text: " " + w.hijri
    })), track, el("span", {
      class: "num",
      style: "text-align:right",
      text: w.pend ? "AED " + fmt(w.planned) + " ready" + (WHO.pendWhen ? " · " + WHO.pendWhen.replace(/^paying in /, "") : "") : future ? "paid ahead" : (pct >= 100 ? "✓ " : "") + fmt(pct) + "%"
    })));
  }));
  yb.append(el("p", {
    class: "note",
    text: "Lighter bar = due (Khumus), solid blue = paid. Tap a year for the amounts."
  }));
  const W = Math.max(320, tb.clientWidth || 900), H = 200, pt = 18, pb = 22, gw = W / past.length;
  const yv = v => pt + (H - pt - pb) * (1 - Math.min(v, 120) / 120);
  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    class: "chart",
    role: "img",
    "aria-label": "Share of Wajebaat fulfilled per year"
  });
  svgEl("line", {
    x1: 0,
    x2: W,
    y1: yv(100),
    y2: yv(100),
    stroke: "var(--good)",
    "stroke-dasharray": "5 4"
  }, svg);
  svgText(svg, 2, yv(100) - 4, "100% fulfilled");
  past.forEach(((w, i) => {
    const pct = w.due ? (w.paid || 0) / w.due * 100 : 0, bw = Math.min(24, gw * .6), x = i * gw + gw / 2;
    const r = svgEl("rect", {
      x: x - bw / 2,
      y: yv(pct),
      width: bw,
      height: yv(0) - yv(pct),
      rx: 4,
      fill: "var(--good)",
      "fill-opacity": pct >= 100 ? 1 : .55
    }, svg);
    svgTitle(r, w.year + ": " + fmt(pct) + "% fulfilled");
    if (i % (gw < 34 ? 2 : 1) === 0 || i === past.length - 1) svgText(svg, x, H - 6, "'" + String(w.year).slice(2), {
      "text-anchor": "middle"
    });
  }));
  tb.append(svg);
}

const dirty = new Map;

let entGroup = null;

function renderEntries(group) {
  if (typeof group === "string") entGroup = group;
  const f = up($("#entFilter").value);
  if (f) entGroup = null;
  const list = inMonth(selYear, selMon).filter((r => entGroup ? !isContrib(r) && groupOf(r) === entGroup : !f || up(r.desc).includes(f) || r.cat.includes(f)));
  $("#entTitle").textContent = "Entries · " + MONTHS[selMon] + " " + selYear + (entGroup ? " · " + entGroup : "") + " · " + list.length + " rows";
  const tb = $("#entTable tbody");
  tb.textContent = "";
  if (!list.length) {
    tb.append(el("tr", {}, el("td", {
      colSpan: 6,
      class: "muted",
      text: rows.length ? "No entries for this month." : "Loading…"
    })));
    return;
  }
  const cats = allCats();
  for (const r of list) {
    const d = dirty.get(r.r);
    const cur = d ? d.next : {
      amt: r.amt,
      desc: r.desc,
      cat: r.cat,
      resp: r.resp,
      paid: r.paid
    };
    const tr = el("tr", {
      class: d ? "dirty" : ""
    });
    const set = (k, v) => {
      const base = dirty.get(r.r) || {
        orig: r,
        next: {
          amt: r.amt,
          desc: r.desc,
          cat: r.cat,
          resp: r.resp,
          paid: r.paid
        }
      };
      base.next[k] = v;
      dirty.set(r.r, base);
      tr.className = "dirty";
      $("#btnSaveEdits").disabled = false;
    };
    const iAmt = el("input", {
      type: "number",
      step: "0.01",
      value: isFinite(cur.amt) ? cur.amt : "",
      id: "a" + r.r,
      "aria-label": "Amount"
    });
    iAmt.oninput = () => set("amt", num(iAmt.value));
    const iDesc = el("input", {
      type: "text",
      value: cur.desc,
      id: "d" + r.r,
      "aria-label": "Description"
    });
    iDesc.oninput = () => set("desc", iDesc.value);
    const sCat = el("select", {
      id: "c" + r.r,
      "aria-label": "Category"
    });
    cats.forEach((c => sCat.append(el("option", {
      value: c,
      text: c
    }))));
    if (!cats.includes(cur.cat)) sCat.prepend(el("option", {
      value: cur.cat,
      text: cur.cat || "—"
    }));
    sCat.value = cur.cat;
    sCat.onchange = () => set("cat", sCat.value);
    const iResp = el("input", {
      type: "text",
      value: cur.resp,
      id: "p" + r.r,
      "aria-label": "Responsible",
      list: "respList"
    });
    iResp.oninput = () => set("resp", iResp.value);
    const iPaid = el("input", {
      type: "text",
      value: cur.paid,
      id: "b" + r.r,
      "aria-label": "Paid by"
    });
    iPaid.oninput = () => set("paid", iPaid.value);
    tr.append(el("td", {
      style: "width:110px"
    }, iAmt), el("td", {}, iDesc), el("td", {
      style: "min-width:150px"
    }, sCat), el("td", {
      style: "min-width:150px"
    }, iResp), el("td", {
      style: "width:110px"
    }, iPaid), el("td", {
      class: "r num muted",
      text: r.r
    }));
    tb.append(tr);
  }
}

$("#entFilter").oninput = renderEntries;

$("#btnSaveEdits").onclick = async () => {
  if (!mcp || !dirty.size) return;
  const btn = $("#btnSaveEdits");
  btn.disabled = true;
  const st = $("#entStatus");
  let ok = 0, skipped = 0;
  for (const [r, {orig: orig, next: next}] of [ ...dirty ]) {
    st.textContent = "Saving row " + r + "…";
    try {
      const chk = await mcp.callTool(SERVER, "get_values", {
        spreadsheetId: MASTER,
        range: `EXPENSES!A${r}:G${r}`
      }, {
        cache: false
      });
      const live = (chk.payload?.values || [ [] ])[0] || [];
      const same = num(live[0]) === orig.amt || isNaN(num(live[0])) && isNaN(orig.amt);
      if (!same || String(live[1] ?? "").trim() !== orig.desc) {
        skipped++;
        dirty.delete(r);
        continue;
      }
      await mcp.callTool(SERVER, "update_values", {
        spreadsheetId: MASTER,
        range: `EXPENSES!A${r}:D${r}`,
        values: [ [ isFinite(next.amt) ? next.amt : "", next.desc, up(next.cat), up(next.resp) ] ]
      });
      if ((next.paid || "") !== (orig.paid || "")) await mcp.callTool(SERVER, "update_values", {
        spreadsheetId: MASTER,
        range: `EXPENSES!G${r}`,
        values: [ [ up(next.paid) ] ]
      });
      Object.assign(orig, {
        amt: next.amt,
        desc: next.desc,
        cat: up(next.cat),
        resp: up(next.resp),
        paid: up(next.paid)
      });
      dirty.delete(r);
      ok++;
    } catch (e) {
      st.textContent = "Stopped at row " + r + ". " + errCopy(e);
      btn.disabled = false;
      renderEntries();
      return;
    }
  }
  st.textContent = `Saved ${ok} row${ok === 1 ? "" : "s"}.` + (skipped ? ` ${skipped} skipped because the sheet changed under them; refreshed so you can redo them.` : "");
  await refresh(true);
};

function renderItems() {
  const tb = $("#lifeTable tbody");
  tb.textContent = "";
  const by = {};
  items.forEach((it => {
    const k = (it.key || it.name || "").toLowerCase().trim();
    if (!k || !it.date) return;
    (by[k] = by[k] || {
      name: it.name || k,
      buys: []
    }).buys.push(it);
  }));
  const keys = Object.keys(by);
  $("#lifeEmpty").hidden = !!keys.length;
  $("#lifeTable").hidden = !keys.length;
  const today = new Date;
  const out = keys.map((k => {
    const o = by[k];
    const days = [ ...new Set(o.buys.map((b => iso(b.date)))) ].sort().map(parseDate);
    const gaps = [];
    for (let i = 1; i < days.length; i++) gaps.push((days[i] - days[i - 1]) / 864e5);
    const avgGap = gaps.length ? gaps.reduce(((a, b) => a + b), 0) / gaps.length : NaN;
    const spend = o.buys.reduce(((s, b) => s + (isFinite(b.eur) ? b.eur : 0)), 0);
    const avgEur = spend / days.length;
    const last = days[days.length - 1];
    const since = (today - last) / 864e5;
    let status = [ "pill", "Need more buys" ];
    if (isFinite(avgGap)) status = since >= avgGap ? [ "pill bad", "Probably run out" ] : since >= avgGap * .8 ? [ "pill warn", "Running low soon" ] : [ "pill good", "Should still have" ];
    return {
      k: k,
      name: o.name,
      n: days.length,
      avgGap: avgGap,
      avgEur: avgEur,
      perDay: isFinite(avgGap) && avgGap > 0 ? avgEur / avgGap : NaN,
      last: last,
      status: status
    };
  })).sort(((a, b) => (b.perDay || 0) - (a.perDay || 0) || b.n - a.n));
  for (const o of out) tb.append(el("tr", {}, el("td", {
    text: o.name
  }), el("td", {
    class: "r num",
    text: o.n
  }), el("td", {
    class: "r num",
    text: isFinite(o.avgGap) ? fmt(o.avgGap, 1) : "—"
  }), el("td", {
    class: "r num",
    text: fmt(o.avgEur, 2)
  }), el("td", {
    class: "r num",
    text: isFinite(o.perDay) ? fmt(o.perDay, 2) : "—"
  }), el("td", {
    class: "num",
    text: iso(o.last)
  }), el("td", {}, el("span", {
    class: o.status[0],
    text: o.status[1]
  }))));
}

let files = [], readCtl = null;

function allCats() {
  const s = new Set(DEFAULT_CATS);
  rows.forEach((r => r.cat && s.add(r.cat)));
  return [ ...s ].sort();
}

function fillCats() {
  const s = $("#fCat");
  const v = s.value;
  s.textContent = "";
  allCats().forEach((c => s.append(el("option", {
    value: c,
    text: c
  }))));
  s.value = v || "FOOD-SUPERMARKET";
  const dl = $("#respList");
  dl.textContent = "";
  const resp = {};
  rows.slice(-3e3).forEach((r => r.resp && (resp[up(r.resp)] = (resp[up(r.resp)] || 0) + 1)));
  Object.entries(resp).sort(((a, b) => b[1] - a[1])).slice(0, 12).forEach((([k]) => dl.append(el("option", {
    value: k
  }))));
}

function setFiles(list) {
  files = [ ...list ].filter((f => /^image\//.test(f.type)));
  const th = $("#thumbs");
  th.textContent = "";
  files.forEach((f => {
    const u = URL.createObjectURL(f);
    th.append(el("img", {
      src: u,
      alt: f.name
    }));
  }));
  $("#btnRead").hidden = !files.length || !sample;
  $("#readStatus").textContent = files.length ? files.length + " photo" + (files.length > 1 ? "s" : "") + " ready." : "";
}

$("#btnPick").onclick = () => $("#fileIn").click();

$("#fileIn").onchange = e => setFiles(e.target.files);

const drop = $("#drop");

drop.addEventListener("dragover", (e => {
  e.preventDefault();
  drop.classList.add("over");
}));

drop.addEventListener("dragleave", (() => drop.classList.remove("over")));

drop.addEventListener("drop", (e => {
  e.preventDefault();
  drop.classList.remove("over");
  setFiles(e.dataTransfer.files);
}));

$("#btnManual").onclick = () => openReview({
  store: "",
  date: iso(new Date),
  city: "",
  total: "",
  items: [],
  main_category: "FOOD-SUPERMARKET",
  payment: "card"
});

$("#btnStop").onclick = () => readCtl?.abort();

const PROMPT = cats => `These photos show ONE shopping receipt (possibly several pages), most likely from a shop in ${WHO.receiptCountry || "Europe"}. Read it carefully.\nReply with only this JSON object, no other text:\n{"store": "short store name in capitals, as printed on the receipt",\n "city": "city if printed, else empty string",\n "date": "YYYY-MM-DD (receipt date)",\n "currency": "EUR",\n "total": number (the amount actually paid, after discounts and deposit returns),\n "payment": "card" or "cash",\n "main_category": one of ${JSON.stringify(cats)} (supermarket groceries = FOOD-SUPERMARKET; drugstore or household = UTILITIES; pharmacy = MEDICAL),\n "items": [{"name_en": "plain English name, e.g. Whole milk 1L", "name_original": "text as printed", "item_key": "lowercase generic English key without brand or size, e.g. milk, eggs, toilet paper, bananas", "qty": number, "unit": "pcs|kg|g|l|ml|pack", "line_total": number (EUR for this line after any line discount), "type": one of ${JSON.stringify(ITEM_TYPES)}}]}\nRules: include every purchased line; merge a line discount into its item's line_total; a deposit (Pfand) line becomes its own item with item_key "bottle deposit"; numbers use a dot as decimal separator; if something is unreadable, make your best guess and add " (?)" to name_en.`;

$("#btnRead").onclick = async () => {
  if (!sample || !files.length) return;
  readCtl = new AbortController;
  $("#btnRead").disabled = true;
  $("#btnStop").hidden = false;
  $("#readStatus").textContent = "Reading the receipt… this usually takes 20 to 60 seconds.";
  try {
    const data = await sample.json(PROMPT(allCats()), {
      images: files,
      signal: readCtl.signal,
      modelTier: "default"
    });
    if (!data || typeof data !== "object") throw {
      code: "invalid_json"
    };
    $("#readStatus").textContent = "Read. Check the details below.";
    openReview(data);
  } catch (e) {
    const m = {
      cancelled: "Stopped.",
      not_granted: "Reading receipts needs your OK to use Claude. Allow it in the page's Permissions menu.",
      image_rejected: "That photo couldn't be used. Try a clearer JPEG or PNG under 20 MB.",
      invalid_json: "Claude's answer couldn't be read as a receipt. Press Read receipt to try again, or enter it by hand.",
      rate_limited: "Too many requests right now. Wait a minute and try again.",
      refused: "Claude declined to read this image. Enter it by hand.",
      images_unavailable: "This view can't send photos to Claude. Enter the receipt by hand."
    };
    $("#readStatus").textContent = m[e?.code] || "Couldn't read the receipt (" + (e?.code || "error") + "). Try again or enter it by hand.";
  } finally {
    $("#btnRead").disabled = false;
    $("#btnStop").hidden = true;
  }
};

function openReview(d) {
  $("#reviewCard").hidden = false;
  $("#fStore").value = up(d.store);
  $("#fDate").value = d.date || iso(new Date);
  $("#fCity").value = d.city || "";
  $("#fTotal").value = isFinite(num(d.total)) ? num(d.total) : "";
  fillPaySelect($("#fPay"));
  $("#fPay").value = d.payment === "cash" ? "cash" : "card";
  fillCats();
  if (d.main_category && allCats().includes(up(d.main_category))) $("#fCat").value = up(d.main_category);
  const tb = $("#itemTable tbody");
  tb.textContent = "";
  (Array.isArray(d.items) ? d.items : []).forEach(addItemRow);
  updateAed();
  checkDup();
  $("#saveStatus").textContent = "";
  $("#reviewCard").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

let itemSeq = 0;

function addItemRow(it = {}) {
  const i = itemSeq++;
  const tr = el("tr");
  const c = (tag, props) => el("td", {}, el(tag, props));
  const type = el("select", {
    id: "it" + i,
    "aria-label": "Item type"
  });
  ITEM_TYPES.forEach((t => type.append(el("option", {
    value: t,
    text: t
  }))));
  type.value = ITEM_TYPES.includes(it.type) ? it.type : "food";
  tr.append(c("input", {
    type: "text",
    value: it.name_en || "",
    id: "in" + i,
    "aria-label": "Item name",
    "data-f": "name"
  }), c("input", {
    type: "text",
    value: it.name_original || "",
    id: "io" + i,
    "aria-label": "Name on receipt",
    "data-f": "orig"
  }), c("input", {
    type: "number",
    step: "0.001",
    value: isFinite(num(it.qty)) ? num(it.qty) : 1,
    id: "iq" + i,
    "aria-label": "Quantity",
    "data-f": "qty",
    style: "width:70px"
  }), c("input", {
    type: "text",
    value: it.unit || "pcs",
    id: "iu" + i,
    "aria-label": "Unit",
    "data-f": "unit",
    style: "width:64px"
  }), c("input", {
    type: "number",
    step: "0.01",
    value: isFinite(num(it.line_total)) ? num(it.line_total) : "",
    id: "il" + i,
    "aria-label": "Line total EUR",
    "data-f": "eur",
    style: "width:90px"
  }), el("td", {}, type), el("td", {}, el("button", {
    text: "Remove",
    "aria-label": "Remove item",
    onclick: () => {
      tr.remove();
      updateAed();
    }
  })));
  tr.dataset.key = it.item_key || "";
  type.dataset.f = "type";
  tr.addEventListener("input", updateAed);
  $("#itemTable tbody").append(tr);
}

$("#btnAddItem").onclick = () => addItemRow();

function readItems() {
  return [ ...$("#itemTable tbody").rows ].map((tr => {
    const g = f => tr.querySelector(`[data-f="${f}"]`)?.value ?? "";
    const name = g("name").trim();
    return {
      name: name,
      orig: g("orig").trim(),
      qty: num(g("qty")),
      unit: g("unit").trim(),
      eur: num(g("eur")),
      type: g("type"),
      key: (tr.dataset.key || name).toLowerCase().trim()
    };
  })).filter((x => x.name || isFinite(x.eur)));
}

function updateAed() {
  const t = num($("#fTotal").value);
  $("#fAed").value = isFinite(t) ? (Math.round(t * RATE * 100) / 100).toFixed(2) : "";
  const s = readItems().reduce(((a, b) => a + (isFinite(b.eur) ? b.eur : 0)), 0);
  const diff = isFinite(t) ? Math.abs(s - t) : 0;
  $("#itemSum").textContent = `Items add up to € ${fmt(s, 2)}` + (isFinite(t) && diff > .05 ? ` · € ${fmt(diff, 2)} away from the total` : "");
}

[ "#fTotal" ].forEach((s => $(s).addEventListener("input", (() => {
  updateAed();
  checkDup();
}))));

[ "#fStore", "#fDate" ].forEach((s => $(s).addEventListener("input", checkDup)));

function checkDup() {
  const store = up($("#fStore").value), date = $("#fDate").value, t = num($("#fTotal").value);
  const hit = receipts.find((r => up(r.store) === store && iso(r.date) === date && Math.abs(r.eur - t) < .01));
  const p = $("#dupPill");
  p.hidden = !hit;
  if (hit) {
    p.className = "pill warn";
    p.textContent = "Looks like this receipt is already saved (" + hit.id + ")";
  }
}

$("#btnDiscard").onclick = () => {
  $("#reviewCard").hidden = true;
  setFiles([]);
  $("#fileIn").value = "";
};

$("#btnSave").onclick = async () => {
  if (!mcp) {
    $("#saveStatus").textContent = "Google Sheets isn't available in this view.";
    return;
  }
  const store = up($("#fStore").value), dateS = $("#fDate").value, d = parseDate(dateS), eur = num($("#fTotal").value);
  if (!store || !d || !isFinite(eur)) {
    $("#saveStatus").textContent = "Fill in store, date and total first.";
    return;
  }
  const aed = Math.round(eur * RATE * 100) / 100, cat = $("#fCat").value, resp = up($("#fResp").value) || WHO.me, pay = $("#fPay").value;
  const year = d.getFullYear(), mon = MONTHS[d.getMonth()];
  const id = "R-" + dateS.replace(/-/g, "") + "-" + store.replace(/[^A-Z0-9]/g, "").slice(0, 10) + "-" + Math.round(eur * 100);
  const its = readItems();
  const btn = $("#btnSave");
  btn.disabled = true;
  const st = $("#saveStatus");
  const done = [];
  try {
    st.textContent = "Saving to EXPENSES…";
    await mcp.callTool(SERVER, "append_values", {
      spreadsheetId: MASTER,
      range: "EXPENSES!A1",
      values: [ [ aed, store, cat, resp, year, mon, pay === "cash" ? "CASH" : paidOf(pay) ] ]
    });
    done.push("EXPENSES");
    let photo = "";
    if (files.length) {
      st.textContent = "Saving the photo to Drive…";
      try {
        photo = await uploadPhoto(dateS + "_" + store.replace(/[^A-Z0-9]/g, "") + "_" + eur.toFixed(2) + ".jpg");
      } catch (e) {
        photo = "";
      }
    }
    st.textContent = "Saving receipt…";
    await mcp.callTool(SERVER, "append_values", {
      spreadsheetId: ITEMSHEET,
      range: "RECEIPTS!A1",
      values: [ [ id, dateS, store, $("#fCity").value.trim(), eur, aed, cat, resp, "'" + mon + " " + year, pay, files.length ? photo ? "from photo" : "from photo (photo not saved)" : "manual", photo ] ]
    });
    done.push("RECEIPTS");
    if (its.length) {
      st.textContent = "Saving " + its.length + " items…";
      await mcp.callTool(SERVER, "append_values", {
        spreadsheetId: ITEMSHEET,
        range: "ITEMS!A1",
        values: its.map((x => [ id, dateS, store, x.name, x.orig, x.key, isFinite(x.qty) ? x.qty : 1, x.unit, isFinite(x.qty) && x.qty ? Math.round(x.eur / x.qty * 100) / 100 : "", isFinite(x.eur) ? x.eur : "", isFinite(x.eur) ? Math.round(x.eur * RATE * 100) / 100 : "", x.type, "" ]))
      });
      done.push("ITEMS");
    }
    st.textContent = `Saved: ${store} € ${fmt(eur, 2)} = AED ${fmt(aed, 2)} in ${mon} ${year}, with ${its.length} items.`;
    $("#reviewCard").hidden = true;
    setFiles([]);
    $("#fileIn").value = "";
    $("#readStatus").textContent = st.textContent;
    selYear = year;
    selMon = d.getMonth();
    await refresh(true);
  } catch (e) {
    st.textContent = (done.length ? "Saved to " + done.join(", ") + " but then stopped. " : "Nothing was saved. ") + errCopy(e) + (done.length ? " Check the sheet before saving again so it isn't recorded twice." : "");
  } finally {
    btn.disabled = false;
  }
};

async function uploadPhoto(name) {
  const bitmaps = [];
  for (const f of files) bitmaps.push(await createImageBitmap(f, {
    imageOrientation: "from-image"
  }));
  const W = 900;
  const hs = bitmaps.map((b => Math.round(b.height * W / b.width)));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = hs.reduce(((a, b) => a + b), 0);
  const g = c.getContext("2d");
  g.filter = "grayscale(1)";
  let y = 0;
  bitmaps.forEach(((b, i) => {
    g.drawImage(b, 0, y, W, hs[i]);
    y += hs[i];
  }));
  const blob = await new Promise((r => c.toBlob(r, "image/jpeg", .6)));
  const b64 = await new Promise(((res, rej) => {
    const fr = new FileReader;
    fr.onload = () => res(String(fr.result).split(",")[1]);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  }));
  const r = await mcp.callTool("Google Drive", "create_file", {
    title: name,
    base64Content: b64,
    contentMimeType: "image/jpeg",
    parentId: PHOTO_FOLDER,
    disableConversionToGoogleType: true
  });
  const id = r.payload?.id;
  return id ? "https://drive.google.com/file/d/" + id + "/view" : "";
}

let unsub = [];

function setSync(ts) {
  lastSync = ts || Date.now();
  const t = new Date(lastSync);
  $("#syncLabel").textContent = "Synced " + t.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function onErr(e) {
  const deny = [ "needs_reauth", "server_not_connected", "blocked_by_policy", "approval_required", "not_in_manifest", "selection_required" ].includes(e?.code);
  if (deny) {
    rows = [];
    items = [];
    receipts = [];
    receiptsLoaded = itemsLoaded = false;
    renderAll();
  }
  banner("err", errCopy(e), e?.code === "approval_required" ? {
    label: "Allow Google Sheets",
    fn: () => refresh(true)
  } : null);
  $("#syncLabel").textContent = "Not synced";
}

function watch() {
  unsub.forEach((u => u()));
  unsub = [];
  const opt = {
    refetchInterval: 6e4,
    cache: {
      staleTime: 3e4,
      gcTime: 6e5
    }
  };
  unsub.push(mcp.watchTool(SERVER, "get_values", {
    spreadsheetId: MASTER,
    range: "EXPENSES!A2:G"
  }, (ev => {
    if (ev.type === "error") return onErr(ev.error);
    rows = parseExpenses(ev.result.payload?.values);
    banner();
    setSync(ev.result.cache?.storedAt);
    renderAll();
  }), opt));
  unsub.push(mcp.watchTool(SERVER, "get_values", {
    spreadsheetId: MASTER,
    range: "SUMMARY!B3:C40"
  }, (ev => {
    if (ev.type === "error") return;
    income = parseIncome(ev.result.payload?.values);
    renderKpis();
    renderSpend();
  }), opt));
  unsub.push(mcp.watchTool(SERVER, "get_values", {
    spreadsheetId: MASTER,
    range: "DEBTS!A2:G"
  }, (ev => {
    if (ev.type === "error") return;
    debts = parseDebts(ev.result.payload?.values);
    renderDebts();
  }), opt));
  unsub.push(mcp.watchTool(SERVER, "get_values", {
    spreadsheetId: MASTER,
    range: "WAJEBAAT!A3:G40"
  }, (ev => {
    if (ev.type === "error") return;
    waj = parseWaj(ev.result.payload?.values);
    renderKpis();
    renderWaj();
  }), opt));
  unsub.push(mcp.watchTool(SERVER, "get_values", {
    spreadsheetId: ITEMSHEET,
    range: "RECEIPTS!A2:L"
  }, (ev => {
    if (ev.type === "error") return;
    receipts = parseReceipts(ev.result.payload?.values);
    receiptsLoaded = true;
    checkDup();
    try {
      renderFood();
      renderHero();
      renderDaily();
      window.gFoodReady?.();
    } catch {}
  }), opt));
  unsub.push(mcp.watchTool(SERVER, "get_values", {
    spreadsheetId: ITEMSHEET,
    range: "ITEMS!A2:M"
  }, (ev => {
    if (ev.type === "error") return;
    items = parseItems(ev.result.payload?.values);
    itemsLoaded = true;
    renderItems();
    try { window.gFoodReady?.(); } catch {}
  }), opt));
}

const parseItems = values => (values || []).map((v => ({
  rid: v[0],
  cat: String(v[11] || "").trim(),
  date: parseDate(v[1]),
  name: v[3],
  key: v[5],
  eur: num(v[9])
})));

/* RECEIPTS rows: col H = RESPONSIBLE, so family rows stay out of his own food, like in EXPENSES. */
function parseReceipts(values) {
  return (values || []).map((v => ({ id: v[0], date: parseDate(v[1]), store: v[2], eur: num(v[4]), cat: String(v[6] || "").trim(), resp: String(v[7] || "").trim() })));
}
const isOwnFoodReceipt = r => isOwnFood({ cat: r.cat || "", desc: r.store || "", resp: r.resp || "" });

/* Own food money (EUR) between two days, both included ("YYYY-MM-DD"), for the Week in Review. EXPENSES has no day dates, so this reads RECEIPTS
   and takes off the item lines that aren't his food (giving, household, bought for someone who pays back). null until both tabs are in. */
function foodBetween(from, to) {
  if (!receiptsLoaded || !itemsLoaded) return null;
  const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const mine = receipts.filter(r => r.date && key(r.date) >= from && key(r.date) <= to && isFinite(r.eur) && isOwnFoodReceipt(r)), ids = new Set(mine.map(r => r.id));
  const off = items.filter(i => ids.has(i.rid) && /^(giving|household|reimburs)/i.test(i.cat) && isFinite(i.eur)).reduce((s, i) => s + i.eur, 0);
  return Math.max(0, mine.reduce((s, r) => s + r.eur, 0) - off);
}

async function refresh(force) {
  if (!mcp) return;
  $("#syncLabel").textContent = "Syncing…";
  try {
    await mcp.invalidate(SERVER);
  } catch {}
  if (force) {
    try {
      const r = await mcp.callTool(SERVER, "get_values", {
        spreadsheetId: MASTER,
        range: "EXPENSES!A2:G"
      }, {
        cache: {
          staleTime: 3e4,
          gcTime: 6e5,
          refresh: true
        }
      });
      rows = parseExpenses(r.payload?.values);
      /* the website has no cache to clear, so read RECEIPTS again too: Today, This week and the duplicate check use it */
      try { const rr = await mcp.callTool(SERVER, "get_values", { spreadsheetId: ITEMSHEET, range: "RECEIPTS!A2:L" }); receipts = parseReceipts(rr.payload?.values); receiptsLoaded = true; checkDup(); } catch {}
      try { const ri = await mcp.callTool(SERVER, "get_values", { spreadsheetId: ITEMSHEET, range: "ITEMS!A2:M" }); items = parseItems(ri.payload?.values); itemsLoaded = true; renderItems(); } catch {}
      try { window.gFoodReady?.(); } catch {}
      banner();
      setSync();
      renderAll();
    } catch (e) {
      onErr(e);
    }
  }
}

$("#btnRefresh").onclick = () => refresh(true);

const applyTheme = t => {
  document.documentElement.dataset.look = t;
  $("#btnTheme").textContent = t === "dark" ? "☀︎" : "☾";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#ECF1F6" : "#0E131B");
  try {
    localStorage.setItem("theme", t);
  } catch {}
};

try {
  applyTheme(localStorage.getItem("theme") || "dark");
} catch {
  applyTheme("dark");
}

$("#btnTheme").onclick = () => {
  applyTheme(document.documentElement.dataset.look === "dark" ? "light" : "dark");
  renderSpend();
};

$("#btnWajBack").onclick = () => showTab("spend");

/* 👁 blurs money amounts when people are near (25 Dec, his ask). Kept on this phone. A screen, not a lock. */
const applyHush = on => {
  document.body.classList.toggle("hush", on);
  const b = $("#btnHush"); if (!b) return;
  b.setAttribute("aria-pressed", String(on));
  b.title = on ? "Show money amounts" : "Blur money amounts"; b.setAttribute("aria-label", b.title);
};
try { applyHush(localStorage.getItem("hush") === "1"); } catch {}
if ($("#btnHush")) $("#btnHush").onclick = () => {
  const on = !document.body.classList.contains("hush"); applyHush(on);
  try { on ? localStorage.setItem("hush", "1") : localStorage.removeItem("hush"); } catch {}
};

/* A 10 ms buzz on every tap that does something, like Android's own buttons. Phones without it just skip it. */
document.addEventListener("click", e => { if (e.target.closest?.("button:not(:disabled)")) try { navigator.vibrate?.(10); } catch {} }, true);

let rsz;

window.addEventListener("resize", (() => {
  clearTimeout(rsz);
  rsz = setTimeout(renderSpend, 200);
}));

/* ---------- Views (audit 22 Dec; new home 31 Dec): 6 views and one menu, at the bottom on phones, on top on an upright tablet, on the left from 900 px ----------
   Today = the day at a glance and Deen = Namaaz, Hifz, sabaks (only for the owner of the goals sheet), Calendar = day, week and month (same owner only), Money = balances, food, budgets, burn, coming charges
   (other charts behind "More analytics"), Goals = the My day page, Add = Quick add and receipt photos. */
const VIEWS = [ [ "today", "🌄", "Today" ], [ "deen", "🕌", "Deen" ], [ "goals", "🏔️", "Goals" ], [ "money", "💶", "Money" ], [ "calendar", "📅", "Calendar" ], [ "add", "＋", "Add" ] ];
function layoutTag() {
  const tag = (sel, v) => document.querySelectorAll(sel).forEach((e => { e.dataset.v = v; }));
  tag(".vlegend", "money");
  tag("#bals, #dstrip, #hh, #cdown, #plan, #kpis, nav.tabs, section[data-panel=spend], section[data-panel=entries], section[data-panel=items], section[data-panel=waj]", "money");
  document.querySelectorAll("main > .minbar").forEach((b => { b.dataset.v = b.dataset.for === "quick" ? "money add" : "money"; }));
  tag("#quick", "money add");
  tag("section[data-panel=add]", "add");
  tag("#gTopGrid", "today money");
  tag("#gTopGrid > .gleft", "money");
  tag("#gNow", "today");
  tag("section[data-panel=myday]", "goals");
  /* Money keeps three cards open: Left this month, Budgets, Coming 30 days (burn rate sits above). The rest wait behind a toggle. */
  const sp = document.querySelector("section[data-panel=spend]");
  if (sp && !sp.dataset.split) {
    sp.dataset.split = "1";
    [ ...sp.children ].forEach((c => { if (!(c.matches(".minbar[data-for=hero]") || c.id === "hero" || c.querySelector?.("#budgets, #due") || c.id === "dueCard")) c.classList.add("xtra"); }));
    const more = el("button", { class: "moreA", text: "More analytics ›" });
    more.onclick = () => { const on = !document.body.dataset.more; if (on) document.body.dataset.more = "1"; else delete document.body.dataset.more; more.textContent = on ? "Fewer charts ‹" : "More analytics ›"; if (on) try { renderSpend(); } catch {} };
    sp.append(more);
  }
  [ "#cdown", "#plan", "#kpis", "main > .minbar[data-for=plan]", "main > .minbar[data-for=kpis]" ].forEach((q => document.querySelector(q)?.classList.add("xtra")));
}
let enterT;
/* The new screen's cards rise once. The class goes away again, so a redraw after a tick never replays it. */
function enterView() {
  const b = document.body; clearTimeout(enterT);
  b.classList.remove("enter"); void b.offsetWidth; b.classList.add("enter");
  enterT = setTimeout(() => b.classList.remove("enter"), 460);
}
function showView(v) {
  if (!VIEWS.some((x => x[0] === v))) v = "money";
  if ((v === "today" || v === "deen" || v === "goals" || v === "calendar") && !document.body.dataset.goals) v = "money";
  layoutTag();
  if (document.body.dataset.view !== v) enterView();
  document.body.dataset.view = v;
  document.querySelectorAll(".dock button").forEach((b => b.setAttribute("aria-current", b.dataset.go === v ? "page" : "false")));
  if (v === "money") { const t = document.querySelector("nav.tabs button[aria-selected=true]")?.dataset.tab; if (!t || t === "add" || t === "myday") showTab("spend"); }
  if (v === "add") document.querySelectorAll("section[data-panel=add]").forEach((p => { p.hidden = false; }));
  if (v === "goals") document.querySelectorAll("section[data-panel=myday]").forEach((p => { p.hidden = false; }));
  try { localStorage.setItem("view", v); } catch {}
  if (v === "calendar" && typeof calOpen === "function") calOpen();
  window.scrollTo({ top: 0 });
}
function layoutDock() {
  if (document.querySelector(".dock")) return;
  const css = document.createElement("style");
  css.textContent = VIEWS.map((([v]) => `body[data-view="${v}"] main [data-v]:not([data-v~="${v}"])`)).join(",") + `{display:none!important}
body[data-view] #tab-myday,body[data-view] #tab-add,body[data-view] #btnMyDay{display:none}
body[data-view]:not([data-view="money"]) header.top label[for=selMonth],body[data-view]:not([data-view="money"]) #selMonth,body[data-view]:not([data-view="money"]) #selYear{display:none}
body:not([data-goals]) .dock [data-go=today],body:not([data-goals]) .dock [data-go=deen],body:not([data-goals]) .dock [data-go=calendar],body:not([data-goals]) .dock [data-go=goals]{display:none}
body:not([data-more]) main .xtra{display:none!important}
body[data-view="today"] .gtopgrid{grid-template-columns:minmax(0,1fr)}
.moreA{display:block;margin:14px auto 4px;border-radius:999px;padding:10px 18px;font-weight:700}
.dock{display:flex;gap:6px;margin:12px 0 0;position:sticky;top:64px;z-index:4;padding:6px;border-radius:22px;background:var(--bar-glass);-webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);border:1px solid var(--glass-line);box-shadow:var(--glass-shadow)}
.dock button{position:relative;flex:1;min-width:0;border:1px solid transparent;border-radius:16px;padding:7px 1px;background:transparent;color:var(--muted);font-weight:700;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;min-height:48px}
.dock button b{font-size:20px;line-height:1;filter:saturate(.55);opacity:.85}
.dock button[aria-current=page]{background:var(--accent-soft);border-color:var(--accent-line);color:var(--ink)}
.dock button[aria-current=page] b{filter:none;opacity:1}
.dock [data-go=add]{flex:0 0 46px;align-self:center;min-height:46px;justify-content:center;background:var(--accent);color:var(--accent-ink)}.dock [data-go=add] b{font-size:22px;filter:none;opacity:1}.dock [data-go=add] span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.dock [data-go=add][aria-current=page]{background:var(--accent);border-color:var(--ink);color:var(--accent-ink)}
@media (min-width:900px){.wrap{max-width:1300px}main.wrap{padding-left:calc(max(16px,env(safe-area-inset-left,0px)) + 108px)}
 .dock{position:fixed;top:calc(82px + env(safe-area-inset-top,0px));left:calc(max(0px,(100vw - 1300px)/2) + max(16px,env(safe-area-inset-left,0px)));width:92px;margin:0;flex-direction:column;max-height:calc(100vh - 98px);overflow:auto}
 .dock button{flex:none;width:100%;min-height:66px;justify-content:center;font-size:13px}.dock button b{font-size:22px}.dock [data-go=add]{flex:none;min-height:54px}}
@media (max-width:760px){.dock{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));top:auto;margin:0}
 body[data-view] main{padding-bottom:96px}
 .qrow #qIn{flex:1 1 100%;min-width:0}}`;
  document.head.append(css);
  const dock = el("nav", { class: "dock", "aria-label": "Views" });
  VIEWS.forEach((([v, ic, name]) => { const b = el("button", { "data-go": v, "aria-current": "false" }, el("b", { text: ic }), el("span", { text: name })); b.onclick = () => { window.viewPicked = true; showView(v); }; dock.append(b); }));
  const main = document.querySelector("main.wrap");
  if (main) main.prepend(dock); else document.body.append(dock);
  let v = ""; try { v = localStorage.getItem("view") || ""; } catch {}
  showView(v || "money");
}
window.showView = showView; window.layoutDock = layoutDock;

