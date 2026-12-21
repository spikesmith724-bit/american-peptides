import { shareButton } from "../features/share.js";
import { $, esc, ico, icon, todayISO, fmt, toast, sheet } from "../util.js";
import { dueOn, logDue, doseText } from "../features/reminders.js";
import { suggestSite, mixedStatus, activeVialFor, mlForDose, normSite, setLogSite, undoLog } from "../features/doses.js";
import { mountBodyMap } from "../features/bodymap.js";
import { sealedTotal } from "../features/inventory.js";
import { auth } from "../auth.js";
import { mountGate } from "./gate.js";
import { store } from "../store.js";
import { DISCLAIMER } from "../data.js";

const heroArt = `<svg class="hero-art" viewBox="0 0 200 240" aria-hidden="true">
 <defs><linearGradient id="hg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7fd4ff"/><stop offset="1" stop-color="#1e5bff"/></linearGradient>
 <linearGradient id="hglass" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,.25)"/><stop offset=".5" stop-color="rgba(255,255,255,.04)"/><stop offset="1" stop-color="rgba(255,255,255,.18)"/></linearGradient></defs>
 <rect x="70" y="20" width="60" height="26" rx="5" fill="#c8102e"/><rect x="70" y="20" width="60" height="7" rx="3" fill="#ff4a60"/>
 <rect x="78" y="46" width="44" height="14" fill="#9fb3cc"/>
 <path d="M66 60h68a10 10 0 0 1 10 10v140a14 14 0 0 1-14 14H70a14 14 0 0 1-14-14V70a10 10 0 0 1 10-10z" fill="url(#hglass)" stroke="rgba(160,210,255,.7)" stroke-width="2"/>
 <path d="M58 130h84v80a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z" fill="url(#hg)" opacity=".85"><animate attributeName="d" dur="4s" repeatCount="indefinite" values="M58 130h84v80a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z;M58 126h84v84a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z;M58 130h84v80a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z"/></path>
 <rect x="64" y="92" width="72" height="30" rx="3" fill="#f4f8ff"/><rect x="64" y="92" width="72" height="6" fill="#c8102e"/>
 <text x="100" y="116" text-anchor="middle" font-family="Bebas Neue,Oswald,sans-serif" font-size="15" fill="#06204a" letter-spacing="1">AMERICAN</text>
 <path d="M100 150l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff" opacity=".95"/>
</svg>`;

const words = (txt, cls, delay) => txt.split(' ').map((w, k) => '<span class="w ' + cls + '" style="animation-delay:' + (delay + k * 0.12).toFixed(2) + 's">' + w + '</span>').join(' ');

export function render(el) {
  const s = store.get();
  const today = todayISO();
  const upcoming = s.schedule.filter(x => x.status === "scheduled" && x.date >= today).length;
  const active = s.stacks.find(x => x.id === s.activeStackId);
  const name = s.settings?.name || "Spike";
  el.innerHTML = `
  <section class="lhero">
    <div class="lh-chip" aria-hidden="true">250 mcg<b>10 UNITS</b><div class="bar"><i></i></div></div>
    ${heroArt.replace('class="hero-art"', 'class="lh-art"')}
    <div class="eyebrow" style="position:relative;z-index:1">American Peptides</div>
    <h1 class="lh-title">${words("Peptides Work—", "hot", 0)}<br>${words("Until the Math", "", 0.35)}<br><span class="w freak redw" style="animation-delay:.8s">Freaks</span> ${words("You Out", "", 0.95)}</h1>
    <div class="lh-body">
      <p>You've done the research. You know peptides can support recovery, optimize hormones, and enhance your health in ways nothing else can.</p>
      <p>But then you open the vial. You stare at the syringe. And suddenly you're Googling <span class="gq">how many units is 250mcg<span class="caret"></span></span> at 6am, scrolling through forum threads that somehow make it more confusing.</p>
      <p>The fear of getting it wrong is real. Too much BAC water? Now your doses don't line up. Wrong dose? You're either wasting product or second-guessing every injection.</p>
    </div>
    <div class="lh-close">The science behind peptides is complex. <b>But the application doesn't need to be.</b></div>
    <div class="lh-cta"><a class="btn primary" href="#/calculator">${icon("syringe")} Calculate my dose</a><a class="btn" href="#/learn/how-to-reconstitute">${icon("flask")} How to reconstitute</a></div>
    <div class="scroll-cue"><i></i>Your command center below</div>
  </section>
  <div id="free26Banner"></div>
  <section id="today" style="margin-top:22px"></section>
  <section class="hero" style="margin-top:22px;padding:24px 20px">
    <div class="hero-stars"><i></i><i></i><i></i><i></i><i></i></div>
    ${heroArt}
    <div class="eyebrow" style="margin-top:8px">Research HQ</div>
    <h2 class="h2" style="margin-top:10px">Welcome to <span class="glow-text">American Peptides</span></h2>
    <p class="lead" style="margin:10px 0 16px">Welcome back, <b class="blue">${esc(name)}</b>. Your calculator, stack planner, peptide library, vial vault and research, all in one place.</p>
    <div class="row"><a class="btn sm primary" href="#/library">${icon("vial")} Peptide library</a><a class="btn sm" href="#/learn/how-to-reconstitute">${icon("flask")} How to reconstitute</a></div>
  </section>

  <div class="eyebrow" style="margin:28px 0 10px">Command center</div>
  <section class="grid g4 stagger">
    ${stat("vial", sealedTotal() + s.vials.length, "Vials on hand", "#/calculator/vials")}
    ${stat("log", s.logs.length, "Doses logged", "#/calculator/tracker")}
    ${stat("stack", active ? active.items.length : 0, active ? "Active stack · " + esc(active.heading || "Stack") : "Active stack", "#/my-stack")}
    ${stat("clock", upcoming, "Upcoming doses", "#/calculator/schedule", true)}
  </section>

  <div class="eyebrow" style="margin:28px 0 10px">Your research toolkit</div>
  <section class="grid g2 stagger">
    ${tool("calc", "Peptide Calculator", "Reconstitution math, syringe visual, vial vault, tracker and schedule.", "#/calculator")}
    ${tool("planner", "Stack Planner", "Build a weekly protocol and export a sharp poster or calendar file.", "#/planner")}
    ${tool("research", "Research Tool", "Explore 10 goal areas and jump straight to PubMed.", "#/research")}
    ${tool("ai", "Liberty Guide", "Built-in helper for reconstitution, units, storage and app how-tos.", "#/assistant", "Built-in guide")}
  </section>

  <div class="eyebrow" style="margin:28px 0 10px">Everything else</div>
  <section class="grid g3 stagger">
    ${link("vial", "Peptide Library", "50+ reference protocols, math-checked", "#/library")}
    ${link("flask", "How to Reconstitute", "4 steps, peptide math, FAQ", "#/learn/how-to-reconstitute")}
    ${link("chart", "Progress", "Weight, sleep, energy, mood charts", "#/progress")}
    ${link("bell", "Reminders", "Dose times and alerts", "#/calculator/reminders")}
    ${link("stack", "My Stack", "Active protocol and inventory", "#/my-stack")}
    ${link("learn", "Learn", "Reconstitution, units, storage, COAs", "#/learn")}
    ${link("bell", "Notifications", "Reminders & updates", "#/notifications")}
    ${link("gear", "Settings", "Backup, restore, clear data", "#/settings")}
  </section>
  <p class="muted small" style="margin-top:22px;text-align:center">${esc(DISCLAIMER)}</p>`;
  if (!auth.unlocked()) { // public landing: hero stays, tools sit behind the gate
    let n = el.querySelector(".lhero").nextElementSibling; while (n) { const x = n.nextElementSibling; n.remove(); n = x; }
    el.insertAdjacentHTML("beforeend", '<section class="gate-page" id="gateHome" style="margin-top:22px"></section><p class="muted small" style="margin-top:22px;text-align:center">' + esc(DISCLAIMER) + '</p>');
    mountGate($("#gateHome", el)); return;
  }
  const au = auth.get(); // approved members from before $cashtags were required: a reminder, never a lock
  if (au.user && au.profile && au.profile.status === "approved" && !au.profile.cashtag && !au.admin && !au.offline) {
    const t = $("#today", el);
    if (t) t.insertAdjacentHTML("beforebegin", '<a class="cashtag-banner" href="#/account"><b>Add your Cash App $cashtag</b><span>Link the $cashtag you paid from to your account.</span></a>');
  }
  try { const pc = sessionStorage.getItem("ap.promoOk"); if (pc) { sessionStorage.removeItem("ap.promoOk"); setTimeout(() => toast("Promo code accepted ✔ Welcome to American Peptides!"), 400); } } catch {}
  drawToday($("#today", el));
  const hero = el.querySelector(".hero .row");
  if (hero) hero.insertAdjacentHTML("beforeend", shareButton("Share with a friend", "btn sm"));
  showFree26($("#free26Banner", el));
}
// 26th member: tell them they got in free (dismiss is remembered on this device)
function showFree26(box) {
  if (!box) return;
  const au = auth.get(), p = au.profile || {};
  const is26 = p.free26 || /26th Member/i.test(p.payment_note || "");
  let dismissed = false; try { dismissed = localStorage.getItem("ap.free26Dismissed") === "1"; } catch {}
  if (!is26 || dismissed) { box.innerHTML = ""; return; }
  box.innerHTML = '<div class="free26-banner" role="status"><div class="grow"><b>🎉 Congrats — you\'re Member #26!</b><span>Your full American Peptides access is FREE — no code needed.</span></div><button class="btn sm ghost" id="free26X" aria-label="Dismiss">' + icon("x") + '</button></div>';
  $("#free26X", box).onclick = () => { try { localStorage.setItem("ap.free26Dismissed", "1"); } catch {} box.innerHTML = ""; };
}
function drawToday(box) {
  const s = store.get(), items = dueOn(todayISO()), sug = suggestSite();
  const alerts = s.vials.map(v => ({ v, st: mixedStatus(v) })).filter(x => x.st && x.st.level !== "ok" && x.v.remainingMl > 1e-6);
  const row = (it, i) => {
    const v = activeVialFor({ invId: it.invId, compound: it.compound }), u = v ? mlForDose(v, it.amount, it.unit) * 100 : NaN;
    const done = it.log || it.done;
    return '<div class="item due' + (done ? " done" : "") + '"><div class="due-time">' + esc(it.time) + '</div><div class="grow"><div class="t">' + esc(it.compound) + '</div><div class="s">' + [doseText(it), isFinite(u) && u > 0 ? fmt(u, 1) + " units" : "", done && it.log ? "✓ " + new Date(it.log.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + (it.log.site ? " · " + esc(normSite(it.log.site)) : "") : ""].filter(Boolean).join(" · ") + '</div></div>'
      + (done ? (it.log ? '<button class="btn sm ghost" data-tsite="' + it.log.id + '">Site</button><button class="btn sm ghost" data-tundo="' + it.log.id + '" aria-label="Undo">' + icon("x") + '</button>' : '<span class="tag ok">Done</span>') : '<button class="btn sm primary" data-tlog="' + i + '">' + icon("check") + ' Log it</button>') + '</div>';
  };
  const left = items.filter(x => !x.log && !x.done).length;
  box.innerHTML = '<div class="card today"><div class="row between" style="gap:10px"><div class="card-title" style="margin:0">' + ico("bell", left > 0) + '<div><h3 class="h3">Today\'s doses</h3><div class="muted small">' + (items.length ? (left ? left + " to go · next site " : "All done · next site ") + '<b class="blue">' + esc(sug) + '</b>' : "No doses due today") + '</div></div></div><a class="btn sm" href="#/calculator/reminders">' + icon("plus") + ' Reminders</a></div>'
    + '<div class="list" style="margin-top:12px">' + (items.length ? items.map(row).join("") : '<div class="empty">Set a reminder for each peptide and today\'s doses show up here with a one-tap <b>Log it</b>.</div>') + '</div>'
    + (alerts.length ? '<div class="list" style="margin-top:10px">' + alerts.map(({ v, st }) => '<a class="item cdalert ' + st.level + '" href="#/calculator/vials"><span class="tag cd ' + st.level + '">' + (st.level === "expired" ? "⚠ Expired" : "⏳ " + esc(st.label)) + '</span><div class="grow"><div class="t">' + esc(v.name) + '</div><div class="s">Mixed vial · ' + (st.level === "expired" ? "past the 28-day window" : "28-day window ending soon") + '</div></div></a>').join("") + '</div>' : '')
    + '</div>';
  box.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.tlog) { const it = items[+d.tlog]; const log = logDue(it); toast("Logged ✔ · " + normSite(log.site)); drawToday(box); }
    else if (d.tundo) { undoLog(d.tundo); toast("Log removed"); drawToday(box); }
    else if (d.tsite) { const l = store.get().logs.find(x => x.id === d.tsite); let pick = l.site;
      sheet('<h3 class="h2">Injection site</h3><p class="muted small">Tap where you injected. Suggested next: ' + esc(sug) + '.</p><div id="tsMap"></div><div class="row" style="margin-top:14px"><button class="btn primary" id="tsGo">' + icon("check") + ' Save</button><button class="btn ghost" data-close>Cancel</button></div>', (card, close) => {
        mountBodyMap($("#tsMap", card), { value: pick, logs: store.get().logs.filter(x => x.id !== l.id), onChange: v => pick = v });
        $("#tsGo", card).onclick = () => { setLogSite(l.id, pick); close(); drawToday(box); };
      }); }
  };
}
const stat = (i, n, l, href, red) => `<a class="card hover stat" href="${href}"><div class="row between">${ico(i, red)}<span class="muted">${icon("arrow").replace("<svg", '<svg width="16" height="16" style="stroke:currentColor;fill:none;stroke-width:2"')}</span></div><div class="num" data-count="${n}">0</div><div class="lbl">${l}</div></a>`;
const tool = (i, t, d, href, tag) => `<a class="card hover" href="${href}" style="display:flex;gap:14px;align-items:flex-start">${ico(i)}<div style="flex:1"><div class="row between"><h3 class="h3">${t}</h3>${tag ? '<span class="tag">' + tag + '</span>' : ''}</div><p class="muted" style="margin:6px 0 10px;font-size:14px">${d}</p><span class="tag">Open tool →</span></div></a>`;
const link = (i, t, d, href) => `<a class="card hover" href="${href}" style="display:flex;gap:12px;align-items:center">${ico(i)}<div style="flex:1;min-width:0"><h3 class="h3" style="font-size:15px">${t}</h3><div class="muted small">${d}</div></div></a>`;
