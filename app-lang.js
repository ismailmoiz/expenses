/* Language button: German (start language), English, Arabic.
   It changes only the words on the screen: the app, the sheets and everything the owner typed stay as they are.
   How it works: LANG_WORDS (app-words.js) maps a sentence as the app writes it to [German, English, Arabic].
   § stands for a number, µ for a month, ω for a weekday, ¿ for any other text (a name, a title). In a translation they are used in the
   same order, or with an index (§2 = the second number). A sentence that is missing simply stays as the app wrote it.
   An empty translation means "same as the original". */
"use strict";
const LANG = (() => {
  const CODES = ["de", "en", "ar"], NAMES = ["Deutsch", "English", "العربية"];
  const MON = [
    ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]];
  const DAYS = [
    ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]];
  const SHORT = [
    [["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"], ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]],
    [["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]]];
  const find = new Map();   // word -> [kind, index, short?, upper?]
  MON.slice(0, 2).forEach(l => l.forEach((w, i) => find.set(w, ["µ", i, 0])));
  DAYS.slice(0, 2).forEach(l => l.forEach((w, i) => find.set(w, ["ω", i, 0])));
  SHORT[0].forEach(l => l.forEach((w, i) => { if (!find.has(w)) find.set(w, ["µ", i, 1]); if (!find.has(w.toUpperCase())) find.set(w.toUpperCase(), ["µ", i, 1, 1]); }));
  SHORT[1][1].forEach((w, i) => find.set(w, ["ω", i, 1]));
  const words = [...find.keys()].sort((a, b) => b.length - a.length).join("|");
  const TOKEN = new RegExp("(\\d(?:[\\d.,:]*\\d)?)|(?<![\\p{L}])(" + words + ")(?![\\p{L}])", "gu");
  const wordOf = (f, lang) => {
    const list = f[0] === "µ" ? MON : DAYS, short = f[2] && lang < 2 ? SHORT[f[0] === "µ" ? 0 : 1][lang][f[1]] : list[lang][f[1]];
    return f[3] ? short.toUpperCase() : short;
  };
  /* "3 Jan: €4.20 left" -> key "§ µ: €§ left" and the values it took out */
  function parse(text) {
    const vals = { "§": [], "µ": [], "ω": [] };
    const key = text.replace(/\s+/g, " ").trim().replace(TOKEN, (m, n, w) => {
      if (n) { vals["§"].push(n); return "§"; }
      const f = find.get(w); vals[f[0]].push(f); return f[0];
    });
    return { key, vals };
  }
  const LETTER = /\p{L}/u;
  let dict = new Map, wildMap = new Map, wild = [], lang = 0, base = 1;
  const cache = new Map();
  const iso = s => lang === 2 ? "\u2068" + s + "\u2069" : s;
  function fill(t, vals, any) {
    const at = { "§": 0, "µ": 0, "ω": 0, "¿": 0 };
    // Arabic: "€ 5" or "AED 5" is kept together, left to right, inside the right-to-left line
    if (lang === 2) t = t.replace(/(?:[−+~≈<>]\s?)?(?:(?:AED|EUR|INR|[€₹#])\s?[−+-]?)?(?:(?<!⟨)[A-Za-z]+)?§\d?(?:\s?(?:%|€|AED|EUR|INR|kcal|k\b))?(?:\s?[–/×-]\s?(?:[€₹]\s?)?§\d?)*/g, m => "\u2066" + m.replace(/ /g, "\u00a0") + "\u2069").replace(/¿\d?%/g, "\u2066$&\u2069");
    return t.replace(/([§µω¿])(\d?)/g, (m, k, i) => {
      const n = i ? i - 1 : at[k]++;
      if (k === "¿") return any[n] === undefined ? "" : iso(any[n]);
      const v = vals[k][n]; return v === undefined ? "" : k === "§" ? v : wordOf(v, lang);
    });
  }
  const missing = new Set();
  function lookup(text, full) {       // a whole sentence, or null when it is not in the list
    if (/^[MTWFS]\u200b+$/.test(text)) return [..."MDMDFSS MTWTFSS نثرخجسح".split(" ")[lang]][text.length - 2];      // one letter for a weekday: the hidden marks count which day (two days start with T, two with S)
    const { key, vals } = parse(text);
    if (!full && lang === 2 && key === "µ" && (vals["µ"][0][2] || /^may$/i.test(text.trim()))) return String(vals["µ"][0][1] + 1);       // a chart has no room for Arabic month names: the month's number
    if (!LETTER.test(key.replace(/[µω]/g, "")) && !vals["µ"].length && !vals["ω"].length) return text;
    let e = dict.get(key);
    if (!e && !LETTER.test(key.replace(/[µω]/g, ""))) e = [base ? key.replace(/§ µ/g, "§. µ") : key, key.replace(/§\. µ/g, "§ µ"), key.replace(/§\. µ/g, "§ µ")];       // only dates and numbers
    if (e) return fill(e[lang] || key, vals, []);
    for (const w of wild) {
      const m = key.match(w.re); if (!m) continue;
      // values swallowed by a ¿ go back in as they were; the rest keep their order
      const rest = { "§": [], "µ": [], "ω": [] }, at = { "§": 0, "µ": 0, "ω": 0 }, any = [];
      const take = (s, out) => s.replace(/[§µω]/g, k => { const v = vals[k][at[k]++]; if (out) { out[k].push(v); return k; } return k === "§" ? v : wordOf(v, lang); });
      w.parts.forEach((p, i) => { take(p, rest); if (i < w.parts.length - 1) any.push(take(m[i + 1])); });
      return fill(w.t[lang] || w.parts.join("¿"), rest, any.map(a => part(a)));
    }
    return null;
  }
  // "Food · 3 Jan · left": when the whole is unknown, each piece between the dots is tried on its own
  function part(text, full) {
    const whole = lookup(text, full); if (whole !== null) return whole;
    if (text.includes(" · ")) return text.split(" · ").map(p => { const r = part(p); return lang === 2 && /\d/.test(r) && !/[\u0600-\u06ff\u2066]/.test(r) ? "\u2066" + r + "\u2069" : r; }).join(" · ");
    const m = text.match(/^([^\p{L}\p{N}⟨]+)(.*)$/u) || text.match(/^()(.*[^\s·:,])(\s?[·:,])$/u);      // an icon in front, a dot behind
    if (m && LETTER.test(m[2]) && !/^[€₹+−≈#-]/.test(m[1])) return m[1] + part(m[2]) + (m[3] || "");
    const c = text.match(/^([^:⟨]{2,60}): (.+)$/);      // "Rent: AED 5"
    if (c) return part(c[1]) + ": " + part(c[2]);
    missing.add(parse(text).key); return text;
  }
  const say = (text, full) => {
    if (lang === base && !dict.size) return text;
    const id = (full ? "F" : "") + lang + text; let r = cache.get(id);
    if (r === undefined) { const [, a, b, c] = text.match(/^(\s*)([\s\S]*?)(\s*)$/); r = b ? a + part(b, full) + c : text; if (lang === 2 && /\d/.test(r) && !/[\u0600-\u06ff\u2066]/.test(r)) r = a + "\u2066" + r.trim() + "\u2069" + c; if (cache.size > 6000) cache.clear(); cache.set(id, r); }
    return r;
  };

  /* ---------- the page ---------- */
  const INLINE = new Set(["B", "STRONG", "EM", "I", "U", "SMALL", "SPAN", "CODE", "BR", "A", "SUP"]);
  const SKIP = "script,style,textarea,input,[contenteditable],[data-nolang]";
  const ATTRS = ["title", "aria-label", "placeholder", "data-tip", "data-l"];
  const seg = new WeakMap(), txt = new WeakMap(), att = new WeakMap();
  const inlineOnly = el => [...el.children].every(c => INLINE.has(c.tagName) && !c.matches("[data-nolang]") && inlineOnly(c));
  const ownText = el => [...el.childNodes].some(n => n.nodeType === 3 && LETTER.test(n.data));
  // "Paid <0>AED 5</0> late": one sentence with its bold parts, so the words can change order
  function write(el, els) { return [...el.childNodes].map(n => n.nodeType === 3 ? n.data.replace(/[⟨⟩]/g, "") : n.nodeType === 1 ? (els.push(n), tag(n, els.length - 1, els)) : "").join(""); }
  const tag = (n, i, els) => n.childNodes.length ? "⟨" + "abcdefghijklmnopqrstuvwxyz"[i] + write(n, els) + "⟩" : "⟨" + "abcdefghijklmnopqrstuvwxyz"[i] + "⟩";
  function build(host, s, els) {          // reuses the page's own elements, so clicks and ids keep working
    const stack = [[host, []]];
    for (const t of s.split(/(⟨[a-z]|⟩)/)) {
      if (!t) continue;
      if (t[0] === "⟨") stack.push([els[t.charCodeAt(1) - 97], []]);
      else if (t === "⟩") { const [e, kids] = stack.pop(); if (e) { if (kids.length || e.childNodes.length) e.replaceChildren(...kids); stack[stack.length - 1][1].push(e); } }
      else stack[stack.length - 1][1].push(document.createTextNode(t));
    }
    host.replaceChildren(...stack[0][1]);
  }
  const snap = el => [...el.childNodes].map(n => n.nodeType === 1 ? [n, snap(n)] : [n, n.data]);
  const same = (el, s) => el.childNodes.length === s.length && s.every(([n, v], i) => el.childNodes[i] === n && (n.nodeType === 1 ? same(n, v) : n.data === v));
  const back = (el, s) => { s.forEach(([n, v]) => { if (n.nodeType === 1) back(n, v); else if (n.data !== v) n.data = v; }); el.replaceChildren(...s.map(x => x[0])); };
  function text(n) {
    let r = txt.get(n);
    if (!r || r.now !== n.data) r = { was: n.data };
    if (!LETTER.test(r.was) && !(/\d/.test(r.was) && /[€₹%−+\/-]/.test(r.was))) return;
    r.now = say(r.was, n.parentElement?.tagName === "OPTION"); txt.set(n, r);
    if (n.data !== r.now) n.data = r.now;
  }
  function attrs(el) {
    let r = att.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a); if (!v || !LETTER.test(v)) continue;
      if (!r) att.set(el, r = {});
      if (!r[a] || r[a].now !== v) r[a] = { was: v };
      r[a].now = say(r[a].was); if (r[a].now !== v) el.setAttribute(a, r[a].now);
    }
  }
  function walk(el) {
    if (el.nodeType === 3) { if (el.parentElement && !el.parentElement.closest(SKIP)) text(el); return; }
    if (el.nodeType !== 1) return;
    attrs(el);
    if (el.matches(SKIP)) return;
    if (el.tagName === "OPTION" && !el.hasAttribute("value")) el.setAttribute("value", el.text);   // the app reads the value, never the shown word
    const old = seg.get(el);
    if (old) { if (same(el, old.now)) back(el, old.was); seg.delete(el); }
    if (el.children.length && el.children.length < 20 && ownText(el) && inlineOnly(el)) {
      el.querySelectorAll("*").forEach(attrs);
      // a piece that was already translated on its own goes back first
      const undo = n => { if (n.nodeType === 3) { const r = txt.get(n); if (r && r.now === n.data) n.data = r.was; } else n.childNodes.forEach(undo); }; undo(el);
      const els = [], s = write(el, els), t = lookup(s.trim());
      if (t !== null) { const was = snap(el); build(el, t, els); seg.set(el, { was, now: snap(el) }); return; }
      if (LANG.log) LANG.log.add(parse(s).key);
    }
    el.childNodes.forEach(walk);
  }
  /* a change inside a translated sentence: redo the whole sentence */
  function top(n) { let t = n; for (let e = n.nodeType === 1 ? n : n.parentElement; e; e = e.parentElement) if (seg.has(e)) t = e; return t; }
  let eye = null, root = null, pick = null; const OPT = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  function redo(list) {
    eye.disconnect();
    try { for (const n of list) if (n.isConnected) walk(n); } catch (e) { console.warn("language", e); }
    eye.observe(root || document.body, OPT);
  }
  function changed(recs) {
    const list = new Set();
    for (const r of recs) {
      const host = top(r.target);
      if (host !== r.target && seg.has(host)) {     // the app wrote into one part of a sentence: keep the new words, put the rest back
        const s = seg.get(host), put = (now, was) => now.forEach(([n, v], i) => { if (n.nodeType === 3) return; const w = was.find(x => x[0] === n); if (!w) return; if (same(n, v)) return back(n, w[1]); w[1] = snap(n); });
        put(s.now, flat(s.was)); back(host, s.was); seg.delete(host); list.add(host);
      } else if (r.type === "childList" && !seg.has(r.target)) { r.addedNodes.forEach(n => list.add(n)); if (ownText(r.target)) list.add(r.target); }
      else list.add(host.nodeType === 3 && host.parentElement ? (host.parentElement.children.length ? host.parentElement : host) : host);
    }
    redo(list);
  }
  const flat = s => s.flatMap(x => x[0].nodeType === 1 ? [x, ...flat(x[1])] : [x]);
  const kept = { get: () => { try { return localStorage.getItem("lang"); } catch { return null; } }, set: v => { try { localStorage.setItem("lang", v); } catch {} } };
  const title = document.title;
  function set(i, save) {
    lang = i; cache.clear();
    const page = document.documentElement; page.lang = CODES[i]; page.dir = i === 2 ? "rtl" : "ltr";
    document.querySelectorAll("[data-lang-pick] button").forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    if (save) kept.set(CODES[i]);
    redo([root || document.body]);
    document.title = say(title);
    dispatchEvent(new CustomEvent("langchange", { detail: CODES[i] }));
  }
  function picker() {
    const d = document.createElement("div"); d.dataset.langPick = ""; d.dataset.nolang = ""; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Sprache · Language · اللغة");
    d.innerHTML = CODES.map((c, i) => `<button type="button" lang="${c}" title="${NAMES[i]}" aria-label="${NAMES[i]}">${["DE", "EN", "ع"][i]}</button>`).join("");
    d.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => set(b.nextSibling?.offsetWidth || b.previousSibling?.offsetWidth ? i : (i + 1) % 3, true)));      // on a phone only the current one shows: each tap goes to the next language
    return d;
  }
  /* list: { "sentence": [de, en, ar] }; from: the language the page is written in (0 de, 1 en); host: where the button goes;
     only: translate just this part for now (the sign-in card). A second start() adds its list, moves the button and opens the whole page. */
  function start(list, { from = 1, host = null, only = null } = {}) {
    base = from; root = only;
    for (const [k, t] of Object.entries(list)) {
      const e = Array.isArray(t) ? t : [t]; if (k.includes("¿")) wildMap.set(k, { parts: k.split("¿"), re: new RegExp("^" + k.split("¿").map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([^⟨⟩]+?)") + "$"), t: e }); else dict.set(k, e);
    }
    cache.clear(); wild = [...wildMap.values()].sort((a, b) => b.parts.join("").length - a.parts.join("").length);
    const again = !!pick;
    if (!again) {
      const css = document.createElement("style");
      css.textContent = `[data-lang-pick]{display:inline-flex;direction:ltr;border:1px solid rgba(128,145,165,.45);border-radius:999px;overflow:hidden;flex:none}[data-lang-pick] button{all:unset;box-sizing:border-box;cursor:pointer;min-width:44px;min-height:40px;text-align:center;font:600 13px/40px system-ui,sans-serif;color:inherit}@media (max-width:760px){header.top [data-lang-pick] button:not([aria-pressed=true]){display:none}header.top [data-lang-pick] button{min-width:42px;min-height:34px;line-height:34px}}[data-lang-pick] button[aria-pressed=true]{background:#6ca6d9;color:#0b141e}[data-lang-pick] button:focus-visible{outline:2px solid currentColor;outline-offset:-3px;border-radius:999px}.lang-bar{display:flex;justify-content:flex-end;max-width:1000px;margin:auto;padding:12px max(16px,3vw) 0}html[dir=rtl] :is(svg,canvas,.gviews){direction:ltr}html[dir=rtl] :is(input,textarea):placeholder-shown{direction:rtl;text-align:right}html[lang=ar] body{font-family:Outfit,"Noto Sans Arabic","Segoe UI",Tahoma,system-ui,sans-serif;letter-spacing:0}html[lang=ar] *{letter-spacing:0!important}html[lang=de] button{hyphens:auto}`;
      document.head.append(css);
      pick = picker(); eye = new MutationObserver(changed);
    }
    if (host) host.append(pick); else { const bar = document.createElement("div"); bar.className = "lang-bar"; bar.append(pick); document.body.prepend(bar); }
    const i = CODES.indexOf(kept.get()); set(i < 0 ? 0 : i);
  }
  return { start, set, say, missing, parse, log: null, get code() { return CODES[lang]; } };
})();
