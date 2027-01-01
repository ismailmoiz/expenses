if (typeof LEDGER_IDS !== "undefined") ({ master: MASTER, items: ITEMSHEET, photos: PHOTO_FOLDER } = LEDGER_IDS);
if (!$("#fResp").value) $("#fResp").value = WHO.me;
fillPaySelect($("#fPay")); fillPaySelect($("#qPay"));
/* Personal headings live in the private settings (WHO), not in the public page. */
[["planTitle", WHO.planTitle], ["sinceTitle", WHO.sinceTitle], ["indiaTitle", WHO.indiaTitle]].forEach(([id, t]) => { if (t && $("#" + id)) $("#" + id).textContent = t; });
if (WHO.sinceKey && !(+localStorage.getItem("sinceKey") > 2e3 * 12)) sinceKey = WHO.sinceKey;
/* Text written to Google Sheets is entered as if typed, so a value starting with = + - @ would become a
   live formula. Prefix those with ' so Sheets keeps them as plain text. Numbers are left alone. */
function safeWrites(raw) {
  const safeCell = v => typeof v === "string" && /^[=+\-@\t\r]/.test(v) && !/^[+-]?\d+(\.\d+)?$/.test(v) ? "'" + v : v;
  return { callTool: (server, tool, args) => raw.callTool(server, tool, /^(append|update)_values$/.test(tool) && Array.isArray(args?.values) ? { ...args, values: args.values.map(r => r.map(safeCell)) } : args),
    watchTool: (...a) => raw.watchTool(...a), invalidate: (...a) => raw.invalidate?.(...a) };
}
setInterval(() => { now = new Date; }, 30000);
renderAll();
layoutDock();
/* After the first drawing: the cards take their names (ids) from the English headings, so the words change only now. */
if (typeof LANG !== "undefined") LANG.start(Object.assign({}, LANG_WORDS, typeof MY_WORDS === "undefined" ? {} : MY_WORDS), { host: $("header.top .row") });
(async () => {
  [mcp, sample] = await Promise.all([claude.use("mcp"), claude.use("sample")]);
  if (mcp) mcp = safeWrites(mcp);
  if (sample) { const lim = await sample.limits().catch(() => null); if (!lim?.images) { sample = null; } }
  if (!sample) $("#dropNote").textContent = "Reading photos isn't available in this view. You can still enter a receipt by hand.";
  if (!mcp) { banner("err", "This view can't reach Google Sheets. Sign in again and reload the page."); $("#syncLabel").textContent = "Offline"; return; }
  watch();
  if (typeof startGoals === "function") startGoals();
})();