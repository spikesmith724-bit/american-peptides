import { $, $$, esc, icon, ico, reduced, animateCounters, toast } from "./util.js";
import { NAV, TABS, AREAS, COMPOUNDS, LEARN } from "./data.js";
import * as dashboard from "./views/dashboard.js";
import * as calculator from "./views/calculator.js";
import * as planner from "./views/planner.js";
import * as mystack from "./views/mystack.js";
import * as research from "./views/research.js";
import * as learn from "./views/learn.js";
import * as library from "./views/library.js";
import * as encyclopedia from "./views/encyclopedia.js";
import { LIBRARY } from "./content/library.js";
import * as assistant from "./views/assistant.js";
import * as shells from "./views/shells.js";
import * as settings from "./views/settings.js";
import * as progress from "./views/progress.js";
import { initReminders, onReminder, logDue, doseText } from "./features/reminders.js";
import { auth, initAuth } from "./auth.js";
import { store } from "./store.js";
import { syncPlannerReminders } from "./features/plansync.js";
import { mountGate } from "./views/gate.js";
import * as admin from "./views/admin.js";
import { initShare, shareApp } from "./features/share.js";
import { bannerPriceText } from "./features/pricing.js";

const routes = [
  [/^\/$/, dashboard.render, "home"],
  [/^\/calculator(?:\/(\w+))?$/, calculator.render, "calculator"],
  [/^\/planner$/, planner.render, "planner"],
  [/^\/my-stack$/, mystack.render, "mystack"],
  [/^\/research(?:\/([\w-]+))?(?:\/(\d+))?$/, research.render, "research"],
  [/^\/library$/, library.render, "library"],
  [/^\/encyclopedia(?:\/([\w-]+))?(?:\/([\w-]+))?$/, encyclopedia.render, "encyclopedia"],
  [/^\/progress$/, progress.render, "progress"],
  [/^\/learn(?:\/([\w-]+))?$/, learn.render, "learn"],
  [/^\/assistant$/, assistant.render, "assistant"],
  [/^\/notifications$/, shells.notifications, "more"],
  [/^\/more$/, shells.more, "more"],
  [/^\/settings$/, settings.render, "more"],
  [/^\/about$/, settings.about, "more"],
  [/^\/admin$/, admin.render, "admin"],
  [/^\/account$/, admin.account, "more"],
];

function parseHash() {
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, qs] = h.split("?");
  return { path: path || "/", query: Object.fromEntries(new URLSearchParams(qs || "")) };
}
let cleanup = null, publicHome = false;
function router() {
  publicHome = false;
  const { path, query } = parseHash();
  const view = $("#view");
  let match = null;
  for (const [re, fn, id] of routes) { const m = path.match(re); if (m) { match = { fn, id, params: m.slice(1) }; break; } }
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  view.innerHTML = "";
  const page = document.createElement("div"); page.className = "page"; view.appendChild(page);
  if (!match) { // unknown routes (incl. removed pages) fall back to Home
    match = { fn: dashboard.render, id: "home", params: [] };
    if (location.hash && location.hash !== "#/") history.replaceState(null, "", location.pathname + location.search + "#/");
  }
  const open = auth.unlocked();
  if (open && match.id === "signin") { match = { fn: dashboard.render, id: "home", params: [] }; history.replaceState(null, "", location.pathname + location.search + "#/"); }
  if (!open) {
    // Public: the basic Calculator is free for everyone. Home (/) opens straight into it for visitors.
    if (match.id === "home") { match = { fn: calculator.render, id: "calculator", params: [undefined] }; publicHome = true; }
    else if (match.id === "calculator") { if (match.params[0] && match.params[0] !== "calc") match = { fn: gateView, id: match.id, params: [] }; }
    else if (match.id === "signin") { /* gate */ }
    else if (!PUBLIC.includes(match.id)) match = { fn: gateView, id: match.id, params: [] };
  }
  try { cleanup = match.fn(page, match.params, query) || null; }
  catch (e) { console.error(e); page.innerHTML = '<div class="card"><h2 class="h2">Something broke</h2><p class="muted">' + esc(e.message) + '</p></div>'; }
  animateCounters(page);
  setActive(match.id);
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  const title = (NAV.find(n => n.id === match.id) || {}).label;
  if (!auth.unlocked() && (match.id === "calculator" || match.id === "signin")) document.title = SEO_TITLE; // keep the search-friendly title on the public pages
  else document.title = (title && match.id !== "home" ? title + " · " : "") + "American Peptides";
  updateGuestChrome(match.id);
}
const SEO_TITLE = "American Peptides — Free Peptide Reconstitution & Syringe Unit Calculator";
function updateGuestChrome(id) {
  const open = auth.unlocked(), gb = $("#guestBar");
  document.body.classList.toggle("guest", !open);
  if (gb) {
    gb.hidden = open;
    const pt = $("#guestPrice"); if (pt) pt.textContent = bannerPriceText();
    const sb = $("#guestSignin"); if (sb) { const pend = !open && !!auth.get().user; sb.textContent = pend ? "Finish Unlocking" : "Member Sign In / Request Access"; }
  }
  const seo = $("#seoInfo"); if (seo) seo.hidden = open || !(id === "calculator" || id === "signin");
}
const PUBLIC = ["home", "about", "account"];
routes.push([/^\/signin$/, gateView, "signin"]);
function gateView(page) {
  page.innerHTML = '<div class="gate-page" id="gatePage"></div>';
  mountGate(page.querySelector("#gatePage"));
}
function updateChrome() {
  const s = auth.get(), av = $(".avatar");
  if (av) {
    const nm = (s.profile && s.profile.name) || (s.user && s.user.email) || "";
    const ini = s.user ? (nm.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("") || "ME") : icon("arrow");
    av.innerHTML = (s.user ? esc(ini) : '<svg viewBox="0 0 24 24" width="18" height="18" style="fill:none;stroke:#fff;stroke-width:2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>') + (s.admin && s.pending ? '<span class="av-badge">' + s.pending + '</span>' : '');
    av.setAttribute("href", s.user ? "#/account" : "#/signin"); av.setAttribute("aria-label", s.user ? "Account" : "Sign in");
  }
  const tn = $("#topnav"); if (tn) { const ex = tn.querySelector('[data-id="admin"]'); if (s.admin && !ex) tn.insertAdjacentHTML("beforeend", '<a href="#/admin" data-id="admin">Admin</a>'); if (!s.admin && ex) ex.remove(); }
}
function setActive(id) {
  $$("#topnav a").forEach(a => a.classList.toggle("on", a.dataset.id === id));
  const tabId = TABS.includes(id) ? id : "more";
  $$("#tabbar a").forEach(a => a.classList.toggle("on", a.dataset.id === tabId));
}
function buildNav() {
  $("#topnav").innerHTML = NAV.filter(n => n.id !== "home").map(n => '<a href="#' + n.path + '" data-id="' + n.id + '">' + esc(n.label) + '</a>').join("");
  const tabs = [
    { id: "home", path: "/", label: "Home", icon: "home" },
    { id: "calculator", path: "/calculator", label: "Calc", icon: "calc" },
    { id: "planner", path: "/planner", label: "Planner", icon: "planner" },
    { id: "research", path: "/research", label: "Research", icon: "research" },
    { id: "more", path: "/more", label: "More", icon: "more" },
  ];
  $("#tabbar").innerHTML = tabs.map(t => '<a href="#' + t.path + '" data-id="' + t.id + '">' + icon(t.icon) + '<span>' + t.label + '</span></a>').join("");
}

/* ---------- command palette ---------- */
function paletteItems() {
  const items = NAV.map(n => ({ label: n.label, k: "Page", icon: n.icon, go: "#" + n.path }));
  items.push(
    { label: "Calculator · Vials vault", k: "Tool", icon: "vial", go: "#/calculator/vials" },
    { label: "Calculator · Dose tracker", k: "Tool", icon: "log", go: "#/calculator/tracker" },
    { label: "Calculator · Schedule", k: "Tool", icon: "cal", go: "#/calculator/schedule" },
    { label: "Dose reminders", k: "Tool", icon: "bell", go: "#/calculator/reminders" },
    { label: "My vials · inventory", k: "Tool", icon: "vial", go: "#/calculator/vials" },
    { label: "Injection site rotation", k: "Tool", icon: "shield", go: "#/calculator/tracker" },
    { label: "Progress charts", k: "Page", icon: "chart", go: "#/progress" },
    { label: "Notifications", k: "Page", icon: "bell", go: "#/notifications" },
    { label: "Settings · Backup & restore", k: "Page", icon: "gear", go: "#/settings" },
    { label: "About & disclaimer", k: "Page", icon: "info", go: "#/about" });
  AREAS.forEach(a => items.push({ label: a.name, k: "Research area", icon: "research", go: "#/research/" + a.id }));
  LEARN.forEach(l => items.push({ label: l.title, k: "Learn", icon: "learn", go: "#/learn/" + l.id }));
  items.push({ label: "How to reconstitute peptides", k: "Guide", icon: "flask", go: "#/learn/how-to-reconstitute" });
  LIBRARY.forEach(e => items.push({ label: e.n, k: "Library · " + e.c, icon: "vial", go: "#/library?q=" + encodeURIComponent(e.n.split(" ")[0]) }));
  Object.keys(COMPOUNDS).forEach(c => items.push({ label: c, k: "Compound", icon: "flask", go: "#/research?q=" + encodeURIComponent(c) }));
  if (!auth.unlocked()) { // visitors: only public pages in search (member tools, Library and Research stay hidden)
    const pub = items.filter(it => it.k === "Page" && (it.label === "Calculator" || /^About/.test(it.label)));
    pub.push({ label: "Member Sign In / Request Access", k: "Members", icon: "shield", go: "#/signin" }, { label: "Share with a friend", k: "Share", icon: "ext", go: "#/calculator", share: true });
    return pub;
  }
  items.push(
    { label: "Peptide Encyclopedia & Catalog", k: "Page", icon: "learn", go: "#/encyclopedia" },
    { label: "Product Price Catalog (191 items)", k: "Catalog", icon: "vial", go: "#/encyclopedia/catalog" },
    { label: "Study & Chemistry Guide", k: "Guide", icon: "flask", go: "#/encyclopedia/guide" }
  );
  const enc = encyclopedia.getEncyclopediaSync();
  if (enc) {
    enc.profiles.forEach(p => items.push({ label: p.name + " (" + p.code + ")", k: "Encyclopedia · " + p.badge, icon: "learn", go: "#/encyclopedia/profile/" + p.id }));
    enc.catalog.categories.forEach(c => c.items.forEach(it => items.push({ label: it.sku + " · " + it.product + " — " + it.profileName, k: "$" + it.vialPrice.toFixed(2) + " / vial", icon: "vial", go: "#/encyclopedia/profile/" + it.profileId })));
  }
  items.push({ label: "Share with a friend", k: "Share", icon: "ext", go: location.hash || "#/", share: true });
  return items;
}
let pItems = [], pSel = 0;
function openPalette() {
  const p = $("#palette"); p.hidden = false; const inp = $("#paletteInput"); inp.value = ""; renderPalette(""); setTimeout(() => inp.focus(), 20);
  if (auth.unlocked() && !encyclopedia.getEncyclopediaSync()) {
    encyclopedia.loadEncyclopedia().then(() => { if (!$("#palette").hidden) renderPalette($("#paletteInput").value); }).catch(() => {});
  }
}
function closePalette() { $("#palette").hidden = true; }
function score(label, q) {
  const l = label.toLowerCase(); if (!q) return 1; if (l.startsWith(q)) return 3; if (l.includes(q)) return 2;
  let i = 0; for (const ch of l) if (ch === q[i]) i++; return i === q.length ? 1 : 0;
}
function renderPalette(q) {
  q = q.trim().toLowerCase();
  pItems = paletteItems().map(it => ({ ...it, s: score(it.label + " " + it.k, q) })).filter(it => it.s > 0).sort((a, b) => b.s - a.s).slice(0, q ? 30 : 14);
  pSel = 0;
  $("#paletteList").innerHTML = pItems.length ? pItems.map((it, i) => '<li role="option" data-i="' + i + '" class="' + (i === 0 ? "on" : "") + '">' + ico(it.icon) + '<span>' + esc(it.label) + '</span><span class="k">' + esc(it.k) + '</span></li>').join("") : '<li class="muted">No results</li>';
}
function choose(i) { const it = pItems[i]; if (!it) return; closePalette(); if (it.share) { shareApp(); return; } location.hash = it.go; }
function initPalette() {
  $("#searchBtn").onclick = openPalette;
  $("#palette").addEventListener("click", e => { if (e.target.id === "palette") closePalette(); const li = e.target.closest("li[data-i]"); if (li) choose(+li.dataset.i); });
  $("#paletteInput").addEventListener("input", e => renderPalette(e.target.value));
  $("#paletteInput").addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pSel = (pSel + (e.key === "ArrowDown" ? 1 : -1) + pItems.length) % pItems.length;
      $$("#paletteList li").forEach((li, i) => li.classList.toggle("on", i === pSel)); $$("#paletteList li")[pSel]?.scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter") choose(pSel);
  });
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#palette").hidden ? openPalette() : closePalette(); }
    if (e.key === "Escape") { closePalette(); const s = $("#sheet"); if (!s.hidden) { s.hidden = true; s.innerHTML = ""; } }
  });
}

/* ---------- particle background ---------- */
function initBg() {
  const c = $("#bg"), ctx = c.getContext("2d"); let w, h, pts = [], raf;
  const small = innerWidth < 700; const dpr = Math.min(small ? 1 : 1.5, window.devicePixelRatio || 1);
  const resize = () => { w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
    const n = Math.round(Math.min(small ? 28 : 55, (innerWidth * innerHeight) / (small ? 26000 : 18000)));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random() * .8 + .2, vx: (Math.random() - .5) * .25 * dpr, vy: (Math.random() - .5) * .25 * dpr, r: Math.random() < .08 })); };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) { p.x += p.vx * p.z; p.y += p.vy * p.z; if (p.x < 0) p.x = w; if (p.x > w) p.x = 0; if (p.y < 0) p.y = h; if (p.y > h) p.y = 0; }
    ctx.lineWidth = dpr * .6;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy, max = (130 * dpr) ** 2;
      if (d < max) { ctx.strokeStyle = "rgba(60,150,255," + (0.16 * (1 - d / max)) + ")"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (const p of pts) { ctx.fillStyle = p.r ? "rgba(255,60,80,.8)" : "rgba(140,200,255," + (0.35 + p.z * .5) + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, (p.r ? 1.8 : 1.2) * p.z * dpr + .4, 0, 7); ctx.fill(); }
    if (!reduced() && !document.hidden) raf = requestAnimationFrame(draw);
  };
  resize(); addEventListener("resize", () => { resize(); if (reduced()) draw(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !reduced()) { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); } });
  draw();
}

/* ---------- in-app reminder banner (fallback for notifications) ---------- */
function showReminderBanner(it) {
  let b = $("#remBanner"); if (!b) { b = document.createElement("div"); b.id = "remBanner"; b.className = "rem-banner"; document.body.appendChild(b); }
  b.innerHTML = '<div class="grow"><b>' + esc(it.compound) + '</b> is due · ' + esc(it.time) + (doseText(it) ? ' · ' + esc(doseText(it)) : '') + '</div><button class="btn sm primary" data-rb="log">Log it</button><button class="btn sm ghost" data-rb="x" aria-label="Dismiss">' + icon("x") + '</button>';
  b.hidden = false;
  b.onclick = (e) => { const k = e.target.closest("[data-rb]"); if (!k) return; if (k.dataset.rb === "log") { logDue(it); toast("Logged ✔"); if (parseHash().path === "/") router(); } b.hidden = true; };
}
onReminder(showReminderBanner);

buildNav(); initPalette(); initBg(); initShare();
$("#view").innerHTML = '<div class="page"><div class="gate card"><p class="muted" style="text-align:center;margin:0">Loading…</p></div></div>';
let booted = false, lastKey = null;
// Each account gets its own saved data; signed out / not approved = clean empty state
const syncUserStore = () => { const a = auth.get(); store.useUser(auth.unlocked() && a.user ? a.user.id : null); if (auth.unlocked()) { try { syncPlannerReminders(); } catch (e) { console.warn(e); } } };
auth.sub(() => {
  syncUserStore();
  updateChrome();
  if (auth.unlocked()) initReminders();
  const k = auth.key(); if (k !== lastKey) { lastKey = k; if (booted) router(); }
});
document.addEventListener("ap-pending", updateChrome);
initAuth().catch(e => console.warn("auth", e)).finally(() => { booted = true; lastKey = auth.key(); syncUserStore(); updateChrome(); addEventListener("hashchange", router); router(); });
if ("serviceWorker" in navigator && location.protocol === "https:") {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(e => console.warn("SW", e)));
}
export { router };
