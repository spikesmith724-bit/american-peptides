import { $, $$, esc, fmt, icon } from "../util.js";
import { LIBRARY, check, doseLabel, amountLabel, calcLink } from "../content/library.js";
import { itemFromLib, reviewSheet, libDefaults, libIndex } from "../features/planlink.js";

const DATA_URL = "data/encyclopedia.json?v=21";
let _data = null, _inflight = null;

export function getEncyclopediaSync() { return _data; }
export function loadEncyclopedia() {
  if (_data) return Promise.resolve(_data);
  if (!_inflight) {
    _inflight = fetch(DATA_URL).then(r => {
      if (!r.ok) throw new Error("Could not load encyclopedia (" + r.status + ")");
      return r.json();
    }).then(d => { _data = d; return d; }).catch(e => { _inflight = null; throw e; });
  }
  return _inflight;
}

const BADGE_CLS = {
  "Approved drug": "enc-b-green",
  "Human trials": "enc-b-blue",
  "Animal / lab only": "enc-b-amber",
  "Unverified / no data": "enc-b-red",
  "Supply item": "enc-b-slate",
};
const BADGES = ["All", "Approved drug", "Human trials", "Animal / lab only", "Unverified / no data", "Supply item"];
const CH_SHORT = {
  "01": "GLP-1 & Metabolic",
  "02": "Healing & Recovery",
  "03": "Metabolic & Mito",
  "04": "Growth Hormone",
  "05": "Cognitive & Neuro",
  "06": "Skin, Hormones & Other",
};
const CAT_ICON = {
  glp1: "⚡",
  healing: "🛡️",
  metabolic: "🔋",
  gh: "💪",
  cognitive: "🧠",
  skin: "✨",
};

const usd = (n) => "$" + Number(n).toFixed(2);
export { BADGE_CLS, usd };
export function buildSkuMap(data) { return _buildSkuMap(data); }
const libByName = (name) => LIBRARY.find(e => e.n === name) || null;

function _buildSkuMap(data) {
  const m = new Map();
  for (const cat of data.catalog.categories) {
    for (const it of cat.items) m.set(it.sku, { ...it, categoryName: cat.name, categoryId: cat.id });
  }
  return m;
}

function protocolCard(libName) {
  const e = libByName(libName);
  if (!e) return "";
  const ch = check(e);
  const units = e.b ? fmt(ch.units[0], 1) : ch.units.map(u => fmt(u, 1)).join("–");
  const idx = libIndex(e);
  return `<div class="enc-proto">
    <div class="row between" style="align-items:flex-start;gap:10px">
      <div style="min-width:0">
        <span class="tag">Library Protocol · ${esc(e.c)}</span>
        <h4 class="h3" style="margin-top:8px;font-size:17px">${esc(e.n)}</h4>
        <div class="muted small">${esc(e.f)}${e.b ? " · blend" : ""}${e.iu ? " · IU" : ""}</div>
      </div>
      <div class="lib-units"><b>${units}</b><span>units</span></div>
    </div>
    <div class="lib-grid">
      <div><span>Vial</span><b>${esc(amountLabel(e))}</b></div>
      <div><span>BAC water</span><b>${e.premixed ? "Pre-mixed" : e.w + " mL"}</b></div>
      <div><span>Dose</span><b>${esc(doseLabel(e))}</b></div>
      <div><span>Timing</span><b>${esc(e.t)}</b></div>
      <div><span>Frequency</span><b>${esc(e.fr)}</b></div>
      <div><span>Cycle</span><b>${esc(e.cy)}</b></div>
    </div>
    <div class="lib-actions">
      <a class="btn sm primary" href="${calcLink(e)}">${icon("calc")} Load in Calculator</a>
      <button class="btn sm" type="button" data-plan="${idx}">${icon("planner")} Add to Planner</button>
    </div>
  </div>`;
}

function renderProfile(el, data, skuMap, profileId) {
  const p = data.profiles.find(x => x.id === profileId);
  if (!p) {
    el.innerHTML = `<div class="card"><h2 class="h2">Profile not found</h2><p class="muted" style="margin-top:8px">That compound wasn't found in the encyclopedia.</p><a class="btn primary" href="#/encyclopedia" style="margin-top:12px">Back to Encyclopedia</a></div>`;
    return;
  }
  const directItems = p.catalogCodes.map(s => skuMap.get(s)).filter(Boolean);
  const comboItems = p.comboCatalogCodes.map(s => skuMap.get(s)).filter(Boolean);
  const prots = (p.protocols || []).map(protocolCard).filter(Boolean);

  const sec = (title, text) => text ? `<div class="card enc-sec"><div class="eyebrow">${esc(title)}</div><p class="enc-p">${esc(text)}</p></div>` : "";
  const chemRows = (p.chemistry && p.chemistry.rows || []).map(r => `<div class="enc-chem-row"><span>${esc(r.k)}</span><b>${esc(r.v)}</b></div>`).join("");
  const chemCard = (chemRows || (p.chemistry && (p.chemistry.netCharge || p.chemistry.means))) ? `<div class="card enc-sec">
    <div class="eyebrow">Chemistry</div>
    ${chemRows ? '<div class="enc-chem-grid">' + chemRows + '</div>' : ''}
    ${p.chemistry.netCharge ? '<div class="enc-chem-note"><b>Net Charge / pI / GRAVY</b><p>' + esc(p.chemistry.netCharge) + '</p></div>' : ''}
    ${p.chemistry.means ? '<div class="enc-chem-note blue"><b>What the chemistry means</b><p>' + esc(p.chemistry.means) + '</p></div>' : ''}
  </div>` : "";

  const pricingCard = (directItems.length || comboItems.length) ? `<div class="card enc-sec enc-price-card">
    <div class="row between" style="align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <div class="eyebrow">Product Pricing · Per Vial</div>
        <h3 class="h3" style="margin-top:6px">${esc(p.name)} Catalog Sizes</h3>
      </div>
      <a class="btn sm ghost" href="#/encyclopedia/catalog">Full catalog</a>
    </div>
    ${directItems.length ? `<div class="enc-price-list">${directItems.map(it => `<div class="enc-price-row">
      <div class="enc-price-l"><span class="enc-sku">${esc(it.sku)}</span><b>${esc(it.product)}</b></div>
      <div class="enc-price-r"><b class="enc-kit">${usd(it.vialPrice)}</b><span class="muted small">/ vial</span></div>
    </div>`).join("")}</div>` : ""}
    ${comboItems.length ? `<div class="enc-combo-wrap">
      <div class="muted small" style="font-weight:600;margin-bottom:6px">Also in blends &amp; combos</div>
      <div class="enc-price-list">${comboItems.map(it => `<a class="enc-price-row link" href="#/encyclopedia/profile/${esc(it.profileId)}">
        <div class="enc-price-l"><span class="enc-sku">${esc(it.sku)}</span><b>${esc(it.product)}</b><span class="muted small">· ${esc(it.profileName)}</span></div>
        <div class="enc-price-r"><b class="enc-kit">${usd(it.vialPrice)}</b><span class="muted small">/ vial</span></div>
      </a>`).join("")}</div>
    </div>` : ""}
    <div class="muted small" style="margin-top:10px">${esc(data.catalog.disclaimer)}</div>
  </div>` : "";

  const protoSection = prots.length ? `<div class="card enc-sec">
    <div class="eyebrow">Matching Reference Protocol${prots.length > 1 ? "s" : ""}</div>
    <div class="enc-proto-stack">${prots.join("")}</div>
  </div>` : "";

  const sourcesCard = (p.sources && p.sources.length) ? `<div class="card enc-sec">
    <div class="eyebrow">Sources (${p.sources.length})</div>
    <ol class="enc-sources">${p.sources.map(s => `<li>${esc(s.text)}${s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.url) + '</a>' : ''}</li>`).join("")}</ol>
  </div>` : "";

  el.innerHTML = `
    <div class="enc-crumb">
      <a class="btn sm ghost" href="#/encyclopedia">← All 88 Profiles</a>
      <a class="btn sm ghost" href="#/encyclopedia/catalog">Price Catalog</a>
    </div>
    <div class="card enc-hero">
      <div class="enc-badges">
        <span class="enc-code">${esc(p.code)}</span>
        <span class="enc-badge ${BADGE_CLS[p.badge] || "enc-b-slate"}">${esc(p.badge)}</span>
        <span class="enc-ch">Ch. ${esc(p.chapter)} · ${esc(p.chapterTitle)}</span>
      </div>
      <h1 class="h2" style="margin-top:10px">${esc(p.name)}</h1>
      ${p.status ? '<div class="muted small" style="margin-top:4px;letter-spacing:.04em">' + esc(p.status) + '</div>' : ''}
      ${p.bottomLine ? '<div class="enc-bottom"><b>Bottom Line</b><p>' + esc(p.bottomLine) + '</p></div>' : ''}
      ${p.uncertain ? '<div class="notice" style="margin-top:12px"><b>Flagged as uncertain:</b> ' + esc(p.uncertain) + '</div>' : ''}
    </div>
    ${pricingCard}
    ${protoSection}
    ${sec("Origin & History", p.origin)}
    ${sec("How It Works", p.mechanism)}
    ${sec("What the Studies Found", p.findings)}
    ${sec("Why People Want It & What It’s Marketed For", p.marketed)}
    ${sec("Side Effects, Risks & Open Questions", p.risks)}
    ${sec("Legal & Regulatory Status", p.legal)}
    ${chemCard}
    ${sourcesCard}
    <p class="muted small" style="margin-top:16px;text-align:center">${esc(data.meta.disclaimer)}</p>
  `;

  el.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-plan]");
    if (!b) return;
    const e = LIBRARY[+b.dataset.plan];
    if (!e) return;
    reviewSheet(itemFromLib(e), { title: "Add to Planner", cycleDays: libDefaults(e).cycleDays });
  });
}

function renderProfilesTab(body, data, skuMap, query) {
  let q = query.q || "", ch = query.ch || "All", badge = query.badge || "All";
  body.innerHTML = `
    <input class="in" id="eq" placeholder="Search 88 compounds, codes, uses, chemistry…" value="${esc(q)}">
    <div class="chips enc-chips" id="ech">
      <button class="chip" data-ch="All">All chapters (${data.profiles.length})</button>
      ${data.chapters.map(c => '<button class="chip" data-ch="' + c.num + '">' + esc(CH_SHORT[c.num] || c.title) + '</button>').join("")}
    </div>
    <div class="chips enc-chips" id="ebd">
      ${BADGES.map(b => '<button class="chip" data-b="' + esc(b) + '">' + (b === "All" ? "All evidence" : esc(b)) + '</button>').join("")}
    </div>
    <div class="muted small" id="ecount" style="margin:8px 0 10px"></div>
    <div class="grid g2" id="egrid"></div>
  `;

  const card = (p) => {
    const items = p.catalogCodes.map(s => skuMap.get(s)).filter(Boolean);
    const minP = items.length ? Math.min(...items.map(x => x.vialPrice)) : null;
    const hasProto = p.protocols && p.protocols.length > 0;
    return `<a class="card enc-card" href="#/encyclopedia/profile/${esc(p.id)}">
      <div class="row between" style="align-items:center;gap:6px">
        <span class="enc-code">${esc(p.code)}</span>
        <span class="enc-badge ${BADGE_CLS[p.badge] || "enc-b-slate"}">${esc(p.badge)}</span>
      </div>
      <h3 class="h3" style="margin-top:10px;font-size:17px">${esc(p.name)}</h3>
      <div class="muted small" style="margin-top:2px">${esc(CH_SHORT[p.chapter] || p.chapterTitle)}</div>
      <p class="enc-excerpt">${esc(p.bottomLine || p.origin)}</p>
      <div class="enc-meta-pills">
        ${items.length ? '<span class="enc-pill price">' + items.length + ' size' + (items.length > 1 ? 's' : '') + ' · from ' + usd(minP) + ' / vial</span>' : ''}
        ${hasProto ? '<span class="enc-pill proto">Protocol ✓</span>' : ''}
      </div>
    </a>`;
  };

  const BATCH = 24;
  let shown = BATCH;
  const draw = (reset = true) => {
    if (reset) shown = BATCH;
    $$("#ech .chip", body).forEach(b => b.classList.toggle("on", b.dataset.ch === ch));
    $$("#ebd .chip", body).forEach(b => b.classList.toggle("on", b.dataset.b === badge));
    const v = q.trim().toLowerCase();
    const hits = data.profiles.filter(p =>
      (ch === "All" || p.chapter === ch) &&
      (badge === "All" || p.badge === badge) &&
      (!v || (p.code + " " + p.name + " " + p.chapterTitle + " " + p.badge + " " + p.bottomLine + " " + p.marketed + " " + p.catalogCodes.join(" ")).toLowerCase().includes(v))
    );
    $("#ecount", body).textContent = hits.length + " of " + data.profiles.length + " profiles";
    const more = shown < hits.length;
    $("#egrid", body).innerHTML = (hits.slice(0, shown).map(card).join("") || '<div class="empty" style="grid-column:1/-1">No profiles match that filter.</div>')
      + (more ? '<div class="lib-more"><button class="btn" id="emoreBtn" type="button">Show more (' + (hits.length - shown) + ' left)</button></div>' : '');
    const mb = $("#emoreBtn", body);
    if (mb) mb.onclick = () => { shown += BATCH; draw(false); };
  };

  $("#eq", body).oninput = (e) => { q = e.target.value; draw(); };
  $$("#ech .chip", body).forEach(b => b.onclick = () => { ch = b.dataset.ch; draw(); });
  $$("#ebd .chip", body).forEach(b => b.onclick = () => { badge = b.dataset.b; draw(); });
  draw();
}

function renderCatalogTab(body, data, query) {
  let q = query.q || "", cat = query.cat || "All";
  body.innerHTML = `
    <div class="notice" style="margin-bottom:12px">${esc(data.catalog.disclaimer)}</div>
    <input class="in" id="cq" placeholder="Search SKU code, product, or compound name (e.g. NAD, RT3, BPC)…" value="${esc(q)}">
    <div class="chips enc-chips" id="ccats">
      <button class="chip" data-c="All">All (${data.catalog.totalItems})</button>
      ${data.catalog.categories.map(c => '<button class="chip" data-c="' + c.id + '">' + (CAT_ICON[c.id] || "") + " " + esc(c.name) + ' (' + c.items.length + ')</button>').join("")}
    </div>
    <div class="muted small" id="ccount" style="margin:8px 0 10px"></div>
    <div id="clist"></div>
  `;

  const rowHtml = (it) => {
    const firstProto = it.protocols && it.protocols.length ? libByName(it.protocols[0]) : null;
    const pIdx = firstProto ? libIndex(firstProto) : -1;
    return `<div class="enc-cat-row">
      <div class="enc-cat-main">
        <div class="enc-cat-top">
          <span class="enc-sku">${esc(it.sku)}</span>
          <b class="enc-cat-prod">${esc(it.product)}</b>
          <span class="muted small enc-cat-name">${esc(it.profileName)}</span>
        </div>
        <div class="enc-cat-actions">
          <a class="enc-act" href="#/encyclopedia/profile/${esc(it.profileId)}">Profile</a>
          ${firstProto ? '<a class="enc-act" href="' + calcLink(firstProto) + '">Calc</a><button class="enc-act" type="button" data-plan="' + pIdx + '">+ Planner</button>' : ''}
        </div>
      </div>
      <div class="enc-cat-prices">
        <b class="enc-kit">${usd(it.vialPrice)}</b>
        <span class="muted small">/ vial</span>
      </div>
    </div>`;
  };

  const draw = () => {
    $$("#ccats .chip", body).forEach(b => b.classList.toggle("on", b.dataset.c === cat));
    const v = q.trim().toLowerCase();
    let totalShown = 0;
    const blocks = [];
    for (const c of data.catalog.categories) {
      if (cat !== "All" && c.id !== cat) continue;
      const items = c.items.filter(it => !v || (it.sku + " " + it.product + " " + it.profileName + " " + it.profileCode + " " + c.name).toLowerCase().includes(v));
      if (!items.length) continue;
      totalShown += items.length;
      blocks.push(`<div class="card enc-cat-card">
        <div class="row between" style="align-items:center;margin-bottom:10px;gap:8px">
          <h3 class="h3">${CAT_ICON[c.id] || ""} ${esc(c.name)}</h3>
          <span class="muted small">${items.length} item${items.length > 1 ? "s" : ""}</span>
        </div>
        <div class="enc-cat-rows">${items.map(rowHtml).join("")}</div>
      </div>`);
    }
    $("#ccount", body).textContent = totalShown + " of " + data.catalog.totalItems + " catalog items · USD per vial";
    $("#clist", body).innerHTML = blocks.join("") || '<div class="empty">No catalog items match that search.</div>';
  };

  $("#clist", body).addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-plan]");
    if (!b) return;
    const e = LIBRARY[+b.dataset.plan];
    if (!e) return;
    reviewSheet(itemFromLib(e), { title: "Add to Planner", cycleDays: libDefaults(e).cycleDays });
  });
  $("#cq", body).oninput = (e) => { q = e.target.value; draw(); };
  $$("#ccats .chip", body).forEach(b => b.onclick = () => { cat = b.dataset.c; draw(); });
  draw();
}

function renderGuideTab(body, data) {
  const primerHtml = (pr) => `<div class="card enc-sec">
    <div class="eyebrow">${esc(pr.eyebrow)}</div>
    <h2 class="h2" style="margin-top:8px">${esc(pr.title)}</h2>
    ${pr.intro ? '<p class="enc-p" style="margin-top:10px">' + esc(pr.intro) + '</p>' : ''}
    <div class="enc-guide-secs">${pr.sections.map(s => `<div class="enc-guide-item">
      <h3 class="h3" style="font-size:16px">${esc(s.heading)}</h3>
      <p class="enc-p">${esc(s.body)}</p>
    </div>`).join("")}</div>
  </div>`;

  const chaptersHtml = `<div class="card enc-sec">
    <div class="eyebrow">Volume Overview</div>
    <h2 class="h2" style="margin-top:8px">The 6 Chapters</h2>
    <div class="enc-guide-secs">${data.chapters.map(c => `<div class="enc-guide-item">
      <div class="row between" style="align-items:center;gap:8px">
        <h3 class="h3" style="font-size:16px">Ch. ${esc(c.num)} · ${esc(c.title)}</h3>
        <a class="enc-act" href="#/encyclopedia?ch=${c.num}">Browse</a>
      </div>
      <div class="muted small" style="margin-top:2px">${esc(c.subtitle)}</div>
      <p class="enc-p">${esc(c.body)}</p>
    </div>`).join("")}</div>
  </div>`;

  body.innerHTML = data.primers.map(primerHtml).join("") + chaptersHtml + `<p class="muted small" style="margin-top:16px;text-align:center">${esc(data.meta.disclaimer)}</p>`;
}

export function render(el, params, query) {
  const sub = (params && params[0]) || "profiles";
  const subId = (params && params[1]) || "";
  el.innerHTML = `<div class="card"><p class="muted" style="text-align:center;margin:8px 0">Loading Encyclopedia &amp; Price Catalog…</p></div>`;
  let dead = false;
  loadEncyclopedia().then(data => {
    if (dead) return;
    const skuMap = buildSkuMap(data);
    if (sub === "profile" && subId) {
      renderProfile(el, data, skuMap, subId);
      return;
    }
    const tab = (sub === "catalog" || sub === "guide") ? sub : "profiles";
    el.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">American Peptides</div>
          <h1 class="h2" style="margin-top:8px">Peptide <span class="glow-text">Encyclopedia</span> &amp; Catalog</h1>
          <p class="sub">${data.profiles.length} in-depth compound profiles with linked protocols, chemistry, study findings, and the complete ${data.catalog.totalItems}-item price catalog (price per vial).</p>
        </div>
      </div>
      <div class="enc-tabs" role="tablist">
        <a class="enc-tab${tab === "profiles" ? " on" : ""}" href="#/encyclopedia" role="tab">Encyclopedia (${data.profiles.length})</a>
        <a class="enc-tab${tab === "catalog" ? " on" : ""}" href="#/encyclopedia/catalog" role="tab">Price Catalog (${data.catalog.totalItems})</a>
        <a class="enc-tab${tab === "guide" ? " on" : ""}" href="#/encyclopedia/guide" role="tab">Study &amp; Chemistry Guide</a>
      </div>
      <div id="encBody"></div>
    `;
    const body = $("#encBody", el);
    if (tab === "catalog") renderCatalogTab(body, data, query || {});
    else if (tab === "guide") renderGuideTab(body, data);
    else renderProfilesTab(body, data, skuMap, query || {});
  }).catch(err => {
    if (dead) return;
    el.innerHTML = `<div class="card"><h2 class="h2">Could not load Encyclopedia</h2><p class="muted" style="margin-top:8px">${esc(err.message)}</p></div>`;
  });
  return () => { dead = true; };
}

/* ---------- shared: full research sections (used by Library drawers) ---------- */
export function researchSectionsHtml(p) {
  const sec = (title, text) => text ? '<div class="enc-sec lib-rsec"><div class="eyebrow">' + esc(title) + '</div><p class="enc-p">' + esc(text) + '</p></div>' : "";
  const c = p.chemistry || {};
  const chemRows = (c.rows || []).map(r => '<div class="enc-chem-row"><span>' + esc(r.k) + '</span><b>' + esc(r.v) + '</b></div>').join("");
  const chem = (chemRows || c.netCharge || c.means) ? '<div class="enc-sec lib-rsec"><div class="eyebrow">Chemistry</div>'
    + (chemRows ? '<div class="enc-chem-grid">' + chemRows + '</div>' : '')
    + (c.netCharge ? '<div class="enc-chem-note"><b>Net Charge / pI / GRAVY</b><p>' + esc(c.netCharge) + '</p></div>' : '')
    + (c.means ? '<div class="enc-chem-note blue"><b>What the chemistry means</b><p>' + esc(c.means) + '</p></div>' : '') + '</div>' : "";
  const src = (p.sources && p.sources.length) ? '<div class="enc-sec lib-rsec"><div class="eyebrow">Sources (' + p.sources.length + ')</div><ol class="enc-sources">' + p.sources.map(s => '<li>' + esc(s.text) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.url) + '</a>' : '') + '</li>').join("") + '</ol></div>' : "";
  return (p.bottomLine ? '<div class="enc-bottom"><b>Bottom Line</b><p>' + esc(p.bottomLine) + '</p></div>' : "")
    + (p.uncertain ? '<div class="notice" style="margin-top:10px"><b>Flagged as uncertain:</b> ' + esc(p.uncertain) + '</div>' : "")
    + sec("Origin & History", p.origin) + sec("How It Works", p.mechanism) + sec("What the Studies Found", p.findings)
    + sec("Why People Want It & What It\u2019s Marketed For", p.marketed) + sec("Side Effects, Risks & Open Questions", p.risks)
    + sec("Legal & Regulatory Status", p.legal) + chem + src;
}
export function priceRowsHtml(p, skuMap) {
  const direct = (p.catalogCodes || []).map(s => skuMap.get(s)).filter(Boolean);
  const combo = (p.comboCatalogCodes || []).map(s => skuMap.get(s)).filter(Boolean);
  if (!direct.length && !combo.length) return "";
  const row = (it, link) => '<' + (link ? 'a href="#/library?q=' + encodeURIComponent(it.profileName.split(" (")[0]) + '"' : "div") + ' class="enc-price-row' + (link ? " link" : "") + '">'
    + '<div class="enc-price-l"><span class="enc-sku">' + esc(it.sku) + '</span><b>' + esc(it.product) + '</b>' + (link ? '<span class="muted small">\u00b7 ' + esc(it.profileName) + '</span>' : '') + '</div>'
    + '<div class="enc-price-r"><b class="enc-kit">' + usd(it.vialPrice) + '</b><span class="muted small">/ vial</span></div>'
    + '</' + (link ? "a" : "div") + '>';
  return '<div class="lib-prices"><div class="eyebrow">Price per vial</div>'
    + (direct.length ? '<div class="enc-price-list">' + direct.map(it => row(it, false)).join("") + '</div>' : "")
    + (combo.length ? '<div class="enc-combo-wrap"><div class="muted small" style="font-weight:600;margin-bottom:6px">Also in blends &amp; combos</div><div class="enc-price-list">' + combo.map(it => row(it, true)).join("") + '</div></div>' : "")
    + '</div>';
}
