if (!$("#fResp").value) $("#fResp").value = WHO.me;
renderAll();
(async () => {
  [mcp, sample] = await Promise.all([claude.use("mcp"), claude.use("sample")]);
  if (sample) { const lim = await sample.limits().catch(() => null); if (!lim?.images) { sample = null; } }
  if (!sample) $("#dropNote").textContent = "Reading photos isn't available in this view. You can still enter a receipt by hand.";
  if (!mcp) { banner("err", "This view can't reach Google Sheets. Sign in again and reload the page."); $("#syncLabel").textContent = "Offline"; return; }
  watch();
})();