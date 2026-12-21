import { shareButton } from "../features/share.js";
import { $, $$, esc, fmt, num, toast, icon, ico, download, todayISO, addDays, daysBetween, prettyDate } from "../util.js";
import { store, uid } from "../store.js";
import { TEMPLATES, COMPOUNDS, DISCLAIMER } from "../data.js";
import { buildICS, BYDAY, untilStamp, firstOn, shareICS } from "../ics.js";
import { syncPlannerReminders, plannerUnits } from "../features/plansync.js";
import { itemDraw, unitLabel, drawText, libOptions } from "../features/planlink.js";
import { LIBRARY } from "../content/library.js";
import { itemFromLib, reviewSheet, libDefaults } from "../features/planlink.js";
import { savePlannerPDF } from "../features/plannerpdf.js";

const DN = ["M", "T", "W", "TH", "F", "SA", "SU"], DFULL = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const newItem = (name = "") => ({ id: uid(), name, dose: "", unit: "mcg", days: [1, 1, 1, 1, 1, 1, 1], timing: "AM", vialMg: "10", water: "2" });
export const defaultPlanner = () => ({ heading: "PROTOCOL PLANNER", sub: "AMERICAN PEPTIDES", start: todayISO(), end: addDays(todayISO(), 84), items: [] });
export const perWeek = (it) => { const d = num(it.dose) || 0; return d * it.days.filter(Boolean).length * (it.timing === "AM & PM" ? 2 : 1); };
export const freqText = (days) => { const n = days.filter(Boolean).length; if (n === 7) return "Every day"; if (!n) return "No days set"; if (n <= 3) return days.map((d, i) => d ? DFULL[i] : null).filter(Boolean).join(" & "); return n + "× / week"; };
export const drawUnits = (it) => { const doseMg = it.unit === "mcg" ? num(it.dose) / 1000 : num(it.dose); const conc = num(it.vialMg) / num(it.water); return doseMg > 0 && conc > 0 ? (doseMg / conc) * 100 : NaN; };
export const weeksOf = (p) => Math.max(0, daysBetween(p.start, p.end)) / 7;

export function render(el, _p, query = {}) {
  const s = store.get();
  const p = s.planner ? JSON.parse(JSON.stringify(s.planner)) : defaultPlanner();
  const save = () => { store.set({ planner: p }); syncPlannerReminders(); };
  el.innerHTML = `<div class="page-head"><div><div class="eyebrow">Stack Planner</div><h1 class="h2" style="margin-top:8px">Build your <span class="glow-text">protocol</span></h1><p class="sub">Pick compounds, enter your own doses and days, and save it as a PDF, export a poster, or add it to your calendar.</p></div>
    <div class="row noprint"><button class="btn sm" id="saveP">${icon("check")} Save</button><button class="btn sm" id="calP">${icon("cal")} Add to calendar</button><button class="btn sm" id="pngP">${icon("image")} Export PNG</button><button class="btn sm primary" id="pdfP">${icon("download")} Save as PDF</button>${shareButton("Share with a friend", "btn sm")}</div></div>
  <div class="calc-layout" style="grid-template-columns:minmax(0,1fr)">
   <div class="grid" style="gap:14px" id="plannerGrid">
    <div class="grid g2" style="align-items:start">
     <div class="grid" style="gap:14px">
      <div class="card"><h3 class="h3">How it works</h3><p class="muted small" style="margin:8px 0 0">① Pick a starter stack or add compounds ② Enter your doses, days & timing ③ Tap <b>Save as PDF</b> to save or share it, export the poster, or add it to your calendar.</p></div>
      <div class="card"><label class="f" style="margin-top:0">Heading</label><input class="in" id="ph" value="${esc(p.heading)}"><label class="f">Sub-heading</label><input class="in" id="ps" value="${esc(p.sub)}"></div>
      <div class="card"><h3 class="h3">Protocol dates</h3><label class="f">Length</label><div class="chips" id="wkChips">${[5, 8, 12, 18].map(w => '<button class="chip" data-w="' + w + '">' + w + ' wk</button>').join("")}</div>
       <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f">Start</label><input class="in" type="date" id="pStart" value="${p.start}"></div><div><label class="f">End</label><input class="in" type="date" id="pEnd" value="${p.end}"></div></div>
       <div class="muted small" id="pDur" style="margin-top:8px"></div></div>
      <div class="card"><h3 class="h3">Starter stacks</h3><p class="muted small">Templates load compound names only. Doses stay blank for you to fill in.</p><div class="chips">${TEMPLATES.map(t => '<button class="chip" data-t="' + t.id + '">' + esc(t.name) + '</button>').join("")}</div></div>
      <div class="card"><div class="row between"><h3 class="h3">Compounds</h3><button class="btn sm primary" id="addI">${icon("plus")} Add peptide</button></div>
       <label class="f" for="libAdd">📚 Add from Library <span class="muted">· recommended dose, schedule + Calculator draw</span></label><select class="in" id="libAdd">${libOptions("")}</select><div class="list" id="items" style="margin-top:12px"></div></div>
      <div class="card"><h3 class="h3">My protocols</h3><div class="list" id="protos" style="margin-top:10px"></div></div>
     </div>
     <div style="position:sticky;top:84px"><div id="poster"></div><p class="muted small" style="text-align:center">${esc(DISCLAIMER)}</p></div>
    </div>
   </div>
  </div>`;

  // Draw + mix + Library reference under each compound (live: follows edits to dose, vial and water)
  function itemInfo(it) {
    const u = itemDraw(it), lib = it.lib;
    const mix = (num(it.vialMg) > 0 ? fmt(num(it.vialMg), 2) + (it.amountUnit === "IU" ? " IU" : " mg") : "—") + (lib && lib.premixed ? "/mL · pre-mixed" : " vial + " + (num(it.water) > 0 ? fmt(num(it.water), 2) : "—") + " mL BAC");
    const blend = it.blend && it.blend.length ? '<div class="pi-lib"><span>Blend draw ' + fmt(num(it.drawUnits), 1) + ' U: ' + it.blend.map(b => esc(b.name) + " " + esc(b.dose)).join(" · ") + '</span></div>' : "";
    return '<div class="pi-info"><span class="pi-draw">💉 Draw <b>' + (isFinite(u) ? esc(drawText(u, u / 100)) : "—") + '</b></span><span class="pi-mix">' + esc(mix) + '</span></div>' + blend
      + (lib ? '<div class="pi-lib">📚 <b>Library:</b> ' + esc(lib.doseText) + ' · ' + esc(lib.freq) + ' · ' + esc(lib.timing) + ' · Cycle: ' + esc(lib.cycle) + (lib.hint && lib.hint !== "Library: " + lib.freq ? ' <span class="muted">(' + esc(lib.hint) + ')</span>' : '') + (lib.note ? '<div class="muted">ⓘ ' + esc(lib.note) + '</div>' : '') + '</div>' : "");
  }
  const refreshInfo = (row, it) => { const box = row.querySelector(".pi-info"); if (!box) return; const tmp = document.createElement("div"); tmp.innerHTML = itemInfo(it); const par = box.parentElement; par.querySelectorAll(".pi-info, .pi-lib").forEach(x => x.remove()); while (tmp.firstChild) par.appendChild(tmp.firstChild); };
  function items() {
    $("#items", el).innerHTML = p.items.length ? p.items.map((it, i) => `<div class="item" style="flex-direction:column;align-items:stretch" data-i="${i}">
      <div class="row" style="flex-wrap:nowrap"><input class="in" data-k="name" list="cList" value="${esc(it.name)}" placeholder="Compound"><button class="icon-btn" data-rm="${i}" aria-label="Remove">${icon("x")}</button></div>
      <div class="grid" style="grid-template-columns:1fr auto;gap:8px;margin-top:8px"><input class="in" data-k="dose" inputmode="decimal" value="${esc(it.dose)}" placeholder="Your dose"><div class="seg" data-unit>${(it.unit === "IU" ? ["IU"] : ["mcg", "mg"]).map(u => '<button data-u="' + u + '" class="' + (it.unit === u ? "on" : "") + '">' + u + '</button>').join("")}</div></div>
      <div class="row" style="margin-top:8px"><div class="daypick">${DN.map((d, j) => '<button data-day="' + j + '" class="' + (it.days[j] ? "on" : "") + '">' + d + '</button>').join("")}</div></div>
      <div class="grid" style="grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px"><select class="in" data-k="timing">${["AM", "PM", "AM & PM"].map(t => '<option' + (t === it.timing ? " selected" : "") + '>' + t + '</option>').join("")}</select>
       <input class="in" data-k="vialMg" inputmode="decimal" value="${esc(it.vialMg)}" placeholder="Vial mg" title="Vial mg"><input class="in" data-k="water" inputmode="decimal" value="${esc(it.water)}" placeholder="Water mL" title="Water mL"></div>
      <div class="muted small" style="margin-top:4px">Timing · ${it.amountUnit === "IU" ? "vial IU" : "vial mg"} · BAC water mL (for the draw-in-units column)</div>
      ${itemInfo(it)}</div>`).join("") + '<datalist id="cList">' + Object.keys(COMPOUNDS).map(n => '<option value="' + esc(n) + '">').join("") + '</datalist>'
      : '<div class="empty">No compounds yet. Pick a starter stack or tap <b>Add peptide</b>.</div>';
    $$("#items [data-i]", el).forEach(row => { const it = p.items[+row.dataset.i];
      $$("[data-k]", row).forEach(inp => inp.addEventListener(inp.tagName === "SELECT" ? "change" : "input", () => { it[inp.dataset.k] = inp.value; refreshInfo(row, it); poster(); save(); }));
      $$("[data-u]", row).forEach(b => b.onclick = () => { it.unit = b.dataset.u; $$("[data-u]", row).forEach(x => x.classList.toggle("on", x === b)); refreshInfo(row, it); poster(); save(); });
      $$("[data-day]", row).forEach(b => b.onclick = () => { it.days[+b.dataset.day] = it.days[+b.dataset.day] ? 0 : 1; b.classList.toggle("on"); poster(); save(); });
      $("[data-rm]", row).onclick = () => { p.items.splice(+row.dataset.i, 1); items(); poster(); save(); }; });
  }
  function dur() { const d = daysBetween(p.start, p.end); $("#pDur", el).textContent = "Duration: " + d + " days (" + fmt(d / 7, 1) + " weeks)"; $$("#wkChips .chip", el).forEach(c => c.classList.toggle("on", +c.dataset.w * 7 === d)); }
  function poster() { $("#poster", el).innerHTML = posterHTML(p); dur(); }
  function protos() { const st = store.get();
    $("#protos", el).innerHTML = st.stacks.length ? st.stacks.map(x => `<div class="item"><div class="grow"><div class="t">${esc(x.heading)} ${x.id === st.activeStackId ? '<span class="tag ok">Active</span>' : ''}</div><div class="s">${x.items.length} compounds · ${prettyDate(x.start)} → ${prettyDate(x.end)}</div></div>
     <button class="btn sm" data-load="${x.id}">Load</button><button class="btn sm ghost" data-act="${x.id}">${x.id === st.activeStackId ? "★" : "☆"}</button><button class="btn sm ghost" data-del="${x.id}">${icon("trash")}</button></div>`).join("") : '<div class="empty">Saved protocols appear here. Tap <b>Save</b> to store this one and make it your active stack.</div>';
    $$("[data-load]", el).forEach(b => b.onclick = () => { const x = store.get().stacks.find(y => y.id === b.dataset.load); Object.assign(p, JSON.parse(JSON.stringify(x))); delete p.id; save(); render(el); toast("Protocol loaded"); });
    $$("[data-act]", el).forEach(b => b.onclick = () => { store.set({ activeStackId: b.dataset.act }); protos(); toast("Active stack set"); });
    $$("[data-del]", el).forEach(b => b.onclick = () => { store.set(st2 => ({ stacks: st2.stacks.filter(y => y.id !== b.dataset.del), activeStackId: st2.activeStackId === b.dataset.del ? null : st2.activeStackId })); protos(); });
  }
  $("#ph", el).oninput = (e) => { p.heading = e.target.value; poster(); save(); };
  $("#ps", el).oninput = (e) => { p.sub = e.target.value; poster(); save(); };
  $("#pStart", el).onchange = (e) => { p.start = e.target.value; poster(); save(); };
  $("#pEnd", el).onchange = (e) => { p.end = e.target.value; poster(); save(); };
  $$("#wkChips .chip", el).forEach(c => c.onclick = () => { p.end = addDays(p.start, +c.dataset.w * 7); $("#pEnd", el).value = p.end; poster(); save(); });
  $$("[data-t]", el).forEach(c => c.onclick = () => { const t = TEMPLATES.find(x => x.id === c.dataset.t); p.items = t.items.map(n => newItem(n)); if (/PROTOCOL PLANNER/.test(p.heading) || TEMPLATES.some(x => x.name.toUpperCase() === p.heading)) { p.heading = t.name.toUpperCase(); $("#ph", el).value = p.heading; } items(); poster(); save(); toast(t.name + " loaded — add your doses"); });
  $("#libAdd", el).onchange = (ev) => { const e = LIBRARY[+ev.target.value]; if (ev.target.value === "" || !e) return; ev.target.value = ""; reviewSheet(itemFromLib(e), { title: "Add to Planner", cycleDays: libDefaults(e).cycleDays }); };
  $("#addI", el).onclick = () => { p.items.push(newItem()); items(); poster(); save(); setTimeout(() => { const all = $$("#items [data-k=name]", el); all[all.length - 1]?.focus(); }, 30); };
  $("#saveP", el).onclick = () => { const st = store.get(); const existing = st.stacks.find(x => x.heading === p.heading); const id = existing ? existing.id : uid();
    const rec = { ...JSON.parse(JSON.stringify(p)), id, saved: Date.now() };
    store.set(s2 => ({ stacks: existing ? s2.stacks.map(x => x.id === id ? rec : x) : [rec, ...s2.stacks], activeStackId: id })); protos(); toast("Saved & set as active stack ★"); };
  $("#calP", el).onclick = () => exportICS(p);
  $("#pngP", el).onclick = () => exportPNG(p);
  $("#pdfP", el).onclick = (e) => savePlannerPDF(p, e.currentTarget);
  items(); poster(); protos();
  if (query.hl) { const i = p.items.findIndex(x => x.id === query.hl); const row = i >= 0 ? $("#items [data-i='" + i + "']", el) : null;
    if (row) { row.classList.add("hl"); setTimeout(() => row.scrollIntoView({ behavior: "smooth", block: "center" }), 80); setTimeout(() => row.classList.remove("hl"), 4000); }
    history.replaceState(null, "", location.pathname + location.search + "#/planner"); }
}

export function posterHTML(p) {
  const weeks = weeksOf(p);
  const list = p.items.filter(i => i.name);
  return `<div class="poster" id="posterEl"><h2>${esc(p.heading || "PROTOCOL")}</h2><div class="psub">${esc(p.sub || "")}</div>
   <div class="pdates">START <b>${prettyDate(p.start)}</b> → END <b>${prettyDate(p.end)}</b> · <span class="tag">${daysBetween(p.start, p.end)} days (${fmt(weeks, 1)} wks)</span></div>
   ${list.length ? list.map(it => `<div class="pp"><div class="pp-head"><div class="pp-name">${esc(it.name)}</div>${isFinite(itemDraw(it)) ? '<span class="tag">' + fmt(itemDraw(it), 1) + ' U draw</span>' : ''}</div>
     ${COMPOUNDS[it.name] ? '<div class="muted small" style="margin-top:4px">' + esc(COMPOUNDS[it.name]) + '</div>' : ''}
     <div class="pp-meta"><div><span>Your dose</span><b>${num(it.dose) > 0 ? fmt(num(it.dose), 3) + " " + unitLabel(it.unit) : "—"}</b></div><div><span>Frequency</span><b style="color:#fff;text-shadow:none;font-size:13px">${freqText(it.days)}</b></div><div><span>Timing</span><b style="color:#fff;text-shadow:none;font-size:13px">${it.timing}</b></div></div>
     <div class="wd">${DN.map((d, j) => '<span><i class="' + (it.days[j] ? "on" : "") + '"></i>' + d + '</span>').join("")}</div></div>`).join("")
     : '<div class="empty">Your poster preview appears here.</div>'}
   ${list.length ? `<div class="grid g2" style="margin-top:14px"><div><div class="h3" style="font-size:13px;margin-bottom:6px">Dose totals</div><div class="tbl-wrap"><table class="tbl"><tr><th>Peptide</th><th>Per wk</th><th>Cycle</th></tr>
     ${list.map(it => '<tr><td>' + esc(it.name) + '</td><td>' + (num(it.dose) > 0 ? fmt(perWeek(it), 2) + it.unit : "—") + '</td><td>' + (num(it.dose) > 0 ? fmt(perWeek(it) * weeks, 1) + it.unit : "—") + '</td></tr>').join("")}</table></div></div>
     <div><div class="h3" style="font-size:13px;margin-bottom:6px">Reconstitution</div><div class="tbl-wrap"><table class="tbl"><tr><th>Vial</th><th>Mix</th><th>Draw</th></tr>
     ${list.map(it => '<tr><td>' + esc(it.name) + '</td><td>' + fmt(num(it.vialMg), 2) + (it.amountUnit === "IU" ? "IU" : "mg") + ' / ' + fmt(num(it.water), 2) + 'mL</td><td class="blue">' + (isFinite(itemDraw(it)) ? fmt(itemDraw(it), 1) + " U" : "—") + '</td></tr>').join("")}</table></div></div></div>` : ""}
   <div class="muted small" style="text-align:center;margin-top:14px;letter-spacing:.2em">★ AMERICAN PEPTIDES ★</div></div>`;
}

async function exportICS(p) {
  syncPlannerReminders(); // make sure the in-app Reminders match the Planner before exporting
  const list = p.items.filter(i => i.name && i.days.some(Boolean)); if (!list.length) return toast("Add compounds with days first");
  const lead = store.get().settings.reminderMin ?? 10; const alarms = [...new Set([lead > 0 ? lead : 10, 0])];
  const today = todayISO(), from = p.start && p.start > today ? p.start : today; const evs = [];
  list.forEach(it => { const byday = it.days.map((d, i) => d ? BYDAY[i] : null).filter(Boolean).join(",");
    const times = it.timing === "AM & PM" ? ["08:00", "20:00"] : it.timing === "PM" ? ["20:00"] : ["08:00"];
    const u = plannerUnits(it);
    const dose = num(it.dose) > 0 ? fmt(num(it.dose), 3) + " " + it.unit : "";
    const draw = isFinite(u) ? fmt(u, 1) + " units (" + fmt(u / 100, 2) + " mL)" : "";
    const detail = [dose, draw ? "draw " + draw : ""].filter(Boolean).join(" · ");
    times.forEach((t, k) => evs.push({ uid: it.id + "-" + k, date: firstOn(from, it.days), time: t, title: it.name + (dose ? " " + dose : "") + (draw ? " · " + fmt(u, 1) + " U" : ""),
      desc: it.name + (detail ? ": " + detail : "") + " · " + (it.timing || "AM") + " · " + (p.heading || "Protocol") + " · amcpep.com", alarmText: "Time for " + it.name + (detail ? " · " + detail : ""),
      rrule: "FREQ=WEEKLY;BYDAY=" + byday + (p.end ? ";UNTIL=" + untilStamp(p.end) : ""), alarms })); });
  const r = await shareICS((p.heading || "protocol").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".ics", buildICS(evs, p.heading));
  if (r !== "cancelled") toast("Calendar file ready · with reminder alerts 🔔");
}

export async function exportPNG(p) {
  try { await document.fonts.ready; } catch {}
  const list = p.items.filter(i => i.name), W = 1080, pad = 64, weeks = weeksOf(p);
  const H = 360 + list.length * 230 + (list.length ? 120 + list.length * 56 : 120) + 140;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#07101f"); bg.addColorStop(1, "#02040a"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(W / 2, 0, 10, W / 2, 0, 700); rg.addColorStop(0, "rgba(30,144,255,.35)"); rg.addColorStop(1, "rgba(30,144,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, 700);
  g.strokeStyle = "rgba(60,140,255,.06)"; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  [["#ff2a44", 0], ["#ffffff", W / 3], ["#1e90ff", 2 * W / 3]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x, 0, W / 3, 10); });
  g.textAlign = "center"; g.fillStyle = "#fff"; g.shadowColor = "rgba(63,208,255,.8)"; g.shadowBlur = 24; g.font = "96px 'Bebas Neue', Oswald, sans-serif"; g.fillText(p.heading || "PROTOCOL", W / 2, 130); g.shadowBlur = 0;
  g.fillStyle = "#3fd0ff"; g.font = "600 26px Oswald, sans-serif"; g.fillText((p.sub || "").split("").join(String.fromCharCode(8202)), W / 2, 176);
  g.fillStyle = "#8195b3"; g.font = "24px Inter, sans-serif"; g.fillText("START " + prettyDate(p.start) + "  →  END " + prettyDate(p.end) + "  ·  " + fmt(weeks, 1) + " weeks", W / 2, 228);
  let y = 270; g.textAlign = "left";
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  list.forEach(it => {
    rr(pad, y, W - pad * 2, 200, 24); g.fillStyle = "rgba(30,144,255,.08)"; g.fill(); g.strokeStyle = "rgba(120,170,255,.3)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#ff2a44"; g.fillRect(pad, y + 24, 6, 44);
    g.fillStyle = "#fff"; g.font = "600 40px Oswald, sans-serif"; g.fillText(it.name, pad + 30, y + 62);
    const du = drawUnits(it); if (isFinite(du)) { g.textAlign = "right"; g.fillStyle = "#3fd0ff"; g.font = "600 28px Oswald, sans-serif"; g.fillText(fmt(du, 1) + " U DRAW", W - pad - 30, y + 60); g.textAlign = "left"; }
    const meta = [["YOUR DOSE", num(it.dose) > 0 ? fmt(num(it.dose), 3) + " " + unitLabel(it.unit) : "—"], ["FREQUENCY", freqText(it.days)], ["TIMING", it.timing]];
    meta.forEach(([l, v], k) => { const x = pad + 30 + k * 300; g.fillStyle = "#8195b3"; g.font = "600 18px Oswald, sans-serif"; g.fillText(l, x, y + 106); g.fillStyle = k === 0 ? "#3fd0ff" : "#fff"; g.font = "600 30px Oswald, sans-serif"; g.fillText(v, x, y + 142); });
    DN.forEach((d, j) => { const x = pad + 44 + j * 58, cy = y + 172; g.beginPath(); g.arc(x, cy, 12, 0, 7); if (it.days[j]) { g.fillStyle = "#1e90ff"; g.shadowColor = "#1e90ff"; g.shadowBlur = 14; g.fill(); g.shadowBlur = 0; } else { g.strokeStyle = "rgba(120,170,255,.4)"; g.stroke(); }
      g.fillStyle = "#8195b3"; g.font = "600 14px Oswald, sans-serif"; g.textAlign = "left"; g.fillText(d, x + 18, cy + 5); });
    y += 230;
  });
  if (list.length) {
    g.fillStyle = "#fff"; g.font = "600 28px Oswald, sans-serif"; g.fillText("DOSE TOTALS & RECONSTITUTION", pad, y + 20); y += 50;
    const cols = [pad, pad + 330, pad + 560, pad + 790]; g.fillStyle = "#8195b3"; g.font = "600 18px Oswald, sans-serif"; ["PEPTIDE", "PER WEEK", "CYCLE", "DRAW"].forEach((h, k) => g.fillText(h, cols[k], y)); y += 14;
    list.forEach(it => { y += 42; g.strokeStyle = "rgba(120,170,255,.12)"; g.beginPath(); g.moveTo(pad, y - 30); g.lineTo(W - pad, y - 30); g.stroke();
      g.fillStyle = "#dce6f5"; g.font = "24px Inter, sans-serif"; g.fillText(it.name, cols[0], y);
      g.fillText(num(it.dose) > 0 ? fmt(perWeek(it), 2) + it.unit : "—", cols[1], y); g.fillText(num(it.dose) > 0 ? fmt(perWeek(it) * weeks, 1) + it.unit : "—", cols[2], y);
      g.fillStyle = "#3fd0ff"; g.fillText(isFinite(drawUnits(it)) ? fmt(drawUnits(it), 1) + " U" : "—", cols[3], y); });
  }
  g.textAlign = "center"; g.fillStyle = "#ff2a44"; g.font = "28px 'Bebas Neue', sans-serif"; g.fillText("★  AMERICAN PEPTIDES  ★", W / 2, H - 70);
  g.fillStyle = "#6c7f9c"; g.font = "18px Inter, sans-serif"; g.fillText("For research and educational purposes only. Not medical advice. Values are user-entered.", W / 2, H - 36);
  cv.toBlob(b => { download((p.heading || "protocol").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png", b, "image/png"); toast("Poster PNG exported"); }, "image/png");
}
