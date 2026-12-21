import { $, $$, esc, fmt, icon, ico } from "../util.js";
import { LIBRARY, CATEGORIES, BIOREG_NOTE, LIB_NOTE, check, doseLabel, amountLabel, calcLink } from "../content/library.js";
import { itemFromLib, reviewSheet, libDefaults } from "../features/planlink.js";
const CAT_ICON = { "Fat Loss": "⚡", Healing: "🛡️", Longevity: "⏳", Immunity: "🧬", Cognition: "🧠", "Sexual Health": "❤️", Muscle: "💪", Sleep: "🌙", Hormonal: "⚖️", Bioregulators: "🔬" };
export function render(el, _p, query) {
  let cat = query.cat || "All", q = query.q || "";
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Peptide Library</div><h1 class="h2" style="margin-top:8px">Reference <span class="glow-text">protocols</span></h1><p class="sub">${LIBRARY.length} peptides, blends and bioregulators with vial size, BAC water, commonly referenced dose and the U-100 draw. Every row is checked against the math.</p></div></div>
  <div class="notice" style="margin-bottom:12px">${esc(LIB_NOTE)}</div>
  <input class="in" id="lq" placeholder="Search peptides, focus, category…" value="${esc(q)}">
  <div class="chips" id="lcats" style="margin:12px 0 14px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:4px">${["All", ...CATEGORIES].map(c => '<button class="chip" style="white-space:nowrap;flex-shrink:0" data-c="' + c + '">' + (CAT_ICON[c] ? CAT_ICON[c] + " " : "") + c + '</button>').join("")}</div>
  <div class="muted small" id="lcount" style="margin-bottom:10px"></div>
  <div class="grid g2" id="lgrid"></div>`;
  const card = (e) => { const ch = check(e);
    const units = e.b ? fmt(ch.units[0], 1) : ch.units.map(u => fmt(u, 1)).join("–");
    return `<div class="card libcard">
    <div class="row between" style="align-items:flex-start"><div style="min-width:0"><span class="tag${e.c === "Bioregulators" ? " red" : ""}">${CAT_ICON[e.c] || ""} ${esc(e.c)}</span><h3 class="h3" style="margin-top:10px;font-size:18px">${esc(e.n)}</h3><div class="muted small">${esc(e.f)}${e.b ? " · blend" : ""}${e.iu ? " · IU" : ""}</div></div>
     <div class="lib-units"><b>${units}</b><span>units</span></div></div>
    <div class="lib-grid"><div><span>Vial</span><b>${esc(amountLabel(e))}</b></div><div><span>BAC water</span><b>${e.premixed ? "Pre-mixed" : e.w + " mL"}</b></div><div><span>Dose</span><b>${esc(doseLabel(e))}</b></div>
     <div><span>Timing</span><b>${esc(e.t)}</b></div><div><span>Frequency</span><b>${esc(e.fr)}</b></div><div><span>Cycle</span><b>${esc(e.cy)}</b></div></div>
    ${e.b ? '<div class="muted small" style="margin-top:8px">' + ch.rows.map(r => esc(r.name) + ": " + fmt(r.calc, 0) + " mcg in " + fmt(ch.units[0], 0) + " U").join(" · ") + '</div>' : ''}
    <div class="row between" style="margin-top:12px">${ch.ok ? '<span class="tag ok">✓ Math verified</span>' : '<span class="tag red" title="Published value differs from the calculation">⚠ Listed ' + esc(e.listed) + ' U · math says ' + units + ' U</span>'}
     </div>
    <div class="lib-actions"><a class="btn sm primary" href="${calcLink(e)}&lib=${encodeURIComponent(e.n)}">${icon("calc")} Load in Calculator</a><button class="btn sm" data-plan="${LIBRARY.indexOf(e)}">${icon("plus")} Add to Planner</button></div>
    ${e.note ? '<div class="muted small" style="margin-top:8px">ⓘ ' + esc(e.note) + '</div>' : ''}</div>`; };
  const BATCH = 12; let shown = BATCH, io = null;
  const draw = (reset = true) => {
    if (reset) shown = BATCH;
    $$("#lcats .chip", el).forEach(b => b.classList.toggle("on", b.dataset.c === cat));
    const v = q.trim().toLowerCase();
    const hits = LIBRARY.filter(e => (cat === "All" || e.c === cat) && (!v || (e.n + " " + e.f + " " + e.c).toLowerCase().includes(v)));
    $("#lcount", el).textContent = hits.length + " of " + LIBRARY.length + " entries";
    const more = shown < hits.length;
    $("#lgrid", el).innerHTML = (cat === "Bioregulators" || hits.some(e => e.c === "Bioregulators") ? '<div class="notice blue" style="grid-column:1/-1">🔬 ' + esc(BIOREG_NOTE) + '</div>' : '') + (hits.slice(0, shown).map(card).join("") || '<div class="empty" style="grid-column:1/-1">No matches.</div>')
      + (more ? '<div class="lib-more" id="lmore"><button class="btn" id="lmoreBtn">Show more (' + (hits.length - shown) + ' left)</button></div>' : '');
    if (io) { io.disconnect(); io = null; }
    const m = $("#lmore", el);
    if (m) {
      $("#lmoreBtn", el).onclick = () => { shown += BATCH; draw(false); };
      if ("IntersectionObserver" in window) { io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { shown += BATCH; draw(false); } }, { rootMargin: "400px" }); io.observe(m); }
    }
  };
  $("#lgrid", el).addEventListener("click", (ev) => { const b = ev.target.closest("[data-plan]"); if (!b) return; const e = LIBRARY[+b.dataset.plan]; if (!e) return; reviewSheet(itemFromLib(e), { title: "Add to Planner", cycleDays: libDefaults(e).cycleDays }); });
  $("#lq", el).oninput = (e) => { q = e.target.value; draw(); };
  $$("#lcats .chip", el).forEach(b => b.onclick = () => { cat = b.dataset.c; draw(); });
  draw();
  return () => { if (io) io.disconnect(); };
}
