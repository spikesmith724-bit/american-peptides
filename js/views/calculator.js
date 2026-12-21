import { $, $$, esc, fmt, num, toast, icon, ico, download, sheet, todayISO, nowLocal, prettyDate, addDays, animateCounters } from "../util.js";
import { store, uid } from "../store.js";
import { solveMg, solveIU, suggestWater, amountForUnits, waterForUnits, solveBlend, WATER_CANDIDATES } from "../math.js";
import { syringeSVG, updateSyringe, vialSVG } from "./visuals.js";
import { buildICS, BYDAY, shareICS, firstOn } from "../ics.js";
import { syncPlannerReminders, unitsText } from "../features/plansync.js";
import { weightSection, bindWeight, handleWeightQuery } from "../features/weight.js";
import { DISCLAIMER } from "../data.js";
import { compactSection } from "../content/recon.js";
import { batched } from "../features/batch.js";
import { mixedStatus, vialDosesLeft, logDose, undoLog, suggestSite, recentSites, normSite, activeVialFor } from "../features/doses.js";
import { sealedTotal, invStats, invLabel } from "../features/inventory.js";
import { mountBodyMap } from "../features/bodymap.js";
import { DOW, daysText, doseText, addReminder, updateReminder, deleteReminder, notifState, requestNotif, isStandalone } from "../features/reminders.js";
import { LIBRARY } from "../content/library.js";
import { libByName, matchLib, libOptions, libDefaults, itemFromCalc, reviewSheet, drawText } from "../features/planlink.js";
import { auth } from "../auth.js";
import { shareButton } from "../features/share.js";
import { bannerPriceText, FREE_MEMBER_TEXT } from "../features/pricing.js";

const DEF = { mode: "mg", name: "", amount: "5", water: "2", cap: 100, dose: "250", doseUnit: "mcg", iuTotal: "15", iuWater: "", iuDose: "4",
  blend: [{ name: "BPC-157", mg: "10" }, { name: "TB-500", mg: "10" }], blendWater: "3", blendUnits: "10", solve: "units", solveUnits: "10", solveTarget: "10" };
const TABS = [["calc", "Calculator"], ["vials", "Vials"], ["tracker", "Tracker"], ["reminders", "Reminders"], ["schedule", "Schedule"]];

export function render(el, [tab], query) {
  tab = TABS.some(t => t[0] === tab) ? tab : "calc";
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Peptide Calculator</div><h1 class="h2" style="margin-top:8px">Reconstitution <span class="glow-text">Control Panel</span></h1></div></div>
  <div class="tabs" role="tablist">${TABS.map(([id, l]) => '<button role="tab" class="' + (id === tab ? "on" : "") + '" data-tab="' + id + '">' + l + '</button>').join("")}</div>
  <div id="tabBody"></div>`;
  const guest = !auth.unlocked();
  if (guest) { // public calculator: member banner + lock marks on member-only sub-tabs
    el.insertAdjacentHTML("afterbegin", '<div class="guest-cta card"><div class="gc-text"><b>Free peptide calculator</b><span class="gc-price">' + bannerPriceText() + '</span><span class="free26">' + FREE_MEMBER_TEXT + '</span><span class="gc-sub">Members unlock the 59-peptide Library, Protocol Planner &amp; PDF export</span></div><div class="gc-actions"><a class="btn sm primary" href="#/signin">' + (auth.get().user ? "Finish Unlocking" : "Member Sign In / Request Access") + '</a>' + shareButton("Share with a friend", "btn sm") + '</div></div>');
    $$(".tabs button", el).forEach(b => { if (b.dataset.tab !== "calc") b.insertAdjacentHTML("beforeend", ' <span class="lock-i" aria-label="members only">🔒</span>'); });
  }
  $$(".tabs button", el).forEach(b => b.onclick = () => { location.hash = "#/calculator" + (b.dataset.tab === "calc" ? "" : "/" + b.dataset.tab); });
  const body = $("#tabBody", el);
  const onTab = $(".tabs button.on", el); if (onTab && onTab.scrollIntoView) requestAnimationFrame(() => { const tb = onTab.parentElement; tb.scrollLeft = onTab.offsetLeft - (tb.clientWidth - onTab.offsetWidth) / 2; });
  ({ calc: calcTab, vials: vialsTab, tracker: trackerTab, reminders: remindersTab, schedule: scheduleTab })[tab](body, query);
}

/* ================= CALCULATOR ================= */
function calcTab(el, query) {
  const s = store.get();
  const c = Object.assign({}, DEF, s.calc || {});
  if (query.mg || query.dose) { Object.assign(c, { mode: "mg", amount: query.mg || c.amount, water: query.water ?? "", dose: query.dose || c.dose, doseUnit: query.unit || "mcg", name: query.name || c.name }); }
  if (query.iu) { Object.assign(c, { mode: "iu", iuTotal: query.iu, iuWater: query.water ?? "", iuDose: query.iudose || c.iuDose, name: query.name || c.name }); }
  // Library link: remember which Library peptide this calculation came from (for its recommended schedule)
  const libQ = !auth.unlocked() ? null : query.lib ? libByName(query.lib) : (query.name ? matchLib(query.name) : null);
  if (query.lib || query.name || query.mg || query.iu || query.blend) c.lib = libQ ? libQ.n : "";
  if (query.blend) { Object.assign(c, { mode: "blend", blend: query.blend.split(",").map(x => { const i = x.lastIndexOf(":"); return { name: x.slice(0, i), mg: x.slice(i + 1) }; }), blendWater: query.water || c.blendWater, blendUnits: query.units || c.blendUnits }); }
  const persist = () => store.set({ calc: c });

  const chipRow = (key, vals, suffix) => '<div class="chips" data-chips="' + key + '">' + vals.map(v => '<button class="chip" data-v="' + v + '">' + v + (suffix ? " " + suffix : "") + '</button>').join("") + '</div>';
  el.innerHTML = `
  <div class="row between" style="margin-bottom:14px"><div class="seg" id="modeSeg"><button data-m="mg">mg / mcg</button><button data-m="iu">IU</button><button data-m="blend">Blend</button></div>
  <button class="btn sm ghost" id="resetCalc">Clear all</button></div>
  <div class="calc-layout">
   <div class="card" id="inputs">
    ${auth.unlocked() ? `<div class="lib-pick"><label class="f" for="libPick" style="margin-top:0">📚 Pick from Library <span class="muted">· optional</span></label>
     <select class="in" id="libPick">${libOptions(c.lib)}</select><div class="lib-ref" id="libInfo" hidden></div></div>` : `<div class="lib-pick"><label class="f" style="margin-top:0">📚 Pick from Library <span class="muted">· members</span></label>
     <a class="in lib-locked" id="libPickLocked" href="#/signin">🔒 Choose from the 59-peptide Library <span class="muted nowrap">· sign in</span></a></div>`}
    <div data-mode="mg">
      <label class="f">Peptide name</label><input class="in" id="name" placeholder="e.g. BPC-157" value="${esc(c.name)}">
      <label class="f"><span class="step-n">1</span>Peptide quantity (mg)</label>${chipRow("amount", [5, 10, 15], "mg")}
      <input class="in" id="amount" inputmode="decimal" style="margin-top:8px" placeholder="Custom mg" value="${esc(c.amount)}">
      <label class="f"><span class="step-n">2</span>Bacteriostatic water (mL) <span class="muted">· optional</span></label>${chipRow("water", [0.5, 1, 2, 3], "mL")}
      <input class="in" id="water" inputmode="decimal" style="margin-top:8px" placeholder="Leave blank for a suggestion" value="${esc(c.water)}">
      <label class="f"><span class="step-n">3</span>Syringe capacity (U-100)</label>${chipRow("cap", [30, 50, 100], "U")}
      <label class="f"><span class="step-n">4</span>Dose</label>
      <div class="row" style="margin-bottom:8px"><div class="seg" id="unitSeg"><button data-u="mcg">mcg</button><button data-u="mg">mg</button></div></div>
      <div id="dosePresets"></div>
      <input class="in" id="dose" inputmode="decimal" style="margin-top:8px" placeholder="Custom dose" value="${esc(c.dose)}">
    </div>
    <div data-mode="iu">
      <label class="f">Peptide name</label><input class="in" id="nameIU" placeholder="e.g. HCG" value="${esc(c.name)}">
      <label class="f"><span class="step-n">1</span>Total IU in vial (label)</label>
      <input class="in" id="iuTotal" inputmode="decimal" value="${esc(c.iuTotal)}">
      <label class="f"><span class="step-n">2</span>Water (mL) <span class="muted">· optional</span></label>${chipRow("iuWater", [0.5, 1, 2, 3], "mL")}
      <input class="in" id="iuWater" inputmode="decimal" style="margin-top:8px" placeholder="Leave blank for a suggestion" value="${esc(c.iuWater)}">
      <label class="f"><span class="step-n">3</span>Syringe capacity</label>${chipRow("cap", [30, 50, 100], "U")}
      <label class="f"><span class="step-n">4</span>Dose (IU)</label><input class="in" id="iuDose" inputmode="decimal" value="${esc(c.iuDose)}">
    </div>
    <div data-mode="blend">
      <p class="muted small" style="margin-top:0">Multiple compounds mixed in one vial. The draw is shared, so every unit carries each compound in proportion.</p>
      <div id="blendRows" class="list"></div>
      <button class="btn sm" id="addBlend" style="margin-top:10px">${icon("plus")} Add compound</button>
      <label class="f">Water (mL)</label><input class="in" id="blendWater" inputmode="decimal" value="${esc(c.blendWater)}">
      <label class="f">Syringe capacity</label>${chipRow("cap", [30, 50, 100], "U")}
      <label class="f">Units to draw</label><input class="in" id="blendUnits" inputmode="decimal" value="${esc(c.blendUnits)}">
    </div>
    <details class="calc-show" id="solveBox" data-mode="mg"><summary>Advanced · solve for</summary>
      <div class="seg" id="solveSeg" style="margin-top:10px"><button data-s="units">Units</button><button data-s="amount">Amount</button><button data-s="water">Water</button></div>
      <div id="solveIn" style="margin-top:8px"></div><div id="solveOut" class="notice blue" style="margin-top:10px"></div>
    </details>
   </div>

   <div class="calc-results">
    <div class="card">
      <div class="result-hero">
        <div class="eyebrow" style="justify-content:center">Draw to</div>
        <div class="big-units"><span id="bigUnits">0</span><small>UNITS</small></div>
        <div class="muted small" id="bigSub">U-100 syringe</div>
      </div>
      <div class="syringe-wrap" id="syr"></div>
      <div id="warnBox"></div>
      <div class="kpis" id="kpis"></div>
      <div id="suggest"></div>
      <div class="vials" id="vials"></div>
      <p class="muted small" style="text-align:center;margin:0">Illustration only. Match the calibration and markings on your actual syringe.</p>
      <details class="calc-show"><summary>Show calculation</summary><div class="mono" id="mathOut" style="margin-top:8px"></div></details>
    </div>
    <div class="grid g2" style="margin-top:12px">
      <button class="btn primary" id="addPlan">${icon("plus")} Add to Planner</button>
      <button class="btn" id="saveVial">${icon("vial")} Save this vial</button>
      <a class="btn" href="#/planner" style="grid-column:1/-1">Open stack planner ${icon("arrow")}</a>
      ${shareButton("Share with a friend", "btn share-wide")}
    </div>
    <p class="muted small" style="text-align:center">${esc(DISCLAIMER)}</p>
   </div>
  </div>
  ${auth.unlocked() ? compactSection() : ""}`;

  const inp = (id) => $("#" + id, el);
  let lastCap = null, result = null;

  function setMode(m) { c.mode = m; $$("#modeSeg button", el).forEach(b => b.classList.toggle("on", b.dataset.m === m));
    $$("#inputs [data-mode]", el).forEach(d => d.classList.toggle("hide", d.dataset.mode !== m)); update(); }
  function syncChips() {
    $$("[data-chips]", el).forEach(row => { const key = row.dataset.chips; const val = key === "cap" ? c.cap : c[key];
      $$(".chip", row).forEach(ch => ch.classList.toggle("on", String(num(ch.dataset.v)) === String(num(val)))); });
    $$("#unitSeg button", el).forEach(b => b.classList.toggle("on", b.dataset.u === c.doseUnit));
    $$("#solveSeg button", el).forEach(b => b.classList.toggle("on", b.dataset.s === c.solve));
  }
  function dosePresets() {
    const vals = c.doseUnit === "mcg" ? [100, 250, 500] : [0.1, 0.25, 0.5];
    $("#dosePresets", el).innerHTML = chipRow("dose", vals, c.doseUnit);
    $$("#dosePresets .chip", el).forEach(ch => ch.onclick = () => { c.dose = ch.dataset.v; inp("dose").value = c.dose; update(); });
  }
  function blendRows() {
    $("#blendRows", el).innerHTML = c.blend.map((b, i) => `<div class="row" style="flex-wrap:nowrap"><input class="in" data-bn="${i}" placeholder="Compound" value="${esc(b.name)}" style="flex:2"><input class="in" data-bm="${i}" inputmode="decimal" placeholder="mg" value="${esc(b.mg)}" style="flex:1;min-width:70px"><button class="icon-btn" data-bx="${i}" aria-label="Remove">${icon("x")}</button></div>`).join("");
    $$("[data-bn]", el).forEach(x => x.oninput = () => { c.blend[x.dataset.bn].name = x.value; update(); });
    $$("[data-bm]", el).forEach(x => x.oninput = () => { c.blend[x.dataset.bm].mg = x.value; update(); });
    $$("[data-bx]", el).forEach(x => x.onclick = () => { c.blend.splice(+x.dataset.bx, 1); blendRows(); update(); });
  }
  function solveInputs() {
    const box = $("#solveIn", el);
    if (c.solve === "units") box.innerHTML = '<p class="muted small" style="margin:0">Default: the main result above solves units from your dose.</p>';
    if (c.solve === "amount") box.innerHTML = '<label class="f">Units drawn</label><input class="in" id="solveUnits" inputmode="decimal" value="' + esc(c.solveUnits) + '">';
    if (c.solve === "water") box.innerHTML = '<label class="f">Target units per dose</label><input class="in" id="solveTarget" inputmode="decimal" value="' + esc(c.solveTarget) + '">';
    const su = $("#solveUnits", el), st = $("#solveTarget", el);
    if (su) su.oninput = () => { c.solveUnits = su.value; update(); };
    if (st) st.oninput = () => { c.solveTarget = st.value; update(); };
  }

  // Which Library peptide applies: the one picked/linked, as long as the name still matches (or the blend matches)
  function linkedLib() {
    const e = libByName(c.lib); if (!e) return null;
    if (c.mode === "blend") return e.b && e.b.length === c.blend.length && e.b.every((x, i) => (c.blend[i].name || "").trim().toLowerCase() === x[0].toLowerCase()) ? e : null;
    const nm = (c.name || "").trim();
    return !nm || nm.toLowerCase() === e.n.toLowerCase() || matchLib(nm) === e ? e : null;
  }
  function showLib() {
    const box = $("#libInfo", el), sel = $("#libPick", el); if (!box || !sel) return; const e = linkedLib();
    sel.value = e ? String(LIBRARY.indexOf(e)) : "";
    if (!e) { box.hidden = true; box.innerHTML = ""; return; }
    const d = libDefaults(e);
    box.hidden = false;
    box.innerHTML = '<b>📚 Library recommended · ' + esc(e.n) + '</b><span>Dose ' + esc(d.doseText) + ' · ' + esc(e.fr) + ' · ' + esc(e.t) + ' · Cycle: ' + esc(e.cy) + '</span>' + (e.note ? '<span class="muted">ⓘ ' + esc(e.note) + '</span>' : '');
  }
  function pickLib(e) {
    const d = libDefaults(e);
    c.lib = e.n; c.name = e.b ? "" : e.n;
    if (d.mode === "blend") Object.assign(c, { mode: "blend", blend: d.blend.map(x => ({ name: x.name, mg: String(x.mg) })), blendWater: String(e.w), blendUnits: String(d.units) });
    else if (d.mode === "iu") Object.assign(c, { mode: "iu", iuTotal: String(e.iu), iuWater: String(e.w), iuDose: String(d.dose) });
    else Object.assign(c, { mode: "mg", amount: String(e.mg), water: String(e.w), dose: String(d.dose), doseUnit: d.doseUnit });
    inp("name").value = c.name; inp("nameIU").value = c.name;
    inp("amount").value = c.amount; inp("water").value = c.water; inp("dose").value = c.dose;
    inp("iuTotal").value = c.iuTotal; inp("iuWater").value = c.iuWater; inp("iuDose").value = c.iuDose;
    inp("blendWater").value = c.blendWater; inp("blendUnits").value = c.blendUnits;
    dosePresets(); blendRows(); setMode(c.mode);
    toast(e.n + " loaded from Library");
  }

  function update() {
    syncChips();
    showLib();
    const cap = c.cap;
    if (lastCap !== cap) { $("#syr", el).innerHTML = syringeSVG(cap); lastCap = cap; }
    let units = NaN, kpis = [], math = "", vials = "", warn = "", sug = "", sub = "U-100 syringe · " + cap + "-unit";
    result = null;
    if (c.mode === "mg") {
      const amt = num(c.amount), doseRaw = num(c.dose), doseMg = c.doseUnit === "mcg" ? doseRaw / 1000 : doseRaw;
      let water = num(c.water); const blank = !(water > 0);
      if (blank) { water = suggestWater(amt, doseMg, cap); if (water) sug = suggestHTML(amt, doseMg, cap, water, "mg"); }
      if (amt > 0 && water > 0 && doseMg > 0) {
        const r = solveMg({ amountMg: amt, waterMl: water, doseMg }); units = r.units; result = { ...r, amt, water, doseMg, mode: "mg" };
        kpis = [[fmt(r.doseMl, 3) + " mL", "Volume"], [fmt(r.mcgPerUnit, 2) + " mcg", "Per unit"], [fmt(r.doses, 1), "Doses / vial"], [fmt(r.conc, 3) + " mg/mL", "Concentration"]];
        math = `${fmt(amt, 3)} mg ÷ ${fmt(water, 3)} mL = <b>${fmt(r.conc, 4)} mg/mL</b> (${fmt(r.concMcg, 1)} mcg/mL)<br>
          ${fmt(doseMg * 1000, 2)} mcg ÷ ${fmt(r.concMcg, 1)} mcg/mL = <b>${fmt(r.doseMl, 4)} mL</b><br>
          ${fmt(r.doseMl, 4)} mL × 100 units/mL = <b>${fmt(r.units, 2)} units</b><br>
          ${fmt(r.concMcg, 1)} mcg/mL ÷ 100 = <b>${fmt(r.mcgPerUnit, 3)} mcg per unit</b><br>
          ${fmt(amt, 3)} mg ÷ ${fmt(doseMg, 4)} mg = <b>${fmt(r.doses, 2)} doses</b>`;
        sub = fmt(doseRaw, 3) + " " + c.doseUnit + " of " + (c.name || "peptide") + " · " + fmt(r.doseMl, 3) + " mL";
        vials = vialFig("PEPTIDE", fmt(amt, 2) + " mg", "Peptide vial", 0, true) + vialFig("BAC WATER", fmt(water, 2) + " mL", (blank ? "Suggested water" : "Water to add"), Math.min(1, water / 3), false);
      } else vials = vialFig("PEPTIDE", (amt > 0 ? fmt(amt, 2) : "—") + " mg", "Peptide vial", 0, true);
    } else if (c.mode === "iu") {
      const tot = num(c.iuTotal), dose = num(c.iuDose); let water = num(c.iuWater); const blank = !(water > 0);
      if (blank) { water = suggestWater(tot, dose, cap); if (water) sug = suggestHTML(tot, dose, cap, water, "iu"); }
      if (tot > 0 && water > 0 && dose > 0) {
        const r = solveIU({ totalIU: tot, waterMl: water, doseIU: dose }); units = r.units; result = { ...r, amt: tot, water, dose, mode: "iu" };
        kpis = [[fmt(r.doseMl, 3) + " mL", "Volume"], [fmt(r.iuPerUnit, 3) + " IU", "Per unit"], [fmt(r.doses, 1), "Doses / vial"], [fmt(r.conc, 2) + " IU/mL", "Concentration"]];
        math = `${fmt(tot, 2)} IU ÷ ${fmt(water, 3)} mL = <b>${fmt(r.conc, 3)} IU/mL</b><br>${fmt(dose, 3)} IU ÷ ${fmt(r.conc, 3)} IU/mL = <b>${fmt(r.doseMl, 4)} mL</b><br>${fmt(r.doseMl, 4)} mL × 100 = <b>${fmt(r.units, 2)} units</b><br>${fmt(tot, 2)} ÷ ${fmt(dose, 3)} = <b>${fmt(r.doses, 2)} doses</b>`;
        sub = fmt(dose, 3) + " IU · " + fmt(r.doseMl, 3) + " mL";
        vials = vialFig("PEPTIDE", fmt(tot, 1) + " IU", "Vial", 0, true) + vialFig("BAC WATER", fmt(water, 2) + " mL", blank ? "Suggested water" : "Water to add", Math.min(1, water / 3), false);
      }
    } else {
      const water = num(c.blendWater), u = num(c.blendUnits);
      const comps = c.blend.map(b => ({ name: b.name || "Compound", mg: num(b.mg) })).filter(b => b.mg > 0);
      if (comps.length && water > 0 && u >= 0) {
        const rows = solveBlend({ compounds: comps, waterMl: water, units: u }); units = u;
        result = { mode: "blend", rows, water, units: u, doseMl: u / 100, total: comps.reduce((a, b) => a + b.mg, 0) };
        kpis = [[fmt(u / 100, 3) + " mL", "Volume"], [fmt((water * 100) / u, 1), "Doses / vial"], [fmt(result.total, 2) + " mg", "Total in vial"], [String(rows.length), "Compounds"]];
        math = rows.map(r => `<b>${esc(r.name)}</b>: ${fmt(r.mg, 2)} mg ÷ ${fmt(water, 2)} mL = ${fmt(r.concMg, 3)} mg/mL → ${fmt(r.perUnitMcg, 2)} mcg/unit → <b>${fmt(r.doseMcg, 1)} mcg</b> in ${fmt(u, 1)} units`).join("<br>");
        sug = '<div class="list" style="margin-top:12px">' + rows.map(r => '<div class="item"><div class="grow"><div class="t">' + esc(r.name) + '</div><div class="s">' + fmt(r.perUnitMcg, 2) + ' mcg per unit</div></div><b class="glow-text" style="font:600 22px Oswald">' + fmt(r.doseMcg, 1) + ' mcg</b></div>').join("") + '</div>';
        sub = "Blend · " + rows.length + " compounds";
        vials = vialFig("BLEND", fmt(result.total, 1) + " mg", "Blend vial", 0, true) + vialFig("BAC WATER", fmt(water, 2) + " mL", "Water to add", Math.min(1, water / 3), false);
      }
    }
    if (units > cap) warn = '<div class="notice" style="margin-top:10px">⚠ This draw (' + fmt(units, 1) + ' U) exceeds a ' + cap + '-unit syringe. Use a larger syringe, more draws, or less water.</div>';
    else if (units > 0 && units < 2) warn = '<div class="notice" style="margin-top:10px">Heads up: under 2 units is hard to measure accurately. Adding more water raises the volume per dose.</div>';
    const big = $("#bigUnits", el), prev = parseFloat(big.dataset.v || 0);
    big.dataset.v = isFinite(units) ? units : 0; big.dataset.count = isFinite(units) ? units : 0; big.dataset.from = prev; big.dataset.dec = (isFinite(units) && Math.abs(units - Math.round(units)) > 0.001) ? (units < 10 ? 2 : 1) : 0;
    if (!isFinite(units)) big.textContent = "—"; else animateCounters(big.parentElement);
    $("#bigSub", el).textContent = sub;
    updateSyringe($("#syr", el), units, cap);
    $("#warnBox", el).innerHTML = warn;
    $("#kpis", el).innerHTML = kpis.map(([v, l]) => '<div class="kpi"><b>' + v + '</b><span>' + l + '</span></div>').join("");
    $("#suggest", el).innerHTML = sug;
    $$("#suggest [data-w]", el).forEach(b => b.onclick = () => { if (c.mode === "mg") { c.water = b.dataset.w; inp("water").value = c.water; } else { c.iuWater = b.dataset.w; inp("iuWater").value = c.iuWater; } update(); });
    $("#vials", el).innerHTML = vials;
    $("#mathOut", el).innerHTML = math || "Enter your values to see the math.";
    $("#solveBox", el).classList.toggle("hide", c.mode !== "mg");
    // solve-for
    if (c.mode === "mg") {
      const amt = num(c.amount), water = num(c.water) > 0 ? num(c.water) : (result && result.water), doseMg = c.doseUnit === "mcg" ? num(c.dose) / 1000 : num(c.dose);
      let out = "";
      if (c.solve === "units") out = result ? "Draw <b>" + fmt(result.units, 2) + " units</b> (" + fmt(result.doseMl, 3) + " mL) for " + fmt(num(c.dose), 3) + " " + c.doseUnit + "." : "Enter values above.";
      if (c.solve === "amount") { const u = num(c.solveUnits); out = amt > 0 && water > 0 && u >= 0 ? fmt(u, 2) + " units holds <b>" + fmt(amountForUnits({ total: amt, waterMl: water, units: u }) * 1000, 2) + " mcg</b> (" + fmt(amountForUnits({ total: amt, waterMl: water, units: u }), 4) + " mg)." : "Enter mg, water and units."; }
      if (c.solve === "water") { const t = num(c.solveTarget); const w = waterForUnits({ total: amt, dose: doseMg, units: t }); out = amt > 0 && doseMg > 0 && t > 0 ? "Add <b>" + fmt(w, 3) + " mL</b> of water so " + fmt(num(c.dose), 3) + " " + c.doseUnit + " = " + fmt(t, 1) + " units." : "Enter mg, dose and target units."; }
      $("#solveOut", el).innerHTML = out;
    }
    persist();
  }
  function suggestHTML(total, dose, cap, water, mode) {
    const opts = WATER_CANDIDATES.map(w => ({ w, u: (dose / (total / w)) * 100 })).filter(o => o.u <= cap);
    return '<div class="notice blue" style="margin-top:12px"><b>Suggested mix:</b> add ' + fmt(water, 2) + ' mL so each dose is ' + fmt((dose / (total / water)) * 100, 1) + ' units. Tap another amount to compare:<div class="chips" style="margin-top:10px">' +
      opts.map(o => '<button class="chip' + (o.w === water ? " on" : "") + '" data-w="' + o.w + '">' + o.w + ' mL · ' + fmt(o.u, 1) + 'U</button>').join("") + '</div></div>';
  }
  const vialFig = (label, amount, cap, fill, powder) => '<figure>' + vialSVG({ label, amount, fill, powder, cap: powder ? "#c8102e" : "#1e5bff" }) + '<figcaption>' + cap + '<b>' + amount + '</b></figcaption></figure>';

  // wire
  $$("#modeSeg button", el).forEach(b => b.onclick = () => setMode(b.dataset.m));
  $$("#unitSeg button", el).forEach(b => b.onclick = () => { if (c.doseUnit !== b.dataset.u) { const d = num(c.dose); if (d > 0) c.dose = String(b.dataset.u === "mg" ? d / 1000 : d * 1000); inp("dose").value = c.dose; } c.doseUnit = b.dataset.u; dosePresets(); update(); });
  $$("#solveSeg button", el).forEach(b => b.onclick = () => { c.solve = b.dataset.s; solveInputs(); update(); });
  $$("[data-chips]", el).forEach(row => { const key = row.dataset.chips; if (key === "dose") return;
    $$(".chip", row).forEach(ch => ch.onclick = () => { if (key === "cap") c.cap = +ch.dataset.v; else { c[key] = ch.dataset.v; const i = inp(key); if (i) i.value = c[key]; } update(); }); });
  [["name", "name"], ["nameIU", "name"], ["amount", "amount"], ["water", "water"], ["dose", "dose"], ["iuTotal", "iuTotal"], ["iuWater", "iuWater"], ["iuDose", "iuDose"], ["blendWater", "blendWater"], ["blendUnits", "blendUnits"]]
    .forEach(([id, key]) => { const i = inp(id); if (i) i.oninput = () => { c[key] = i.value; if (id === "name") inp("nameIU").value = i.value; if (id === "nameIU") inp("name").value = i.value; update(); }; });
  $("#addBlend", el).onclick = () => { c.blend.push({ name: "", mg: "" }); blendRows(); update(); };
  $("#resetCalc", el).onclick = () => { Object.assign(c, { name: "", lib: "", amount: "", water: "", dose: "", iuTotal: "", iuWater: "", iuDose: "", blend: [{ name: "", mg: "" }], blendWater: "", blendUnits: "" }); store.set({ calc: c }); calcTab(el, {}); };
  $("#saveVial", el).onclick = () => { if (!auth.unlocked()) { location.hash = "#/signin"; return; } saveVialSheet(c, result); };
  const lp = $("#libPick", el); if (lp) lp.onchange = (ev) => { const e = LIBRARY[+ev.target.value]; if (ev.target.value !== "" && e) pickLib(e); else { c.lib = ""; update(); } };
  $("#addPlan", el).onclick = () => {
    if (!auth.unlocked()) { location.hash = "#/signin"; return; }
    if (!result || !(result.units >= 0)) { toast("Enter complete values first"); return; }
    const e = linkedLib();
    reviewSheet(itemFromCalc(c, result, e), { title: "Add to Planner", cycleDays: e ? libDefaults(e).cycleDays : null });
  };
  dosePresets(); blendRows(); solveInputs(); setMode(c.mode);
}

function saveVialSheet(c, r) {
  if (!r) { toast("Enter complete values first"); return; }
  const s = store.get();
  const defName = c.mode === "blend" ? r.rows.map(x => x.name).join(" + ") : (c.name || "Peptide");
  sheet(`<h3 class="h2">Save vial</h3><p class="muted small">Adds this mix to your Vial Vault so you can track remaining doses.</p>
   <label class="f">Label</label><input class="in" id="svName" value="${esc(defName)}">
   <label class="f">Mixed on</label><input class="in" type="date" id="svDate" value="${todayISO()}">
   ${s.water.length ? '<label class="f">Take water from stock</label><select class="in" id="svWater"><option value="">Don\'t deduct</option>' + s.water.map(w => '<option value="' + w.id + '">' + esc(w.label) + ' · ' + fmt(w.remaining, 2) + ' mL left</option>').join("") + '</select>' : ''}
   <div class="row" style="margin-top:16px"><button class="btn primary" id="svGo">${icon("check")} Save</button><button class="btn ghost" data-close>Cancel</button></div>`, (card, close) => {
    $("#svGo", card).onclick = () => {
      const unitLabel = r.mode === "iu" ? "IU" : "mg";
      const vial = { id: uid(), name: $("#svName", card).value || defName, mode: r.mode, amount: r.mode === "blend" ? r.total : r.amt, unitLabel, water: r.water,
        conc: r.mode === "blend" ? r.total / r.water : r.amt / r.water, doseMl: r.doseMl, units: r.mode === "blend" ? r.units : r.units,
        doseLabel: r.mode === "mg" ? fmt(num(c.dose), 3) + " " + c.doseUnit : r.mode === "iu" ? fmt(r.dose, 3) + " IU" : fmt(r.units, 1) + " U blend",
        compounds: r.mode === "blend" ? r.rows.map(x => ({ name: x.name, mg: x.mg })) : null, remainingMl: r.water, mixed: $("#svDate", card).value, created: Date.now() };
      const wsel = $("#svWater", card)?.value;
      store.set(st => { const water = st.water.map(w => w.id === wsel ? { ...w, remaining: Math.max(0, w.remaining - r.water) } : w); return { vials: [vial, ...st.vials], water }; });
      close(); toast("Saved to Vial Vault 💉");
    };
  });
}

/* ================= VIALS ================= */
function vialsTab(el) {
  const s = store.get();
  const sealed = sealedTotal();
  const cdTag = (v) => { const st = mixedStatus(v); if (!st) return '<span class="tag">No mix date</span>';
    return '<span class="tag cd ' + st.level + '">' + (st.level === "expired" ? "⚠ " : st.level === "warn" ? "⏳ " : "") + esc(st.label) + '</span>'; };
  const vrow = (v) => { const dosesLeft = vialDosesLeft(v), total = v.doseMl > 0 ? v.water / v.doseMl : 0, pct = total ? dosesLeft / total : 0, st = mixedStatus(v);
    return '<div class="item" style="align-items:flex-start">' + ico("vial") + '<div class="grow"><div class="row between" style="gap:8px"><div class="t">' + esc(v.name) + '</div><span class="tag' + (pct < .2 ? " red" : "") + '">' + fmt(dosesLeft, 1) + ' doses left</span></div>'
     + '<div class="s">' + fmt(v.amount, 2) + ' ' + v.unitLabel + ' + ' + fmt(v.water, 2) + ' mL · ' + fmt(v.units, 1) + ' U per ' + esc(v.doseLabel) + (v.mixed ? ' · mixed ' + prettyDate(v.mixed) : '') + '</div>'
     + '<div class="row" style="margin:8px 0 2px;gap:8px">' + cdTag(v) + '</div>'
     + (st ? '<div class="bar cdbar ' + st.level + '" style="margin:8px 0 4px" title="28-day window"><i style="width:' + Math.round(st.pct * 100) + '%"></i></div>' : '')
     + '<div class="bar" style="margin:6px 0 8px"><i class="' + (pct < .2 ? "low" : "") + '" style="width:' + Math.round(pct * 100) + '%"></i></div>'
     + '<div class="row"><button class="btn sm" data-use="' + v.id + '">−1 dose</button><button class="btn sm ghost" data-add="' + v.id + '">+1</button><button class="btn sm ghost" data-mixnow="' + v.id + '">Mixed today</button><button class="btn sm ghost" data-del="' + v.id + '" aria-label="Delete">' + icon("trash") + '</button></div></div></div>'; };
  const irow = (i) => { const st = invStats(i);
    const left = st.total != null ? '≈ ' + fmt(st.total, 0) + ' doses on hand' : 'Mix one to see doses left';
    return '<div class="item inv" style="align-items:flex-start">' + ico("vial") + '<div class="grow"><div class="row between" style="gap:8px"><div class="t">' + esc(i.name) + '</div><span class="tag' + ((+i.count || 0) <= 2 ? " red" : "") + '">' + (+i.count || 0) + ' sealed</span></div>'
     + '<div class="s">' + (i.code ? esc(i.code) + ' · ' : '') + esc(invLabel(i)) + (st.open ? ' · ' + st.open + ' mixed' : '') + ' · ' + left + '</div>'
     + (i.note ? '<div class="s" style="color:#ffd48a;margin-top:4px">' + esc(i.note) + '</div>' : '')
     + '<div class="row" style="margin-top:10px"><button class="btn sm primary" data-imix="' + i.id + '"' + ((+i.count || 0) < 1 ? ' disabled' : '') + '>Mix one</button><button class="btn sm ghost" data-iminus="' + i.id + '">−1</button><button class="btn sm ghost" data-iplus="' + i.id + '">+1</button><button class="btn sm ghost" data-iedit="' + i.id + '">Edit</button></div></div></div>'; };
  const wrow = (w) => { const days = w.opened ? Math.floor((Date.now() - new Date(w.opened + "T12:00:00")) / 864e5) : null;
    return '<div class="item">' + ico("water") + '<div class="grow"><div class="t">' + esc(w.label) + '</div><div class="s">' + fmt(w.remaining, 2) + ' / ' + fmt(w.ml, 2) + ' mL' + (days != null ? ' · opened ' + days + ' days ago' : '') + (days != null && days >= 28 ? ' · <span class="red">past 28 days</span>' : '') + '</div>'
    + '<div class="bar" style="margin-top:8px"><i style="width:' + Math.round((w.remaining / w.ml) * 100) + '%"></i></div></div><button class="btn sm ghost" data-wdel="' + w.id + '">' + icon("trash") + '</button></div>'; };
  const vialsSorted = s.vials.slice().sort((x, y) => { const a = mixedStatus(x), b = mixedStatus(y); return (a ? a.left : 99) - (b ? b.left : 99); });
  el.innerHTML = '<div class="card"><div class="row between" style="align-items:flex-start;gap:10px"><div class="card-title" style="margin:0">' + ico("vial") + '<div><h3 class="h3">My vials</h3><div class="muted small">' + s.inventory.length + ' kinds · ' + sealed + ' sealed vials · boxes of 10</div></div></div>'
    + '<div class="row" style="gap:6px">' + '<button class="btn sm" id="iNew">' + icon("plus") + ' Add</button></div></div>'
    + '<input class="in" id="iQ" placeholder="Search my vials…" style="margin:12px 0">'
    + '<div class="list" id="iList"></div></div>'
    + '<div class="grid g2" style="margin-top:14px;align-items:start">'
    + '<div class="card"><div class="card-title">' + ico("flask") + '<div><h3 class="h3">Mixed vials</h3><div class="muted small">28-day countdown from the day you mixed it</div></div></div>'
    + '<div class="list" id="vList"></div></div>'
    + '<div class="card"><div class="card-title">' + ico("water") + '<div><h3 class="h3">BAC water stock</h3><div class="muted small">Track bottles and their 28-day open window</div></div></div>'
    + '<div class="list">' + (s.water.length ? s.water.map(wrow).join("") : '<div class="empty">No water bottles tracked.</div>') + '</div>'
    + '<div class="grid g3" style="margin-top:12px;grid-template-columns:2fr 1fr"><input class="in" id="wLabel" placeholder="Label (e.g. BAC water #1)"><input class="in" id="wMl" inputmode="decimal" placeholder="mL" value="30"></div>'
    + '<label class="f">Opened on (optional)</label><input class="in" type="date" id="wOpen">'
    + '<button class="btn primary block" id="wAdd" style="margin-top:12px">' + icon("plus") + ' Add bottle</button></div></div>';
  const drawInv = () => { const q = ($("#iQ", el).value || "").toLowerCase();
    const items = s.inventory.filter(i => !q || (i.name + " " + i.code + " " + (i.note || "")).toLowerCase().includes(q));
    batched($("#iList", el), items, irow, { empty: s.inventory.length ? '<div class="empty">No match.</div>' : '<div class="empty">No vials yet. Tap <b>Add</b> to add your first vial.</div>' }); };
  $("#iQ", el).oninput = drawInv; drawInv();
  batched($("#vList", el), vialsSorted, vrow, { empty: '<div class="empty">No mixed vials yet. Tap <b>Mix one</b> above or save a mix from the calculator.</div>' });
  const redraw = () => vialsTab(el);
  const adj = (id, d) => store.set(st => ({ vials: st.vials.map(v => v.id === id ? { ...v, remainingMl: Math.max(0, Math.min(v.water, v.remainingMl + d * v.doseMl)) } : v) }));
  const iadj = (id, d) => store.set(st => ({ inventory: st.inventory.map(i => i.id === id ? { ...i, count: Math.max(0, (+i.count || 0) + d) } : i) }));
  el.onclick = (e) => { const b = e.target.closest("button"); if (!b || !el.contains(b)) return; const d = b.dataset;
    if (d.use) { adj(d.use, -1); redraw(); } else if (d.add) { adj(d.add, 1); redraw(); }
    else if (d.mixnow) { store.set(st => ({ vials: st.vials.map(v => v.id === d.mixnow ? { ...v, mixed: todayISO() } : v) })); toast("Countdown restarted: 28 days"); redraw(); }
    else if (d.del) { if (confirm("Delete this vial?")) { store.set(st => ({ vials: st.vials.filter(v => v.id !== d.del) })); redraw(); } }
    else if (d.wdel) { store.set(st => ({ water: st.water.filter(v => v.id !== d.wdel) })); redraw(); }
    else if (d.iminus) { iadj(d.iminus, -1); redraw(); } else if (d.iplus) { iadj(d.iplus, 1); redraw(); }
    else if (d.iedit) invEditSheet(store.get().inventory.find(i => i.id === d.iedit), redraw);
    else if (d.imix) mixSheet(store.get().inventory.find(i => i.id === d.imix), redraw);
  };
  $("#iNew", el).onclick = () => invEditSheet(null, redraw);
  $("#wAdd", el).onclick = () => { const ml = num($("#wMl", el).value); if (!(ml > 0)) return toast("Enter mL");
    store.set(st => ({ water: [...st.water, { id: uid(), label: $("#wLabel", el).value || "BAC water", ml, remaining: ml, opened: $("#wOpen", el).value || "" }] })); redraw(); toast("Bottle added"); };
}
function invEditSheet(item, done) {
  const i = item || { code: "", name: "", strength: "", unit: "mg", count: 10, note: "" };
  sheet('<h3 class="h2">' + (item ? "Edit vial" : "Add vial") + '</h3>'
   + '<div class="grid" style="grid-template-columns:1fr 2fr;gap:10px"><div><label class="f">Code</label><input class="in" id="ieC" value="' + esc(i.code) + '"></div><div><label class="f">Name</label><input class="in" id="ieN" value="' + esc(i.name) + '" placeholder="e.g. BPC-157"></div></div>'
   + '<div class="grid" style="grid-template-columns:1fr 1fr 1fr;gap:10px"><div><label class="f">Strength</label><input class="in" id="ieS" inputmode="decimal" value="' + esc(i.strength) + '" placeholder="blank"></div><div><label class="f">Unit</label><select class="in" id="ieU"><option' + (i.unit !== "IU" ? " selected" : "") + '>mg</option><option' + (i.unit === "IU" ? " selected" : "") + '>IU</option></select></div><div><label class="f">Sealed vials</label><input class="in" id="ieK" inputmode="numeric" value="' + esc(i.count) + '"></div></div>'
   + '<label class="f">Note</label><input class="in" id="ieO" value="' + esc(i.note || "") + '" placeholder="Optional">'
   + '<div class="row" style="margin-top:16px"><button class="btn primary" id="ieGo">' + icon("check") + ' Save</button>' + (item ? '<button class="btn redbtn" id="ieDel">' + icon("trash") + ' Delete</button>' : '') + '<button class="btn ghost" data-close>Cancel</button></div>', (card, close) => {
    $("#ieGo", card).onclick = () => { const name = $("#ieN", card).value.trim(); if (!name) return toast("Enter a name");
      const sv = $("#ieS", card).value.trim(), rec = { code: $("#ieC", card).value.trim(), name, strength: sv === "" ? "" : (num(sv) > 0 ? num(sv) : ""), unit: $("#ieU", card).value, count: Math.max(0, Math.round(num($("#ieK", card).value) || 0)), note: $("#ieO", card).value.trim() };
      store.set(st => ({ inventory: item ? st.inventory.map(x => x.id === item.id ? { ...x, ...rec } : x) : [...st.inventory, { id: uid(), added: Date.now(), ...rec }] }));
      close(); toast("Saved"); done(); };
    const del = $("#ieDel", card); if (del) del.onclick = () => { if (confirm("Delete " + i.name + "?")) { store.set(st => ({ inventory: st.inventory.filter(x => x.id !== item.id) })); close(); done(); } };
  });
}
function mixSheet(item, done) {
  const s = store.get(), cap = (s.calc && s.calc.cap) || 100, iu = item.unit === "IU";
  sheet('<h3 class="h2">Mix a vial</h3><p class="muted small">Takes 1 sealed ' + esc(item.name) + ' and starts its 28-day countdown.</p>'
   + '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Vial strength (' + (iu ? "IU" : "mg") + ')</label><input class="in" id="mxS" inputmode="decimal" value="' + esc(item.strength) + '" placeholder="Required"></div><div><label class="f">BAC water (mL)</label><input class="in" id="mxW" inputmode="decimal" value="2"></div></div>'
   + '<div class="grid" style="grid-template-columns:2fr 1fr;gap:10px"><div><label class="f">Your dose</label><input class="in" id="mxD" inputmode="decimal" placeholder="e.g. ' + (iu ? "250" : "250") + '"></div><div><label class="f">Unit</label><select class="in" id="mxU">' + (iu ? '<option>IU</option>' : '<option>mcg</option><option>mg</option>') + '</select></div></div>'
   + '<label class="f">Mixed on</label><input class="in" type="date" id="mxT" value="' + todayISO() + '">'
   + '<div class="result-hero" style="margin-top:14px;padding:12px"><div class="row between"><div class="big-units" style="font-size:40px"><span id="mxUn">—</span><small>UNITS</small></div><div class="muted small" id="mxSub" style="text-align:right">' + cap + '-unit syringe</div></div><div class="syringe-wrap" id="mxSyr">' + syringeSVG(cap) + '</div></div>'
   + '<div class="row" style="margin-top:14px"><button class="btn primary" id="mxGo">' + icon("check") + ' Mix it</button><button class="btn ghost" data-close>Cancel</button></div>', (card, close) => {
    let r = null;
    const calc = () => { const amt = num($("#mxS", card).value), w = num($("#mxW", card).value), d = num($("#mxD", card).value), u = $("#mxU", card).value;
      r = null;
      if (amt > 0 && w > 0 && d > 0) r = iu ? solveIU({ totalIU: amt, waterMl: w, doseIU: d }) : solveMg({ amountMg: amt, waterMl: w, doseMg: u === "mcg" ? d / 1000 : d });
      $("#mxUn", card).textContent = r ? fmt(r.units, r.units < 10 ? 2 : 1) : "—";
      $("#mxSub", card).innerHTML = r ? fmt(r.doses, 1) + " doses per vial<br>" + cap + "-unit syringe" : cap + "-unit syringe";
      updateSyringe($("#mxSyr", card), r ? r.units : NaN, cap); };
    ["mxS", "mxW", "mxD", "mxU"].forEach(id => { $("#" + id, card).oninput = calc; $("#" + id, card).onchange = calc; }); calc();
    $("#mxGo", card).onclick = () => { if (!r) return toast("Enter strength, water and dose");
      const amt = num($("#mxS", card).value), w = num($("#mxW", card).value), d = num($("#mxD", card).value), u = $("#mxU", card).value;
      const vial = { id: uid(), name: item.name, mode: iu ? "iu" : "mg", amount: amt, unitLabel: iu ? "IU" : "mg", water: w, conc: amt / w, doseMl: r.doseMl, units: r.units,
        doseLabel: fmt(d, 3) + " " + u, compounds: null, remainingMl: w, mixed: $("#mxT", card).value || todayISO(), created: Date.now(), inventoryId: item.id };
      store.set(st => ({ vials: [vial, ...st.vials], inventory: st.inventory.map(x => x.id === item.id ? { ...x, count: Math.max(0, (+x.count || 0) - 1), strength: x.strength === "" || x.strength == null ? amt : x.strength } : x) }));
      close(); toast(item.name + " mixed · 28-day countdown started"); done(); };
  });
}

/* ================= TRACKER ================= */
function trackerTab(el, query = {}) {
  const s = store.get();
  el.innerHTML = '<div class="grid g2">'
  + '<div class="card"><div class="card-title">' + ico("log") + '<h3 class="h3">Log entry</h3></div>'
  + '<label class="f">Compound</label><input class="in" id="tC" list="tCList" placeholder="Compound name"><datalist id="tCList">' + [...new Set(s.inventory.map(i => i.name).concat(s.vials.map(v => v.name), s.logs.map(l => l.compound)))].map(n => '<option value="' + esc(n) + '">').join("") + '</datalist>'
  + '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Amount</label><input class="in" id="tA" inputmode="decimal"></div>'
  + '<div><label class="f">Unit</label><select class="in" id="tU"><option>mcg</option><option>mg</option><option>mL</option><option>IU</option><option>units</option></select></div></div>'
  + '<label class="f">Date & time</label><input class="in" type="datetime-local" id="tT" value="' + nowLocal() + '">'
  + '<label class="f">Injection site <span class="muted">· tap the body map</span></label><div id="tMap"></div>'
  + '<label class="f">Notes</label><textarea class="in" id="tN" placeholder="Optional"></textarea>'
  + '<label class="f">Deduct from vial (optional)</label><select class="in" id="tV"><option value="">Don\'t deduct</option>' + s.vials.map(v => '<option value="' + v.id + '">' + esc(v.name) + ' · ' + esc(v.doseLabel) + ' · ' + fmt(vialDosesLeft(v), 1) + ' left</option>').join("") + '</select>'
  + '<button class="btn primary block" id="tGo" style="margin-top:14px">' + icon("check") + ' Log dose</button></div>'
  + '<div class="grid" style="gap:14px;align-content:start">'
  + '<div class="card"><div class="card-title">' + ico("shield") + '<div><h3 class="h3">Site rotation</h3><div class="muted small">Suggested next: <b class="blue">' + esc(suggestSite()) + '</b></div></div></div><div class="list" id="tRecent"></div></div>'
  + '<div class="card"><div class="row between"><div class="card-title" style="margin:0">' + ico("clock") + '<h3 class="h3">History</h3></div><button class="btn sm" id="tCsv">' + icon("download") + ' CSV</button></div>'
  + '<input class="in" id="tQ" placeholder="Search history…" style="margin:12px 0"><div class="list" id="tList"></div></div></div></div>';
  let site = suggestSite();
  mountBodyMap($("#tMap", el), { value: site, onChange: v => site = v });
  const rec = recentSites(6);
  $("#tRecent", el).innerHTML = rec.length ? rec.map(l => '<div class="item"><div class="grow"><div class="t">' + esc(normSite(l.site)) + '</div><div class="s">' + new Date(l.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + ' · ' + esc(l.compound) + '</div></div></div>').join("") : '<div class="empty">No sites logged yet.</div>';
  const list = () => { const q = $("#tQ", el).value.toLowerCase(); const logs = store.get().logs.filter(l => !q || JSON.stringify(l).toLowerCase().includes(q));
    batched($("#tList", el), logs, l => '<div class="item"><div class="grow"><div class="t">' + esc(l.compound) + ' · <span class="blue">' + fmt(l.amount, 3) + ' ' + esc(l.unit) + '</span></div><div class="s">' + new Date(l.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) + (l.site ? " · " + esc(normSite(l.site)) : "") + (l.notes ? " · " + esc(l.notes) : "") + '</div></div><button class="btn sm ghost" data-ld="' + l.id + '">' + icon("trash") + '</button></div>', { empty: '<div class="empty">No entries yet.</div>' }); };
  $("#tList", el).onclick = (e) => { const b = e.target.closest("[data-ld]"); if (b && confirm("Delete this entry? The dose goes back into its vial.")) { undoLog(b.dataset.ld); list(); } };
  $("#tQ", el).oninput = list; list();
  $("#tV", el).onchange = () => { const v = store.get().vials.find(x => x.id === $("#tV", el).value); if (v && !$("#tC", el).value) $("#tC", el).value = v.name; };
  $("#tC", el).onchange = () => { if ($("#tV", el).value) return; const v = activeVialFor({ compound: $("#tC", el).value }); if (v) $("#tV", el).value = v.id; };
  $("#tGo", el).onclick = () => {
    const amount = num($("#tA", el).value), compound = $("#tC", el).value.trim(); if (!compound || !(amount > 0)) return toast("Enter compound and amount");
    logDose({ compound, amount, unit: $("#tU", el).value, at: $("#tT", el).value || nowLocal(), site, notes: $("#tN", el).value.trim(), vialId: $("#tV", el).value });
    toast("Dose logged ✔"); trackerTab(el);
  };
  el.insertAdjacentHTML("beforeend", weightSection());
  bindWeight(el, () => trackerTab(el, query));
  handleWeightQuery(el, query, () => trackerTab(el, {}));
  $("#tCsv", el).onclick = () => { const rows = [["date_time", "compound", "amount", "unit", "site", "notes"]].concat(store.get().logs.map(l => [l.at, l.compound, l.amount, l.unit, normSite(l.site), l.notes]));
    download("american-peptides-log.csv", rows.map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n"), "text/csv"); };
}

/* ================= REMINDERS ================= */
function remindersTab(el) {
  const s = store.get(), st = notifState();
  const names = [...new Set(s.inventory.map(i => i.name).concat(s.vials.map(v => v.name)))];
  const permBox = st === "native" || st === "granted" ? '<div class="notice blue">🔔 Notifications are on. You\'ll get an alert at each reminder time' + (st === "granted" ? ' while the app is open or recently used' : '') + '.</div>'
    : st === "denied" ? '<div class="notice">Notifications are blocked for this site. Reminders will show inside the app. To allow alerts, turn them on in your phone\'s Settings.</div>'
    : st === "unsupported" ? '<div class="notice">This browser can\'t show notifications' + (isStandalone() ? '' : '. On iPhone, add American Peptides to your Home Screen (Share → Add to Home Screen) and open it from there') + '. Reminders still show inside the app.</div>'
    : '<div class="notice blue row between" style="gap:10px"><span>Turn on alerts so reminders pop up at dose time.</span><button class="btn sm primary" id="rPerm">' + icon("bell") + ' Turn on</button></div>';
  el.innerHTML = permBox + '<div class="grid g2" style="margin-top:14px;align-items:start">'
  + '<div class="card"><div class="card-title">' + ico("bell") + '<h3 class="h3">New reminder</h3></div>'
  + '<label class="f">Peptide</label><input class="in" id="rC" list="rCList" placeholder="e.g. BPC-157"><datalist id="rCList">' + names.map(n => '<option value="' + esc(n) + '">').join("") + '</datalist>'
  + '<div class="grid" style="grid-template-columns:2fr 1fr;gap:10px"><div><label class="f">Dose</label><input class="in" id="rA" inputmode="decimal" placeholder="e.g. 250"></div><div><label class="f">Unit</label><select class="in" id="rU"><option>mcg</option><option>mg</option><option>IU</option><option>units</option><option>mL</option></select></div></div>'
  + '<label class="f">Days</label><div class="daychips" id="rDays">' + DOW.map((d, i) => '<button type="button" class="chip on" data-d="' + i + '">' + d + '</button>').join("") + '</div>'
  + '<div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn sm ghost" data-preset="all">Every day</button><button type="button" class="btn sm ghost" data-preset="wk">Weekdays</button><button type="button" class="btn sm ghost" data-preset="mwf">M · W · F</button></div>'
  + '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Time</label><input class="in" type="time" id="rT" value="08:00"></div><div><label class="f">2nd time <span class="muted">· optional</span></label><input class="in" type="time" id="rT2"></div></div>'
  + '<button class="btn primary block" id="rGo" style="margin-top:14px">' + icon("plus") + ' Save reminder</button></div>'
  + '<div class="card"><div class="row between" style="align-items:flex-start;gap:8px"><div class="card-title" style="margin:0">' + ico("clock") + '<div><h3 class="h3">Your reminders</h3><div class="muted small">Due doses show on Home with a Log it button</div></div></div>'
  + '<button class="btn sm" id="rIcs">' + icon("cal") + ' Add to iPhone Calendar (.ics)</button></div>'
  + '<div class="muted small" id="rSyncNote" style="margin-top:8px"></div><div class="list" id="rList" style="margin-top:10px"></div></div></div>';
  const days = Array(7).fill(true);
  const paintDays = () => $$("#rDays .chip", el).forEach(c => c.classList.toggle("on", days[+c.dataset.d]));
  $$("#rDays .chip", el).forEach(c => c.onclick = () => { days[+c.dataset.d] = !days[+c.dataset.d]; paintDays(); });
  $$("[data-preset]", el).forEach(b => b.onclick = () => { const p = b.dataset.preset; for (let i = 0; i < 7; i++) days[i] = p === "all" ? true : p === "wk" ? i < 5 : [0, 2, 4].includes(i); paintDays(); });
  // Hint the dose from the mixed vial (placeholder only, so typing never appends to it)
  $("#rC", el).onchange = () => { const v = activeVialFor({ compound: $("#rC", el).value }), a = $("#rA", el); a.dataset.hint = ""; a.placeholder = "e.g. 250";
    if (v) { const m = String(v.doseLabel).match(/^([\d.,]+)\s*(mcg|mg|IU)/); if (m) { a.placeholder = m[1] + " (from your vial)"; a.dataset.hint = m[1]; if (!a.value) $("#rU", el).value = m[2]; } } };
  const draw = () => { const rs = store.get().reminders;
    const sn = $("#rSyncNote", el); if (sn) sn.textContent = rs.some(r => r.source === "planner") ? "↻ Reminders marked “Synced from Planner” update automatically when you change your Planner." : "";
    batched($("#rList", el), rs, r => '<div class="item" style="align-items:flex-start' + (r.enabled === false ? ';opacity:.55' : '') + '">' + ico("bell") + '<div class="grow"><div class="t">' + esc(r.compound) + (r.amount ? ' · <span class="blue">' + esc(doseText(r)) + '</span>' : '') + (unitsText(r) ? ' · <span class="blue">' + esc(unitsText(r)) + '</span>' : '') + '</div><div class="s">' + esc(daysText(r.days)) + ' · ' + r.times.filter(Boolean).join(" & ") + '</div>'
      + (r.source === "planner" ? '<div style="margin-top:6px"><span class="tag sync-tag">↻ Synced from Planner</span></div>' : '')
      + '<div class="row" style="margin-top:8px"><button class="btn sm ghost" data-rtog="' + r.id + '">' + (r.enabled === false ? "Turn on" : "Pause") + '</button><button class="btn sm ghost" data-rdel="' + r.id + '">' + icon("trash") + '</button></div></div></div>', { empty: '<div class="empty">No reminders yet.</div>' }); };
  $("#rList", el).onclick = (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.rtog) { const r = store.get().reminders.find(x => x.id === b.dataset.rtog); updateReminder(r.id, { enabled: r.enabled === false }); draw(); }
    if (b.dataset.rdel) { const r = store.get().reminders.find(x => x.id === b.dataset.rdel);
      if (r && r.source === "planner") { if (confirm(r.compound + " is synced from your Planner. Remove it from the Planner too?")) { store.set(st => ({ planner: st.planner ? { ...st.planner, items: (st.planner.items || []).filter(it => it.id !== r.plannerItemId && String(it.name || "").trim().toLowerCase() !== String(r.compound).trim().toLowerCase()) } : st.planner })); syncPlannerReminders(); draw(); } }
      else if (confirm("Delete this reminder?")) { deleteReminder(b.dataset.rdel); draw(); } } };
  draw();
  $("#rGo", el).onclick = () => { const compound = $("#rC", el).value.trim(); if (!compound) return toast("Enter a peptide"); if (!days.some(Boolean)) return toast("Pick at least one day");
    const inv = store.get().inventory.find(i => i.name.toLowerCase() === compound.toLowerCase());
    addReminder({ compound, amount: num($("#rA", el).value) || num($("#rA", el).dataset.hint) || 0, unit: $("#rU", el).value, days: days.slice(), times: [$("#rT", el).value || "08:00", $("#rT2", el).value].filter(Boolean), invId: inv ? inv.id : "" });
    toast("Reminder saved 🔔"); remindersTab(el); };
  $("#rIcs", el).onclick = async () => {
    syncPlannerReminders();
    const rs = store.get().reminders.filter(r => r.enabled !== false && (r.days || []).some(Boolean)); if (!rs.length) return toast("No active reminders to export");
    const lead = store.get().settings.reminderMin ?? 10, alarms = [...new Set([lead > 0 ? lead : 10, 0])], today = todayISO(), evs = [];
    rs.forEach(r => { const days = r.days.map(Boolean), byday = days.map((d, i) => d ? BYDAY[i] : null).filter(Boolean).join(",");
      const dose = doseText(r), un = unitsText(r), detail = [dose, un ? "draw " + un : ""].filter(Boolean).join(" · ");
      (r.times || []).filter(Boolean).forEach((t, k) => evs.push({ uid: "rem-" + r.id + "-" + k, date: firstOn(r.planStart && r.planStart > today ? r.planStart : today, days), time: t,
        title: r.compound + (detail ? " · " + detail : ""), desc: r.compound + (detail ? ": " + detail : "") + " · " + daysText(r.days) + " · amcpep.com", alarmText: "Time for " + r.compound + (detail ? " · " + detail : ""),
        rrule: "FREQ=WEEKLY;BYDAY=" + byday + (r.planEnd ? ";UNTIL=" + r.planEnd.replace(/-/g, "") + "T235900" : ""), alarms })); });
    const res = await shareICS("american-peptides-reminders.ics", buildICS(evs, "American Peptides Reminders"));
    if (res !== "cancelled") toast("Calendar file ready · with reminder alerts 🔔");
  };
  const pb = $("#rPerm", el); if (pb) pb.onclick = async () => { const r = await requestNotif(); toast(r === "granted" ? "Alerts on 🔔" : "Alerts not allowed. Reminders will show in the app."); remindersTab(el); };
}

/* ================= SCHEDULE ================= */
function scheduleTab(el) {
  let cur = new Date(); cur.setDate(1); let sel = todayISO();
  const draw = () => {
    const s = store.get(), y = cur.getFullYear(), m = cur.getMonth(), first = new Date(y, m, 1), startDow = (first.getDay() + 6) % 7, today = todayISO();
    const cells = []; for (let i = 0; i < 42; i++) { const d = new Date(y, m, 1 - startDow + i); const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); cells.push({ iso, day: d.getDate(), other: d.getMonth() !== m }); }
    const byDay = {}; s.schedule.forEach(x => (byDay[x.date] ||= []).push(x));
    const dayItems = (byDay[sel] || []).sort((a, b) => a.time.localeCompare(b.time));
    el.innerHTML = `<div class="grid g2">
     <div class="card"><div class="row between" style="margin-bottom:12px"><button class="icon-btn" id="pm">${icon("back")}</button><h3 class="h3">${first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3><button class="icon-btn" id="nm">${icon("arrow")}</button></div>
      <div class="cal">${["M", "T", "W", "T", "F", "S", "S"].map(d => '<div class="dow">' + d + '</div>').join("")}
      ${cells.map(c => '<button data-d="' + c.iso + '" class="' + [c.other ? "other" : "", c.iso === today ? "today" : "", c.iso === sel ? "sel" : ""].join(" ") + '">' + c.day + '<span class="dots">' + (byDay[c.iso] || []).slice(0, 4).map(x => '<i class="d-' + x.status + '"></i>').join("") + '</span></button>').join("")}</div>
      <div class="row small muted" style="margin-top:12px;gap:14px"><span><i class="dots" style="display:inline-flex"><i class="d-scheduled"></i></i> Scheduled</span><span><i class="dots" style="display:inline-flex"><i class="d-done"></i></i> Done</span><span><i class="dots" style="display:inline-flex"><i class="d-skipped"></i></i> Skipped</span></div>
      <div class="row" style="margin-top:14px"><label class="f" style="margin:0">Reminder</label><select class="in" id="rem" style="width:auto">${[0, 5, 15, 30, 60].map(v => '<option value="' + v + '"' + (v === (s.settings.reminderMin ?? 15) ? " selected" : "") + '>' + (v ? v + " min before" : "At time") + '</option>').join("")}</select><button class="btn sm primary" id="ics">${icon("cal")} Export .ics</button></div>
      ${s.stacks.find(x => x.id === s.activeStackId) ? '<button class="btn sm block" id="fromStack" style="margin-top:10px">' + icon("stack") + ' Fill from active stack</button>' : ''}
     </div>
     <div class="card"><h3 class="h3">${prettyDate(sel)}</h3>
      <div class="list" style="margin:12px 0">${dayItems.length ? dayItems.map(x => `<div class="item"><span class="dots"><i class="d-${x.status}"></i></span><div class="grow"><div class="t">${esc(x.compound)} · ${fmt(x.amount, 3)} ${esc(x.unit)}</div><div class="s">${x.time} · ${x.status}</div></div>
        <button class="btn sm" data-st="done" data-id="${x.id}">✔</button><button class="btn sm ghost" data-st="skipped" data-id="${x.id}">Skip</button><button class="btn sm ghost" data-del="${x.id}">${icon("trash")}</button></div>`).join("") : '<div class="empty">Nothing scheduled.</div>'}</div>
      <div class="grid" style="grid-template-columns:2fr 1fr;gap:10px"><input class="in" id="sC" placeholder="Compound"><input class="in" id="sT" type="time" value="08:00"></div>
      <div class="grid" style="grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:10px"><input class="in" id="sA" inputmode="decimal" placeholder="Amount"><select class="in" id="sU"><option>mcg</option><option>mg</option><option>IU</option><option>units</option></select>
      <select class="in" id="sR"><option value="1">Once</option><option value="7">Daily ×7</option><option value="14">Daily ×14</option><option value="w4">Weekly ×4</option><option value="w12">Weekly ×12</option></select></div>
      <button class="btn primary block" id="sAdd" style="margin-top:12px">${icon("plus")} Schedule</button></div></div>`;
    $("#pm", el).onclick = () => { cur.setMonth(cur.getMonth() - 1); draw(); };
    $("#nm", el).onclick = () => { cur.setMonth(cur.getMonth() + 1); draw(); };
    $$("[data-d]", el).forEach(b => b.onclick = () => { sel = b.dataset.d; draw(); });
    $$("[data-st]", el).forEach(b => b.onclick = () => { store.set(st => ({ schedule: st.schedule.map(x => x.id === b.dataset.id ? { ...x, status: x.status === b.dataset.st ? "scheduled" : b.dataset.st } : x) })); draw(); });
    $$("[data-del]", el).forEach(b => b.onclick = () => { store.set(st => ({ schedule: st.schedule.filter(x => x.id !== b.dataset.del) })); draw(); });
    $("#rem", el).onchange = (e) => store.set(st => ({ settings: { ...st.settings, reminderMin: +e.target.value } }));
    $("#sAdd", el).onclick = () => { const compound = $("#sC", el).value.trim(), amount = num($("#sA", el).value); if (!compound) return toast("Enter a compound");
      const r = $("#sR", el).value, n = r.startsWith("w") ? +r.slice(1) : +r, step = r.startsWith("w") ? 7 : 1;
      const items = Array.from({ length: n }, (_, i) => ({ id: uid(), date: addDays(sel, i * step), time: $("#sT", el).value || "08:00", compound, amount: amount || 0, unit: $("#sU", el).value, status: "scheduled" }));
      store.set(st => ({ schedule: [...st.schedule, ...items] })); toast(n + " dose" + (n > 1 ? "s" : "") + " scheduled"); draw(); };
    const fs = $("#fromStack", el); if (fs) fs.onclick = () => { const st = store.get(), stack = st.stacks.find(x => x.id === st.activeStackId); const items = [];
      for (let d = stack.start; d <= stack.end; d = addDays(d, 1)) { const dow = (new Date(d + "T12:00:00").getDay() + 6) % 7;
        stack.items.forEach(it => { if (!it.days[dow]) return; const times = it.timing === "AM & PM" ? ["08:00", "20:00"] : it.timing === "PM" ? ["20:00"] : ["08:00"];
          times.forEach(t => items.push({ id: uid(), date: d, time: t, compound: it.name, amount: num(it.dose) || 0, unit: it.unit, status: "scheduled" })); }); }
      store.set(s2 => ({ schedule: [...s2.schedule.filter(x => !x.fromStack), ...items.map(i => ({ ...i, fromStack: true }))] })); toast(items.length + " doses added from stack"); draw(); };
    $("#ics", el).onclick = () => { const st = store.get(), alarm = st.settings.reminderMin ?? 15; const evs = st.schedule.filter(x => x.status === "scheduled");
      if (!evs.length) return toast("Nothing scheduled to export");
      shareICS("american-peptides-schedule.ics", buildICS(evs.map(x => ({ uid: x.id, date: x.date, time: x.time, title: x.compound + " " + (x.amount ? fmt(x.amount, 3) + " " + x.unit : ""), desc: "American Peptides schedule", alarms: [...new Set([alarm > 0 ? alarm : 10, 0])] })))); };
  };
  draw();
}
