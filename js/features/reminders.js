// Dose reminders: per-peptide days + time, today's due list, one-tap log, notifications.
// Native hook: a wrapper app can set window.APNative = { scheduleLocalNotifications(list), cancelAll(), requestPermission() }
// before this script runs. list = [{ id, title, body, at (ISO), route }]. When present, the web timer stays off.
import { store, uid } from "../store.js";
import { todayISO, addDays, fmt, esc } from "../util.js";
import { logDose, suggestSite, activeVialFor } from "./doses.js";

export const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const dowOf = (iso) => (new Date(iso + "T12:00:00").getDay() + 6) % 7;
export const doseText = (x) => x.amount ? fmt(x.amount, 3) + " " + x.unit : "";
export function daysText(days) {
  const n = days.filter(Boolean).length;
  if (n === 7) return "Every day"; if (!n) return "No days";
  if (n === 5 && days.slice(0, 5).every(Boolean)) return "Weekdays";
  return DOW.filter((_, i) => days[i]).join(" · ");
}
export function addReminder(r) { const rem = { id: uid(), enabled: true, created: Date.now(), ...r }; store.set(st => ({ reminders: [...st.reminders, rem] })); return rem; }
export function updateReminder(id, patch) { store.set(st => ({ reminders: st.reminders.map(r => r.id === id ? { ...r, ...patch } : r) })); }
export function deleteReminder(id) { store.set(st => ({ reminders: st.reminders.filter(r => r.id !== id) })); }

// Everything due on a date: reminders plus one-off schedule items
export function dueOn(date = todayISO()) {
  const s = store.get(), out = [];
  for (const r of s.reminders) {
    if (r.enabled === false || !r.days || !r.days[dowOf(date)]) continue;
    for (const t of (r.times || []).filter(Boolean)) {
      const key = r.id + "|" + date + "|" + t;
      out.push({ key, kind: "rem", remId: r.id, compound: r.compound, amount: r.amount, unit: r.unit, time: t, date, invId: r.invId || "", log: s.logs.find(l => l.remKey === key) || null });
    }
  }
  for (const x of s.schedule) if (x.date === date && x.status !== "skipped") {
    const key = "s:" + x.id;
    out.push({ key, kind: "sched", compound: x.compound, amount: x.amount, unit: x.unit, time: x.time || "08:00", date, log: s.logs.find(l => l.remKey === key) || null, done: x.status === "done" });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
// One tap: log at now, suggested site, deduct from the active vial
export function logDue(item, site) {
  const v = activeVialFor({ invId: item.invId, compound: item.compound });
  const n = new Date(); n.setMinutes(n.getMinutes() - n.getTimezoneOffset());
  const at = item.date === todayISO() ? n.toISOString().slice(0, 16) : item.date + "T" + item.time;
  return logDose({ compound: item.compound, amount: item.amount, unit: item.unit, at, site: site ?? suggestSite(), vialId: v ? v.id : "", remKey: item.key, notes: "From reminder" });
}
export function upcoming(days = 7) {
  const out = [], start = todayISO();
  for (let i = 0; i < days; i++) { const d = addDays(start, i); for (const it of dueOn(d)) if (!it.log && !it.done) out.push({ ...it, at: new Date(d + "T" + it.time + ":00") }); }
  return out;
}

/* ---------- notifications ---------- */
const NKEY = "ap.notified";
const native = () => (typeof window !== "undefined" && window.APNative && typeof window.APNative.scheduleLocalNotifications === "function") ? window.APNative : null;
export const notifSupported = () => !!native() || ("Notification" in window);
export const notifState = () => native() ? "native" : ("Notification" in window ? Notification.permission : "unsupported");
export const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export async function requestNotif() {
  const n = native(); if (n) { try { return (await n.requestPermission?.()) || "granted"; } catch { return "denied"; } }
  if (!("Notification" in window)) return "unsupported";
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}
const title = (it) => "Dose reminder · " + it.compound;
const body = (it) => (doseText(it) ? doseText(it) + " · " : "") + it.time + " · Tap to log it";
function syncNative() {
  const n = native(); if (!n) return;
  try { n.cancelAll?.(); n.scheduleLocalNotifications(upcoming(7).filter(o => o.at > new Date()).map(o => ({ id: o.key, title: title(o), body: body(o), at: o.at.toISOString(), route: "#/" }))); } catch (e) { console.warn("native notify", e); }
}
let onFire = null;
export function onReminder(fn) { onFire = fn; }
function notified() { try { return JSON.parse(localStorage.getItem(NKEY) || "{}"); } catch { return {}; } }
async function fire(it) {
  if (notifState() === "granted") {
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) await reg.showNotification(title(it), { body: body(it), tag: it.key, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { route: "#/" } });
      else new Notification(title(it), { body: body(it), tag: it.key, icon: "icons/icon-192.png" });
    } catch (e) { console.warn("notify", e); }
  }
  onFire && onFire(it); // in-app banner is always shown as the fallback
}
function tick() {
  if (native()) return;
  const now = new Date(), map = notified(), today = todayISO();
  for (const it of dueOn(today)) {
    if (it.log || it.done || map[it.key]) continue;
    const at = new Date(today + "T" + it.time + ":00");
    if (now >= at && now - at < 3 * 3600e3) { map[it.key] = Date.now(); fire(it); }
  }
  const cutoff = Date.now() - 3 * 864e5; for (const k in map) if (map[k] < cutoff) delete map[k];
  try { localStorage.setItem(NKEY, JSON.stringify(map)); } catch {}
}
let started = false, syncT;
export function initReminders() {
  if (started) return; started = true;
  syncNative(); tick();
  store.sub(() => { clearTimeout(syncT); syncT = setTimeout(syncNative, 400); });
  setInterval(tick, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  window.AmericanPeptides = Object.assign(window.AmericanPeptides || {}, { upcomingReminders: () => upcoming(7).map(o => ({ id: o.key, title: title(o), body: body(o), at: o.at.toISOString() })), resync: syncNative });
}
export const _esc = esc;
