import { $, esc, fmt, num, icon, ico, prettyDate, todayISO } from "../util.js";
import { store } from "../store.js";
import { perWeek, freqText, weeksOf, drawUnits } from "./planner.js";

export function render(el) {
  const s = store.get(), stack = s.stacks.find(x => x.id === s.activeStackId), today = todayISO();
  const next = s.schedule.filter(x => x.status === "scheduled" && x.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">My Stack</div><h1 class="h2" style="margin-top:8px">Your plan, <span class="glow-text">inventory</span> & schedule</h1></div><a class="btn primary" href="#/planner">${icon("planner")} Edit planner</a></div>
  <div class="grid g2" style="align-items:start">
   <div class="card"><div class="card-title">${ico("stack")}<div><h3 class="h3">Active stack</h3><div class="muted small">${stack ? prettyDate(stack.start) + " → " + prettyDate(stack.end) + " · " + fmt(weeksOf(stack), 1) + " weeks" : "None selected"}</div></div></div>
    ${stack ? '<h2 class="h2" style="margin-bottom:10px">' + esc(stack.heading) + '</h2><div class="list">' + stack.items.map(it => `<div class="item"><div class="grow"><div class="t">${esc(it.name)}</div><div class="s">${num(it.dose) > 0 ? fmt(num(it.dose), 3) + it.unit : "dose not set"} · ${freqText(it.days)} · ${it.timing}${isFinite(drawUnits(it)) ? " · " + fmt(drawUnits(it), 1) + " U" : ""}</div></div><div style="text-align:right"><b class="blue">${num(it.dose) > 0 ? fmt(perWeek(it), 2) + it.unit : "—"}</b><div class="muted small">per week</div></div></div>`).join("") + '</div>'
      : (s.stacks.length ? '<label class="f">Choose a saved stack</label><select class="in" id="pick"><option value="">Choose a stack</option>' + s.stacks.map(x => '<option value="' + x.id + '">' + esc(x.heading) + '</option>').join("") + '</select>' : '<div class="empty">Save a protocol in the planner to connect it here and to your calendar.<br><br><a class="btn sm primary" href="#/planner">Open planner</a></div>')}
   </div>
   <div class="grid" style="gap:14px">
    <div class="card"><div class="row between"><div class="card-title" style="margin:0">${ico("vial")}<h3 class="h3">Inventory</h3></div><a class="btn sm" href="#/calculator/vials">Vial vault</a></div>
     <div class="list" style="margin-top:12px">${s.vials.length ? s.vials.map(v => { const left = v.doseMl ? v.remainingMl / v.doseMl : 0; return '<div class="item"><div class="grow"><div class="t">' + esc(v.name) + '</div><div class="s">' + fmt(v.amount, 2) + ' ' + v.unitLabel + ' · ' + esc(v.doseLabel) + '</div></div><span class="tag' + (left < 3 ? " red" : "") + '">' + fmt(left, 1) + ' left</span></div>'; }).join("") : '<div class="empty">No vials saved yet.</div>'}</div></div>
    <div class="card"><div class="row between"><div class="card-title" style="margin:0">${ico("clock", true)}<h3 class="h3">Up next</h3></div><a class="btn sm" href="#/calculator/schedule">Schedule</a></div>
     <div class="list" style="margin-top:12px">${next.length ? next.map(x => '<div class="item"><div class="grow"><div class="t">' + esc(x.compound) + '</div><div class="s">' + prettyDate(x.date) + ' · ' + x.time + '</div></div><b class="blue">' + (x.amount ? fmt(x.amount, 3) + ' ' + esc(x.unit) : '') + '</b></div>').join("") : '<div class="empty">No upcoming doses scheduled.</div>'}</div></div>
   </div></div>`;
  const pick = $("#pick", el); if (pick) pick.onchange = () => { if (pick.value) { store.set({ activeStackId: pick.value }); render(el); } };
}
