import { esc, icon, ico } from "../util.js";
import { LEARN, DISCLAIMER } from "../data.js";
import { QUICK_STEPS, SUPPLIES, DETAILED, MATH, WHY, RECON_NOTE, stepCards, faqHTML, mathCTA } from "../content/recon.js";

function featured(el) {
  el.innerHTML = `<div class="crumbs"><a href="#/learn">Learn</a> › <span>How to reconstitute peptides</span></div>
  <section class="hero" style="padding-top:40px"><div class="hero-stars"><i></i><i></i><i></i></div><div class="eyebrow">Featured guide</div>
   <h1 class="h1" style="margin-top:10px"><span>How to</span><span class="glow-text">Reconstitute Peptides</span></h1>
   <p class="lead">Follow these steps carefully to reconstitute properly and maintain potency.</p><div class="row">${mathCTA}</div></section>
  <div class="eyebrow" style="margin:26px 0 12px">4 quick steps</div>
  ${stepCards(QUICK_STEPS, true)}
  <div class="grid g2" style="margin-top:16px;align-items:start">
   <div class="card"><div class="card-title">${ico("check")}<h3 class="h3">Supplies needed</h3></div><div class="list" id="supplies">${SUPPLIES.map((s, i) => '<label class="item toggle" style="cursor:pointer"><input type="checkbox" data-s="' + i + '"><span>' + esc(s) + '</span></label>').join("")}</div></div>
   <div class="card"><div class="card-title">${ico("calc")}<h3 class="h3">Why use a mixing calculator?</h3></div><p class="muted" style="margin:0">${esc(WHY)}</p></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="eyebrow">Step by step</div><h2 class="h2" style="margin:8px 0 14px">The detailed guide</h2>
   <ol class="detail-steps">${DETAILED.map((s, i) => '<li><span class="dnum">' + (i + 1) + '</span><div><b>Step ' + (i + 1) + ': ' + esc(s.t) + '</b><p>' + s.d + '</p></div></li>').join("")}</ol></div>
  <div class="card math-card" style="margin-top:16px"><div class="eyebrow">Understanding the math</div><h2 class="h2" style="margin:8px 0 14px">The “Peptide Math”</h2>
   <div class="math-flow">${MATH.map((m, i) => '<div class="mf"><span class="mf-n">' + (i + 1) + '</span><div><div class="h3" style="font-size:13px;color:var(--cyan)">' + m[0] + '</div><div>' + m[1] + '</div></div></div>').join("")}</div>
   <div class="math-result"><div><span>5 mg + 2 mL</span><b>2,500 mcg/mL</b></div><div><span>1 unit</span><b>25 mcg</b></div><div><span>250 mcg</span><b class="glow-text">10 units</b></div></div>
   <div class="row" style="margin-top:14px">${mathCTA}</div></div>
  <div class="card" style="margin-top:16px"><div class="eyebrow">FAQ</div><h2 class="h2" style="margin:8px 0 12px">Common questions</h2>${faqHTML()}</div>
  <div class="notice" style="margin-top:16px">${esc(RECON_NOTE)} ${esc(DISCLAIMER)}</div>`;
  const key = "ap.supplies"; let saved = []; try { saved = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
  el.querySelectorAll("[data-s]").forEach(cb => { cb.checked = saved.includes(+cb.dataset.s); cb.onchange = () => { const v = [...el.querySelectorAll("[data-s]:checked")].map(x => +x.dataset.s); localStorage.setItem(key, JSON.stringify(v)); }; });
}

export function render(el, [id]) {
  if (id === "how-to-reconstitute" || id === "reconstitute") return featured(el);
  const a = LEARN.find(x => x.id === id);
  if (a) {
    const i = LEARN.indexOf(a), nxt = LEARN[(i + 1) % LEARN.length];
    el.innerHTML = `<div class="crumbs"><a href="#/learn">Learn</a> › <span>${esc(a.title)}</span></div>
     <article class="card article" style="max-width:780px;margin:0 auto"><div class="card-title">${ico(a.icon)}<div class="eyebrow">Learn</div></div><h1 class="h2">${esc(a.title)}</h1>${a.body}
     ${a.id === "reconstitution" ? '<a class="btn primary" href="#/learn/how-to-reconstitute" style="margin-top:10px">Step-by-step: How to reconstitute ' + icon("arrow") + '</a>' : ''}
     <div class="notice" style="margin-top:18px">${esc(DISCLAIMER)}</div>
     <a class="btn" href="#/learn/${nxt.id}" style="margin-top:14px">Next: ${esc(nxt.title)} ${icon("arrow")}</a></article>`;
    return;
  }
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Learn hub</div><h1 class="h2" style="margin-top:8px">Know the <span class="glow-text">fundamentals</span></h1><p class="sub">Plain-English guides to the math and handling behind peptide research.</p></div></div>
   <a class="card hover featured-card" href="#/learn/how-to-reconstitute"><div class="row between"><span class="tag red">★ Featured</span>${ico("flask")}</div>
    <h2 class="h2" style="margin:12px 0 6px">How to Reconstitute Peptides</h2><p class="muted" style="margin:0 0 12px">4 quick steps, a supplies checklist, the detailed guide, the peptide math and an FAQ.</p>
    <div class="row" style="gap:8px">${QUICK_STEPS.map((s, i) => '<span class="tag">' + (i + 1) + ' · ' + esc(s.t.replace(/[“”]/g, "")) + '</span>').join("")}</div></a>
   <div class="grid g3 stagger" style="margin-top:14px">${LEARN.map((l, i) => `<a class="card hover" href="#/learn/${l.id}" style="display:flex;flex-direction:column;gap:10px">${ico(l.icon, i === 4)}<h3 class="h3">${esc(l.title)}</h3><span class="tag" style="align-self:flex-start">Read guide →</span></a>`).join("")}</div>
   <div class="notice" style="margin-top:18px">${esc(DISCLAIMER)}</div>`;
}
