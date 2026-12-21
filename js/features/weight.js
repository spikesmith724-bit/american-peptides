// Weight & Progress tracker (Tracker tab): manual log, SVG trend chart, Apple Health / Google import.
// Stored in the signed-in account's own data (weights: []), so every member only sees their own entries.
import { $, $$, esc, fmt, num, icon, ico, toast, todayISO, addDays, prettyDate } from "../util.js";
import { store, uid } from "../store.js";
import { batched } from "./batch.js";

const LB_PER_KG = 2.2046226218;
export const toLb = (v, unit) => unit === "kg" ? v * LB_PER_KG : unit === "st" ? v * 14 : v;
const fromLb = (lb, unit) => unit === "kg" ? lb / LB_PER_KG : lb;
const unitLabel = (u) => u === "kg" ? "kg" : "lbs";
const normUnit = (u) => /kg|kilo/i.test(u || "") ? "kg" : /st|stone/i.test(u || "") ? "st" : "lbs";
const T = (iso) => new Date(iso + "T12:00:00").getTime();
const short = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const list = () => store.get().weights.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0));
const prefUnit = () => store.get().weightUnit === "kg" ? "kg" : "lbs";

// One entry per day: a newer log for the same day replaces the older one
function upsert(rec) {
  let replaced = false;
  store.set(st => { const ex = st.weights.find(w => w.date === rec.date); replaced = !!ex;
    return { weights: ex ? st.weights.map(w => w.date === rec.date ? { ...w, ...rec, id: w.id } : w) : [...st.weights, { id: uid(), ...rec }] }; });
  return replaced;
}
const signed = (lb, unit) => { const v = fromLb(lb, unit); return (v > 0.049 ? "+" : v < -0.049 ? "−" : "") + fmt(Math.abs(v), 1) + " " + unitLabel(unit); };

function stats(ws, unit) {
  if (!ws.length) return null;
  const first = ws[0], last = ws[ws.length - 1];
  const back = (days) => { const cut = addDays(last.date, -days); let ref = null; for (const w of ws) if (w.date <= cut) ref = w; return ref ? last.lb - ref.lb : null; };
  return { start: first, current: last, change: last.lb - first.lb, d7: back(7), d30: back(30), n: ws.length };
}

export function weightChart(ws, unit) {
  const W = 340, H = 170, pl = 38, pr = 14, pt = 22, pb = 24;
  if (!ws.length) return '<div class="empty small" style="padding:18px">Log your weight to see your trend here.</div>';
  const pts = ws.map(w => ({ d: w.date, v: fromLb(w.lb, unit) }));
  let t0 = T(pts[0].d), t1 = T(pts[pts.length - 1].d);
  if (t1 - t0 < 6 * 864e5) { const mid = (t0 + t1) / 2; t0 = mid - 3 * 864e5; t1 = mid + 3 * 864e5; }
  const vals = pts.map(p => p.v); let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.18, 1.5); lo -= pad; hi += pad;
  const X = (t) => pl + (t - t0) / (t1 - t0) * (W - pl - pr), Y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  let g = "";
  for (let i = 0; i <= 3; i++) { const v = lo + (hi - lo) * i / 3, y = Y(v); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="ch-grid"/><text x="' + (pl - 5) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" class="ch-ax">' + fmt(v, 0) + '</text>'; }
  const iso = (t) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  g += '<text x="' + pl + '" y="' + (H - pb + 15) + '" class="ch-ax">' + short(iso(t0)) + '</text><text x="' + (W - pr) + '" y="' + (H - pb + 15) + '" text-anchor="end" class="ch-ax">' + short(iso(t1)) + '</text>';
  const path = pts.map((p, i) => (i ? "L" : "M") + X(T(p.d)).toFixed(1) + " " + Y(p.v).toFixed(1)).join(" ");
  const area = pts.length > 1 ? '<path d="' + path + " L" + X(T(pts[pts.length - 1].d)).toFixed(1) + " " + (H - pb) + " L" + X(T(pts[0].d)).toFixed(1) + " " + (H - pb) + ' Z" fill="url(#wtArea)"/>' : "";
  const dots = pts.length <= 60 ? pts.map(p => '<circle cx="' + X(T(p.d)).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="2.6" fill="#3fd0ff"/>').join("") : "";
  const lp = pts[pts.length - 1], lx = X(T(lp.d)), ly = Y(lp.v), label = fmt(lp.v, 1) + " " + unitLabel(unit);
  const bw = label.length * 6.2 + 12, bx = Math.min(Math.max(lx - bw / 2, pl), W - pr - bw), by = Math.max(ly - 24, 2);
  const call = '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="4.5" fill="#fff" stroke="#3fd0ff" stroke-width="2.5"/><rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="17" rx="8.5" fill="#0b2a55" stroke="rgba(63,208,255,.6)"/><text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (by + 12).toFixed(1) + '" text-anchor="middle" class="wt-call">' + esc(label) + '</text>';
  return '<svg class="chart wt-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Weight trend chart"><defs><linearGradient id="wtArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3fd0ff" stop-opacity=".30"/><stop offset="1" stop-color="#3fd0ff" stop-opacity="0"/></linearGradient></defs>' + g + area + '<path d="' + path + '" fill="none" stroke="#3fd0ff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' + dots + call + '</svg>';
}

export function weightSection() {
  const s = store.get(), unit = prefUnit(), ws = list(), st = stats(ws, unit);
  const stat = (label, val, cls = "") => '<div class="wt-stat"><span>' + label + '</span><b class="' + cls + '">' + val + '</b></div>';
  const wu = s.waistUnit === "cm" ? "cm" : "in";
  return '<section class="wt" id="weightBox" style="margin-top:14px">'
  + '<div class="card"><div class="row between" style="align-items:flex-start;gap:8px"><div class="card-title" style="margin:0">' + ico("chart") + '<div><h3 class="h3">Weight &amp; Progress</h3><div class="muted small">Private to your account · saved on this device</div></div></div>'
  + '<div class="seg sm" id="wtUnit"><button type="button" data-u="lbs" class="' + (unit === "lbs" ? "on" : "") + '">lbs</button><button type="button" data-u="kg" class="' + (unit === "kg" ? "on" : "") + '">kg</button></div></div>'
  + '<div class="wt-stats" id="wtStats">' + (st ? stat("Starting", fmt(fromLb(st.start.lb, unit), 1) + " " + unitLabel(unit)) + stat("Current", fmt(fromLb(st.current.lb, unit), 1) + " " + unitLabel(unit))
      + stat("Total change", signed(st.change, unit), st.change < -0.049 ? "wt-down" : st.change > 0.049 ? "wt-up" : "")
      + stat("7-day trend", st.d7 == null ? "—" : signed(st.d7, unit), st.d7 < -0.049 ? "wt-down" : "") + stat("30-day trend", st.d30 == null ? "—" : signed(st.d30, unit), st.d30 < -0.049 ? "wt-down" : "")
      + stat("Entries", String(st.n)) : '<div class="muted small">No weight logged yet. Add your first entry below.</div>') + '</div>'
  + '<div id="wtChart" style="margin-top:10px">' + weightChart(ws, unit) + '</div></div>'
  + '<div class="grid g2" style="margin-top:14px;align-items:start">'
  + '<div class="card"><div class="card-title">' + ico("plus") + '<h3 class="h3">Quick log</h3></div>'
  + '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Date</label><input class="in" type="date" id="wtD" value="' + todayISO() + '"></div>'
  + '<div><label class="f">Weight (' + unitLabel(unit) + ')</label><input class="in" id="wtW" inputmode="decimal" placeholder="e.g. ' + (unit === "kg" ? "84.0" : "185.4") + '"></div></div>'
  + '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Body fat % <span class="muted">· optional</span></label><input class="in" id="wtBF" inputmode="decimal"></div>'
  + '<div><label class="f">Waist (' + wu + ') <span class="muted">· optional</span></label><input class="in" id="wtWa" inputmode="decimal"></div></div>'
  + '<label class="f">Notes <span class="muted">· optional</span></label><input class="in" id="wtN" placeholder="e.g. morning fasted">'
  + '<button class="btn primary block" id="wtGo" style="margin-top:14px">' + icon("check") + ' Save weight</button>'
  + '<details class="wt-import" id="wtImport" style="margin-top:14px"><summary>📲 Import from Apple Health / Google</summary>'
  + '<p class="muted small" style="margin:8px 0 4px"><b>Apple Health:</b> Health app → tap your profile picture → Export All Health Data → pick the .zip (or export.xml).</p>'
  + '<p class="muted small" style="margin:0 0 8px"><b>Google Fit / Health Connect:</b> export your data and pick the weight .csv (or .json).</p>'
  + '<input class="in" type="file" id="wtFile" accept=".xml,.csv,.json,.zip,text/xml,text/csv,application/json,application/zip">'
  + '<div class="muted small" id="wtImpMsg" style="margin-top:8px"></div>'
  + '<div class="notice blue small" style="margin-top:10px"><b>iPhone Shortcut tip:</b> make a Shortcut that gets your latest weight from Health and opens<br><span class="mono">amcpep.com/#/calculator/tracker?weight=185.4&amp;unit=lbs</span><br>It logs that weight to today automatically while you\'re signed in.</div>'
  + '</details></div>'
  + '<div class="card"><div class="card-title">' + ico("clock") + '<div><h3 class="h3">Weight history</h3><div class="muted small">' + ws.length + ' entr' + (ws.length === 1 ? "y" : "ies") + '</div></div></div><div class="list" id="wtList"></div></div>'
  + '</div></section>';
}

export function bindWeight(el, redraw) {
  const box = $("#weightBox", el); if (!box) return;
  const unit = prefUnit();
  $$("#wtUnit button", box).forEach(b => b.onclick = () => { store.set({ weightUnit: b.dataset.u }); redraw(); });
  $("#wtGo", box).onclick = () => {
    const w = num($("#wtW", box).value); if (!(w > 0) || w > 1500) return toast("Enter your weight");
    const date = $("#wtD", box).value || todayISO();
    const bf = num($("#wtBF", box).value), wa = num($("#wtWa", box).value);
    const rec = { date, lb: toLb(w, unit), unit, bf: bf > 0 && bf < 80 ? bf : "", waist: wa > 0 ? wa : "", waistUnit: store.get().waistUnit === "cm" ? "cm" : "in", note: $("#wtN", box).value.trim(), source: "manual", ts: Date.now() };
    const rep = upsert(rec); toast(rep ? "Weight updated for " + prettyDate(date) + " ✔" : "Weight saved ✔"); redraw();
  };
  const ws = list().slice().reverse();
  batched($("#wtList", box), ws, w => '<div class="item"><div class="grow"><div class="t">' + fmt(fromLb(w.lb, unit), 1) + ' ' + unitLabel(unit) + (w.source && w.source !== "manual" ? ' <span class="tag">' + esc(w.source === "apple" ? "Apple Health" : w.source === "google" ? "Google" : w.source === "shortcut" ? "Shortcut" : "Import") + '</span>' : '') + '</div>'
    + '<div class="s">' + prettyDate(w.date) + (w.bf ? ' · ' + fmt(w.bf, 1) + '% body fat' : '') + (w.waist ? ' · waist ' + fmt(w.waist, 1) + ' ' + (w.waistUnit || "in") : '') + (w.note ? ' · ' + esc(w.note) : '') + '</div></div>'
    + '<button class="btn sm ghost" data-wtdel="' + w.id + '" aria-label="Delete">' + icon("trash") + '</button></div>', { empty: '<div class="empty">No weight entries yet.</div>' });
  $("#wtList", box).onclick = (e) => { const b = e.target.closest("[data-wtdel]"); if (b && confirm("Delete this weight entry?")) { store.set(st => ({ weights: st.weights.filter(x => x.id !== b.dataset.wtdel) })); redraw(); } };
  $("#wtFile", box).onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return; const msg = $("#wtImpMsg", box);
    msg.textContent = "Reading " + f.name + "…";
    try {
      const res = await parseWeightFile(f);
      if (!res.entries.length) { msg.textContent = "No weight entries found in that file."; return; }
      const r = mergeImport(res.entries, res.source);
      msg.textContent = "Imported " + r.added + " new" + (r.updated ? ", updated " + r.updated : "") + (r.skipped ? ", " + r.skipped + " already up to date" : "") + " (" + res.entries.length + " day" + (res.entries.length === 1 ? "" : "s") + " found).";
      toast("Imported " + (r.added + r.updated) + " weight entr" + (r.added + r.updated === 1 ? "y" : "ies") + " ✔");
      setTimeout(redraw, 900);
    } catch (err) { console.warn("weight import", err); msg.textContent = "Couldn't read that file: " + (err && err.message || "unknown error"); }
  };
}

// Shortcut / link quick-log: #/calculator/tracker?weight=185.4&unit=lbs
export function handleWeightQuery(el, query, done) {
  if (!query || query.weight == null || query.weight === "") return;
  const w = num(query.weight), unit = normUnit(query.unit || prefUnit());
  history.replaceState(null, "", location.pathname + location.search + "#/calculator/tracker");
  if (!(w > 0) || w > 1500) { toast("That weight link isn't valid"); return; }
  upsert({ date: todayISO(), lb: toLb(w, unit), unit, note: "", source: "shortcut", ts: Date.now() });
  toast("Logged " + fmt(w, 1) + " " + unitLabel(unit) + " for today ✔");
  done();
  setTimeout(() => { const b = $("#weightBox"); b && b.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
}

/* ---------------- import ---------------- */
// Merge imported days: one per day; imported value wins for that day unless identical
function mergeImport(entries, source) {
  let added = 0, updated = 0, skipped = 0;
  const byDay = new Map(store.get().weights.map(w => [w.date, w]));
  const next = store.get().weights.slice();
  for (const e of entries) {
    const ex = byDay.get(e.date);
    if (!ex) { const rec = { id: uid(), date: e.date, lb: e.lb, unit: e.unit, bf: e.bf || "", note: "", source, ts: e.ts || Date.now() }; next.push(rec); byDay.set(e.date, rec); added++; }
    else if (Math.abs(ex.lb - e.lb) > 0.05) { const i = next.indexOf(ex); const rec = { ...ex, lb: e.lb, unit: e.unit, source, ts: e.ts || Date.now() }; next[i] = rec; byDay.set(e.date, rec); updated++; }
    else skipped++;
  }
  store.set({ weights: next });
  return { added, updated, skipped };
}
const dayOf = (s) => { const m = String(s || "").match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + "-" + m[2] + "-" + m[3];
  const d = new Date(s); if (isNaN(d)) { const u = String(s || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return u ? u[3] + "-" + u[1].padStart(2, "0") + "-" + u[2].padStart(2, "0") : null; }
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

// Apple Health export.xml: scan <Record ... type="HKQuantityTypeIdentifierBodyMass" ...> tags (streamed, chunk by chunk)
function appleScanner(onRec) {
  let tail = "";
  const scan = (text, final) => {
    const buf = tail + text; let i = 0;
    for (;;) {
      const a = buf.indexOf("<Record", i); if (a < 0) { tail = final ? "" : buf.slice(Math.max(i, buf.length - 8)); return; }
      const b = buf.indexOf(">", a); if (b < 0) { if (!final && buf.length - a < 20000) { tail = buf.slice(a); return; } i = a + 7; continue; }
      const tag = buf.slice(a, b);
      if (tag.includes('type="HKQuantityTypeIdentifierBodyMass"')) {
        const v = (tag.match(/\svalue="([^"]*)"/) || [])[1], u = (tag.match(/\sunit="([^"]*)"/) || [])[1], d = (tag.match(/\sstartDate="([^"]*)"/) || [])[1];
        const val = parseFloat(v), day = dayOf(d);
        if (val > 0 && day) onRec({ date: day, lb: toLb(val, normUnit(u)), unit: normUnit(u) === "kg" ? "kg" : "lbs", ts: new Date(String(d).replace(" ", "T").replace(" ", "")).getTime() || 0 });
      }
      i = b + 1;
    }
  };
  return { scan, end: () => scan("", true) };
}
async function scanStream(stream, scanner) {
  const reader = stream.getReader(), dec = new TextDecoder();
  for (;;) { const { value, done } = await reader.read(); if (done) break; scanner.scan(dec.decode(value, { stream: true }), false); }
  scanner.scan(dec.decode(), true); scanner.end();
}

// Minimal ZIP reader: find export.xml (Apple Health) or a weight .csv/.json inside the archive
async function zipEntry(file) {
  const size = file.size, tailLen = Math.min(size, 65557);
  const tail = new DataView(await file.slice(size - tailLen).arrayBuffer());
  let eocd = -1; for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("not a valid zip file");
  const count = tail.getUint16(eocd + 10, true), cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true);
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()); const td = new TextDecoder();
  let p = 0, best = null;
  for (let n = 0; n < count && p + 46 <= cd.byteLength; n++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const method = cd.getUint16(p + 10, true), csize = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), lho = cd.getUint32(p + 42, true);
    const name = td.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
    const base = name.split("/").pop().toLowerCase();
    const score = /export\.xml$/.test(base) && !/cda/.test(base) ? 3 : /\.xml$/.test(base) && !/cda/.test(base) ? 2 : /(weight|body).*\.(csv|json)$/.test(base) ? 2 : 0;
    if (score && (!best || score > best.score)) best = { name, base, method, csize, lho, score };
    p += 46 + nl + xl + cl;
  }
  if (!best) throw new Error("no export.xml or weight file inside the zip");
  const lh = new DataView(await file.slice(best.lho, best.lho + 30).arrayBuffer());
  const start = best.lho + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
  const blob = file.slice(start, start + best.csize);
  let stream = blob.stream();
  if (best.method === 8) { if (typeof DecompressionStream !== "function") throw new Error("this browser can't open zip files; unzip it and pick export.xml"); stream = stream.pipeThrough(new DecompressionStream("deflate-raw")); }
  else if (best.method !== 0) throw new Error("unsupported zip compression");
  return { name: best.base, stream };
}

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return [];
  const delim = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : (lines[0].includes("\t") ? "\t" : ",");
  const split = (l) => { const out = []; let cur = "", q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (c === delim && !q) { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out.map(x => x.trim()); };
  // skip Google Fit comment lines before the header
  let h = 0; while (h < lines.length && !/date|time|day/i.test(lines[h])) h++;
  if (h >= lines.length) h = 0;
  const head = split(lines[h]).map(x => x.toLowerCase());
  let di = head.findIndex(x => /^(date|start time|start|time|datetime|day)/.test(x)); if (di < 0) di = head.findIndex(x => /date|time/.test(x));
  let wi = head.findIndex(x => /weight/.test(x) && !/unit/.test(x));
  let ui = head.findIndex(x => /unit/.test(x));
  const kgCol = wi >= 0 && /kg/.test(head[wi]), lbCol = wi >= 0 && /lb|pound/.test(head[wi]);
  const out = [];
  if (di < 0 || wi < 0) return out;
  for (let i = h + 1; i < lines.length; i++) {
    const c = split(lines[i]); const day = dayOf(c[di]); const raw = String(c[wi] || "").replace(",", ".");
    let v = parseFloat(raw); if (!day || !(v > 0)) continue;
    let unit = kgCol ? "kg" : lbCol ? "lbs" : ui >= 0 ? normUnit(c[ui]) : /kg/i.test(raw) ? "kg" : /lb/i.test(raw) ? "lbs" : "kg"; // Google exports are in kg
    if (unit === "st") { v = v * 14; unit = "lbs"; }
    out.push({ date: day, lb: toLb(v, unit), unit: unit === "kg" ? "kg" : "lbs" });
  }
  return out;
}
function parseJSON(text) {
  const o = JSON.parse(text); const out = [];
  const walk = (x) => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (!x || typeof x !== "object") return;
    const dk = Object.keys(x).find(k => /^(date|startTime|start_time|time|day|startDate)$/i.test(k));
    const wk = Object.keys(x).find(k => /weight/i.test(k) && !/unit/i.test(k));
    if (dk && wk) {
      let v = x[wk], unit = "kg";
      if (v && typeof v === "object") { unit = normUnit(v.unit || "kg"); v = v.value ?? v.amount; }
      else { const uk = Object.keys(x).find(k => /unit/i.test(k)); unit = uk ? normUnit(x[uk]) : /lb/i.test(wk) ? "lbs" : /kg/i.test(wk) ? "kg" : "kg"; }
      const day = dayOf(typeof x[dk] === "number" ? new Date(x[dk]).toISOString() : x[dk]); v = parseFloat(v);
      if (day && v > 0) out.push({ date: day, lb: toLb(v, unit), unit: unit === "kg" ? "kg" : "lbs" });
      return;
    }
    Object.values(x).forEach(walk);
  };
  walk(o); return out;
}
// Keep one entry per day (the latest reading of that day)
function dedupeDays(entries) {
  const m = new Map();
  for (const e of entries) { const ex = m.get(e.date); if (!ex || (e.ts || 0) >= (ex.ts || 0)) m.set(e.date, e); }
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date));
}
export async function parseWeightFile(file) {
  const name = (file.name || "").toLowerCase();
  const found = [];
  if (/\.zip$/.test(name) || file.type === "application/zip") {
    const z = await zipEntry(file);
    if (/\.xml$/.test(z.name)) { await scanStream(z.stream, appleScanner(r => found.push(r))); return { entries: dedupeDays(found), source: "apple" }; }
    const text = await new Response(z.stream).text();
    return { entries: dedupeDays(/\.json$/.test(z.name) ? parseJSON(text) : parseCSV(text)), source: "google" };
  }
  if (/\.xml$/.test(name) || /xml/.test(file.type)) { await scanStream(file.stream(), appleScanner(r => found.push(r))); return { entries: dedupeDays(found), source: "apple" }; }
  const text = await file.text();
  if (/^\s*[\[{]/.test(text) || /\.json$/.test(name)) return { entries: dedupeDays(parseJSON(text)), source: "google" };
  if (/<Record/.test(text.slice(0, 5000)) || /HealthData/.test(text.slice(0, 2000))) { const sc = appleScanner(r => found.push(r)); sc.scan(text, true); sc.end(); return { entries: dedupeDays(found), source: "apple" }; }
  return { entries: dedupeDays(parseCSV(text)), source: "google" };
}
