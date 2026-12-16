import { $, esc, icon, ico, toast, download } from "../util.js";
import { store } from "../store.js";
import { DISCLAIMER } from "../data.js";
export function render(el) {
  const s = store.get();
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Settings</div><h1 class="h2" style="margin-top:8px">Your data, <span class="glow-text">your device</span></h1><p class="sub">Everything is saved locally on this device. Nothing is uploaded. Back up regularly.</p></div></div>
  <div class="grid g2" style="align-items:start">
   <div class="card"><div class="card-title">${ico("gear")}<h3 class="h3">Profile</h3></div><label class="f">Display name</label><input class="in" id="nm" value="${esc(s.settings.name || "")}">
    <label class="f">Theme</label><div class="muted small">Dark mode is always on.</div></div>
   <div class="card"><div class="card-title">${ico("shield")}<h3 class="h3">Backup & restore</h3></div>
    <p class="muted small">${s.vials.length} vials · ${s.logs.length} log entries · ${s.schedule.length} scheduled · ${s.stacks.length} protocols · ${s.orders.length} research lists</p>
    <div class="row"><button class="btn primary" id="bk">${icon("download")} Download backup</button><label class="btn">${icon("upload")} Restore<input type="file" id="rs" accept="application/json,.json" hidden></label></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><button class="btn redbtn" id="clr">${icon("trash")} Clear all data</button></div>
  </div>
  <div class="card" style="margin-top:14px"><h3 class="h3">About</h3><p class="muted">American Peptides v1.0 · Built for Spike Smith. ${esc(DISCLAIMER)}</p><a class="btn sm" href="#/about">Full disclaimer</a></div>`;
  $("#nm", el).onchange = (e) => store.set(st => ({ settings: { ...st.settings, name: e.target.value } }));
  $("#bk", el).onclick = () => download("american-peptides-backup-" + new Date().toISOString().slice(0, 10) + ".json", store.export(), "application/json");
  $("#rs", el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { store.import(await f.text()); toast("Backup restored ✔"); render(el); } catch (err) { toast("Restore failed: " + err.message); } };
  $("#clr", el).onclick = () => { if (confirm("Erase all American Peptides data on this device? This can't be undone.")) { store.clear(); toast("All data cleared"); render(el); } };
}
export function about(el) {
  el.innerHTML = `<div class="card article" style="max-width:760px;margin:0 auto"><img src="icons/logo-full.svg" alt="American Peptides" style="width:100%;max-width:420px;display:block;margin:0 auto 16px"><h1 class="h2">About American Peptides</h1>
  <p>American Peptides is a research and planning toolkit: a reconstitution calculator, vial vault, dose tracker, schedule, stack planner, research map, order builder, vendor directory and learning hub.</p>
  <h3 class="h3">Disclaimer</h3><p>For research and educational purposes only. This app is <b>not medical advice</b>. It doesn't diagnose, treat or recommend doses or uses. All calculations come from values you enter. Always verify vial labels, concentrations and syringe markings, and talk to a licensed medical professional about any health decision.</p>
  <h3 class="h3">Privacy</h3><p>No accounts and no tracking. Your data stays in this browser's local storage. Use Settings to back it up or restore it.</p>
  <h3 class="h3">Vendor listings</h3><p>Vendor entries are example placeholders. They are not endorsements or real business claims.</p></div>`;
}
