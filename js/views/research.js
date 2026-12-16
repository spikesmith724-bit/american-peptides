import { $, $$, esc, icon, ico } from "../util.js";
import { AREAS, COMPOUNDS, pubmed, DISCLAIMER } from "../data.js";

const compCard = (name) => `<div class="item" style="align-items:flex-start">${ico("flask")}<div class="grow"><div class="t">${esc(name)}</div><div class="s" style="margin:4px 0 8px">${esc(COMPOUNDS[name] || "")}</div>
  <div class="row"><a class="btn sm" href="${pubmed(name)}" target="_blank" rel="noopener">${icon("ext")} PubMed</a><a class="btn sm ghost" href="#/planner">Plan</a></div></div></div>`;

export function render(el, [areaId, angleIdx], query) {
  const area = AREAS.find(a => a.id === areaId);
  if (area && angleIdx != null && area.angles[+angleIdx]) {
    const ang = area.angles[+angleIdx];
    el.innerHTML = `<div class="crumbs"><a href="#/research">Research</a> › <a href="#/research/${area.id}">${esc(area.name)}</a> › <span>${esc(ang.name)}</span></div>
    <div class="card"><div class="eyebrow">${esc(area.name)}</div><h1 class="h2" style="margin:8px 0 6px">${esc(ang.name)}</h1><p class="muted">Compounds commonly discussed in research on this topic. Descriptions are neutral summaries. Read the primary literature.</p>
     <div class="list stagger" style="margin-top:14px">${ang.c.map(compCard).join("")}</div></div>
    <p class="muted small" style="text-align:center">${esc(DISCLAIMER)}</p>`;
    return;
  }
  if (area) {
    el.innerHTML = `<div class="crumbs"><a href="#/research">${icon("back").replace("<svg", '<svg width="14" height="14" style="display:inline;stroke:currentColor;fill:none;stroke-width:2"')} Back</a></div>
    <div class="card" style="max-width:720px;margin:0 auto"><div class="eyebrow">Research area</div><h1 class="h2" style="margin:8px 0 6px">${area.emoji} ${esc(area.name)}</h1><p class="muted">Which angle is closest to what you want to explore?</p>
     <div class="grid g2 stagger" style="margin-top:14px">${area.angles.map((a, i) => '<a class="item card hover" style="padding:16px" href="#/research/' + area.id + '/' + i + '"><div class="grow"><div class="t">' + esc(a.name) + '</div><div class="s">' + a.c.length + ' compounds</div></div>' + icon("arrow").replace("<svg", '<svg width="18" height="18" style="stroke:var(--cyan);fill:none;stroke-width:2"') + '</a>').join("")}</div></div>`;
    return;
  }
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Research Tool</div><h1 class="h2" style="margin-top:8px">What are you <span class="glow-text">researching?</span></h1><p class="sub">Pick a goal area, narrow it to an angle, and get a list of commonly studied compounds with direct PubMed links.</p></div></div>
   <input class="in" id="rq" placeholder="Search compounds (e.g. BPC-157, GHK-Cu)…" value="${esc(query.q || "")}" style="margin-bottom:14px">
   <div id="rqOut"></div>
   <div class="grid g3 stagger" id="areas">${AREAS.map(a => `<a class="card hover area" href="#/research/${a.id}"><div class="row between"><span class="emoji">${a.emoji}</span>${icon("arrow").replace("<svg", '<svg width="18" height="18" style="stroke:var(--cyan);fill:none;stroke-width:2"')}</div><h3 class="h3">${esc(a.name)}</h3><p class="muted small" style="margin:0">${esc(a.blurb)}</p><div class="row" style="gap:6px">${a.angles.map(x => '<span class="tag">' + esc(x.name) + '</span>').join("")}</div></a>`).join("")}</div>
   <p class="muted small" style="text-align:center;margin-top:18px">${esc(DISCLAIMER)}</p>`;
  const q = $("#rq", el), out = $("#rqOut", el);
  const run = () => { const v = q.value.trim().toLowerCase(); if (!v) { out.innerHTML = ""; return; }
    const hits = Object.keys(COMPOUNDS).filter(n => n.toLowerCase().includes(v) || COMPOUNDS[n].toLowerCase().includes(v));
    out.innerHTML = '<div class="card" style="margin-bottom:14px"><h3 class="h3">' + hits.length + ' match' + (hits.length === 1 ? "" : "es") + '</h3><div class="list" style="margin-top:10px">' + (hits.map(compCard).join("") || '<div class="empty">No compounds match. Try PubMed directly: <a target="_blank" rel="noopener" href="' + pubmed(q.value) + '">search “' + esc(q.value) + '”</a></div>') + '</div></div>'; };
  q.oninput = run; run();
}
