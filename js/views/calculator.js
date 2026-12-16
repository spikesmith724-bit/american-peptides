import { $, $$, esc, fmt, num, toast, icon, ico, download, sheet, todayISO, nowLocal, prettyDate, addDays, animateCounters } from "../util.js";
import { store, uid } from "../store.js";
import { solveMg, solveIU, suggestWater, amountForUnits, waterForUnits, solveBlend, WATER_CANDIDATES } from "../math.js";
import { syringeSVG, updateSyringe, vialSVG } from "./visuals.js";
import { buildICS } from "../ics.js";
import { DISCLAIMER } from "../data.js";
import { compactSection } from "../content/recon.js";

const DEF = { mode: "mg", name: "", amount: "5", water: "2", cap: 100, dose: "250", doseUnit: "mcg", iuTotal: "15", iuWater: "", iuDose: "4",
  blend: [{ name: "BPC-157", mg: "10" }, { name: "TB-500", mg: "10" }], blendWater: "3", blendUnits: "10", solve: "units", solveUnits: "10", solveTarget: "10" };
const TABS = [["calc", "Calculator"], ["vials", "Vials"], ["tracker", "Tracker"], ["schedule", "Schedule"]];

export function render(el, [tab], query) {
  tab = TABS.some(t => t[0] === tab) ? tab : "calc";
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Peptide Calculator</div><h1 class="h2" style="margin-top:8px">Reconstitution <span class="glow-text">Control Panel</span></h1></div></div>
  <div class="tabs" role="tablist">${TABS.map(([id, l]) => '<button role="tab" class="' + (id === tab ? "on" : "") + '" data-tab="' + id + '">' + l + '</button>').join("")}</div>
  <div id="tabBody"></div>`;
  $$(".tabs button", el).forEach(b => b.onclick = () => { location.hash = "#/calculator" + (b.dataset.tab === "calc" ? "" : "/" + b.dataset.tab); });
  const body = $("#tabBody", el);
  ({ calc: calcTab, vials: vialsTab, tracker: trackerTab, schedule: scheduleTab })[tab](body, query);
}

/* ================= CALCULATOR ================= */
function calcTab(el, query) {
  const s = store.get();
  const c = Object.assign({}, DEF, s.calc || {});
  if (query.mg || query.dose) { Object.assign(c, { mode: "mg", amount: query.mg || c.amount, water: query.water ?? "", dose: query.dose || c.dose, doseUnit: query.unit || "mcg", name: query.name || c.name }); }
  if (query.iu) { Object.assign(c, { mode: "iu", iuTotal: query.iu, iuWater: query.water ?? "", iuDose: query.iudose || c.iuDose, name: query.name || c.name }); }
  if (query.blend) { Object.assign(c, { mode: "blend", blend: query.blend.split(",").map(x => { const i = x.lastIndexOf(":"); return { name: x.slice(0, i), mg: x.slice(i + 1) }; }), blendWater: query.water || c.blendWater, blendUnits: query.units || c.blendUnits }); }
  const persist = () => store.set({ calc: c });

  const chipRow = (key, vals, suffix) => '<div class="chips" data-chips="' + key + '">' + vals.map(v => '<button class="chip" data-v="' + v + '">' + v + (suffix ? " " + suffix : "") + '</button>').join("") + '</div>';
  el.innerHTML = `
  <div class="row between" style="margin-bottom:14px"><div class="seg" id="modeSeg"><button data-m="mg">mg / mcg</button><button data-m="iu">IU</button><button data-m="blend">Blend</button></div>
  <button class="btn sm ghost" id="resetCalc">Clear all</button></div>
  <div class="calc-layout">
   <div class="card" id="inputs">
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
      <button class="btn primary" id="saveVial">${icon("vial")} Save this vial</button>
      <a class="btn" href="#/planner">Continue to stack planner ${icon("arrow")}</a>
    </div>
    <p class="muted small" style="text-align:center">${esc(DISCLAIMER)}</p>
   </div>
  </div>
  ${compactSection()}`;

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

  function update() {
    syncChips();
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
  $("#resetCalc", el).onclick = () => { Object.assign(c, { name: "", amount: "", water: "", dose: "", iuTotal: "", iuWater: "", iuDose: "", blend: [{ name: "", mg: "" }], blendWater: "", blendUnits: "" }); store.set({ calc: c }); calcTab(el, {}); };
  $("#saveVial", el).onclick = () => saveVialSheet(c, result);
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
  const vrow = (v) => { const dosesLeft = v.doseMl > 0 ? v.remainingMl / v.doseMl : 0, total = v.doseMl > 0 ? v.water / v.doseMl : 0, pct = total ? dosesLeft / total : 0;
    return `<div class="item" style="align-items:flex-start">${ico("vial")}<div class="grow"><div class="row between"><div class="t">${esc(v.name)}</div><span class="tag${pct < .2 ? " red" : ""}">${fmt(dosesLeft, 1)} doses left</span></div>
     <div class="s">${fmt(v.amount, 2)} ${v.unitLabel} + ${fmt(v.water, 2)} mL · ${fmt(v.units, 1)} U per ${esc(v.doseLabel)} · mixed ${prettyDate(v.mixed)}</div>
     <div class="bar" style="margin:10px 0 8px"><i class="${pct < .2 ? "low" : ""}" style="width:${Math.round(pct * 100)}%"></i></div>
     <div class="row"><button class="btn sm" data-use="${v.id}">−1 dose</button><button class="btn sm ghost" data-add="${v.id}">+1</button><button class="btn sm ghost" data-del="${v.id}">${icon("trash")}</button></div></div></div>`; };
  const wrow = (w) => { const days = w.opened ? Math.floor((Date.now() - new Date(w.opened + "T12:00:00")) / 864e5) : null;
    return `<div class="item">${ico("water")}<div class="grow"><div class="t">${esc(w.label)}</div><div class="s">${fmt(w.remaining, 2)} / ${fmt(w.ml, 2)} mL${days != null ? " · opened " + days + " days ago" : ""}${days != null && days >= 28 ? ' · <span class="red">past 28 days</span>' : ""}</div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.round((w.remaining / w.ml) * 100)}%"></i></div></div><button class="btn sm ghost" data-wdel="${w.id}">${icon("trash")}</button></div>`; };
  el.innerHTML = `<div class="grid g2">
   <div class="card"><div class="card-title">${ico("vial")}<div><h3 class="h3">Vial vault</h3><div class="muted small">Saved mixes and remaining doses</div></div></div>
    <div class="list">${s.vials.length ? s.vials.map(vrow).join("") : '<div class="empty">No vials yet. Run the calculator and tap <b>Save this vial</b>.<br><br><a class="btn sm primary" href="#/calculator">Open calculator</a></div>'}</div></div>
   <div class="card"><div class="card-title">${ico("water")}<div><h3 class="h3">BAC water stock</h3><div class="muted small">Track bottles and their 28-day open window</div></div></div>
    <div class="list">${s.water.length ? s.water.map(wrow).join("") : '<div class="empty">No water bottles tracked.</div>'}</div>
    <div class="grid g3" style="margin-top:12px;grid-template-columns:2fr 1fr"><input class="in" id="wLabel" placeholder="Label (e.g. BAC water #1)"><input class="in" id="wMl" inputmode="decimal" placeholder="mL" value="30"></div>
    <label class="f">Opened on (optional)</label><input class="in" type="date" id="wOpen">
    <button class="btn primary block" id="wAdd" style="margin-top:12px">${icon("plus")} Add bottle</button></div>
  </div>`;
  const adj = (id, d) => store.set(st => ({ vials: st.vials.map(v => v.id === id ? { ...v, remainingMl: Math.max(0, Math.min(v.water, v.remainingMl + d * v.doseMl)) } : v) }));
  $$("[data-use]", el).forEach(b => b.onclick = () => { adj(b.dataset.use, -1); vialsTab(el); });
  $$("[data-add]", el).forEach(b => b.onclick = () => { adj(b.dataset.add, 1); vialsTab(el); });
  $$("[data-del]", el).forEach(b => b.onclick = () => { if (confirm("Delete this vial?")) { store.set(st => ({ vials: st.vials.filter(v => v.id !== b.dataset.del) })); vialsTab(el); } });
  $$("[data-wdel]", el).forEach(b => b.onclick = () => { store.set(st => ({ water: st.water.filter(v => v.id !== b.dataset.wdel) })); vialsTab(el); });
  $("#wAdd", el).onclick = () => { const ml = num($("#wMl", el).value); if (!(ml > 0)) return toast("Enter mL");
    store.set(st => ({ water: [...st.water, { id: uid(), label: $("#wLabel", el).value || "BAC water", ml, remaining: ml, opened: $("#wOpen", el).value || "" }] })); vialsTab(el); toast("Bottle added"); };
}

/* ================= TRACKER ================= */
const SITES = ["", "Abdomen L", "Abdomen R", "Thigh L", "Thigh R", "Glute L", "Glute R", "Delt L", "Delt R", "Other"];
function trackerTab(el) {
  const s = store.get();
  el.innerHTML = `<div class="grid g2">
  <div class="card"><div class="card-title">${ico("log")}<h3 class="h3">Log entry</h3></div>
    <label class="f">Compound</label><input class="in" id="tC" list="tCList" placeholder="Compound name"><datalist id="tCList">${[...new Set(s.vials.map(v => v.name).concat(s.logs.map(l => l.compound)))].map(n => '<option value="' + esc(n) + '">').join("")}</datalist>
    <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Amount</label><input class="in" id="tA" inputmode="decimal"></div>
    <div><label class="f">Unit</label><select class="in" id="tU"><option>mcg</option><option>mg</option><option>mL</option><option>IU</option><option>units</option></select></div></div>
    <label class="f">Date & time</label><input class="in" type="datetime-local" id="tT" value="${nowLocal()}">
    <label class="f">Injection site</label><select class="in" id="tS">${SITES.map(x => '<option value="' + x + '">' + (x || "—") + '</option>').join("")}</select>
    <label class="f">Notes</label><textarea class="in" id="tN" placeholder="Optional"></textarea>
    <label class="f">Deduct from vial (optional)</label><select class="in" id="tV"><option value="">Don't deduct</option>${s.vials.map(v => '<option value="' + v.id + '">' + esc(v.name) + ' · ' + esc(v.doseLabel) + '</option>').join("")}</select>
    <button class="btn primary block" id="tGo" style="margin-top:14px">${icon("check")} Log dose</button></div>
  <div class="card"><div class="row between"><div class="card-title" style="margin:0">${ico("clock")}<h3 class="h3">History</h3></div><button class="btn sm" id="tCsv">${icon("download")} CSV</button></div>
    <input class="in" id="tQ" placeholder="Search history…" style="margin:12px 0">
    <div class="list" id="tList"></div></div></div>`;
  const list = () => { const q = $("#tQ", el).value.toLowerCase(); const logs = store.get().logs.filter(l => !q || JSON.stringify(l).toLowerCase().includes(q));
    $("#tList", el).innerHTML = logs.length ? logs.map(l => `<div class="item"><div class="grow"><div class="t">${esc(l.compound)} · <span class="blue">${fmt(l.amount, 3)} ${esc(l.unit)}</span></div><div class="s">${new Date(l.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}${l.site ? " · " + esc(l.site) : ""}${l.notes ? " · " + esc(l.notes) : ""}</div></div><button class="btn sm ghost" data-ld="${l.id}">${icon("trash")}</button></div>`).join("") : '<div class="empty">No entries yet.</div>';
    $$("[data-ld]", el).forEach(b => b.onclick = () => { store.set(st => ({ logs: st.logs.filter(x => x.id !== b.dataset.ld) })); list(); }); };
  $("#tQ", el).oninput = list; list();
  $("#tV", el).onchange = () => { const v = store.get().vials.find(x => x.id === $("#tV", el).value); if (v && !$("#tC", el).value) $("#tC", el).value = v.name; };
  $("#tGo", el).onclick = () => {
    const amount = num($("#tA", el).value), compound = $("#tC", el).value.trim(); if (!compound || !(amount > 0)) return toast("Enter compound and amount");
    const unit = $("#tU", el).value, vialId = $("#tV", el).value;
    const log = { id: uid(), compound, amount, unit, at: $("#tT", el).value || nowLocal(), site: $("#tS", el).value, notes: $("#tN", el).value.trim(), vialId };
    store.set(st => { let vials = st.vials;
      if (vialId) vials = vials.map(v => { if (v.id !== vialId) return v; let ml = 0;
        if (unit === "mL") ml = amount; else if (unit === "units") ml = amount / 100;
        else if (unit === "IU" && v.unitLabel === "IU") ml = amount / v.conc;
        else if ((unit === "mg" || unit === "mcg") && v.unitLabel === "mg") ml = (unit === "mcg" ? amount / 1000 : amount) / (v.mode === "blend" && v.compounds ? (v.compounds[0].mg / v.water) : v.conc);
        else ml = v.doseMl;
        return { ...v, remainingMl: Math.max(0, v.remainingMl - ml) }; });
      return { logs: [log, ...st.logs].sort((a, b) => b.at.localeCompare(a.at)), vials }; });
    toast("Dose logged ✔"); trackerTab(el);
  };
  $("#tCsv", el).onclick = () => { const rows = [["date_time", "compound", "amount", "unit", "site", "notes"]].concat(store.get().logs.map(l => [l.at, l.compound, l.amount, l.unit, l.site, l.notes]));
    download("american-peptides-log.csv", rows.map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n"), "text/csv"); };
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
      download("american-peptides-schedule.ics", buildICS(evs.map(x => ({ uid: x.id, date: x.date, time: x.time, title: x.compound + " " + (x.amount ? fmt(x.amount, 3) + " " + x.unit : ""), desc: "American Peptides schedule", alarm }))), "text/calendar"); };
  };
  draw();
}
