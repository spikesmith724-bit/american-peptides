import { esc, ico, icon, todayISO } from "../util.js";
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
    #{heroArt.replace('class="hero-art"', 'class="lh-art"')}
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
  <section class="hero" style="margin-top:22px;padding:24px 20px">
    <div class="hero-stars"><i></i><i></i><i></i><i></i><i></i></div>
    ${heroArt}
    <div class="eyebrow" style="margin-top:8px">Research HQ</div>
    <h2 class="h2" style="margin-top:10px">Welcome to <span class="glow-text">American Peptides</span></h2>
    <p class="lead" style="margin:10px 0 16px">Welcome back, <b class="blue">${esc(name)}</b>. Your calculator, stack planner, peptide library, vial vault and research, all in one place.</p>
    <div class="row"><a class="btn sm primary" href="#/library">${icon("vial")} Peptide library</a><a class="btn sm" href="#/order-builder">Start my journey ${icon("arrow")}</a></div>
  </section>

  <div class="eyebrow" style="margin:28px 0 10px">Command center</div>
  <section class="grid g4 stagger">
    ${stat("vial", s.vials.length, "Vials in vault", "#/calculator/vials")}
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
    ${link("stack", "My Stack", "Active protocol and inventory", "#/my-stack")}
    ${link("cart", "Order Builder", "Guided research list with vial math", "#/order-builder")}
    ${link("store", "Vendor Directory", "Profiles, price sheets, COAs, compare", "#/vendors")}
    ${link("learn", "Learn", "Reconstitution, units, storage, COAs", "#/learn")}
    ${link("chat", "Live Chat", "Community rooms", "#/chat", true)}
    ${link("users", "Group Buys", "Pool orders together", "#/group-buys", true)}
    ${link("bell", "Notifications", "Reminders & updates", "#/notifications")}
    ${link("gear", "Settings", "Backup, restore, clear data", "#/settings")}
  </section>
  <p class="muted small" style="margin-top:22px;text-align:center">${esc(DISCLAIMER)}</p>`;
}
const stat = (i, n, l, href, red) => `<a class="card hover stat" href="${href}"><div class="row between">${ico(i, red)}<span class="muted">${icon("arrow").replace("<svg", '<svg width="16" height="16" style="stroke:currentColor;fill:none;stroke-width:2"')}</span></div><div class="num" data-count="${n}">0</div><div class="lbl">${l}</div></a>`;
const tool = (i, t, d, href, tag) => `<a class="card hover" href="${href}" style="display:flex;gap:14px;align-items:flex-start">${ico(i)}<div style="flex:1"><div class="row between"><h3 class="h3">${t}</h3>${tag ? '<span class="tag">' + tag + '</span>' : ''}</div><p class="muted" style="margin:6px 0 10px;font-size:14px">${d}</p><span class="tag">Open tool →</span></div></a>`;
const link = (i, t, d, href, soon) => `<a class="card hover" href="${href}" style="display:flex;gap:12px;align-items:center">${ico(i, soon)}<div style="flex:1;min-width:0"><h3 class="h3" style="font-size:15px">${t}</h3><div class="muted small">${d}</div></div>${soon ? '<span class="tag red">Soon</span>' : ''}</a>`;
