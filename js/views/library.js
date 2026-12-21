import { $, $$, esc, fmt, icon, ico } from "../util.js";
import { LIBRARY, CATEGORIES, BIOREG_NOTE, LIB_NOTE, check, doseLabel, amountLabel, calcLink } from "../content/library.js";
import { itemFromLib, reviewSheet, libDefaults } from "../features/planlink.js";
import { loadEncyclopedia, buildSkuMap, researchSectionsHtml, priceRowsHtml, BADGE_CLS, usd } from "./encyclopedia.js";

const CAT_ICON = { "Fat Loss": "⚡", Healing: "🛡️", Longevity: "⏳", Immunity: "🧬", Cognition: "🧠", "Sexual Health": "❤️", Muscle: "💪", Sleep: "🌙", Hormonal: "⚖️", Bioregulators: "🔬", "Skin & Other": "✨" };

// Library protocol name -> its own Encyclopedia profile code
const LIB_TO_ENC = {
  "Ipamorelin": "IPA", "Tesamorelin": "TESA", "AOD-9604": "AOD", "Semaglutide": "SEMA", "Tirzepatide": "TIRZ", "Retatrutide": "RT3",
  "MOTS-c": "MOTS", "Ipamorelin / CJC-1295 (no DAC)": "CJC+IPA", "Cagrilintide": "CAGRI", "Tesamorelin / Ipamorelin": "TESA+IPA",
  "5-Amino-1MQ": "5AM", "BPC-157": "BPC", "TB-500": "TB", "GHK-Cu": "CU", "BPC-157 / TB-500 (5 mg / 5 mg)": "BPC/TB",
  "GLOW (GHK-Cu / BPC-157 / TB-500)": "GLOW", "KLOW (GHK-Cu / BPC-157 / TB-500 / KPV)": "KLOW", "ARA-290": "ARA",
  "CJC-1295 (no DAC)": "CJC", "Epitalon": "EPI", "Thymalin / Thymogen": "THYMA", "SS-31": "SS31", "NAD+": "NAD", "FOXO4-DRI": "FOX",
  "Thymosin Alpha-1": "TA1", "LL-37": "LL", "VIP": "VIP", "KPV": "KPV", "Melanotan 1": "MT1", "Semax / NA-Semax Amidate": "XA",
  "Selank / NA-Selank Amidate": "SK", "P21": "P21", "PE-22-28": "PE", "PT-141": "PT", "Oxytocin": "OXY", "Kisspeptin": "KS",
  "IGF-1 LR3": "IGF", "Follistatin 344": "FST", "L-Carnitine (600 mg/mL)": "LCARN", "DSIP": "DSIP", "Sermorelin": "SERMO",
  "HCG": "HCG", "HMG": "HMG", "Cartalax": "LAX", "Pinealon": "PIN",
};
// Library blends with no single Encyclopedia profile: show their components' info
const LIB_COMPONENTS = { "Triple Threat (NAD+ / MOTS-c / 5-Amino-1MQ)": ["NAD", "MOTS", "5AM"] };
// Encyclopedia compounds without a Library protocol -> Library category
const ENC_CAT = {
  "ELORA": "Fat Loss", "LIRA": "Fat Loss", "DULA": "Fat Loss", "MAZDU": "Fat Loss", "RT3+TIRZ": "Fat Loss", "RT3+CAGRI": "Fat Loss",
  "BBK": "Healing", "CU+KPV": "Healing", "SS31+MOTS": "Longevity", "GLUTA": "Longevity", "CJC-DAC": "Longevity",
  "G2": "Muscle", "G6": "Muscle", "MGF": "Muscle", "PEG-MGF": "Muscle", "FRAG": "Muscle", "MK": "Muscle", "ACE": "Muscle", "HEXA": "Muscle", "GDF": "Muscle",
  "XA+SK": "Cognition", "ADA": "Cognition", "DIH": "Cognition", "CEREBRO": "Cognition", "CRYST": "Bioregulators",
  "SNAP": "Skin & Other", "AU": "Skin & Other", "MATRIX": "Skin & Other", "MT2": "Skin & Other", "DERMA": "Skin & Other",
  "GND": "Hormonal", "ADIPO": "Fat Loss", "AICAR": "Fat Loss", "LIPO-C": "Fat Loss", "LIPO+B12": "Fat Loss", "FATBLAST": "Fat Loss",
  "SHRED": "Fat Loss", "LEMON": "Fat Loss", "B12": "Longevity", "SHB": "Longevity", "PNC": "Longevity", "BAC": "Skin & Other", "AA": "Skin & Other",
};
const PRICE_NOTE = "Prices per vial in US dollars · Product names and categories are supplied descriptions; prices are not medical claims.";

export function render(el, _p, query) {
  let cat = query.cat || "All", q = query.q || "", kind = query.kind || "All";
  let enc = null, skuMap = null;
  const byCode = new Map();
  const open = new Set(); // expanded drawers survive redraws

  el.innerHTML = '<div class="page-head"><div><div class="eyebrow">Peptide Library</div><h1 class="h2" style="margin-top:8px">Reference <span class="glow-text">protocols</span> &amp; research</h1><p class="sub" id="lsub">' + LIBRARY.length + ' peptides, blends and bioregulators with vial size, BAC water, commonly referenced dose and the U-100 draw, plus full Encyclopedia research, chemistry and price per vial.</p></div></div>'
    + '<div class="notice" style="margin-bottom:12px">' + esc(LIB_NOTE) + '</div>'
    + '<input class="in" id="lq" placeholder="Search peptides, codes (e.g. NJ100), focus, category…" value="' + esc(q) + '">'
    + '<div class="chips" id="lkind" style="margin:12px 0 0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:4px"><button class="chip" data-k="All">All entries</button><button class="chip" data-k="protocol">Protocols (' + LIBRARY.length + ')</button><button class="chip" data-k="profile">In-Depth Profiles</button></div>'
    + '<div class="chips" id="lcats" style="margin:10px 0 14px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:4px"></div>'
    + '<div class="muted small" id="lcount" style="margin-bottom:10px"></div>'
    + '<div class="grid g2" id="lgrid"></div>'
    + '<p class="muted small" id="lpriceNote" style="margin-top:14px;text-align:center" hidden>' + esc(PRICE_NOTE) + '</p>';

  const cats = () => { const extra = enc ? ["Skin & Other"] : []; return ["All", ...CATEGORIES, ...extra]; };
  const drawCats = () => { $("#lcats", el).innerHTML = cats().map(c => '<button class="chip" style="white-space:nowrap;flex-shrink:0" data-c="' + esc(c) + '">' + (CAT_ICON[c] ? CAT_ICON[c] + " " : "") + esc(c) + '</button>').join("");
    $$("#lcats .chip", el).forEach(b => b.onclick = () => { cat = b.dataset.c; draw(); }); };

  const badge = (p) => p && p.badge ? '<span class="enc-badge ' + (BADGE_CLS[p.badge] || "enc-b-slate") + '">' + esc(p.badge) + '</span>' : "";
  const drawer = (key, p, extraTop = "") => '<details class="lib-research" data-open-key="' + esc(key) + '"' + (open.has(key) ? " open" : "") + '>'
    + '<summary>📖 Full Research &amp; Chemistry</summary><div class="lib-research-body">' + extraTop + researchSectionsHtml(p)
    + '<div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/encyclopedia/profile/' + esc(p.id) + '">Open full profile ↗</a></div>'
    + '<p class="muted small" style="margin-top:10px">' + esc(enc.meta.disclaimer) + '</p></div></details>';

  const protoCard = (e) => { const ch = check(e);
    const units = e.b ? fmt(ch.units[0], 1) : ch.units.map(u => fmt(u, 1)).join("–");
    const p = enc ? byCode.get(LIB_TO_ENC[e.n]) : null;
    const comps = enc && !p && LIB_COMPONENTS[e.n] ? LIB_COMPONENTS[e.n].map(c => byCode.get(c)).filter(Boolean) : [];
    let extra = "";
    if (p) extra = '<div class="lib-enc-head"><span class="enc-code">' + esc(p.code) + '</span>' + badge(p) + '</div>' + priceRowsHtml(p, skuMap) + drawer("p:" + p.id, p);
    else if (comps.length) extra = comps.map(c => '<div class="lib-comp"><div class="lib-enc-head"><b>' + esc(c.name) + '</b><span class="enc-code">' + esc(c.code) + '</span>' + badge(c) + '</div>' + priceRowsHtml(c, skuMap) + drawer("c:" + c.id, c) + '</div>').join("");
    return '<div class="card libcard" data-lib="' + esc(e.n) + '">'
    + '<div class="row between" style="align-items:flex-start"><div style="min-width:0"><span class="tag' + (e.c === "Bioregulators" ? " red" : "") + '">' + (CAT_ICON[e.c] || "") + " " + esc(e.c) + '</span> <span class="lib-kind">Protocol</span><h3 class="h3" style="margin-top:10px;font-size:18px">' + esc(e.n) + '</h3><div class="muted small">' + esc(e.f) + (e.b ? " · blend" : "") + (e.iu ? " · IU" : "") + '</div>'
    + (p ? '<div style="margin-top:6px">' + badge(p) + '</div>' : "") + '</div>'
    + '<div class="lib-units"><b>' + units + '</b><span>units</span></div></div>'
    + '<div class="lib-grid"><div><span>Vial</span><b>' + esc(amountLabel(e)) + '</b></div><div><span>BAC water</span><b>' + (e.premixed ? "Pre-mixed" : e.w + " mL") + '</b></div><div><span>Dose</span><b>' + esc(doseLabel(e)) + '</b></div>'
    + '<div><span>Timing</span><b>' + esc(e.t) + '</b></div><div><span>Frequency</span><b>' + esc(e.fr) + '</b></div><div><span>Cycle</span><b>' + esc(e.cy) + '</b></div></div>'
    + (e.b ? '<div class="muted small" style="margin-top:8px">' + ch.rows.map(r => esc(r.name) + ": " + fmt(r.calc, 0) + " mcg in " + fmt(ch.units[0], 0) + " U").join(" · ") + '</div>' : '')
    + '<div class="row between" style="margin-top:12px">' + (ch.ok ? '<span class="tag ok">✓ Math verified</span>' : '<span class="tag red" title="Published value differs from the calculation">⚠ Listed ' + esc(e.listed) + ' U · math says ' + units + ' U</span>') + '</div>'
    + '<div class="lib-actions"><a class="btn sm primary" href="' + calcLink(e) + '&lib=' + encodeURIComponent(e.n) + '">' + icon("calc") + ' Load in Calculator</a><button class="btn sm" data-plan="' + LIBRARY.indexOf(e) + '">' + icon("plus") + ' Add to Planner</button></div>'
    + (e.note ? '<div class="muted small" style="margin-top:8px">ⓘ ' + esc(e.note) + '</div>' : '')
    + extra + '</div>'; };

  const encCard = (p) => {
    const c = ENC_CAT[p.code] || "Skin & Other";
    const linked = (p.protocols || []).map(n => LIBRARY.find(e => e.n === n)).filter(Boolean);
    const linkedHtml = linked.length ? '<div class="lib-linked"><div class="muted small" style="font-weight:600;margin-bottom:6px">Related Library protocols</div>' + linked.map(e => {
      const idx = LIBRARY.indexOf(e);
      return '<div class="lib-linked-row"><a href="#/library?q=' + encodeURIComponent(e.n.split(" ")[0]) + '"><b>' + esc(e.n) + '</b></a><div class="lib-linked-acts"><a class="enc-act" href="' + calcLink(e) + '&lib=' + encodeURIComponent(e.n) + '">Calc</a><button class="enc-act" type="button" data-plan="' + idx + '">+ Planner</button></div></div>';
    }).join("") + '</div>' : "";
    return '<div class="card libcard lib-enccard" data-enc="' + esc(p.code) + '">'
      + '<div class="row between" style="align-items:flex-start;gap:8px"><div style="min-width:0"><span class="tag">' + (CAT_ICON[c] || "") + " " + esc(c) + '</span> <span class="lib-kind enc">In-Depth Profile</span>'
      + '<h3 class="h3" style="margin-top:10px;font-size:18px">' + esc(p.name) + '</h3><div class="muted small">' + esc(p.chapterTitle) + (p.status ? " · " + esc(p.status) : "") + '</div>'
      + '<div class="lib-enc-head" style="margin-top:6px"><span class="enc-code">' + esc(p.code) + '</span>' + badge(p) + '</div></div></div>'
      + (p.bottomLine ? '<p class="enc-excerpt" style="margin-top:10px">' + esc(p.bottomLine) + '</p>' : "")
      + priceRowsHtml(p, skuMap) + linkedHtml + drawer("e:" + p.id, p) + '</div>';
  };

  // Unified list: protocols first (original order), then Encyclopedia-only compounds grouped by category
  const entries = () => {
    const list = LIBRARY.map(e => { const p = enc ? byCode.get(LIB_TO_ENC[e.n]) : null; const comps = enc && LIB_COMPONENTS[e.n] ? LIB_COMPONENTS[e.n].map(c => byCode.get(c)).filter(Boolean) : [];
      const codes = [p, ...comps].filter(Boolean);
      const skus = codes.flatMap(c => [...(c.catalogCodes || []), ...(c.comboCatalogCodes || [])]);
      const prods = skus.map(s => { const it = skuMap && skuMap.get(s); return it ? it.product + " " + it.profileName : ""; });
      return { kind: "protocol", cat: e.c, e, text: (e.n + " " + e.f + " " + e.c + " " + codes.map(c => c.code + " " + c.name).join(" ") + " " + skus.join(" ") + " " + prods.join(" ")).toLowerCase() }; });
    if (enc) {
      const owned = new Set(Object.values(LIB_TO_ENC));
      const order = [...CATEGORIES, "Skin & Other"];
      enc.profiles.filter(p => !owned.has(p.code)).map(p => { const skus = [...(p.catalogCodes || []), ...(p.comboCatalogCodes || [])];
        const prods = skus.map(s => { const it = skuMap.get(s); return it ? it.product + " " + it.profileName : ""; });
        return { kind: "profile", cat: ENC_CAT[p.code] || "Skin & Other", p, text: (p.name + " " + p.code + " " + p.chapterTitle + " " + p.badge + " " + (ENC_CAT[p.code] || "") + " " + skus.join(" ") + " " + prods.join(" ") + " " + (p.protocols || []).join(" ")).toLowerCase() }; })
        .sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat)).forEach(x => list.push(x));
    }
    return list;
  };

  const BATCH = 12; let shown = BATCH, io = null;
  const draw = (reset = true) => {
    if (reset) shown = BATCH;
    $$("#lcats .chip", el).forEach(b => b.classList.toggle("on", b.dataset.c === cat));
    $$("#lkind .chip", el).forEach(b => b.classList.toggle("on", b.dataset.k === kind));
    const v = q.trim().toLowerCase();
    const all = entries();
    const hits = all.filter(x => (kind === "All" || x.kind === kind) && (cat === "All" || x.cat === cat) && (!v || x.text.includes(v)));
    $("#lcount", el).textContent = hits.length + " of " + all.length + " entries" + (enc ? " · " + LIBRARY.length + " protocols + " + (all.length - LIBRARY.length) + " in-depth profiles" : "");
    const more = shown < hits.length;
    $("#lgrid", el).innerHTML = (cat === "Bioregulators" || hits.some(x => x.cat === "Bioregulators") ? '<div class="notice blue" style="grid-column:1/-1">🔬 ' + esc(BIOREG_NOTE) + '</div>' : '') + (hits.slice(0, shown).map(x => x.kind === "protocol" ? protoCard(x.e) : encCard(x.p)).join("") || '<div class="empty" style="grid-column:1/-1">No matches.</div>')
      + (more ? '<div class="lib-more" id="lmore"><button class="btn" id="lmoreBtn">Show more (' + (hits.length - shown) + ' left)</button></div>' : '');
    if (io) { io.disconnect(); io = null; }
    const m = $("#lmore", el);
    if (m) {
      $("#lmoreBtn", el).onclick = () => { shown += BATCH; draw(false); };
      if ("IntersectionObserver" in window) { io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { shown += BATCH; draw(false); } }, { rootMargin: "400px" }); io.observe(m); }
    }
  };
  $("#lgrid", el).addEventListener("click", (ev) => { const b = ev.target.closest("[data-plan]"); if (!b) return; const e = LIBRARY[+b.dataset.plan]; if (!e) return; reviewSheet(itemFromLib(e), { title: "Add to Planner", cycleDays: libDefaults(e).cycleDays }); });
  $("#lgrid", el).addEventListener("toggle", (ev) => { const d = ev.target; if (!d.classList || !d.classList.contains("lib-research")) return; const k = d.dataset.openKey; if (d.open) open.add(k); else open.delete(k); }, true);
  $("#lq", el).oninput = (e) => { q = e.target.value; draw(); };
  $$("#lkind .chip", el).forEach(b => b.onclick = () => { kind = b.dataset.k; draw(); });
  drawCats();
  draw();
  let dead = false;
  loadEncyclopedia().then(d => {
    if (dead) return;
    enc = d; skuMap = buildSkuMap(d); d.profiles.forEach(p => byCode.set(p.code, p));
    const n = d.profiles.filter(p => !new Set(Object.values(LIB_TO_ENC)).has(p.code)).length;
    const pk = $('#lkind .chip[data-k="profile"]', el); if (pk) pk.textContent = "In-Depth Profiles (" + n + ")";
    $("#lpriceNote", el).hidden = false;
    drawCats(); draw();
  }).catch(() => {});
  return () => { dead = true; if (io) io.disconnect(); };
}
