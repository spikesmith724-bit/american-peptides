// Planner "Save as PDF": tiny zero-dependency PDF 1.4 vector generator (Helvetica, WinAnsi) + iPhone share / download.
import { fmt, num, toast, todayISO, daysBetween, prettyDate } from "../util.js";
import { COMPOUNDS } from "../data.js";
import { itemDraw, unitLabel, drawText } from "./planlink.js";
import { LIBRARY } from "../content/library.js";

const DN = ["M", "T", "W", "TH", "F", "SA", "SU"], DFULL = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* ---------- text safety (standard Type1 fonts = WinAnsi) ---------- */
const MAP = { "\u2192": "->", "\u2190": "<-", "\u2194": "<->", "\u21d2": "=>", "\u00d7": "x", "\u2715": "x", "\u2716": "x", "\u2212": "-", "\u2010": "-", "\u2011": "-", "\u2012": "-", "\u2015": "-", "\u2044": "/", "\u2215": "/", "\u2264": "<=", "\u2265": ">=", "\u2248": "~", "\u2260": "!=", "\u00b5": "u", "\u03bc": "u", "\u03b2": "beta", "\u03b1": "alpha", "\u03b3": "gamma", "\u2605": "*", "\u2606": "*", "\u2713": "OK", "\u2714": "OK", "\u2717": "x", "\u2714\ufe0f": "OK", "\u2460": "1)", "\u2461": "2)", "\u2462": "3)", "\u202f": " ", "\u2009": " ", "\u200a": " ", "\u2002": " ", "\u2003": " ", "\u200b": "", "\u200c": "", "\u200d": "", "\ufeff": "", "\ufe0f": "", "\u00a0": " ", "\u2032": "'", "\u2033": '"', "\u2039": "<", "\u203a": ">" };
// WinAnsi code points in 0x80-0x9F (kept as-is; written as their byte)
const W80 = { 0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f };
export function pdfSafe(s) {
  s = String(s ?? "");
  let out = "";
  for (const ch of s.normalize ? s.normalize("NFC") : s) {
    if (MAP[ch] !== undefined) { out += MAP[ch]; continue; }
    const c = ch.codePointAt(0);
    if (c >= 32 && c < 127) { out += ch; continue; }
    if (c >= 0xa0 && c <= 0xff) { out += ch; continue; }
    if (W80[c] !== undefined) { out += ch; continue; }
    if (c === 9 || c === 10 || c === 13) { out += " "; continue; }
    // strip emoji, variation selectors, other symbols; try decomposed latin
    const d = ch.normalize ? ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "") : "";
    if (d && /^[\x20-\x7e]+$/.test(d)) out += d;
  }
  return out.replace(/ {2,}/g, " ").trim();
}
// string -> WinAnsi bytes (latin1 string)
function winAnsi(s) {
  let o = "";
  for (const ch of s) { const c = ch.codePointAt(0); o += String.fromCharCode(c < 256 ? c : (W80[c] ?? 63)); }
  return o;
}
const pdfStr = (s) => "(" + winAnsi(s).replace(/[\\()]/g, "\\$&").replace(/[\r\n]/g, " ") + ")";

/* Helvetica / Helvetica-Bold widths (per 1000 em), chars 32..126 */
const WH = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const WB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
export function textWidth(s, size, bold) {
  const w = bold ? WB : WH; let t = 0;
  for (const ch of winAnsi(pdfSafe(s))) { const c = ch.charCodeAt(0); t += (c >= 32 && c <= 126) ? w[c - 32] : (c === 0x95 || c === 0xb7 ? 350 : c === 0x96 ? 556 : c === 0x97 ? 1000 : 556); }
  return t * size / 1000;
}
function wrap(s, size, bold, maxW) {
  const words = pdfSafe(s).split(" ").filter(Boolean), lines = []; let cur = "";
  for (let wd of words) {
    while (textWidth(wd, size, bold) > maxW && wd.length > 1) { // hard-break very long tokens
      let k = wd.length; while (k > 1 && textWidth(wd.slice(0, k), size, bold) > maxW) k--;
      if (cur) { lines.push(cur); cur = ""; } lines.push(wd.slice(0, k)); wd = wd.slice(k);
    }
    const t = cur ? cur + " " + wd : wd;
    if (textWidth(t, size, bold) <= maxW) cur = t; else { if (cur) lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}
function fit(s, size, bold, maxW) { s = pdfSafe(s); if (textWidth(s, size, bold) <= maxW) return s; let k = s.length; while (k > 1 && textWidth(s.slice(0, k) + "...", size, bold) > maxW) k--; return s.slice(0, k).trimEnd() + "..."; }

/* ---------- PDF document ---------- */
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(v => +v.toFixed(3)).join(" "); };
const n2 = (v) => (Math.round(v * 100) / 100).toString();
class Doc {
  constructor(w = 612, h = 792) { this.w = w; this.h = h; this.pages = []; this.newPage(); }
  newPage() { this.ops = []; this.pages.push(this.ops); }
  // y is measured from the TOP of the page
  rect(x, y, w, h, fill, stroke, lw = 0.8) {
    let s = ""; if (fill) s += hex(fill) + " rg "; if (stroke) s += hex(stroke) + " RG " + n2(lw) + " w ";
    s += n2(x) + " " + n2(this.h - y - h) + " " + n2(w) + " " + n2(h) + " re " + (fill && stroke ? "B" : fill ? "f" : "S");
    this.ops.push(s);
  }
  rrect(x, y, w, h, r, fill, stroke, lw = 0.8) {
    r = Math.min(r, w / 2, h / 2); const k = 0.5523 * r, Y = (v) => this.h - v;
    const x2 = x + w, y2 = y + h;
    let s = ""; if (fill) s += hex(fill) + " rg "; if (stroke) s += hex(stroke) + " RG " + n2(lw) + " w ";
    s += n2(x + r) + " " + n2(Y(y)) + " m " + n2(x2 - r) + " " + n2(Y(y)) + " l "
      + n2(x2 - r + k) + " " + n2(Y(y)) + " " + n2(x2) + " " + n2(Y(y + r - k)) + " " + n2(x2) + " " + n2(Y(y + r)) + " c "
      + n2(x2) + " " + n2(Y(y2 - r)) + " l "
      + n2(x2) + " " + n2(Y(y2 - r + k)) + " " + n2(x2 - r + k) + " " + n2(Y(y2)) + " " + n2(x2 - r) + " " + n2(Y(y2)) + " c "
      + n2(x + r) + " " + n2(Y(y2)) + " l "
      + n2(x + r - k) + " " + n2(Y(y2)) + " " + n2(x) + " " + n2(Y(y2 - r + k)) + " " + n2(x) + " " + n2(Y(y2 - r)) + " c "
      + n2(x) + " " + n2(Y(y + r)) + " l "
      + n2(x) + " " + n2(Y(y + r - k)) + " " + n2(x + r - k) + " " + n2(Y(y)) + " " + n2(x + r) + " " + n2(Y(y)) + " c h "
      + (fill && stroke ? "B" : fill ? "f" : "S");
    this.ops.push(s);
  }
  line(x1, y1, x2, y2, color, lw = 0.6) { this.ops.push(hex(color) + " RG " + n2(lw) + " w " + n2(x1) + " " + n2(this.h - y1) + " m " + n2(x2) + " " + n2(this.h - y2) + " l S"); }
  // baseline at y (from top); align left|center|right
  text(str, x, y, { size = 10, bold = false, color = "#111827", align = "left", spacing = 0 } = {}) {
    str = pdfSafe(str); if (!str) return;
    const wdt = textWidth(str, size, bold) + spacing * Math.max(0, str.length - 1);
    if (align === "center") x -= wdt / 2; else if (align === "right") x -= wdt;
    this.ops.push("BT /" + (bold ? "F2" : "F1") + " " + n2(size) + " Tf " + hex(color) + " rg " + n2(spacing) + " Tc " + n2(x) + " " + n2(this.h - y) + " Td " + pdfStr(str) + " Tj ET");
  }
  build(title) {
    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    const catalog = add(""), pagesId = add("");
    const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const info = add("<< /Title " + pdfStr(pdfSafe(title)) + " /Producer (American Peptides) /Creator (amcpep.com Planner) >>");
    const kids = [];
    this.pages.forEach(ops => {
      const stream = ops.join("\n");
      const cid = add("<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream");
      const pid = add("<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + this.w + " " + this.h + "] /Resources << /Font << /F1 " + f1 + " 0 R /F2 " + f2 + " 0 R >> >> /Contents " + cid + " 0 R >>");
      kids.push(pid);
    });
    objs[catalog - 1] = "<< /Type /Catalog /Pages " + pagesId + " 0 R >>";
    objs[pagesId - 1] = "<< /Type /Pages /Kids [" + kids.map(k => k + " 0 R").join(" ") + "] /Count " + kids.length + " >>";
    let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + " 0 obj\n" + o + "\nendobj\n"; });
    const xref = out.length;
    out += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("");
    out += "trailer\n<< /Size " + (objs.length + 1) + " /Root " + catalog + " 0 R /Info " + info + " 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
    const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return bytes;
  }
}

/* ---------- Planner content ---------- */
const C = { navy: "#0b2545", navy2: "#13315c", blue: "#1e6fd9", blueLt: "#e8f1fc", ink: "#111827", muted: "#5b6777", line: "#d5dde8", card: "#f7f9fc", off: "#eef1f5", red: "#c8102e", white: "#ffffff" };
const mlText = (ml) => !isFinite(ml) ? "-" : ml > 0 && ml < 0.1 ? String(+ml.toFixed(3)) : fmt(ml, 2);
const freqText = (days) => { const n = days.filter(Boolean).length; if (n === 7) return "Every day"; if (!n) return "No days set"; if (n <= 3) return days.map((d, i) => d ? DFULL[i] : null).filter(Boolean).join(", "); return n + " days / week"; };
const libOf = (it) => LIBRARY.find(e => e.n === it.name) || (it.lib && LIBRARY.find(e => e.n === it.lib.name)) || null;

function describe(it) {
  const u = itemDraw(it), lib = it.lib, L = libOf(it);
  const dose = it.blend && it.blend.length ? it.blend.map(b => b.name + " " + b.dose).join(" + ") + (num(it.dose) > 0 ? "  (total " + fmt(num(it.dose), 3) + " " + unitLabel(it.unit) + ")" : "") : (num(it.dose) > 0 ? fmt(num(it.dose), 3) + " " + unitLabel(it.unit) : "Not set");
  const premixed = lib && lib.premixed;
  const amt = num(it.vialMg) > 0 ? fmt(num(it.vialMg), 2) + (it.amountUnit === "IU" ? " IU" : " mg") : "";
  const mix = !amt ? "Not set" : premixed ? amt + "/mL pre-mixed" : amt + " vial + " + (num(it.water) > 0 ? fmt(num(it.water), 2) + " mL BAC water" : "? mL BAC water");
  const doseBase = it.unit === "mcg" ? num(it.dose) / 1000 : num(it.dose);
  const dv = it.blend ? (u > 0 ? num(it.water) * 100 / u : NaN) : num(it.vialMg) / doseBase;
  const cat = L ? L.c + (L.f ? " - " + L.f : "") : (COMPOUNDS[it.name] || (it.blend ? "Blend" : "Custom peptide"));
  let libLine = "";
  if (lib) libLine = "Library recommended: Dose " + lib.doseText + " | " + lib.freq + " | " + lib.timing + " | Cycle: " + lib.cycle + (lib.hint && lib.hint !== "Library: " + lib.freq ? " (" + lib.hint + ")" : "") + (lib.note ? ". Note: " + lib.note : "");
  return { u, dose, mix, dv, cat, libLine, blend: it.blend && it.blend.length ? it.blend : null };
}

export function buildPlannerPDF(p) {
  const doc = new Doc(612, 792);
  const M = 40, R = 612 - M, W = R - M, TOP = 64, BOT = 792 - 52;
  const list = (p.items || []).filter(i => i && i.name && String(i.name).trim());
  const days = daysBetween(p.start, p.end), weeks = days / 7;
  const gen = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const proto = p.heading && !/^PROTOCOL PLANNER$/i.test(p.heading.trim()) ? p.heading.trim() : "";

  const header = (first) => {
    if (first) {
      doc.rect(0, 0, 612, 92, C.navy);
      doc.rect(0, 92, 204, 4, C.red); doc.rect(204, 92, 204, 4, C.white); doc.rect(408, 92, 204, 4, "#3aa0ff");
      doc.text("AMERICAN PEPTIDES", M, 38, { size: 22, bold: true, color: C.white, spacing: 1.2 });
      doc.text("PROTOCOL PLANNER", M, 62, { size: 14, bold: true, color: "#8cc6ff", spacing: 2 });
      doc.text("Generated " + gen, R, 38, { size: 9.5, color: "#c9d8ec", align: "right" });
      doc.text("amcpep.com", R, 56, { size: 9.5, bold: true, color: C.white, align: "right" });
      let y = 122;
      doc.text(proto || "My Protocol", M, y, { size: 16, bold: true, color: C.navy });
      y += 18;
      doc.text("Start " + prettyDate(p.start) + "   ->   End " + prettyDate(p.end) + "      Duration: " + fmt(weeks, 1) + " weeks (" + days + " days)      Compounds: " + list.length, M, y, { size: 10, color: C.ink });
      return y + 22;
    }
    doc.rect(0, 0, 612, 40, C.navy); doc.rect(0, 40, 612, 3, "#3aa0ff");
    doc.text("AMERICAN PEPTIDES - PROTOCOL PLANNER", M, 25, { size: 11, bold: true, color: C.white, spacing: 0.6 });
    doc.text((proto ? proto + "  |  " : "") + prettyDate(p.start) + " - " + prettyDate(p.end), R, 25, { size: 9, color: "#c9d8ec", align: "right" });
    return TOP;
  };
  let y = header(true);
  const need = (h) => { if (y + h > BOT) { doc.newPage(); y = header(false); } };

  // Weekly overview
  doc.text("WEEKLY OVERVIEW", M, y, { size: 11, bold: true, color: C.navy, spacing: 0.8 }); y += 8;
  const cols = [M + 8, M + 190, M + 256, M + 424, R - 8]; // name, dose, days(7x24), time, draw(right)
  const rowH = 19;
  const ovHead = () => {
    doc.rect(M, y, W, rowH, C.navy2);
    doc.text("PEPTIDE", cols[0], y + 13, { size: 8, bold: true, color: C.white });
    doc.text("DOSE", cols[1], y + 13, { size: 8, bold: true, color: C.white });
    DN.forEach((d, j) => doc.text(d, cols[2] + j * 24 + 12, y + 13, { size: 8, bold: true, color: C.white, align: "center" }));
    doc.text("TIME", cols[3], y + 13, { size: 8, bold: true, color: C.white });
    doc.text("DRAW", cols[4], y + 13, { size: 8, bold: true, color: C.white, align: "right" });
    y += rowH;
  };
  need(rowH * 2 + 10); ovHead();
  list.forEach((it, i) => {
    if (y + rowH > BOT) { doc.newPage(); y = header(false); ovHead(); }
    if (i % 2) doc.rect(M, y, W, rowH, C.card);
    doc.line(M, y + rowH, R, y + rowH, C.line, 0.5);
    doc.text(fit(it.name, 9, true, cols[1] - cols[0] - 8), cols[0], y + 13, { size: 9, bold: true, color: C.ink });
    doc.text(fit(num(it.dose) > 0 ? fmt(num(it.dose), 3) + " " + unitLabel(it.unit) : "-", 9, false, cols[2] - cols[1] - 8), cols[1], y + 13, { size: 9, color: C.ink });
    DN.forEach((d, j) => { const cx = cols[2] + j * 24 + 12, on = !!it.days[j];
      doc.rrect(cx - 7, y + 4, 14, 11, 3, on ? C.blue : null, on ? null : C.line, 0.6); });
    doc.text(it.timing || "-", cols[3], y + 13, { size: 9, color: C.ink });
    const u = itemDraw(it);
    doc.text(isFinite(u) ? fmt(u, 1) + " U" : "-", cols[4], y + 13, { size: 9, bold: true, color: C.blue, align: "right" });
    y += rowH;
  });
  doc.text("Blue squares = scheduled day. Draw = units on a U-100 insulin syringe.", M, y + 11, { size: 8, color: C.muted });
  y += 32;

  // Compound cards
  need(40);
  doc.text("COMPOUND DETAILS", M, y, { size: 11, bold: true, color: C.navy, spacing: 0.8 }); y += 10;
  const inner = W - 28, tx = M + 14;
  const labW = 92;
  list.forEach((it, i) => {
    const d = describe(it);
    const rows = [["Dose", d.dose], ["Syringe draw", isFinite(d.u) ? fmt(d.u, 1) + " units (" + mlText(d.u / 100) + " mL)" + " on a U-100 syringe" : "Not set"],
      ["Mix", d.mix + (isFinite(d.dv) && d.dv > 0 ? "   (" + fmt(d.dv, 1) + " doses / vial)" : "")]];
    if (d.blend) rows.push(["Blend", d.blend.map(b => b.name + " " + fmt(num(b.mg), 2) + " mg in vial -> " + b.dose + " per dose").join(" | ")]);
    const nDays = it.days.filter(Boolean).length, few = nDays > 0 && nDays <= 3;
    const sched = (few ? "" : freqText(it.days)) + (it.timing ? (few ? "" : "  |  ") + it.timing : "");
    const wrapped = rows.map(([l, v]) => [l, wrap(v, 9.5, false, inner - labW)]);
    const libLines = d.libLine ? wrap(d.libLine, 8.5, false, inner - 16) : [];
    const nameLines = wrap(it.name, 13, true, inner - 150);
    const catLines = wrap(d.cat, 8.5, false, inner - 150);
    let h = 12 + nameLines.length * 15 + catLines.length * 11 + 6;
    wrapped.forEach(([, ls]) => h += ls.length * 12 + 3);
    h += 26; // schedule row with pills
    if (libLines.length) h += libLines.length * 11 + 12;
    h += 8;
    need(h + 10);
    doc.rrect(M, y, W, h, 8, C.card, C.line, 0.8);
    doc.rect(M, y + 8, 4, h - 16, C.red);
    let cy = y + 12 + 11;
    doc.text((i + 1) + ".", tx, cy, { size: 13, bold: true, color: C.red });
    nameLines.forEach((ln, k) => doc.text(ln, tx + 20, cy + k * 15, { size: 13, bold: true, color: C.navy }));
    // draw badge
    if (isFinite(d.u)) { const t = fmt(d.u, 1) + " U draw", bw = textWidth(t, 9, true) + 16;
      doc.rrect(R - 14 - bw, y + 10, bw, 17, 8, C.blueLt, "#bcd6f5", 0.6);
      doc.text(t, R - 14 - bw / 2, y + 22, { size: 9, bold: true, color: C.blue, align: "center" }); }
    cy += (nameLines.length - 1) * 15;
    catLines.forEach(ln => { cy += 11; doc.text(ln, tx + 20, cy, { size: 8.5, color: C.muted }); });
    cy += 8;
    wrapped.forEach(([l, ls]) => { cy += 11;
      doc.text(l, tx, cy, { size: 8.5, bold: true, color: C.muted });
      ls.forEach((ln, k) => doc.text(ln, tx + labW, cy + k * 12, { size: 9.5, bold: l === "Syringe draw", color: l === "Syringe draw" ? C.blue : C.ink }));
      cy += (ls.length - 1) * 12 + 3;
    });
    // schedule
    cy += 14;
    doc.text("Schedule", tx, cy, { size: 8.5, bold: true, color: C.muted });
    DN.forEach((dd, j) => { const x = tx + labW + j * 30, on = !!it.days[j];
      doc.rrect(x, cy - 10, 26, 15, 4, on ? C.blue : C.white, on ? C.blue : C.line, 0.7);
      doc.text(dd, x + 13, cy + 1, { size: 7.5, bold: true, color: on ? C.white : "#9aa5b3", align: "center" }); });
    doc.text(fit(sched, 9, false, inner - labW - 7 * 30 - 6), tx + labW + 7 * 30 + 6, cy, { size: 9, color: C.ink });
    if (libLines.length) {
      cy += 10;
      const bh = libLines.length * 11 + 8;
      doc.rrect(tx, cy, inner, bh, 5, "#fff8e6", "#f0dfa8", 0.6);
      libLines.forEach((ln, k) => doc.text(ln, tx + 8, cy + 13 + k * 11, { size: 8.5, color: "#5a4a12" }));
      cy += bh;
    }
    y += h + 10;
  });

  // Dose totals
  const totH = 26 + list.length * 17 + 10;
  need(Math.min(totH, 120));
  y += 6;
  doc.text("DOSE TOTALS", M, y, { size: 11, bold: true, color: C.navy, spacing: 0.8 }); y += 8;
  const tc = [M + 8, M + 250, M + 350, M + 440];
  const totHead = () => { doc.rect(M, y, W, rowH, C.navy2);
  ["PEPTIDE", "PER WEEK", "FULL PROTOCOL", "DRAW"].forEach((t, k) => doc.text(t, tc[k], y + 13, { size: 8, bold: true, color: C.white }));
  y += rowH; };
  totHead();
  list.forEach((it, i) => {
    if (y + 17 > BOT) { doc.newPage(); y = header(false); totHead(); }
    if (i % 2) doc.rect(M, y, W, 17, C.card);
    doc.line(M, y + 17, R, y + 17, C.line, 0.5);
    const ok = num(it.dose) > 0, per = ok ? num(it.dose) * it.days.filter(Boolean).length * (it.timing === "AM & PM" ? 2 : 1) : NaN;
    doc.text(fit(it.name, 9, false, 230), tc[0], y + 12, { size: 9, color: C.ink });
    doc.text(ok ? fmt(per, 2) + " " + unitLabel(it.unit) : "-", tc[1], y + 12, { size: 9, color: C.ink });
    doc.text(ok ? fmt(per * weeks, 1) + " " + unitLabel(it.unit) : "-", tc[2], y + 12, { size: 9, color: C.ink });
    const u = itemDraw(it);
    doc.text(isFinite(u) ? fmt(u, 1) + " U" : "-", tc[3], y + 12, { size: 9, bold: true, color: C.blue });
    y += 17;
  });

  // Footers
  const N = doc.pages.length;
  doc.pages.forEach((ops, k) => {
    doc.ops = ops;
    doc.line(M, 792 - 40, R, 792 - 40, C.line, 0.6);
    doc.text("amcpep.com  |  For educational & organizational reference only - not medical advice.", M, 792 - 26, { size: 8, color: C.muted });
    doc.text("Page " + (k + 1) + " of " + N, R, 792 - 26, { size: 8, color: C.muted, align: "right" });
  });
  return doc.build("American Peptides Protocol Planner" + (proto ? " - " + proto : ""));
}

/* ---------- Save / share ---------- */
export const pdfFileName = () => "american-peptides-planner-" + todayISO() + ".pdf";
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isTouch = () => isIOS() || (navigator.maxTouchPoints > 0 && matchMedia("(pointer: coarse)").matches);

export async function savePlannerPDF(p, btn) {
  const list = (p.items || []).filter(i => i && i.name && String(i.name).trim());
  if (!list.length) { toast("Add at least one peptide to your Planner first"); return "empty"; }
  const label = btn ? btn.innerHTML : "";
  const setBtn = (t) => { if (btn) btn.innerHTML = t; };
  if (btn) btn.disabled = true;
  setBtn("Building PDF...");
  let result = "error";
  try {
    await new Promise(r => setTimeout(r, 20));
    const bytes = buildPlannerPDF(p);
    const name = pdfFileName();
    const blob = new Blob([bytes], { type: "application/pdf" });
    // 1) Native share sheet (iPhone / iPad / Android): Save to Files, AirDrop, Mail, Print...
    if (typeof File === "function" && navigator.share) {
      const file = new File([blob], name, { type: "application/pdf" });
      let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch { can = false; }
      if (can && (isTouch() || matchMedia("(display-mode: standalone)").matches)) {
        setBtn(label); if (btn) btn.disabled = false;
        try { await navigator.share({ files: [file], title: "American Peptides Protocol Planner" }); toast("PDF ready - saved or shared"); return "shared"; }
        catch (e) {
          if (e && (e.name === "AbortError" || /abort|cancel/i.test(e.message || ""))) return "cancelled";
          // share failed (e.g. NotAllowedError) -> fall through to download
        }
      }
    }
    // 2) Download
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const supportsDownload = "download" in a;
    if (supportsDownload && !isIOS()) {
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      result = "downloaded";
    } else {
      // iOS Safari without file sharing / older WebViews: open the PDF so it can be saved via the share icon
      a.href = url; a.target = "_blank"; a.rel = "noopener"; // no download attribute here: on iOS it would turn the tap into a download instead of opening the PDF
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 120000);
      toast("PDF opened - tap Share, then Save to Files");
      result = "opened";
    }
    if (result === "downloaded") { setBtn("Saved PDF \u2713"); toast("Planner PDF saved"); await new Promise(r => setTimeout(r, 1600)); }
  } catch (e) {
    console.error("PDF export", e); toast("Couldn't build the PDF. Please try again.");
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = label; }
  }
  return result;
}
