// Link the Peptide Library, the Calculator and the Stack Planner.
// Library protocol defaults (dose, frequency, timing, cycle) + the Calculator's draw math (math.js) -> Planner items.
import { LIBRARY, doseLabel } from "../content/library.js";
import { solveMg, solveIU, solveBlend } from "../math.js";
import { store, uid } from "../store.js";
import { fmt, num, esc, sheet, icon, toast, addDays } from "../util.js";
import { newItem, defaultPlanner, drawUnits } from "../views/planner.js";
import { syncPlannerReminders } from "./plansync.js";

export const DFULL = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const r2 = (x) => Math.round(x * 100) / 100;

/* ---------- Library lookups ---------- */
export const libByName = (n) => n ? LIBRARY.find(e => e.n === n) || null : null;
const norm = (s) => String(s || "").toLowerCase().replace(/\(no dac\)/g, "").replace(/[^a-z0-9+]+/g, " ").trim();
// Match a free-typed calculator name to a Library entry (exact, then a unique partial match)
export function matchLib(name) {
  const q = norm(name); if (!q) return null;
  const exact = LIBRARY.find(e => norm(e.n) === q); if (exact) return exact;
  if (q.length < 3) return null;
  const hits = LIBRARY.filter(e => !e.b && (norm(e.n).startsWith(q + " ") || norm(e.n).split(" ").includes(q)));
  return hits.length === 1 ? hits[0] : null;
}
export const libOptions = (sel) => '<option value="">Choose a Library peptide…</option>' + LIBRARY.map((e, i) => '<option value="' + i + '"' + (e.n === sel ? " selected" : "") + '>' + esc(e.n) + (e.b ? " (blend)" : "") + '</option>').join("");
export const libIndex = (e) => LIBRARY.indexOf(e);

/* ---------- Schedule / timing parsing ---------- */
const spread = (n) => { n = Math.max(0, Math.min(7, Math.round(n))); const d = [0, 0, 0, 0, 0, 0, 0]; if (!n) return d; if (n >= 5 && n < 7) { for (let i = 0; i < n; i++) d[i] = 1; return d; } const pref = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 2, 4, 6] }[n]; if (pref) { pref.forEach(i => d[i] = 1); return d; } for (let k = 0; k < n; k++) d[Math.round(k * 7 / n) % 7] = 1; return d; };
// Weekly day pattern + a plain-language hint for schedules the weekly grid can only approximate
export function parseFreq(fr) {
  const s = String(fr || "").toLowerCase().trim();
  const out = (days, hint = "") => ({ days, hint });
  if (!s) return out([1, 1, 1, 1, 1, 1, 1]);
  if (/monday\s*[–-]\s*friday|mon\s*[–-]\s*fri|weekdays/.test(s)) return out([1, 1, 1, 1, 1, 0, 0]);
  let m = s.match(/(\d+)\s*days?\s*on\s*,?\s*(\d+)\s*(?:days?\s*)?off/);
  if (m) { const on = +m[1]; return on === 5 ? out([1, 1, 1, 1, 1, 0, 0]) : out(spread(on), "Library: " + fr); }
  if (/every\s*day|daily|days in a row/.test(s)) return out([1, 1, 1, 1, 1, 1, 1], /in a row/.test(s) ? "Library: " + fr : "");
  if (/training/.test(s)) return out([1, 1, 1, 1, 1, 0, 0], "Library: training days");
  if (/as needed|as directed/.test(s)) return out([0, 0, 0, 0, 0, 0, 0], "Library: as needed — pick your days");
  m = s.match(/every\s*(\d+)\s*days?/);
  if (m) { const n = +m[1]; return out(spread(7 / n), "Library: " + fr + " (≈" + r2(7 / n) + "×/week)"); }
  if (/once\s*(per|a)\s*week|weekly|1\s*[×x]\s*(per|a)\s*week/.test(s)) return out([1, 0, 0, 0, 0, 0, 0]);
  m = s.match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*(?:×|x|times|days?)?\s*(?:per|a|\/)\s*week/);
  if (m) { const n = +m[1]; return out(spread(n), m[2] ? "Library: " + fr : ""); }
  return out([1, 1, 1, 1, 1, 1, 1], "Library: " + fr);
}
// Planner timing is AM / PM / AM & PM; keep the Library's own wording alongside
export function parseTiming(t) {
  const s = String(t || "").toLowerCase();
  if (/am\s*\/\s*pm/.test(s)) return "AM & PM";
  if (/am or pm/.test(s)) return "AM";
  if (/bed|before sleep|night|\bpm\b|evening/.test(s)) return "PM";
  return "AM";
}
export function cycleDays(cy) {
  const s = String(cy || "").toLowerCase();
  let m = s.match(/^(\d+)\s*wks?/); if (m) return +m[1] * 7;
  m = s.match(/^(\d+)\s*weeks?/); if (m) return +m[1] * 7;
  m = s.match(/^(\d+)\s*days?/); if (m) return +m[1];
  m = s.match(/^(\d+)\s*mo\b/); if (m) return +m[1] * 30;
  return null;
}

/* ---------- Library -> numbers ---------- */
function parseDoseText(label) { const m = String(label).match(/([\d.]+)\s*(mcg|mg|iu)/i); return m ? { v: +m[1], u: m[2].toLowerCase() } : null; }
const toMcg = (v, u) => u === "mg" ? v * 1000 : v;

// Everything needed to pre-fill the Calculator / Planner from a Library entry
export function libDefaults(e) {
  const fr = parseFreq(e.fr);
  const base = { lib: e.n, name: e.n, days: fr.days, daysHint: fr.hint, freq: e.fr, timingText: e.t, timing: parseTiming(e.t), cycle: e.cy, cycleDays: cycleDays(e.cy), note: e.note || "", premixed: !!e.premixed, doseText: doseLabel(e), water: e.w };
  if (e.b) {
    const comps = e.b.map(([name, mg, label]) => ({ name, mg: +mg, label }));
    const units = parseFloat(e.listed);
    const rows = solveBlend({ compounds: comps, waterMl: e.w, units });
    const doseMcg = comps.reduce((a, c) => { const d = parseDoseText(c.label); return a + (d ? toMcg(d.v, d.u) : 0); }, 0);
    const total = comps.reduce((a, c) => a + c.mg, 0);
    return { ...base, mode: "blend", blend: comps, amount: total, amountUnit: "mg", units, doseMcg, doses: units > 0 ? e.w * 100 / units : NaN, rows };
  }
  if (e.iu) return { ...base, mode: "iu", amount: e.iu, amountUnit: "IU", dose: e.d[0], doseUnit: "iu", doseMcg: NaN };
  return { ...base, mode: "mg", amount: e.mg, amountUnit: "mg", dose: e.d[0], doseUnit: e.u, doseMcg: toMcg(e.d[0], e.u) };
}

// The Calculator's own math for a set of inputs (same functions the Calculator uses)
export function calcDraw({ mode, amount, water, dose, doseUnit, units }) {
  amount = num(amount); water = num(water); dose = num(dose);
  if (mode === "blend") { const u = num(units); return u >= 0 && water > 0 ? { units: u, ml: u / 100, doses: u > 0 ? water * 100 / u : NaN } : null; }
  if (!(amount > 0 && water > 0 && dose > 0)) return null;
  const r = mode === "iu" ? solveIU({ totalIU: amount, waterMl: water, doseIU: dose }) : solveMg({ amountMg: amount, waterMl: water, doseMg: doseUnit === "mcg" ? dose / 1000 : dose });
  return { units: r.units, ml: r.doseMl, doses: r.doses };
}
export const drawText = (units, ml) => isFinite(units) ? fmt(units, 1) + " units (" + fmt(isFinite(ml) ? ml : units / 100, 2) + " mL)" : "—";

/* ---------- Build Planner items ---------- */
function libMeta(d, source) { return { name: d.lib, freq: d.freq, timing: d.timingText, cycle: d.cycle, note: d.note, doseText: d.doseText, hint: d.daysHint, premixed: d.premixed, source }; }
export function itemFromLib(e) {
  const d = libDefaults(e);
  const it = newItem(e.n);
  Object.assign(it, { days: d.days.slice(), timing: d.timing, water: String(d.water) });
  if (d.mode === "blend") Object.assign(it, ...(d.doseMcg >= 1000 ? [{ dose: String(r2(d.doseMcg / 1000)), unit: "mg" }] : [{ dose: String(r2(d.doseMcg)), unit: "mcg" }]), { vialMg: String(d.amount), blend: d.blend.map(c => ({ name: c.name, mg: c.mg, dose: c.label })), drawUnits: d.units });
  else if (d.mode === "iu") Object.assign(it, { dose: String(d.dose), unit: "IU", vialMg: String(d.amount), amountUnit: "IU" });
  else Object.assign(it, { dose: String(d.dose), unit: d.doseUnit, vialMg: String(d.amount) });
  it.lib = libMeta(d, "library");
  return it;
}
// From the Calculator's current state + result (result as computed by calcTab)
export function itemFromCalc(c, r, libEntry) {
  const it = newItem("");
  const d = libEntry ? libDefaults(libEntry) : null;
  if (d) Object.assign(it, { days: d.days.slice(), timing: d.timing });
  if (c.mode === "blend") {
    const rows = r.rows;
    const doseMcg = rows.reduce((a, x) => a + x.doseMcg, 0);
    Object.assign(it, { name: d ? d.lib : rows.map(x => x.name).join(" / "), ...(doseMcg >= 1000 ? { dose: String(r2(doseMcg / 1000)), unit: "mg" } : { dose: String(r2(doseMcg)), unit: "mcg" }), vialMg: String(r2(r.total)), water: String(r.water), blend: rows.map(x => ({ name: x.name, mg: x.mg, dose: fmt(x.doseMcg, 1) + " mcg" })), drawUnits: r.units });
  } else if (c.mode === "iu") {
    Object.assign(it, { name: c.name || (d ? d.lib : "Peptide"), dose: String(num(c.iuDose)), unit: "IU", vialMg: String(r.amt), amountUnit: "IU", water: String(r.water) });
  } else {
    Object.assign(it, { name: c.name || (d ? d.lib : "Peptide"), dose: String(num(c.dose)), unit: c.doseUnit, vialMg: String(r.amt), water: String(r.water) });
  }
  if (d) it.lib = libMeta(d, "calculator");
  it.calc = { units: r.units, ml: r.doseMl, doses: r.doses, at: Date.now() };
  return it;
}

/* ---------- Planner persistence ---------- */
export function addItemToPlanner(it, opts = {}) {
  const s = store.get();
  const p = s.planner ? JSON.parse(JSON.stringify(s.planner)) : defaultPlanner();
  if (!Array.isArray(p.items)) p.items = [];
  const i = p.items.findIndex(x => x.name && it.name && x.name.trim().toLowerCase() === it.name.trim().toLowerCase());
  let updated = false;
  if (i >= 0) { it.id = p.items[i].id; p.items[i] = it; updated = true; }
  else p.items.push(it);
  if (opts.cycleDays && p.items.length === 1 && p.start) p.end = addDays(p.start, opts.cycleDays);
  store.set({ planner: p });
  syncPlannerReminders();
  return { id: it.id, updated };
}
export const plannerHref = (id) => "#/planner?hl=" + encodeURIComponent(id);

/* ---------- Display helpers (Planner) ---------- */
// Live draw: blend items use the shared draw unless the vial/water/dose inputs changed since they were added
// Live draw from the item's own dose / vial / water (blend items store the combined dose, so the same math applies)
export function itemDraw(it) { return drawUnits(it); }
export const unitLabel = (u) => u === "IU" || u === "iu" ? "IU" : u;

/* ---------- "Add to Planner" review sheet ---------- */
// draft: planner item. Shows the draw + Library defaults; lets Spike tweak days/timing, then one tap adds.
export function reviewSheet(draft, { title = "Add to Planner", cycleDays: cd = null } = {}) {
  const it = JSON.parse(JSON.stringify(draft));
  const u = itemDraw(it);
  const lib = it.lib;
  const dv = it.blend ? (u > 0 ? num(it.water) * 100 / u : NaN) : num(it.vialMg) / num(it.unit === "mcg" ? it.dose / 1000 : it.dose);
  const vialTxt = (it.amountUnit === "IU" ? fmt(num(it.vialMg), 2) + " IU" : fmt(num(it.vialMg), 2) + " mg") + (lib && lib.premixed ? "/mL pre-mixed" : " vial + " + fmt(num(it.water), 2) + " mL BAC");
  const doseTxt = it.blend ? it.blend.map(b => b.name + " " + b.dose).join(" / ") : (num(it.dose) > 0 ? fmt(num(it.dose), 3) + " " + unitLabel(it.unit) : "—");
  sheet('<div class="row between"><h3 class="h2" style="margin:0">' + esc(title) + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon("x") + '</button></div>'
    + '<p class="muted small" style="margin:6px 0 10px">Check the details, adjust days or timing if you like, then tap <b>Add to Planner</b>.</p>'
    + '<label class="f" style="margin-top:0">Peptide</label><input class="in" id="rvName" value="' + esc(it.name) + '">'
    + '<div class="rv-grid"><div><span>Dose</span><b>' + esc(doseTxt) + '</b></div><div><span>Syringe draw</span><b class="blue">' + esc(drawText(u, u / 100)) + '</b></div><div><span>Mix</span><b>' + esc(vialTxt) + '</b></div>'
    + (isFinite(dv) ? '<div><span>Doses / vial</span><b>' + fmt(dv, 1) + '</b></div>' : '')
    + '</div>'
    + (lib ? '<div class="lib-ref"><b>📚 Library recommended</b><span>Dose ' + esc(lib.doseText) + ' · ' + esc(lib.freq) + ' · ' + esc(lib.timing) + ' · Cycle: ' + esc(lib.cycle) + '</span>' + (lib.hint && lib.hint !== "Library: " + lib.freq ? '<span class="muted">' + esc(lib.hint) + '</span>' : '') + (lib.note ? '<span class="muted">ⓘ ' + esc(lib.note) + '</span>' : '') + '</div>' : '')
    + '<label class="f">Days</label><div class="daypick" id="rvDays">' + ["M", "T", "W", "TH", "F", "SA", "SU"].map((d, j) => '<button type="button" data-day="' + j + '" class="' + (it.days[j] ? "on" : "") + '">' + d + '</button>').join("") + '</div>'
    + '<label class="f">Timing</label><div class="seg" id="rvTiming">' + ["AM", "PM", "AM & PM"].map(t => '<button type="button" data-t="' + t + '" class="' + (t === it.timing ? "on" : "") + '">' + t + '</button>').join("") + '</div>'
    + '<div class="row" style="margin-top:16px"><button class="btn primary" id="rvGo">' + icon("plus") + ' Add to Planner</button><button class="btn ghost" data-close>Cancel</button></div>',
  (card, close) => {
    card.querySelectorAll("#rvDays [data-day]").forEach(b => b.onclick = () => { const j = +b.dataset.day; it.days[j] = it.days[j] ? 0 : 1; b.classList.toggle("on", !!it.days[j]); });
    card.querySelectorAll("#rvTiming [data-t]").forEach(b => b.onclick = () => { it.timing = b.dataset.t; card.querySelectorAll("#rvTiming [data-t]").forEach(x => x.classList.toggle("on", x === b)); });
    card.querySelector("#rvGo").onclick = () => {
      it.name = card.querySelector("#rvName").value.trim() || it.name;
      const { id, updated } = addItemToPlanner(it, { cycleDays: cd });
      close(); toast((updated ? "Updated " : "Added ") + it.name + " in Planner ✓");
      location.hash = plannerHref(id);
    };
  });
}
