import { $, $$, esc, fmt, icon, ico, toast } from "../util.js";
let cache = null;
export async function loadVendors() {
  if (cache) return cache;
  try { const r = await fetch("vendors.json", { cache: "no-cache" }); cache = (await r.json()).vendors || []; } catch { cache = []; }
  return cache;
}
const price = (p) => p.price > 0 ? "$" + fmt(p.price, 2) : "—";
export function render(el, [id]) {
  el.innerHTML = '<div class="empty">Loading vendors…</div>';
  loadVendors().then(vs => { if (!el.isConnected) return; id === "compare" ? compare(el, vs) : id ? detail(el, vs.find(v => v.id === id)) : list(el, vs); });
}
function list(el, vs) {
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Vendor Directory</div><h1 class="h2" style="margin-top:8px">Vendor <span class="glow-text">intel</span></h1><p class="sub">Company info, price sheets and COA links in one place. Listings are loaded from <code>vendors.json</code>.</p></div><a class="btn" href="#/vendors/compare">${icon("compare")} Compare</a></div>
  <div class="notice" style="margin-bottom:14px">Listings below are <b>example placeholders</b>, not real vendors or endorsements. Edit <code>vendors.json</code> to add real data.</div>
  <input class="in" id="vq" placeholder="Search vendors or compounds…" style="margin-bottom:14px"><div class="grid g3 stagger" id="vl"></div>`;
  const draw = () => { const q = $("#vq", el).value.toLowerCase(); const hits = vs.filter(v => !q || (v.name + " " + v.products.map(p => p.name).join(" ")).toLowerCase().includes(q));
    $("#vl", el).innerHTML = hits.length ? hits.map(v => `<a class="card hover" href="#/vendors/${v.id}"><div class="row between">${ico("store")}${v.example ? '<span class="tag red">Example</span>' : '<span class="tag ok">Listed</span>'}</div><h3 class="h3" style="margin-top:12px">${esc(v.name)}</h3><p class="muted small">${esc(v.tagline || "")}</p>
      <div class="row small muted" style="gap:14px"><span>Min: <b style="color:#fff">${esc(v.minOrder)}</b></span><span>${v.products.length} products</span><span>${v.coas.length} COAs</span></div></a>`).join("") : '<div class="empty">No vendors match.</div>'; };
  $("#vq", el).oninput = draw; draw();
}
function detail(el, v) {
  if (!v) { el.innerHTML = '<div class="empty">Vendor not found. <a href="#/vendors">All vendors</a></div>'; return; }
  el.innerHTML = `<div class="crumbs"><a href="#/vendors">← All vendors</a></div>
  <div class="card"><div class="row">${ico("store")}<div class="grow"><h1 class="h2">${esc(v.name)}</h1><div class="muted small">${esc(v.tagline || "")}</div></div>${v.example ? '<span class="tag red">Example placeholder</span>' : ''}</div></div>
  <div class="grid g2" style="margin-top:14px;align-items:start">
   <div class="card"><h3 class="h3">Fulfillment</h3><div class="list" style="margin-top:10px"><div class="item"><div class="grow s">Minimum order</div><b>${esc(v.minOrder)}</b></div><div class="item"><div class="grow s">Shipping</div><b>${esc(v.shipping || "—")}</b></div>
    <div class="item" style="flex-direction:column;align-items:flex-start"><div class="s">Payment methods</div><div class="row" style="gap:6px">${v.payment.map(p => '<span class="tag">' + esc(p) + '</span>').join("")}</div></div></div></div>
   <div class="card"><h3 class="h3">COA documents</h3><div class="list" style="margin-top:10px">${v.coas.length ? v.coas.map(c => '<div class="item">' + ico("log") + '<div class="grow t">' + esc(c.name) + '</div>' + (c.url ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(c.url) + '">Open</a>' : '<span class="tag">No link</span>') + '</div>').join("") : '<div class="empty">No COAs listed.</div>'}</div>
    <a class="btn sm ghost" href="#/learn/coa" style="margin-top:10px">How to read a COA</a></div>
  </div>
  <div class="card" style="margin-top:14px"><div class="row between"><h3 class="h3">Products & price sheet</h3><input class="in" id="pq" placeholder="Search compound…" style="max-width:260px"></div>
   <div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Compound</th><th>Size</th><th>Price</th><th>Stock</th></tr></thead><tbody id="pt"></tbody></table></div>
   <p class="muted small">For planning only. No payments are processed in this app.</p></div>`;
  const draw = () => { const q = $("#pq", el).value.toLowerCase(); $("#pt", el).innerHTML = v.products.filter(p => !q || p.name.toLowerCase().includes(q)).map(p => '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.size) + '</td><td>' + price(p) + '</td><td>' + (p.inStock ? '<span class="tag ok">In stock</span>' : '<span class="tag red">Out</span>') + '</td></tr>').join("") || '<tr><td colspan="4" class="muted">No products.</td></tr>'; };
  $("#pq", el).oninput = draw; draw();
}
function compare(el, vs) {
  let sel = vs.slice(0, 3).map(v => v.id);
  const draw = () => { const pick = vs.filter(v => sel.includes(v.id)); const names = [...new Set(pick.flatMap(v => v.products.map(p => p.name)))].sort();
    el.innerHTML = `<div class="crumbs"><a href="#/vendors">← All vendors</a></div><div class="page-head"><div><div class="eyebrow">Compare</div><h1 class="h2" style="margin-top:8px">Side by <span class="glow-text">side</span></h1></div></div>
    <div class="chips" style="margin-bottom:14px">${vs.map(v => '<button class="chip' + (sel.includes(v.id) ? " on" : "") + '" data-v="' + v.id + '">' + esc(v.name) + '</button>').join("")}</div>
    <div class="card tbl-wrap"><table class="tbl"><thead><tr><th></th>${pick.map(v => '<th>' + esc(v.name) + '</th>').join("")}</tr></thead><tbody>
     <tr><td class="muted">Min order</td>${pick.map(v => '<td>' + esc(v.minOrder) + '</td>').join("")}</tr>
     <tr><td class="muted">Payment</td>${pick.map(v => '<td>' + esc(v.payment.join(", ")) + '</td>').join("")}</tr>
     <tr><td class="muted">COAs</td>${pick.map(v => '<td>' + v.coas.length + '</td>').join("")}</tr>
     ${names.map(n => '<tr><td><b>' + esc(n) + '</b></td>' + pick.map(v => { const ps = v.products.filter(p => p.name === n); return '<td>' + (ps.length ? ps.map(p => esc(p.size) + ' · ' + price(p)).join("<br>") : '<span class="muted">—</span>') + '</td>'; }).join("") + '</tr>').join("")}
    </tbody></table></div>`;
    $$("[data-v]", el).forEach(b => b.onclick = () => { const id = b.dataset.v; sel = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id].slice(-4); draw(); });
  };
  draw();
}
