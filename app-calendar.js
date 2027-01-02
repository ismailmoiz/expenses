/* Calendar: Day, Week and Month in one place, for looking ahead (Today stays the main screen).
   It only brings together what already exists:
   - to-dos and Hifz from the owner's private goals sheet (GOALS, app-goals.js)
   - fasting days and Mumineen times (FASTS / mumDay in APP_CONFIG; never estimated)
   - bill dates (DUE in APP_CONFIG)
   - Hijri dates and the main Miqaats, worked out on the device (calMisri below), so they need no internet or Google Calendar
   - Google Calendar, VIEW ONLY, from the calendars listed in CALENDARS in APP_CONFIG:
     [{ id: "primary", kind: "gcal" }, { id: "...", kind: "deen" }]. Without that row, only the main calendar is read.
   Nothing personal is in this file. It mounts with the goals page, so only the owner sees it. */
const CAL = { view: "day", day: gToday(), cache: new Map(), state: "", err: "", loading: 0 };
try { const v = localStorage.getItem("cal.view"); if (/^(day|week|month)$/.test(v)) CAL.view = v; } catch {}
const CAL_KINDS = { todo: ["var(--good)", "To-do"], hifz: ["var(--teal)", "Hifz"], deen: ["var(--sand)", "Miqaat"], bill: ["var(--bad)", "Bill"], gcal: ["var(--muted)", "Google"] };
const CAL_ICON = { todo: "✅", hifz: "📖", deen: "🕌", bill: "💳", gcal: "📌" };
const CAL_BILL_DAYS = 92; /* bills are shown at most three months ahead; later amounts are not known */
const CAL_FRESH = 10 * 60000;

(function calCss() {
  const s = document.createElement("style");
  s.textContent = `
/* Same glass and tokens as the rest (index.html). Entries are quiet tinted rows; the thin left edge carries the type. */
.cal{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;max-width:640px;margin:14px auto 0}
.cal>*{min-width:0}
.cal .cseg,.cal .csky,.cal .ctl,.cal .cwd,.cal .ccard{background:var(--glass);-webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);border:1px solid var(--glass-line);box-shadow:var(--glass-shadow);border-radius:22px}
.cal .ch{display:flex;justify-content:space-between;align-items:center;gap:8px}
.cal .ch h2{font:800 25px/1.1 var(--f-display);letter-spacing:-.4px}
.cal .ch small{display:block;color:var(--muted);font-size:14px;margin-top:3px}
.cal .cn{display:flex;gap:6px;flex:none}
.cal .cn button{min-width:44px;height:44px;border-radius:14px;font-weight:700;background:var(--row)}
.cal .cseg{display:flex;gap:4px;padding:4px;border-radius:18px}
.cal .cseg button{flex:1;border:1px solid transparent;background:none;border-radius:14px;min-height:44px;font-weight:700;color:var(--muted)}
.cal .cseg button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent-line);color:var(--ink)}
.cal .csky{padding:13px 16px;display:flex;justify-content:space-between;align-items:center}
.cal .csky b{display:block;font:800 22px/1.15 var(--f-display)}.cal .csky small{font-size:13px;color:var(--muted)}.cal .csky>span{filter:saturate(.45);opacity:.85}
.cal .clab{font-size:12px;letter-spacing:.04em;font-weight:600;color:var(--muted)}
.cal .clist{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
.cal .cev{position:relative;border:1px solid var(--line);border-radius:14px;color:var(--ink);background:var(--tint);font:600 14.5px/1.25 var(--f-body);padding:9px 11px 9px 16px;display:flex;gap:9px;align-items:center;text-align:left;min-width:0;width:100%}
.cal>.clist>.cev,.cal .cmo .cc:not(.fast){background:var(--row)}
.cal .cev::before{content:"";position:absolute;left:6px;top:8px;bottom:8px;width:3px;border-radius:3px;background:var(--k)}
.cal .cev>span:first-child:not(.cbx){filter:saturate(.7)}
.cal .cev .cx{min-width:0;overflow-wrap:anywhere}
.cal .cev small{margin-left:auto;font-weight:500;font-size:12.5px;white-space:nowrap;color:var(--muted)}
.cal button.cev{min-height:46px}.cal button.cev:active{transform:scale(.98)}
.cal .cev .cbx{flex:none;width:20px;height:20px;border-radius:7px;border:2px solid var(--k);display:grid;place-items:center;font-size:13px;font-weight:800;color:var(--accent-ink)}
.cal .cev.done .cbx{background:var(--k)}.cal .cev.done .cx{text-decoration:line-through;color:var(--muted)}
.cal .cnone{color:var(--muted);font-size:14px;padding:8px 2px}
.cal .ctl{position:relative;overflow:hidden}
.cal .ctl .chr{position:absolute;left:0;right:0;border-top:1px solid var(--line);font-size:12px;color:var(--muted);padding:1px 0 0 10px}
.cal .ctl .cfast{position:absolute;left:58px;width:5px;border-radius:9px;background:linear-gradient(var(--teal),var(--good),var(--sand));opacity:.55}
.cal .ctl .cnow{position:absolute;left:50px;right:0;border-top:2px solid var(--accent)}
.cal .ctl .cev{position:absolute;width:auto;align-items:flex-start;padding:7px 9px 7px 15px;overflow:hidden;background:linear-gradient(var(--tint2),var(--tint2)),var(--glass-solid)}
.cal .ctl .cev.slim .cx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cal .cwd{display:grid;grid-template-columns:62px minmax(0,1fr);gap:9px;padding:7px}
.cal .cdt{border:1px solid transparent;border-radius:16px;padding:6px 0;text-align:center;display:grid;align-content:center;min-height:66px;background:var(--tint);color:var(--ink)}
.cal .cdt b{font:800 25px/1 var(--f-display)}.cal .cdt span{font-size:12px;font-weight:700}.cal .cdt small{font-size:11px;color:var(--muted)}
.cal .cwd.now .cdt{background:var(--accent-soft);border-color:var(--accent-line)}
.cal .cwd .clist{align-content:center}
.cal .cmo{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.cal .cmo .cw{text-align:center;font-size:12px;font-weight:700;color:var(--muted)}
.cal .cc{border:1px solid transparent;border-radius:13px;height:66px;padding:5px;display:flex;flex-direction:column;justify-content:space-between;text-align:start;color:var(--ink);background:var(--tint);min-width:0}
.cal .cc.fast{background:color-mix(in srgb,var(--teal) 15%,transparent)}
.cal .cc .ct{display:flex;justify-content:space-between;align-items:baseline}.cal .cc b{font-size:16px}.cal .cc small{font-size:10.5px;color:var(--muted)}
.cal .cc.now b{background:var(--accent);color:var(--accent-ink);border-radius:7px;padding:0 3px;margin-left:-3px}
.cal .cc[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.cal .cc .cms{display:flex;gap:3px;min-height:5px}.cal .cc .cms i{flex:1;min-width:0;max-width:16px;height:5px;border-radius:3px;background:var(--k)}
.cal .ckey{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;font-weight:600;color:var(--muted)}.cal .ckey span{display:inline-flex;gap:6px;align-items:center}.cal .ckey i{width:12px;height:5px;border-radius:3px;background:var(--k)}
.cal .ccard{padding:14px;display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
.cal .ccard h2{font:800 18px/1.2 var(--f-display)}.cal .ccard p{margin:0;font-size:13.5px;color:var(--muted);overflow-wrap:anywhere}
.cal .ccon{border:0;border-radius:14px;min-height:46px;font-weight:700;background:var(--accent);color:var(--accent-ink)}
.cal .ccard a{color:var(--accent);font-weight:700}
`;
  document.head.append(s);
})();

/* ---------- Google Calendar (view only) ---------- */
const calSources = () => typeof CALENDARS !== "undefined" && Array.isArray(CALENDARS) && CALENDARS.length ? CALENDARS : [{ id: "primary", kind: "gcal" }];
const calSite = () => !!window.LEDGER_SITE;
const calConnected = () => !calSite() || !!window.ledgerCalendar?.on();
/* The Miqaats calendar has an entry for every single day ("13 Rajab-al-Asab 1448 H"). Those are the date, not an event. */
const CAL_HIJRI = /^(\d{1,2})\s+(\D+?)\s+(1[45]\d\d)\s*H\.?$/;
const calRangeKey = d => gIso(new Date(d.getFullYear(), d.getMonth(), 1)).slice(0, 7);

function calParse(events, kind) {
  const out = [];
  for (const e of events || []) {
    if (!e || e.status === "cancelled") continue;
    const title = String(e.summary || "(no title)").trim();
    if (e.start?.date) {
      const from = new Date(e.start.date + "T00:00"), to = new Date((e.end?.date || e.start.date) + "T00:00"), h = kind === "deen" && title.match(CAL_HIJRI);
      /* Google's end date is the day after the last day; some feeds repeat the start day. */
      const days = Math.max(1, Math.min(60, Math.round((to - from) / 864e5)));
      for (let k = 0; k < days; k++) out.push({ day: gIso(gDayAdd(from, k)), kind, title, hijri: !!h });
    } else if (e.start?.dateTime) {
      const s = new Date(e.start.dateTime), t = new Date(e.end?.dateTime || s);
      if (isNaN(s)) continue;
      /* An event that runs past midnight is shown on each day it touches. */
      const d0 = new Date(s); d0.setHours(0, 0, 0, 0);
      for (let d = d0, k = 0; k < 60 && (k === 0 || d < t); d = gDayAdd(d, 1), k++) {
        const next = gDayAdd(d, 1);
        out.push({ day: gIso(d), kind, title, from: s > d ? s : d, to: t < next ? t : next });
      }
    }
  }
  return out;
}
async function calFetch(src, a, b) {
  const all = []; let pageToken;
  for (let n = 0; n < 8; n++) {
    const args = { calendarId: src.id, startTime: gIso(a) + "T00:00:00", endTime: gIso(b) + "T00:00:00", pageSize: 250, orderBy: "startTime", ...(pageToken ? { pageToken } : {}) };
    const r = await mcp.callTool("Google Calendar", "list_events", args);
    const p = r?.payload || {};
    all.push(...(p.events || []));
    if (!(pageToken = p.nextPageToken)) break;
  }
  return calParse(all, src.kind === "deen" ? "deen" : "gcal");
}
/* Reads the whole month around a day (six weeks), keeps it for ten minutes, and never blocks the rest of the page. */
async function calLoad(d, force) {
  if (typeof mcp === "undefined" || !mcp || !calConnected()) return;
  const key = calRangeKey(d), had = CAL.cache.get(key);
  if (had && (had.busy || (!force && Date.now() - had.at < CAL_FRESH))) return;
  const first = new Date(d.getFullYear(), d.getMonth(), 1), a = gDayAdd(first, -7), b = gDayAdd(first, 39);
  const slot = { at: Date.now(), busy: true, items: had?.items || [] };
  CAL.cache.set(key, slot); CAL.loading++; calRender();
  const res = await Promise.allSettled(calSources().map(s => calFetch(s, a, b)));
  CAL.loading--; slot.busy = false;
  const ok = res.filter(r => r.status === "fulfilled"), bad = res.filter(r => r.status === "rejected");
  if (ok.length) slot.items = ok.flatMap(r => r.value);
  CAL.err = bad.length ? String(bad[0].reason?.message || bad[0].reason?.code || "unknown error") : "";
  CAL.partial = !!(ok.length && bad.length);
  if (bad.length) slot.at = Date.now() - CAL_FRESH + 60000; /* try again after a minute, when he next looks */
  calRender();
  if (GOALS.started && typeof gRenderNow === "function") gRenderNow(); /* Today's calendar line */
}
const calGoogle = iso => { const c = CAL.cache.get(iso.slice(0, 7)); if (c) return c.items.filter(x => x.day === iso);
  for (const v of CAL.cache.values()) { const hit = v.items.filter(x => x.day === iso); if (hit.length) return hit; } return []; };

/* ---------- Misri Hijri dates, offline ---------- */
/* Date conversion and Miqaats adapted from mumineen_calendar_js (the code behind mumineencalendar.com),
   https://github.com/mygulamali/mumineen_calendar_js, The MIT License (MIT), Copyright (c) 2014 - 2019 Murtaza Gulamali.
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software to deal in it without restriction,
   provided this notice is kept. The software is provided "as is", without warranty of any kind.
   Dates only: prayer times are never worked out here, they come from the owner's timetable (gTimes). */
const CAL_MONTHS = ["Moharram", "Safar", "Rabi I", "Rabi II", "Jumada I", "Jumada II", "Rajab", "Shabaan", "Ramadaan", "Shawwal", "Zilqadah", "Zilhaj"];
const CAL_MONTH_END = [30, 59, 89, 118, 148, 177, 207, 236, 266, 295, 325]; /* days in the year up to the end of each month */
const CAL_YEAR_END = [354, 708, 1063, 1417, 1771, 2126, 2480, 2834, 3189, 3543, 3898, 4252, 4606, 4961, 5315, 5669, 6024, 6378, 6732, 7087, 7441, 7796, 8150, 8504, 8859, 9213, 9567, 9922, 10276, 10631]; /* the same for the 30-year cycle */
function calMisri(d) {
  /* Local noon, so midnight or a clock change can never move the Hijri day. */
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
  let y = t.getFullYear(), m = t.getMonth() + 1;
  if (m < 3) { y--; m += 12; }
  const a = Math.floor(y / 100), jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + t.getDate() + t.getHours() / 24 + 2 - a + Math.floor(a / 4) - 1524.5;
  let left = Math.floor(jd - 1948083.5);
  const cycle = Math.floor(left / 10631); left -= cycle * 10631;
  const i = CAL_YEAR_END.findIndex(n => left <= n); if (i > 0) left -= CAL_YEAR_END[i - 1];
  let k = CAL_MONTH_END.findIndex(n => left <= n); if (k < 0) k = 11;
  return { year: cycle * 30 + i, month: k, day: k ? left - CAL_MONTH_END[k - 1] : left };
}
/* Main Miqaats, one line per Hijri month: "day title". "~" = that day's evening (the night before the next Hijri day). */
const CAL_MIQAATS = [
  "1 Hijri New Year|7 Urus Syedna Ismail Badruddin (AQ)|10 Yawme Ashura|10 Shahadat Imam Hussain (SA)|10 Urus Syedna Zoeb Bin Musa (AQ)|11 ~Suyum Imam Hussain (SA)|16 Urus Syedna Hatim bin Syedna Ibrahim (AQ)|17 Shahadat Imam Ali Zainulabedin (SA)|17 Urus Syedna Ibrahim Vajihuddin (AQ)",
  "1 Urus Syedna Ali Bin Syedna Hussain (AQ)|3 Urus Syedna Ali Shamsuddin Bin Syedna Abdullah (AQ)|4 Urus Syedna Abdul Tayyib Zakiyuddin (AQ)|8 Urus Syedna Khattab Bin Hasan Hamdani (AQ)|12 Urus Syedna Ahmed Hamiduddin Kirmani (RA)|20 Chelum Imam Hussain (SA)|22 Urus Syedna Hussain bin Syedna Ali (AQ)|27 Urus Syedna Mohammed Izziuddin (AQ)|28 Shahadat Imam Hassan (SA)",
  "2 Urus Syedna Abdul Tayyib Zakiyuddin bin Syedna Dawood bin Qutbub Shah (AQ)|10 Urus Syedna Abdullah Badruddin (AQ)|12 Eid Milad un-Nabi (SA)|12 Ayyam al-Ta'abudaat|16 Urus Syedna Mohammed Burhanuddin (AQ)|22 Urus Syedna Ali bin Hanzala (AQ)|25 Urus Syedna Ali Shamsuddin bin Mawlai Hasan (AQ)",
  "4 Milad Imam uz-Zaman (SA)|16 Urus Syedna Jalal Shamsuddin (AQ) bin Hasan|20 Milad Dai al-Muqaddas, Syedna Mohammed Burhanuddin (AQ)|20 Ayyam al-Ta'abudaat|22 Urus Syedna Musa Kalimuddin (AQ)|27 Urus Syedna Dawood Burhanuddin bin Ajab Shah (AQ)",
  "10 Shahadat Maulatena Fatema tuz Zahra (SA)",
  "15 Urus Syedna Dawood Burhanuddin (AQ) bin Qutub Shah|18 Urus Syedna Yusuf Najmuddin (AQ)|23 Urus Syedna Ismail Badruddin (AQ) bin Mawlai Raj|27 Urus Syedna Qutub Khan Qutbuddin Shahid (AQ)|27 Urus Syedna Lamak bin Malik (RA)|28 Urus Syedna Ahmed bin Mubarak (AQ)|28 Urus Syedna Yahya bin Syedna Lamak (AQ)|29 Urus Syedna Mohammed Badruddin (AQ)|29 ~Rajab al-Asab Pehli raat|29 Urus Syedna Qadi Numan bin Mohammed (AQ)",
  "1 Rajab al-Asab Pehli taarik|4 Urus Syedna Noor Mohammed Nooruddin (AQ)|7 Urus Syedna Shaikh Adam Safiyuddin (AQ)|13 Milad Amir ul-Mumineen (SA)|13 Ayyam ul-Beez|14 Ayyam ul-Beez|14 Urus Syedna Abdul Mutalib Najmuddin (AQ)|15 Ayyam ul-Beez|15 Salaat uz-Zawaal|17 Ayyam al-Barakaat ul-Khuldiyah|18 Urus Syedna Ali Shamsuddin (AQ)|18 Ayyam al-Barakaat ul-Khuldiyah|19 Urus Syedna Taher Saifuddin (AQ)|19 Ayyam al-Barakaat ul-Khuldiyah|26 ~Shab-e-Meraaj|26 Urus Syedna Abdulqadir Najmuddin (AQ)|27 Yawm-al-Maba'th",
  "1 Urus Syedna Hebatullah Muayyadfiddin (AQ)|14 ~Shab-e-Baraat|15 Urus Syedna Hasan Badruddin (AQ)|16 Urus Syedna Ibrahim bin Husain (AQ)|22 Urus Moulatena Hurratul Maleka (RA)|29 ~Ramadaan al-Moazzan Pehli raat|29 Urus Syedna Ali bin Mawla Mohammed al-Walid (AQ)",
  "9 Urus Syedna Abdullah Fakhruddin (AQ)|16 ~Lailat al-Fahdil|18 ~Lailat al-Fahdil|19 Shahadat Amir ul-Mumineen (SA)|19 Urus Syedna Mohammed Ezzuddin (AQ)|20 ~Lailat al-Fahdil|21 Wafaat Amir ul-Mumineen (SA)|22 ~Lailat al-Qadr|23 Milad Dai az-Zamaan, Syedna Mufaddal Saifuddin (TUS)|29 ~Lailat al-Thala'theen|30 ~Lailat ul-Eid-ul-Fitr",
  "1 Yawm al-Eid-ul-Fitr|5 Urus Syedi Abdul Qadir Hakimuddin (AQ)|6 Urus Syedna Hasan Badruddin (AQ)|7 Urus Syedna Mohammed bin Taher (AQ)|8 Urus Syedna Abbas bin Syedna Mohammed (AQ)|9 Urus Syedna Qasim Khan Zainuddin (AQ)|10 Urus Syedna Ibrahim bin Syedna Husain (AQ)|10 Urus Syedna Husain Husamuddin (AQ)|27 Urus Syedi Abdul Qadir Hakimuddin (AQ)",
  "9 Urus Syedna Fir Khan Shujahuddin (AQ)|11 Urus Syedna Ali bin Mohammed Sulayhi (RA)|12 Urus Syedna Abdul Tayyib Zakiyuddin (AQ)|12 Urus Syedna Abdeali Saifuddin (AQ)|13 Urus Syedna Ali bin Syedna Husain (AQ)|15 Urus Syedna Tayyib Zainuddin (AQ)|19 Urus Syedna Idris Imaduddin (AQ)|21 Urus Syedna Ali Shamsuddin (AQ)|25 Urus Syedna Ali Shamsuddin bin Syedna Hatim (AQ)|27 Zikra Milad",
  "1 Urus Syedna Mohammed bin Syedna Hatim (AQ)|9 Yawm ul-Arafa|9 ~Lailat al-Eid-al-Adha|10 Yawm al-Eid-al-Adha|11 Takbira|12 Takbira|13 Takbira|16 Urus Syedna Yusuf Najmuddin bin Sulaiman (AQ)|18 Yawm al-Eid-e-Gadhir-e-Khum|27 Urus Syedna Abdul Husain Husamuddin (AQ)|27 Urus Syedna Mohammed Burhanuddin (AQ)"
].map(line => line.split("|").map(x => { const [, day, eve, title] = x.match(/^(\d+) (~?)(.*)$/); return { day: +day, eve: !!eve, title }; }));
const calMiqaats = d => { const h = calMisri(d); return CAL_MIQAATS[h.month].filter(x => x.day === h.day)
  .map(x => ({ kind: "deen", icon: x.eve ? "🌙" : /^Urus/.test(x.title) ? "🕯️" : "🕌", title: x.title, side: x.eve ? "evening" : "" })); };

/* ---------- one day, everything on it ---------- */
function calBills(d) {
  if (typeof DUE === "undefined") return [];
  const t0 = gToday(), ahead = Math.round((d - t0) / 864e5), mk = d.getFullYear() * 12 + d.getMonth();
  if (ahead < 0 || ahead > CAL_BILL_DAYS) return [];
  return DUE.filter(x => {
    if (x.every28) { const n = Math.round((d - x.every28) / 864e5); return n >= 0 && n % 28 === 0 && !(x.until && d > x.until); }
    return x.day === d.getDate() && !(x.skip || []).includes(mk) && !(x.done || []).includes(mk) && !(x.only !== undefined && x.only !== mk) && !(x.from !== undefined && mk < x.from);
  }).map(x => ({ kind: "bill", icon: x.amt < 0 ? "💰" : "💳", title: (x.sure ? "" : "≈ ") + x.name.split(/ [·(]|: /)[0], side: (x.amt < 0 ? "+" : "") + (x.cur === "EUR" ? "€" : "AED ") + Math.abs(x.amt).toLocaleString("en-US", { maximumFractionDigits: 2 }) }));
}
function calItems(d) {
  const iso = gIso(d), today = gIso(gToday()), any = [], timed = [];
  const g = calGoogle(iso);
  g.filter(x => !x.hijri).forEach(x => (x.from ? timed : any).push({ kind: x.kind, icon: x.kind === "deen" ? (/^Urs/i.test(x.title) ? "🕯️" : "🕌") : "📌", title: x.title, from: x.from, to: x.to }));
  /* The Miqaats calendar has an entry for every day, so a day without one means it isn't loaded or connected: then the built-in list shows. */
  if (!g.some(x => x.kind === "deen")) any.push(...calMiqaats(d));
  GOALS.todo.filter(t => t.day === iso || (iso === today && !t.done && (!t.day || t.day < today))).sort((a, b) => a.done - b.done)
    .forEach(t => any.push({ kind: "todo", todo: t, done: t.done, title: t.task + (t.day && t.day < iso ? " · from " + t.day.slice(8) + "/" + t.day.slice(5, 7) : "") }));
  const next = GOALS.hifz.find(x => !x.done);
  if (iso === today && next) any.push({ kind: "hifz", icon: "📖", title: "Hifz: half a page · Surah " + next.name });
  GOALS.hifz.filter(x => x.done && x.on === iso).forEach(x => any.push({ kind: "hifz", icon: "📖", title: "Memorised Surah " + x.name + (x.part ? " (" + x.part + ")" : "") }));
  [...new Set(GOALS.hifz.filter(x => x.due === iso).map(x => x.juz))].forEach(j => any.push({ kind: "hifz", icon: "🏁", title: "Hifz: Juz " + j + " aim" }));
  any.push(...calBills(d));
  const order = ["deen", "gcal", "todo", "hifz", "bill"];
  any.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  timed.sort((a, b) => a.from - b.from);
  return { any, timed, all: [...any.filter(x => x.kind === "deen"), ...timed, ...any.filter(x => x.kind !== "deen")] };
}
const calHijri = d => { const h = calMisri(d); return h.day + " " + CAL_MONTHS[h.month]; };

/* ---------- drawing ---------- */
function calEv(x, side) {
  const right = side ?? x.side ?? (x.from ? gHM(x.from) : "");
  const kids = [x.todo ? gh("span", { class: "cbx", text: x.done ? "✓" : "" }) : gh("span", { text: x.icon || CAL_ICON[x.kind] }), gh("span", { class: "cx" + (typeof wrCls === "function" && wrCls(x.title) ? " money" : ""), text: x.title }), right ? gh("small", { class: x.kind === "bill" ? "money" : null, text: right }) : null];
  const style = "--k:" + CAL_KINDS[x.kind][0];
  if (x.todo) return gh("button", { class: "cev" + (x.done ? " done" : ""), style, "aria-pressed": x.done ? "true" : "false", "aria-label": (x.done ? "Done: " : "To do: ") + x.title, onclick: () => gTodoTick(x.todo) }, ...kids);
  return gh("div", { class: "cev", style }, ...kids);
}
const calKey = () => gh("div", { class: "ckey" }, ...Object.values(CAL_KINDS).map(([c, n]) => gh("span", {}, gh("i", { style: "--k:" + c }), n)));
const calMonday = d => gDayAdd(d, -((d.getDay() + 6) % 7));
const calFmt = (d, o) => d.toLocaleDateString("en-GB", o);
function calGo(day, view) {
  CAL.day = day;
  if (view) { CAL.view = view; try { localStorage.setItem("cal.view", view); } catch {} }
  calRender(); calLoad(day);
}
function calStep(n) {
  const d = CAL.day;
  if (CAL.view === "month") { const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); calGo(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))); }
  else calGo(gDayAdd(d, CAL.view === "week" ? 7 * n : n));
}
function calHead() {
  const d = CAL.day; let t, sub;
  if (CAL.view === "day") { t = calFmt(d, { weekday: "short", day: "numeric", month: "short" }); const h = calHijri(d); sub = [h, gFastToday(d) ? "fasting day" : ""].filter(Boolean).join(" · "); }
  else if (CAL.view === "week") { const a = calMonday(d), b = gDayAdd(a, 6), o = { day: "numeric", month: "short" }; t = (a.getMonth() === b.getMonth() ? a.getDate() : calFmt(a, o)) + " – " + calFmt(b, o); sub = [...new Set([calHijri(a), calHijri(b)].filter(Boolean).map(x => x.replace(/^\d+ /, "")))].join(" to "); }
  else { t = calFmt(d, { month: "long", year: "numeric" }); const n = new Date(d.getFullYear(), d.getMonth() + 1, 0); sub = [...new Set([calHijri(new Date(d.getFullYear(), d.getMonth(), 1)), calHijri(n)].filter(Boolean).map(x => x.replace(/^\d+ /, "")))].join(" to "); }
  return gh("div", { class: "ch" }, gh("div", {}, gh("h2", { text: t }), gh("small", { text: sub || "\u00a0" })),
    gh("div", { class: "cn" }, gh("button", { text: "‹", "aria-label": "Back one " + CAL.view, onclick: () => calStep(-1) }), gh("button", { text: "Today", onclick: () => calGo(gToday()) }), gh("button", { text: "›", "aria-label": "Forward one " + CAL.view, onclick: () => calStep(1) })));
}
function calTimeline(d, timed) {
  const H = 30, MIN = 34, tt = gTimes(d), fast = gFastToday(d), hr = x => (x - d) / 36e5;
  const ev = timed.map(x => ({ x, a: hr(x.from), b: Math.max(hr(x.to), hr(x.from)) }));
  if (tt) ev.push({ x: { kind: "deen", icon: "🌇", title: fast ? "Maghrib · fast opens" : "Maghrib", from: tt.maghrib }, a: hr(tt.maghrib), b: hr(tt.maghrib) });
  if (!ev.length) return null;
  const h0 = Math.max(0, Math.floor(Math.min(7, ...ev.map(e => e.a)))), h1 = Math.min(24, Math.ceil(Math.max(20, ...ev.map(e => Math.max(e.b, e.a + MIN / H))))), y = h => (h - h0) * H + 8;
  const box = gh("div", { class: "ctl", style: "height:" + (y(h1) + 24) + "px" });
  for (let h = h0 + (h0 % 2); h <= h1; h += 2) box.append(gh("div", { class: "chr", style: "top:" + y(h) + "px", text: String(h).padStart(2, "0") + ":00" }));
  if (tt && fast) box.append(gh("div", { class: "cfast", style: "top:" + y(hr(tt.sehri)) + "px;height:" + (hr(tt.maghrib) - hr(tt.sehri)) * H + "px" }));
  if (gIso(d) === gIso(gToday())) { const n = hr(new Date()); if (n >= h0 && n <= h1) box.append(gh("div", { class: "cnow", style: "top:" + y(n) + "px" })); }
  /* Events that overlap on screen share the width, side by side. */
  ev.sort((a, b) => a.a - b.a).forEach(e => { e.e = Math.max(e.b, e.a + MIN / H); });
  let group = [], end = -1;
  const place = () => { const cols = []; group.forEach(e => { let c = cols.findIndex(t => t <= e.a); if (c < 0) c = cols.length; cols[c] = e.e; e.c = c; });
    group.forEach(e => { const n = cols.length, el = calEv(e.x, n > 1 ? "" : e.b > e.a ? gHM(e.x.from) + "–" + gHM(e.x.to) : gHM(e.x.from));
      if (n > 1) el.querySelector(".cx").textContent = gHM(e.x.from) + " " + e.x.title;
      if ((e.e - e.a) * H < 52) el.classList.add("slim");
      el.style.top = y(e.a) + "px"; el.style.height = Math.max(MIN, (e.b - e.a) * H) - 3 + "px";
      el.style.left = "calc(74px + (100% - 84px) * " + e.c / n + ")"; el.style.width = "calc((100% - 84px) / " + n + " - 3px)"; box.append(el); }); group = []; };
  ev.forEach(e => { if (group.length && e.a >= end) { place(); end = -1; } group.push(e); end = Math.max(end, e.e); });
  place();
  return box;
}
function calDay() {
  const d = CAL.day, tt = gTimes(d), { any, timed } = calItems(d), out = [];
  if (tt) out.push(gh("div", { class: "csky" }, gh("div", {}, gh("small", { text: "🌙 Sihori ends" }), gh("b", { text: gHM(tt.sehri) })), gh("span", { style: "font-size:26px", text: "☀️" }), gh("div", { style: "text-align:right" }, gh("small", { text: "Maghrib 🌇" }), gh("b", { text: gHM(tt.maghrib) }))));
  const past = gIso(d) < gIso(gToday());
  /* 25 Dec: calories on days with food logged (estimates, so "≈"; his own target from SETTINGS, no red) */
  if (typeof gKcalDay === "function") { const k = gKcalDay(gIso(d)); if (k.est) out.push(gh("button", { class: "gstrip", onclick: () => { showView("goals"); if (typeof gSetView === "function") { gSetView("health"); gRender(); } setTimeout(() => document.getElementById("gFood")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); } }, gh("span", { text: "🍽️ ≈ " + k.sum.toLocaleString("en-GB") + (GOALS.kcalTarget ? " of " + GOALS.kcalTarget.toLocaleString("en-GB") : "") + " kcal" + (k.est < k.n ? " · " + (k.n - k.est) + " without an estimate" : "") }), gh("span", { text: "›" }))); }
  out.push(gh("div", { class: "clab", text: "Any time" }), any.length ? gh("div", { class: "clist" }, ...any.map(x => calEv(x))) : gh("div", { class: "cnone", text: past ? "Nothing was planned." : "Nothing planned." }));
  if (!past) { const row = gTodoAdd(gIso(d), "cal"), inp = row.querySelector("input.gaddtxt"); inp.id = "calAdd"; out.push(row); }
  const tl = calTimeline(d, timed);
  if (tl) out.push(gh("div", { class: "clab", text: "By the clock" }), tl);
  return out;
}
function calWeek() {
  const a = calMonday(CAL.day), today = gIso(gToday()), box = gh("div", { class: "clist" });
  for (let k = 0; k < 7; k++) {
    const d = gDayAdd(a, k), { all } = calItems(d), h = calHijri(d);
    box.append(gh("div", { class: "cwd" + (gIso(d) === today ? " now" : "") },
      gh("button", { class: "cdt", "aria-label": "Open " + calFmt(d, { weekday: "long", day: "numeric", month: "long" }), onclick: () => calGo(d, "day") }, gh("span", { text: calFmt(d, { weekday: "short" }) }), gh("b", { text: String(d.getDate()) }), h ? gh("small", { text: h.replace(/^(\d+ \S{3})\S*/, "$1") }) : null),
      gh("div", { class: "clist" }, ...(all.length ? all.map(x => calEv(x)) : [gh("div", { class: "cnone", text: "Free" })]))));
  }
  return [box];
}
function calMonth() {
  const d = CAL.day, y = d.getFullYear(), m = d.getMonth(), first = new Date(y, m, 1), dim = new Date(y, m + 1, 0).getDate(), today = gIso(gToday()), sel = gIso(d);
  const grid = gh("div", { class: "cmo" }, ...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(w => gh("div", { class: "cw", text: w })));
  for (let k = (first.getDay() + 6) % 7; k > 0; k--) grid.append(gh("div"));
  let fasts = 0;
  for (let n = 1; n <= dim; n++) {
    const t = new Date(y, m, n), iso = gIso(t), { all } = calItems(t), kinds = [...new Set(all.map(x => x.kind))], fast = gFastToday(t), h = calHijri(t);
    if (fast) fasts++;
    const marks = kinds.slice(0, 3).map(q => gh("i", { style: "--k:" + CAL_KINDS[q][0] }));
    grid.append(gh("button", { class: "cc" + (fast ? " fast" : "") + (iso === today ? " now" : ""), "aria-pressed": iso === sel ? "true" : "false",
      "aria-label": calFmt(t, { weekday: "long", day: "numeric", month: "long" }) + (h ? ", " + h : "") + (fast ? ", fasting" : "") + ", " + (all.length ? all.length + (all.length === 1 ? " entry: " : " entries: ") + kinds.map(q => CAL_KINDS[q][1]).join(", ") : "free"), onclick: () => calGo(t) },
      gh("span", { class: "ct" }, gh("b", { text: String(n) }), gh("small", { text: h.split(" ")[0] })), gh("span", { class: "cms" }, ...marks)));
  }
  const { all } = calItems(d), tt = gTimes(d), h = calHijri(d);
  const card = gh("div", { class: "ccard" }, gh("h2", { text: calFmt(d, { weekday: "short", day: "numeric", month: "short" }) + (h ? " · " + h : "") }),
    ...(all.length ? all.map(x => calEv(x)) : [gh("div", { class: "cnone", text: "Nothing planned." })]),
    tt ? gh("p", { text: "🌙 Sihori ends " + gHM(tt.sehri) + " · Maghrib " + gHM(tt.maghrib) }) : null,
    gh("button", { text: "Open this day ›", style: "min-height:44px;font-weight:700", onclick: () => calGo(d, "day") }));
  return [grid, calKey(), fasts ? gh("div", { class: "note", text: "Tinted squares = fasting days · small number = Hijri date" }) : null, card];
}
/* Asks for Google Calendar only here, only when he taps, and only to look (never to change anything). */
function calNotice() {
  if (!calConnected()) {
    const b = gh("button", { class: "ccon", text: "Connect Google Calendar" });
    b.onclick = () => { b.disabled = true; window.ledgerCalendar.connect().then(() => { CAL.err = ""; CAL.cache.clear(); calLoad(CAL.day); }).catch(e => { CAL.err = e?.code === "cal_denied" ? "Google Calendar wasn't allowed. Tap again and tick the calendar box." : "That didn't finish. Tap to try again."; }).finally(calRender); };
    return gh("div", { class: "ccard" }, gh("h2", { text: "📅 Add your Google events and Miqaats" }), gh("p", { text: CAL.err || "View only: the app can never change your calendar." }), b);
  }
  if (!CAL.err) return CAL.loading ? gh("div", { class: "note", role: "status", text: "Reading Google Calendar…" }) : null;
  const off = /has not been used|is disabled|accessNotConfigured/i.test(CAL.err), scope = /insufficient|scope/i.test(CAL.err);
  const card = gh("div", { class: "ccard" }, gh("h2", { text: off ? "One switch is still off" : CAL.partial ? "One calendar didn't load" : "Google Calendar didn't load" }), gh("p", { text: off ? "Turn on \"Google Calendar API\" in your Google Cloud project, wait a few minutes, then tap Try again." : scope ? "The app isn't allowed to look at your calendar yet." : CAL.err }));
  if (off && window.ledgerCalendar) card.append(gh("a", { href: window.ledgerCalendar.apiPage, target: "_blank", rel: "noopener", text: "Open the switch ›" }));
  const again = gh("button", { class: "ccon", text: scope && calSite() ? "Connect Google Calendar" : "Try again" });
  again.onclick = () => { if (scope && calSite()) { window.ledgerCalendar.forget(); CAL.err = ""; calRender(); } else { CAL.err = ""; calLoad(CAL.day, true); } };
  card.append(again);
  return card;
}
function calRender() {
  const box = document.getElementById("gCal");
  if (!box || document.body.dataset.view !== "calendar") return;
  /* A to-do being typed must survive a redraw. */
  const inp = document.getElementById("calAdd"), keep = inp ? { v: inp.value, f: document.activeElement === inp, p: inp.placeholder } : null;
  box.textContent = "";
  const seg = gh("div", { class: "cseg", role: "group", "aria-label": "Calendar view" }, ...[["day", "Day"], ["week", "Week"], ["month", "Month"]].map(([v, n]) => gh("button", { text: n, "aria-pressed": CAL.view === v ? "true" : "false", onclick: () => calGo(CAL.day, v) })));
  const body = GOALS.err ? [gh("div", { class: "ccard" }, gh("p", { text: "Couldn't read your goals sheet: " + GOALS.err + ". Trying again every minute." }))] : CAL.view === "week" ? calWeek() : CAL.view === "month" ? calMonth() : calDay();
  box.append(...[calHead(), seg, calNotice(), ...body, CAL.view === "month" ? null : calKey()].filter(Boolean));
  const now = document.getElementById("calAdd");
  if (keep && now && keep.p === now.placeholder) { now.value = keep.v; if (keep.f) now.focus(); }
}
function calMount() {
  if (document.getElementById("gCal")) return;
  const nav = document.querySelector("nav.tabs"); if (!nav) return;
  nav.before(gh("div", { class: "cal", id: "gCal", "data-v": "calendar" }));
}
/* Called by showView when the Calendar button is tapped: always opens on today. */
function calOpen() { CAL.day = gToday(); calRender(); calLoad(CAL.day); }
window.calOpen = calOpen;
