// Keeps the in-app Reminders list in step with the Stack Planner.
// Planner compounds become reminders tagged { source: "planner", plannerItemId }. Manual reminders are never touched.
import { store, uid } from "../store.js";
import { fmt, num } from "../util.js";

export const PLANNER_TIMES = { AM: ["08:00"], PM: ["20:00"], "AM & PM": ["08:00", "20:00"] };
export const plannerTimes = (timing) => (PLANNER_TIMES[timing] || PLANNER_TIMES.AM).slice();
// Syringe draw in units for a Planner item (same math as the Planner's draw column)
export function plannerUnits(it) {
  const doseMg = it.unit === "mcg" ? num(it.dose) / 1000 : num(it.dose);
  const conc = num(it.vialMg) / num(it.water);
  return doseMg > 0 && conc > 0 ? (doseMg / conc) * 100 : NaN;
}
const keyOf = (it) => String(it.name || "").trim().toLowerCase();

let busy = false;
export function syncPlannerReminders() {
  if (busy || !store.user()) return false;
  const s = store.get();
  const items = s.planner && Array.isArray(s.planner.items) ? s.planner.items.filter(it => it && it.name && String(it.name).trim() && Array.isArray(it.days) && it.days.some(Boolean)) : [];
  const rems = s.reminders.slice();
  const synced = rems.filter(r => r.source === "planner");
  const used = new Set();
  const find = (it) => synced.find(r => !used.has(r) && r.plannerItemId === it.id) || synced.find(r => !used.has(r) && r.pkey === keyOf(it));
  let changed = false;
  const out = rems.filter(r => r.source !== "planner");
  for (const it of items) {
    const old = find(it); if (old) used.add(old);
    const u = plannerUnits(it);
    const want = {
      compound: String(it.name).trim(), amount: num(it.dose) || 0, unit: it.unit || "mcg",
      days: it.days.map(d => !!d), times: plannerTimes(it.timing),
      units: isFinite(u) ? Math.round(u * 10) / 10 : null,
      source: "planner", plannerItemId: it.id, pkey: keyOf(it),
      planStart: s.planner.start || "", planEnd: s.planner.end || "",
    };
    if (old) {
      const same = ["compound", "amount", "unit", "units", "plannerItemId", "pkey", "planStart", "planEnd"].every(k => (old[k] ?? null) === (want[k] ?? null))
        && JSON.stringify((old.days || []).map(Boolean)) === JSON.stringify(want.days) && JSON.stringify(old.times || []) === JSON.stringify(want.times);
      if (same) out.push(old); else { out.push({ ...old, ...want }); changed = true; }
    } else { out.push({ id: uid(), enabled: true, created: Date.now(), invId: "", ...want }); changed = true; }
  }
  if (synced.some(r => !used.has(r))) changed = true; // a Planner compound was removed
  // keep original order: manual reminders stay where they are, synced ones follow planner order at the end
  if (!changed) {
    const before = rems.map(r => r.id).join(","), after = out.map(r => r.id).join(",");
    if (before !== after) changed = true;
  }
  if (changed) { busy = true; try { store.set({ reminders: out }); } finally { busy = false; } }
  return changed;
}
export const unitsText = (r) => r && r.units != null && isFinite(r.units) ? fmt(r.units, 1) + " units" : "";
