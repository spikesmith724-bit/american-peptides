// Shared dose logic: vial deduction, injection sites, mixed-vial countdown
import { store, uid } from "../store.js";
import { nowLocal, todayISO, daysBetween, num } from "../util.js";

export const SITES = ["Abdomen L", "Abdomen R", "Thigh L", "Thigh R", "Arm L", "Arm R", "Glute L", "Glute R"];
export const normSite = (s) => ({ "Delt L": "Arm L", "Delt R": "Arm R" })[s] || s || "";
export function siteHistory(logs = store.get().logs) {
  const last = {}, count = {};
  for (const l of logs) { const s = normSite(l.site); if (!SITES.includes(s)) continue; count[s] = (count[s] || 0) + 1; if (!last[s] || l.at > last[s]) last[s] = l.at; }
  return { last, count };
}
// Least-recently-used site (never-used sites first, in rotation order)
export function suggestSite(logs = store.get().logs) {
  const { last } = siteHistory(logs); let best = SITES[0], bestAt = "\uffff";
  for (const s of SITES) { const a = last[s] || ""; if (a < bestAt) { best = s; bestAt = a; } }
  return best;
}
export const recentSites = (n = 6, logs = store.get().logs) => logs.filter(l => SITES.includes(normSite(l.site))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, n);

// mL drawn from a mixed vial for a given dose
export function mlForDose(v, amount, unit) {
  if (!v) return 0; amount = num(amount); if (!(amount > 0)) return v.doseMl || 0;
  if (unit === "mL") return amount;
  if (unit === "units") return amount / 100;
  if (unit === "IU" && v.unitLabel === "IU") return amount / v.conc;
  if ((unit === "mg" || unit === "mcg") && v.unitLabel === "mg") return (unit === "mcg" ? amount / 1000 : amount) / (v.mode === "blend" && v.compounds ? (v.compounds[0].mg / v.water) : v.conc);
  return v.doseMl || 0;
}
export const vialDosesLeft = (v) => v && v.doseMl > 0 ? v.remainingMl / v.doseMl : 0;

// 28-day window for a mixed vial
export const MIX_DAYS = 28, WARN_DAYS = 5;
export function mixedStatus(v) {
  if (!v || !v.mixed) return null;
  const days = daysBetween(v.mixed, todayISO()), left = MIX_DAYS - days;
  const level = left < 0 ? "expired" : left <= WARN_DAYS ? "warn" : "ok";
  const label = left < 0 ? "Expired " + (-left) + (left === -1 ? " day" : " days") + " ago" : left === 0 ? "Last day" : left + (left === 1 ? " day" : " days") + " left";
  return { days, left, level, label, pct: Math.max(0, Math.min(1, left / MIX_DAYS)) };
}

// The mixed vial a dose should come from: an explicit id, else the linked vial type, else a name match. Fresh, non-empty, oldest first.
export function activeVialFor({ vialId, invId, compound } = {}) {
  const vials = store.get().vials;
  if (vialId) { const v = vials.find(x => x.id === vialId); if (v) return v; }
  const c = String(compound || "").toLowerCase().trim();
  const cands = vials.filter(v => v.remainingMl > 1e-6 && ((invId && v.inventoryId === invId) || (c && (v.name.toLowerCase().includes(c) || c.includes(v.name.toLowerCase())))));
  const score = (v) => { const st = mixedStatus(v); return (st && st.level === "expired" ? 1 : 0); };
  cands.sort((a, b) => score(a) - score(b) || String(a.mixed || "").localeCompare(String(b.mixed || "")));
  return cands[0] || null;
}

// Log a dose, deduct it from a vial and close out a reminder/schedule item
export function logDose({ compound, amount, unit, at, site = "", notes = "", vialId = "", remKey = "" }) {
  const log = { id: uid(), compound, amount: num(amount) || 0, unit, at: at || nowLocal(), site, notes, vialId, remKey };
  store.set(st => {
    let vials = st.vials;
    if (vialId) vials = vials.map(v => v.id !== vialId ? v : { ...v, remainingMl: Math.max(0, v.remainingMl - mlForDose(v, amount, unit)) });
    let schedule = st.schedule;
    if (remKey.startsWith("s:")) schedule = schedule.map(x => x.id === remKey.slice(2) ? { ...x, status: "done" } : x);
    return { logs: [log, ...st.logs].sort((a, b) => b.at.localeCompare(a.at)), vials, schedule };
  });
  return log;
}
export function setLogSite(logId, site) { store.set(st => ({ logs: st.logs.map(l => l.id === logId ? { ...l, site } : l) })); }
// Undo a log and put the dose back in its vial
export function undoLog(logId) {
  store.set(st => {
    const l = st.logs.find(x => x.id === logId); if (!l) return {};
    const vials = st.vials.map(v => v.id === l.vialId ? { ...v, remainingMl: Math.min(v.water, v.remainingMl + mlForDose(v, l.amount, l.unit)) } : v);
    const schedule = (l.remKey || "").startsWith("s:") ? st.schedule.map(x => x.id === l.remKey.slice(2) ? { ...x, status: "scheduled" } : x) : st.schedule;
    return { logs: st.logs.filter(x => x.id !== logId), vials, schedule };
  });
}
