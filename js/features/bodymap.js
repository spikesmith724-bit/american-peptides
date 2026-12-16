// Tappable front/back body map for injection-site rotation
import { $$, esc } from "../util.js";
import { SITES, normSite, siteHistory, suggestSite } from "./doses.js";

function figure(c, back) {
  const body = 'fill="rgba(140,190,255,.07)" stroke="rgba(150,200,255,.38)" stroke-width="1.2"';
  const L = back ? "L" : "R", Rt = back ? "R" : "L"; // viewer's left/right -> person's side
  const z = (site, x, y, w, h, rx) => '<rect class="zone" data-site="' + site + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '"/>';
  let s = '<g>'
    + '<circle cx="' + c + '" cy="22" r="14" ' + body + '/>'
    + '<rect x="' + (c - 5) + '" y="35" width="10" height="9" ' + body + '/>'
    + '<rect x="' + (c - 29) + '" y="43" width="58" height="80" rx="13" ' + body + '/>'
    + '<rect x="' + (c - 45) + '" y="47" width="14" height="44" rx="7" ' + body + '/>'
    + '<rect x="' + (c + 31) + '" y="47" width="14" height="44" rx="7" ' + body + '/>'
    + '<rect x="' + (c - 46) + '" y="93" width="12" height="46" rx="6" ' + body + '/>'
    + '<rect x="' + (c + 34) + '" y="93" width="12" height="46" rx="6" ' + body + '/>'
    + '<rect x="' + (c - 28) + '" y="116" width="56" height="30" rx="11" ' + body + '/>'
    + '<rect x="' + (c - 27) + '" y="142" width="25" height="52" rx="11" ' + body + '/>'
    + '<rect x="' + (c + 2) + '" y="142" width="25" height="52" rx="11" ' + body + '/>'
    + '<rect x="' + (c - 25) + '" y="196" width="20" height="46" rx="9" ' + body + '/>'
    + '<rect x="' + (c + 5) + '" y="196" width="20" height="46" rx="9" ' + body + '/>';
  s += z("Arm " + L, c - 44, 50, 12, 36, 6) + z("Arm " + Rt, c + 32, 50, 12, 36, 6);
  if (!back) s += z("Abdomen " + L, c - 23, 82, 21, 30, 7) + z("Abdomen " + Rt, c + 2, 82, 21, 30, 7);
  else s += z("Glute " + L, c - 26, 119, 24, 27, 10) + z("Glute " + Rt, c + 2, 119, 24, 27, 10);
  s += z("Thigh " + L, c - 25, 148, 21, 40, 9) + z("Thigh " + Rt, c + 4, 148, 21, 40, 9);
  s += '<text x="' + c + '" y="262" text-anchor="middle" class="bm-cap">' + (back ? "BACK" : "FRONT") + '</text>'
    + '<text x="' + (c - 52) + '" y="30" class="bm-side">' + L + '</text><text x="' + (c + 46) + '" y="30" class="bm-side">' + Rt + '</text></g>';
  return s;
}
export function bodyMapSVG() {
  return '<svg class="bodymap" viewBox="0 0 270 270" role="group" aria-label="Injection site body map">' + figure(70, false) + figure(200, true) + '</svg>';
}
// Mount into el; calls onChange(site). Returns { set(site) }.
export function mountBodyMap(el, { value = "", logs, onChange } = {}) {
  const { count } = siteHistory(logs), sug = suggestSite(logs);
  el.innerHTML = '<div class="bm-wrap">' + bodyMapSVG() + '</div><div class="row between bm-foot"><span class="tag" data-bm-sel></span><button type="button" class="btn sm ghost" data-bm-sug>Use suggested: ' + esc(sug) + '</button></div>';
  let cur = normSite(value);
  const paint = () => {
    $$(".zone", el).forEach(zn => { const s = zn.dataset.site, n = count[s] || 0;
      zn.setAttribute("class", "zone" + (s === cur ? " on" : "") + (s === sug && s !== cur ? " sug" : "") + (n ? " used" + Math.min(3, n) : "")); });
    el.querySelector("[data-bm-sel]").textContent = cur ? "Site: " + cur : "Tap a site";
  };
  el.querySelector("svg").addEventListener("click", (e) => { const zn = e.target.closest(".zone"); if (!zn) return; cur = cur === zn.dataset.site ? "" : zn.dataset.site; paint(); onChange && onChange(cur); });
  el.querySelector("[data-bm-sug]").onclick = () => { cur = sug; paint(); onChange && onChange(cur); };
  paint();
  return { set(s) { cur = normSite(s); paint(); }, get: () => cur };
}
export { SITES };
