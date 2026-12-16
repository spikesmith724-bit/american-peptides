import { $, $$, esc, fmt, num, icon, ico, toast, prettyDate } from "../util.js";
import { store, uid } from "../store.js";
import { AREAS, VIAL_SIZES, DISCLAIMER } from "../data.js";
import { perWeek, weeksOf } from "./planner.js";
import { loadVendors } from "./vendors.js";

const STEPS = ["Start", "Goals", "Compounds", "Plan", "Vendors"];
export function render(el) {
  const s = store.get();
  const d = s.orderDraft ? JSON.parse(JSON.stringify(s.orderDraft)) : { step: 0, goals: [], picks: [], plan: {} };
  const save = () => store.set({ orderDraft: d });
  const go = (n) => { d.step = Math.max(0, Math.min(4, n)); save(); draw(); window.scrollTo({ top: 0 }); };
  const planner = s.planner, pWeeks = planner ? Math.round(weeksOf(planner)) || 12 : 12;
  const fromPlanner = (name) => { const it = planner?.items.find(i => i.name === name); if (!it || !(num(it.dose) > 0)) return null; const pw = perWeek(it); return { perWeekMg: it.unit === "mcg" ? pw / 1000 : pw, vialMg: num(it.vialMg) || 10 }; };

  function draw() {
    const steps = '<div class="steps">' + STEPS.map((t, i) => '<div class="' + (i <= d.step ? "on" : "") + (i === d.step ? " cur" : "") + '">' + t + '</div>').join("") + '</div>';
    let body = "";
    if (d.step === 0) body = `<div class="eyebrow">Welcome to the Order Builder</div><h1 class="h1" style="font-size:clamp(36px,8vw,60px);margin:10px 0">I'll ask you a few quick questions.</h1><p class="muted">Tell me what you're researching, and I'll help you build a list with vial sizes and quantities worked out from your planner. No peptide names or technical terms needed.</p>
      <button class="btn primary block" data-next style="margin-top:12px">Let's get started ${icon("arrow")}</button>
      ${s.orders.length ? '<h3 class="h3" style="margin-top:22px">Saved research lists</h3><div class="list" style="margin-top:10px">' + s.orders.map(o => '<div class="item"><div class="grow"><div class="t">' + esc(o.name) + '</div><div class="s">' + o.rows.length + ' compounds · ' + prettyDate(o.date) + '</div></div><button class="btn sm" data-view="' + o.id + '">View</button><button class="btn sm ghost" data-odel="' + o.id + '">' + icon("trash") + '</button></div>').join("") + '</div>' : ''}`;
    if (d.step === 1) body = `<div class="eyebrow">Step 2 · Goals</div><h2 class="h2" style="margin:8px 0">What are you researching?</h2><p class="muted small">Pick one or more areas.</p>
      <div class="grid g2" style="margin-top:12px">${AREAS.map(a => '<button class="chip' + (d.goals.includes(a.id) ? " on" : "") + '" data-goal="' + a.id + '" style="text-align:left;padding:14px">' + a.emoji + ' ' + esc(a.name) + '</button>').join("")}</div>`;
    if (d.step === 2) { const sugg = [...new Set(AREAS.filter(a => d.goals.includes(a.id)).flatMap(a => a.angles.flatMap(x => x.c)))]; const pl = (planner?.items || []).map(i => i.name).filter(Boolean);
      const all = [...new Set([...pl, ...sugg, ...d.picks])];
      body = `<div class="eyebrow">Step 3 · Compounds</div><h2 class="h2" style="margin:8px 0">Choose compounds</h2><p class="muted small">${pl.length ? "Compounds in your planner are listed first. " : ""}Tap to add or remove.</p>
      <div class="chips" style="margin-top:12px">${all.map(n => '<button class="chip' + (d.picks.includes(n) ? " on" : "") + '" data-pick="' + esc(n) + '">' + esc(n) + (pl.includes(n) ? " ★" : "") + '</button>').join("") || '<div class="empty">Go back and pick a goal, or add compounds in the planner.</div>'}</div>
      <div class="row" style="margin-top:12px"><input class="in" id="custom" placeholder="Add another compound" style="flex:1"><button class="btn" id="addC">${icon("plus")}</button></div>`; }
    if (d.step === 3) { body = `<div class="eyebrow">Step 4 · Plan</div><h2 class="h2" style="margin:8px 0">Quantities</h2><p class="muted small">Weekly amounts come from your Stack Planner when available. Edit anything — vials needed = ceil(weekly mg × weeks ÷ vial mg).</p><div class="list" style="margin-top:12px">` +
      d.picks.map(n => { const fp = fromPlanner(n); const p = d.plan[n] ||= { perWeekMg: fp ? +fp.perWeekMg.toFixed(4) : "", weeks: pWeeks, vialMg: fp ? fp.vialMg : 10 }; const need = Math.ceil((num(p.perWeekMg) * num(p.weeks)) / num(p.vialMg)) || 0;
        return `<div class="item" style="flex-direction:column;align-items:stretch" data-n="${esc(n)}"><div class="row between"><div class="t">${esc(n)}</div><span class="tag${need ? "" : " red"}"><b data-need>${need}</b>&nbsp;vial(s)</span></div>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><div><label class="f">mg per week</label><input class="in" data-f="perWeekMg" inputmode="decimal" value="${p.perWeekMg}"></div><div><label class="f">Weeks</label><input class="in" data-f="weeks" inputmode="decimal" value="${p.weeks}"></div></div>
        <label class="f">Vial size (mg)</label><div class="chips">${VIAL_SIZES.map(v => '<button class="chip' + (+p.vialMg === v ? " on" : "") + '" data-vs="' + v + '">' + v + '</button>').join("")}</div>${fp ? '<div class="muted small" style="margin-top:6px">★ From planner</div>' : ''}</div>`; }).join("") + "</div>"; save(); }
    if (d.step === 4) body = `<div class="eyebrow">Step 5 · Vendors & list</div><h2 class="h2" style="margin:8px 0">Your research list</h2><div id="sum"></div>
      <div class="row noprint" style="margin-top:14px"><input class="in" id="oname" value="${esc(d.name || "Research list " + new Date().toLocaleDateString())}" style="flex:1"><button class="btn primary" id="saveO">${icon("check")} Save list</button><button class="btn" onclick="window.print()">${icon("print")} Print</button></div>`;
    el.innerHTML = `<div style="max-width:760px;margin:0 auto"><div class="row between noprint" style="margin-bottom:10px"><a href="#/" class="muted small">← Home</a><span class="muted small">Progress saved on this device</span></div>${steps}
     <div class="card">${body}${d.step > 0 ? '<div class="row between noprint" style="margin-top:18px"><button class="btn ghost" data-prev>' + icon("back") + ' Back</button>' + (d.step < 4 ? '<button class="btn primary" data-next>Next ' + icon("arrow") + '</button>' : '<button class="btn ghost" data-restart>Start over</button>') + '</div>' : ''}</div>
     <p class="muted small" style="text-align:center">${esc(DISCLAIMER)}</p></div>`;
    $$("[data-next]", el).forEach(b => b.onclick = () => { if (d.step === 2 && !d.picks.length) return toast("Pick at least one compound"); go(d.step + 1); });
    $$("[data-prev]", el).forEach(b => b.onclick = () => go(d.step - 1));
    $$("[data-restart]", el).forEach(b => b.onclick = () => { Object.assign(d, { step: 0, goals: [], picks: [], plan: {}, name: "" }); go(0); });
    $$("[data-goal]", el).forEach(b => b.onclick = () => { const g = b.dataset.goal; d.goals = d.goals.includes(g) ? d.goals.filter(x => x !== g) : [...d.goals, g]; b.classList.toggle("on"); save(); });
    $$("[data-pick]", el).forEach(b => b.onclick = () => { const n = b.dataset.pick; d.picks = d.picks.includes(n) ? d.picks.filter(x => x !== n) : [...d.picks, n]; b.classList.toggle("on"); save(); });
    const ac = $("#addC", el); if (ac) ac.onclick = () => { const v = $("#custom", el).value.trim(); if (v && !d.picks.includes(v)) { d.picks.push(v); save(); draw(); } };
    $$("[data-n]", el).forEach(row => { const p = d.plan[row.dataset.n]; const upd = () => { const need = Math.ceil((num(p.perWeekMg) * num(p.weeks)) / num(p.vialMg)) || 0; $("[data-need]", row).textContent = need; save(); };
      $$("[data-f]", row).forEach(i => i.oninput = () => { p[i.dataset.f] = i.value; upd(); });
      $$("[data-vs]", row).forEach(b => b.onclick = () => { p.vialMg = +b.dataset.vs; $$("[data-vs]", row).forEach(x => x.classList.toggle("on", x === b)); upd(); }); });
    $$("[data-view]", el).forEach(b => b.onclick = () => { const o = store.get().orders.find(x => x.id === b.dataset.view); Object.assign(d, { step: 4, picks: o.rows.map(r => r.name), plan: Object.fromEntries(o.rows.map(r => [r.name, { perWeekMg: r.perWeekMg, weeks: r.weeks, vialMg: r.vialMg }])), name: o.name }); go(4); });
    $$("[data-odel]", el).forEach(b => b.onclick = () => { store.set(st => ({ orders: st.orders.filter(x => x.id !== b.dataset.odel) })); draw(); });
    if (d.step === 4) summary();
  }
  async function summary() {
    const vs = await loadVendors();
    const rows = d.picks.map(n => { const p = d.plan[n] || { perWeekMg: 0, weeks: pWeeks, vialMg: 10 }; const total = num(p.perWeekMg) * num(p.weeks); return { name: n, perWeekMg: p.perWeekMg, weeks: p.weeks, vialMg: p.vialMg, total, vials: Math.ceil(total / num(p.vialMg)) || 0,
      vendors: vs.filter(v => v.products.some(x => x.name === n)).map(v => v.name) }; });
    d._rows = rows;
    const sum = $("#sum", el); if (!sum) return;
    sum.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Compound</th><th>Vial</th><th>Total</th><th>Qty</th><th>Listed by</th></tr></thead><tbody>
     ${rows.map(r => '<tr><td><b>' + esc(r.name) + '</b></td><td>' + fmt(num(r.vialMg), 2) + ' mg</td><td>' + (r.total ? fmt(r.total, 2) + ' mg' : '—') + '</td><td class="blue"><b>' + r.vials + '</b></td><td class="small">' + (r.vendors.length ? r.vendors.map(esc).join(", ") : '<span class="muted">—</span>') + '</td></tr>').join("")}
     </tbody></table></div><p class="muted small">Total vials: <b style="color:#fff">${rows.reduce((a, r) => a + r.vials, 0)}</b> · Vendor matches come from vendors.json (example placeholders). <a href="#/vendors/compare">Compare vendors</a></p>`;
    $("#saveO", el).onclick = () => { const name = $("#oname", el).value || "Research list"; d.name = name;
      store.set(st => ({ orders: [{ id: uid(), name, date: new Date().toISOString().slice(0, 10), rows: rows.map(({ vendors, ...r }) => r) }, ...st.orders.filter(o => o.name !== name)] })); save(); toast("Research list saved"); };
  }
  draw();
}
