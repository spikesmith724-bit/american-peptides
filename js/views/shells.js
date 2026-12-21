import { $, $$, esc, icon, ico } from "../util.js";
import { NAV } from "../data.js";
import { auth } from "../auth.js";
import { upcoming, notifState, requestNotif, isStandalone, doseText } from "../features/reminders.js";
import { prettyDate, toast } from "../util.js";
export function notifications(el) {
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Notifications</div><h1 class="h2" style="margin-top:8px">Inbox</h1></div></div>
  <div class="card" id="nState"></div>
  <div class="card" style="margin-top:14px"><div class="row between"><h3 class="h3">Next 7 days</h3><a class="btn sm" href="#/calculator/reminders">Edit reminders</a></div><div class="list" id="nList" style="margin-top:12px"></div></div>`;
  const st = notifState();
  $("#nState", el).innerHTML = st === "granted" || st === "native" ? '<div class="notice blue">🔔 Alerts are on. Reminders also show as a banner inside the app.</div>'
    : st === "default" ? '<div class="row between" style="gap:10px"><div><h3 class="h3">Dose alerts</h3><div class="muted small">Get a notification at each reminder time.</div></div><button class="btn primary" id="nOn">' + icon("bell") + ' Turn on</button></div>'
    : '<div class="notice">' + (st === "denied" ? "Alerts are blocked in your phone's settings." : "Alerts aren't available in this browser" + (isStandalone() ? "." : ". On iPhone, add the app to your Home Screen and open it from there.")) + ' Reminders still show inside the app, and you can export your schedule to your calendar from <a href="#/calculator/schedule">Schedule</a>.</div>';
  const b = $("#nOn", el); if (b) b.onclick = async () => { const r = await requestNotif(); toast(r === "granted" ? "Alerts on 🔔" : "Alerts not allowed"); notifications(el); };
  const up = upcoming(7).slice(0, 40);
  $("#nList", el).innerHTML = up.length ? up.map(o => '<div class="item"><div class="grow"><div class="t">' + esc(o.compound) + '</div><div class="s">' + prettyDate(o.date) + ' · ' + esc(o.time) + (doseText(o) ? ' · ' + esc(doseText(o)) : '') + '</div></div></div>').join("") : '<div class="empty">No reminders coming up. <a href="#/calculator/reminders">Set one</a>.</div>';
}
export function more(el) {
  const items = [{ id: "encyclopedia", path: "/encyclopedia", label: "Encyclopedia & Catalog", icon: "learn" }].concat(NAV.filter(n => !["home", "calculator", "planner", "research"].includes(n.id)), [{ id: "notifications", path: "/notifications", label: "Notifications", icon: "bell" }, { id: "settings", path: "/settings", label: "Settings & backup", icon: "gear" }, { id: "about", path: "/about", label: "About", icon: "info" }]);
  const au = auth.get();
  if (au.user) items.unshift({ id: "account", path: "/account", label: "Account", icon: "shield" });
  if (au.admin) items.unshift({ id: "admin", path: "/admin", label: "Admin approvals" + (au.pending ? " (" + au.pending + " pending)" : ""), icon: "gear" });
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">More</div><h1 class="h2" style="margin-top:8px">All <span class="glow-text">tools</span></h1></div></div>
  <div class="grid g2 stagger">${items.map(n => '<a class="card hover" href="#' + n.path + '" style="display:flex;gap:12px;align-items:center;padding:14px">' + ico(n.icon) + '<h3 class="h3" style="flex:1;font-size:15px">' + esc(n.label) + '</h3>' + '</a>').join("")}</div>`;
}
