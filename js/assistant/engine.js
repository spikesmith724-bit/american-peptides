// Liberty Guide engine. Swap ASSISTANT_PROVIDER to "remote" + set ENDPOINT to route questions to a server-side AI later.
import { KB } from "./kb.js";
import { solveMg, solveIU, suggestWater, amountForUnits } from "../math.js";
import { fmt } from "../util.js";

export const CONFIG = { provider: "local", endpoint: null /* e.g. "https://your-server.example/api/assistant" */ };

const STOP = new Set("a an the is are am i my me to of in on for and or do does how what when which should can with it this that be you your we about vs versus there get much many per".split(" "));
const SYN = { bac: "bacteriostatic", reconstitute: "reconstitution", mixing: "mix", mixed: "mix", fridge: "refrigerate", syringes: "syringe", units: "unit", vials: "vial", doses: "dose", dosing: "dose", coas: "coa", certificate: "coa" };
const norm = (t) => t.toLowerCase().replace(/[^a-z0-9.+%/ -]/g, " ").replace(/\s+/g, " ").trim();
const tokens = (t) => norm(t).split(/[ /-]/).filter(w => w && !STOP.has(w)).map(w => SYN[w] || w.replace(/s$/, ""));
const KB_IDX = KB.map(e => ({ e, qTok: new Set(tokens(e.q)), kTok: new Set(e.k.flatMap(tokens)), phrases: e.k.map(norm).filter(p => p.includes(" ") || p.length > 3) }));

export function match(text, n = 3) {
  const nt = norm(text), tk = tokens(text);
  const scored = KB_IDX.map(({ e, qTok, kTok, phrases }) => {
    let s = 0;
    for (const p of phrases) if (nt.includes(p)) s += 2 + p.split(" ").length;
    for (const w of tk) { if (kTok.has(w)) s += 2; if (qTok.has(w)) s += 1;
      else for (const q of qTok) if (w.length > 3 && (q.startsWith(w) || w.startsWith(q))) { s += .5; break; } }
    if (norm(e.q) === nt) s += 10;
    return { e, s };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  return scored.slice(0, n);
}

// Detect reconstitution math like "5 mg in 2 mL, 250 mcg dose" / "15 iu 1ml 4 iu" / "10 units of 5mg in 2ml"
export function parseMath(text) {
  const t = text.toLowerCase().replace(/,/g, " ");
  const re = /(\d+(?:\.\d+)?)\s*(mcg|µg|ug|micrograms?|mg|milligrams?|ml|cc|iu|units?|u)\b/g;
  const q = []; let m; while ((m = re.exec(t))) { let u = m[2]; if (/^(µg|ug|micro)/.test(u)) u = "mcg"; else if (/^milli/.test(u)) u = "mg"; else if (u === "cc") u = "ml"; else if (/^(unit|u)/.test(u)) u = "units"; q.push({ v: parseFloat(m[1]), u }); }
  const by = (u) => q.filter(x => x.u === u).map(x => x.v);
  const ml = by("ml")[0], mgs = by("mg"), mcgs = by("mcg"), ius = by("iu"), units = by("units")[0];
  if (ius.length >= 1) { const total = Math.max(...ius), dose = ius.length > 1 ? Math.min(...ius) : null; if (!dose) return null; return { mode: "iu", total, dose, water: ml }; }
  let amountMg = null, doseMg = null, doseLabel = null;
  if (mcgs.length && mgs.length) { amountMg = mgs[0]; doseMg = mcgs[0] / 1000; doseLabel = fmt(mcgs[0], 3) + " mcg"; }
  else if (mgs.length >= 2) { amountMg = Math.max(...mgs); doseMg = Math.min(...mgs); doseLabel = fmt(doseMg, 3) + " mg"; }
  else if (mgs.length === 1) amountMg = mgs[0];
  if (amountMg && doseMg) return { mode: "mg", amountMg, doseMg, doseLabel, water: ml, unit: mcgs.length ? "mcg" : "mg", doseRaw: mcgs.length ? mcgs[0] : doseMg };
  if (amountMg && ml && units != null) return { mode: "units", amountMg, water: ml, units };
  return null;
}
function mathAnswer(p) {
  if (p.mode === "units") { const mg = amountForUnits({ total: p.amountMg, waterMl: p.water, units: p.units });
    return { html: `<b>${fmt(p.units, 2)} units</b> of ${fmt(p.amountMg, 3)} mg in ${fmt(p.water, 3)} mL holds <b class="glow-text">${fmt(mg * 1000, 2)} mcg</b> (${fmt(mg, 4)} mg).<br><span class="muted small">${fmt(p.amountMg / p.water, 4)} mg/mL × ${fmt(p.units / 100, 3)} mL</span>`,
      actions: [{ label: "Open calculator", href: "#/calculator?mg=" + p.amountMg + "&water=" + p.water + "&dose=" + fmt(mg * 1000, 2).replace(/,/g, "") + "&unit=mcg" }] }; }
  if (p.mode === "iu") { let water = p.water, sug = false; if (!water) { water = suggestWater(p.total, p.dose, 100); sug = true; } if (!water) return null;
    const r = solveIU({ totalIU: p.total, waterMl: water, doseIU: p.dose });
    return { html: `${sug ? "With a suggested <b>" + fmt(water, 2) + " mL</b> of water: " : ""}${fmt(p.total, 2)} IU in ${fmt(water, 3)} mL = ${fmt(r.conc, 3)} IU/mL.<br>Draw <b class="glow-text">${fmt(r.units, 2)} units</b> (${fmt(r.doseMl, 3)} mL) for ${fmt(p.dose, 3)} IU · about ${fmt(r.doses, 1)} doses per vial.`,
      actions: [{ label: "Open calculator", href: "#/calculator?iu=" + p.total + "&water=" + (p.water || "") + "&iudose=" + p.dose }] }; }
  let water = p.water, sug = false; if (!water) { water = suggestWater(p.amountMg, p.doseMg, 100); sug = true; } if (!water) return null;
  const r = solveMg({ amountMg: p.amountMg, waterMl: water, doseMg: p.doseMg });
  return { html: `${sug ? "You didn't mention water, so I used a suggested <b>" + fmt(water, 2) + " mL</b>. " : ""}${fmt(p.amountMg, 3)} mg in ${fmt(water, 3)} mL = <b>${fmt(r.conc, 4)} mg/mL</b>.<br>
    For ${p.doseLabel}: draw <b class="glow-text">${fmt(r.units, 2)} units</b> (${fmt(r.doseMl, 3)} mL)<br>${fmt(r.mcgPerUnit, 2)} mcg per unit · ${fmt(r.doses, 1)} doses per vial`,
    actions: [{ label: "Open calculator prefilled", href: "#/calculator?mg=" + p.amountMg + "&water=" + (p.water || "") + "&dose=" + p.doseRaw + "&unit=" + p.unit }] };
}

const local = {
  async ask(text) {
    const pm = parseMath(text);
    if (pm) { const a = mathAnswer(pm); if (a) return { ...a, related: ["dose-math", "mcg-per-unit", "how-much-water"].map(id => KB.find(e => e.id === id)), kind: "math" }; }
    const hits = match(text);
    if (!hits.length || hits[0].s < 2.5) return { kind: "fallback", html: "I don't have a solid answer for that yet. Try rephrasing, or check the <a href=\"#/learn\">Learn hub</a> or the <a href=\"#/research\">Research Tool</a>. For math, type something like “5 mg in 2 mL, 250 mcg dose”.", related: hits.slice(0, 3).map(h => h.e), actions: [{ label: "Open Learn", href: "#/learn" }, { label: "Research Tool", href: "#/research" }] };
    const top = hits[0].e;
    const rel = [...new Set([...(top.r || []), ...hits.slice(1).map(h => h.e.id)])].filter(id => id !== top.id).slice(0, 3).map(id => KB.find(e => e.id === id)).filter(Boolean);
    return { kind: "kb", title: top.q, html: top.a, related: rel, actions: top.link ? [{ label: "Open " + (top.link.includes("learn") ? "guide" : "tool"), href: top.link }] : [] };
  }
};
// Future: server endpoint. Expected response JSON: { html | text, related?: [{q}], actions?: [{label, href}] }
const remote = {
  async ask(text, history) {
    const r = await fetch(CONFIG.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text, history }) });
    if (!r.ok) throw new Error("Assistant server error " + r.status);
    const j = await r.json(); return { kind: "remote", html: j.html || String(j.text || "").replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])), related: j.related || [], actions: j.actions || [] };
  }
};
export async function ask(text, history = []) {
  if (CONFIG.provider === "remote" && CONFIG.endpoint) { try { return await remote.ask(text, history); } catch (e) { console.warn(e); } }
  return local.ask(text, history);
}
