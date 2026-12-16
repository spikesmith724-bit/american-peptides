// Progress: weight, sleep, energy, mood with peptide start markers; backup & restore
import { $, $$, esc, fmt, num, icon, ico, toast, download, todayISO, prettyDate } from "../util.js";
import { store, uid } from "../store.js";
import { batched } from "../features/batch.js";

const METRICS = [
  { k: "weight", label: "Weight", unit: "lb", color: "#3fd0ff", dec: 1 },
  { k: "sleep", label: "Sleep", unit: "hrs", color: "#7fb2ff", dec: 1 },
  { k: "energy", label: "Energy", unit: "/10", color: "#ffffff", dec: 0, min: 0, max: 10 },
  { k: "mood", label: "Mood", unit: "/10", color: "#1e90ff", dec: 0, min: 0, max: 10 },
];
const T = (iso) => new Date(iso + "T12:00:00").getTime();
const short = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

// Earliest date each peptide shows up (dose log or mixed vial)
export function peptideStarts(s = store.get()) {
  const m = {};
  const add = (name, d) => { if (!name || !d) return; const k = name.trim(); if (!m[k] || d < m[k]) m[k] = d; };
  s.logs.forEach(l => add(l.compound, String(l.at).slice(0, 10)));
  s.vials.forEach(v => add(v.name, v.mixed));
  return Object.entries(m).map(([name, d]) => ({ name, d })).sort((a, b) => a.d.localeCompare(b.d));
}

export function lineChart(points, meta, markers) {
  const W = 340, H = 150, pl = 34, pr = 10, pt = 14, pb = 22;
  if (!points.length) return '<div class="empty small" style="padding:18px">No ' + meta.label.toLowerCase() + ' entries yet.</div>';
  let t0 = T(points[0].d), t1 = T(points[points.length - 1].d);
  if (t1 - t0 < 6 * 864e5) { const mid = (t0 + t1) / 2; t0 = mid - 3 * 864e5; t1 = mid + 3 * 864e5; }
  const vals = points.map(p => p.v);
  let lo = meta.min ?? Math.min(...vals), hi = meta.max ?? Math.max(...vals);
  if (meta.min == null) { const pad = Math.max((hi - lo) * 0.15, meta.k === "weight" ? 2 : 0.5); lo -= pad; hi += pad; }
  if (hi === lo) hi = lo + 1;
  const X = (t) => pl + (t - t0) / (t1 - t0) * (W - pl - pr), Y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  let g = "";
  for (let i = 0; i <= 3; i++) { const v = lo + (hi - lo) * i / 3, y = Y(v); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" class="ch-grid"/><text x="' + (pl - 5) + '" y="' + (y + 3) + '" text-anchor="end" class="ch-ax">' + fmt(v, meta.dec) + '</text>'; }
  g += '<text x="' + pl + '" y="' + (H - pb + 14) + '" class="ch-ax">' + short(new Date(t0).toISOString().slice(0, 10)) + '</text><text x="' + (W - pr) + '" y="' + (H - pb + 14) + '" text-anchor="end" class="ch-ax">' + short(new Date(t1).toISOString().slice(0, 10)) + '</text>';
  const mk = []; markers.filter(m => T(m.d) >= t0 && T(m.d) <= t1).forEach(m => { const g0 = mk.find(x => x.d === m.d); if (g0) g0.name += " + " + m.name; else mk.push({ ...m }); }); mk.splice(6);
  mk.forEach((m, i) => { const x = X(T(m.d)); g += '<line x1="' + x + '" x2="' + x + '" y1="' + (pt + 6) + '" y2="' + (H - pb) + '" class="ch-mark"/><circle cx="' + x + '" cy="' + (pt + 1) + '" r="7" fill="#c8102e"/><text x="' + x + '" y="' + (pt + 4.5) + '" text-anchor="middle" class="ch-mkn">' + (i + 1) + '</text>'; });
  const path = points.map((p, i) => (i ? "L" : "M") + X(T(p.d)).toFixed(1) + " " + Y(p.v).toFixed(1)).join(" ");
  const area = path + " L" + X(T(points[points.length - 1].d)).toFixed(1) + " " + (H - pb) + " L" + X(T(points[0].d)).toFixed(1) + " " + (H - pb) + " Z";
  const dots = points.length <= 40 ? points.map(p => '<circle cx="' + X(T(p.d)).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="2.6" fill="' + meta.color + '"/>').join("") : "";
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + meta.label + ' chart"><defs><linearGradient id="ga' + meta.k + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + meta.color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + meta.color + '" stop-opacity="0"/></linearGradient></defs>' + g + '<path d="' + area + '" fill="url(#ga' + meta.k + ')"/><path d="' + path + '" fill="none" stroke="' + meta.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + dots + '</svg>' + (mk.length ? '<div class="ch-legend">' + mk.map((m, i) => '<span><i>' + (i + 1) + '</i>' + esc(m.name) + ' · ' + short(m.d) + '</span>').join("") + '</div>' : '');
}

export function render(el) {
  const draw = () => {
    const s = store.get(), ms = s.metrics.slice().sort((a, b) => a.date.localeCompare(b.date)), today = todayISO();
    const ex = ms.find(m => m.date === today) || {};
    const starts = peptideStarts(s);
    const latest = (k) => { for (let i = ms.length - 1; i >= 0; i--) if (num(ms[i][k]) >= 0 && ms[i][k] !== "" && ms[i][k] != null) return ms[i]; return null; };
    el.innerHTML = '<div class="page-head"><div><div class="eyebrow">Progress</div><h1 class="h2" style="margin-top:8px">Track how you <span class="glow-text">feel</span></h1><p class="sub">Log weight, sleep, energy and mood. Red lines mark the day each peptide started.</p></div></div>'
    + '<div class="grid g2" style="align-items:start">'
    + '<div class="card"><div class="card-title">' + ico("plus") + '<h3 class="h3">Daily check-in</h3></div>'
    + '<label class="f">Date</label><input class="in" type="date" id="pD" value="' + today + '">'
    + '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Weight (lb)</label><input class="in" id="pW" inputmode="decimal" placeholder="e.g. 205" value="' + esc(ex.weight ?? "") + '"></div><div><label class="f">Sleep (hours)</label><input class="in" id="pS" inputmode="decimal" placeholder="e.g. 7.5" value="' + esc(ex.sleep ?? "") + '"></div></div>'
    + '<label class="f">Energy <b class="blue" id="pEv">' + (ex.energy ?? 5) + '</b>/10</label><input type="range" class="range" id="pE" min="1" max="10" step="1" value="' + (ex.energy ?? 5) + '">'
    + '<label class="f">Mood <b class="blue" id="pMv">' + (ex.mood ?? 5) + '</b>/10</label><input type="range" class="range" id="pM" min="1" max="10" step="1" value="' + (ex.mood ?? 5) + '">'
    + '<label class="f">Note</label><input class="in" id="pN" placeholder="Optional" value="' + esc(ex.note ?? "") + '">'
    + '<button class="btn primary block" id="pGo" style="margin-top:14px">' + icon("check") + ' Save check-in</button></div>'
    + '<div class="grid g2 kpi-mini">' + METRICS.map(m => { const l = latest(m.k); return '<div class="card stat"><div class="lbl">' + m.label + '</div><div class="num" style="font-size:30px">' + (l ? fmt(num(l[m.k]), m.dec) : "—") + '<small class="muted" style="font-size:13px"> ' + m.unit + '</small></div><div class="muted small">' + (l ? prettyDate(l.date) : "No entries") + '</div></div>'; }).join("") + '</div>'
    + '</div>'
    + '<div class="eyebrow" style="margin:24px 0 10px">Charts</div><div class="grid g2">'
    + METRICS.map(m => { const pts = ms.filter(x => x[m.k] !== "" && x[m.k] != null && isFinite(num(x[m.k]))).map(x => ({ d: x.date, v: num(x[m.k]) })); return '<div class="card"><div class="row between"><h3 class="h3">' + m.label + '</h3><span class="tag">' + pts.length + ' entries</span></div>' + lineChart(pts, m, starts) + '</div>'; }).join("")
    + '</div>'
    + '<div class="card" style="margin-top:14px"><div class="card-title">' + ico("flask") + '<div><h3 class="h3">Peptide start dates</h3><div class="muted small">From your first logged dose or mixed vial</div></div></div><div class="chips">' + (starts.length ? starts.map(p => '<span class="chip on" style="cursor:default">' + esc(p.name) + ' · ' + short(p.d) + '</span>').join("") : '<span class="muted small">Log a dose or mix a vial to mark a start date.</span>') + '</div></div>'
    + '<div class="grid g2" style="margin-top:14px;align-items:start"><div class="card"><div class="card-title">' + ico("clock") + '<h3 class="h3">Entries</h3></div><div class="list" id="pList"></div></div>'
    + '<div class="card" id="backup"><div class="card-title">' + ico("shield") + '<div><h3 class="h3">Backup & restore</h3><div class="muted small">Everything lives on this phone. Save a backup file so you never lose it.</div></div></div>'
    + '<p class="muted small">' + s.inventory.length + ' vial types · ' + s.vials.length + ' mixed vials · ' + s.logs.length + ' doses · ' + s.reminders.length + ' reminders · ' + s.metrics.length + ' check-ins</p>'
    + '<div class="row"><button class="btn primary" id="pBk">' + icon("download") + ' Export backup</button><label class="btn">' + icon("upload") + ' Import backup<input type="file" id="pRs" accept="application/json,.json" hidden></label></div>'
    + '<p class="muted small" style="margin-top:10px">Import replaces the data on this device with the backup file.</p></div></div>';
    batched($("#pList", el), ms.slice().reverse(), m => '<div class="item"><div class="grow"><div class="t">' + prettyDate(m.date) + '</div><div class="s">' + [m.weight !== "" && m.weight != null ? fmt(num(m.weight), 1) + " lb" : "", m.sleep !== "" && m.sleep != null ? fmt(num(m.sleep), 1) + " h sleep" : "", m.energy ? "energy " + m.energy : "", m.mood ? "mood " + m.mood : "", m.note ? esc(m.note) : ""].filter(Boolean).join(" · ") + '</div></div><button class="btn sm ghost" data-pdel="' + m.id + '" aria-label="Delete">' + icon("trash") + '</button></div>', { empty: '<div class="empty">No check-ins yet.</div>' });
    $("#pList", el).onclick = (e) => { const b = e.target.closest("[data-pdel]"); if (b && confirm("Delete this check-in?")) { store.set(st => ({ metrics: st.metrics.filter(x => x.id !== b.dataset.pdel) })); draw(); } };
    $("#pE", el).oninput = (e) => $("#pEv", el).textContent = e.target.value;
    $("#pM", el).oninput = (e) => $("#pMv", el).textContent = e.target.value;
    $("#pD", el).onchange = () => { const m = store.get().metrics.find(x => x.date === $("#pD", el).value) || {}; $("#pW", el).value = m.weight ?? ""; $("#pS", el).value = m.sleep ?? ""; $("#pE", el).value = m.energy ?? 5; $("#pM", el).value = m.mood ?? 5; $("#pEv", el).textContent = m.energy ?? 5; $("#pMv", el).textContent = m.mood ?? 5; $("#pN", el).value = m.note ?? ""; };
    $("#pGo", el).onclick = () => {
      const date = $("#pD", el).value || today, w = $("#pW", el).value.trim(), sl = $("#pS", el).value.trim();
      if (w && !(num(w) > 0)) return toast("Weight should be a number"); if (sl && !(num(sl) >= 0 && num(sl) <= 24)) return toast("Sleep should be 0–24 hours");
      const rec = { date, weight: w ? num(w) : "", sleep: sl ? num(sl) : "", energy: +$("#pE", el).value, mood: +$("#pM", el).value, note: $("#pN", el).value.trim() };
      store.set(st => { const ex = st.metrics.find(x => x.date === date); return { metrics: ex ? st.metrics.map(x => x.date === date ? { ...x, ...rec } : x) : [...st.metrics, { id: uid(), ...rec }] }; });
      toast("Check-in saved ✔"); draw();
    };
    $("#pBk", el).onclick = () => { download("american-peptides-backup-" + todayISO() + ".json", store.export(), "application/json"); toast("Backup downloaded"); };
    $("#pRs", el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; if (!confirm("Replace the data on this device with this backup?")) return; try { store.import(await f.text()); toast("Backup restored ✔"); draw(); } catch (err) { toast("Import failed: " + err.message); } };
  };
  draw();
}
