import { $, $$, esc, icon, ico } from "../util.js";
import { NAV } from "../data.js";
export function notifications(el) {
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Notifications</div><h1 class="h2" style="margin-top:8px">Inbox</h1></div></div>
  <div class="card"><div class="empty">You're all caught up. For dose reminders, export your schedule as an .ics file from <a href="#/calculator/schedule">Schedule</a> and your phone's calendar will alert you.</div></div>`;
}
export function more(el) {
  const items = NAV.filter(n => !["home", "calculator", "planner", "research"].includes(n.id)).concat([{ id: "notifications", path: "/notifications", label: "Notifications", icon: "bell" }, { id: "settings", path: "/settings", label: "Settings & backup", icon: "gear" }, { id: "about", path: "/about", label: "About", icon: "info" }]);
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">More</div><h1 class="h2" style="margin-top:8px">All <span class="glow-text">tools</span></h1></div></div>
  <div class="grid g2 stagger">${items.map(n => '<a class="card hover" href="#' + n.path + '" style="display:flex;gap:12px;align-items:center;padding:14px">' + ico(n.icon) + '<h3 class="h3" style="flex:1;font-size:15px">' + esc(n.label) + '</h3>' + '</a>').join("")}</div>`;
}
