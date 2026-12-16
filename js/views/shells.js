import { $, $$, esc, icon, ico } from "../util.js";
import { NAV } from "../data.js";
const soonBanner = (what) => `<div class="notice blue" style="display:flex;gap:10px;align-items:center"><span class="tag red">Coming soon</span><span>${what}</span></div>`;

export function chat(el) {
  const rooms = [["Lounge", "General hangout"], ["Research Talk", "Papers, methods, questions"], ["Vendor Talk", "Experiences & reviews"], ["Announcements", "Updates from American Peptides"]];
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Live Chat</div><h1 class="h2" style="margin-top:8px">Community <span class="glow-text">rooms</span></h1></div><span class="tag red">Coming soon</span></div>
  ${soonBanner("Live chat is being built. Rooms below show the layout. No messages yet.")}
  <div class="shell-layout" style="margin-top:14px"><div class="card"><div class="list">${rooms.map((r, i) => '<button class="room' + (i === 0 ? " on" : "") + '" data-r="' + i + '">' + ico(i === 3 ? "bell" : "chat", i === 3) + '<div><div class="t" style="font:600 15px Oswald;color:#fff">' + r[0] + '</div><div class="muted small">' + r[1] + '</div></div></button>').join("")}</div></div>
  <div class="card chat-pane"><div class="row between"><h3 class="h3" id="roomName">${rooms[0][0]}</h3><span class="tag">0 online</span></div>
   <div class="chat-body"><div>${ico("chat")}<h3 class="h3" style="margin-top:12px">Opening soon</h3><p class="muted small">This room goes live when chat launches.</p></div></div>
   <div class="composer"><input class="in" disabled placeholder="Chat is coming soon"><button class="btn primary" disabled>Send</button></div></div></div>`;
  $$(".room", el).forEach(b => b.onclick = () => { $$(".room", el).forEach(x => x.classList.toggle("on", x === b)); $("#roomName", el).textContent = rooms[+b.dataset.r][0]; });
}
export function groupbuys(el) {
  const tabs = ["Open", "My orders", "Completed"];
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Group Buys</div><h1 class="h2" style="margin-top:8px">Pool orders <span class="glow-text">together</span></h1></div><span class="tag red">Coming soon</span></div>
  ${soonBanner("Group buys are coming. You'll be able to join pooled orders and track them here.")}
  <div class="tabs" style="margin-top:14px">${tabs.map((t, i) => '<button class="' + (i === 0 ? "on" : "") + '" data-t="' + i + '">' + t + '</button>').join("")}</div>
  <div class="card"><div class="empty" id="gbEmpty">No open group buys yet.</div></div>`;
  const msgs = ["No open group buys yet.", "You haven't joined any group buys.", "No completed group buys."];
  $$(".tabs button", el).forEach(b => b.onclick = () => { $$(".tabs button", el).forEach(x => x.classList.toggle("on", x === b)); $("#gbEmpty", el).textContent = msgs[+b.dataset.t]; });
}
export function notifications(el) {
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Notifications</div><h1 class="h2" style="margin-top:8px">Inbox</h1></div></div>
  <div class="card"><div class="empty">You're all caught up. For dose reminders, export your schedule as an .ics file from <a href="#/calculator/schedule">Schedule</a> and your phone's calendar will alert you.</div></div>`;
}
export function more(el) {
  const items = NAV.filter(n => !["home", "calculator", "planner", "research"].includes(n.id)).concat([{ id: "notifications", path: "/notifications", label: "Notifications", icon: "bell" }, { id: "settings", path: "/settings", label: "Settings & backup", icon: "gear" }, { id: "about", path: "/about", label: "About", icon: "info" }]);
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">More</div><h1 class="h2" style="margin-top:8px">All <span class="glow-text">tools</span></h1></div></div>
  <div class="grid g2 stagger">${items.map(n => '<a class="card hover" href="#' + n.path + '" style="display:flex;gap:12px;align-items:center;padding:14px">' + ico(n.icon, ["chat", "groupbuys"].includes(n.id)) + '<h3 class="h3" style="flex:1;font-size:15px">' + esc(n.label) + '</h3>' + (["chat", "groupbuys"].includes(n.id) ? '<span class="tag red">Soon</span>' : '') + '</a>').join("")}</div>`;
}
