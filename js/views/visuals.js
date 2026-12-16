// Syringe + vial SVG graphics
const X0 = 46, LEN = 280;
export function syringeSVG(cap = 100) {
  const major = cap === 30 ? 5 : 10, minor = cap === 100 ? 2 : 1;
  let ticks = "";
  for (let u = 0; u <= cap; u += minor) {
    const x = X0 + (u / cap) * LEN, isMaj = u % major === 0;
    ticks += '<line x1="' + x + '" x2="' + x + '" y1="' + (isMaj ? 56 : 62) + '" y2="74" stroke="' + (isMaj ? "#e8f2ff" : "rgba(200,225,255,.55)") + '" stroke-width="' + (isMaj ? 1.4 : .8) + '"/>';
    if (isMaj && (cap !== 100 || u % 10 === 0)) ticks += '<text x="' + x + '" y="100" text-anchor="middle" font-family="Oswald,sans-serif" font-size="' + (cap === 100 ? 10 : 11) + '" fill="#9fb6d6">' + u + '</text>';
  }
  return `<svg viewBox="0 0 380 112" role="img" aria-label="Syringe diagram">
  <defs>
    <linearGradient id="liq" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fe0ff"/><stop offset=".5" stop-color="#2b9bff"/><stop offset="1" stop-color="#0b4fd0"/></linearGradient>
    <linearGradient id="barrel" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.28)"/><stop offset=".45" stop-color="rgba(255,255,255,.05)"/><stop offset="1" stop-color="rgba(255,255,255,.16)"/></linearGradient>
    <filter id="gl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <line x1="2" y1="65" x2="30" y2="65" stroke="#cfd8e3" stroke-width="1.6"/>
  <rect x="30" y="60" width="16" height="10" rx="2" fill="#8ea2bb"/>
  <g class="syr-fill" style="transform-origin:${X0}px 0;transform:scaleX(0)"><rect x="${X0}" y="52" width="${LEN}" height="26" fill="url(#liq)" filter="url(#gl)" opacity=".95"/></g>
  <rect x="${X0}" y="50" width="${LEN}" height="30" rx="4" fill="url(#barrel)" stroke="rgba(190,225,255,.75)" stroke-width="1.4"/>
  ${ticks}
  <g class="syr-plunger" style="transform:translateX(0)"><rect x="${X0 - 3}" y="52" width="7" height="26" rx="1.5" fill="#1b1f27" stroke="#3a4352"/><rect x="${X0 + 4}" y="62" width="${LEN + 10}" height="6" fill="rgba(200,214,232,.55)"/><rect x="${X0 + LEN + 12}" y="44" width="5" height="42" rx="2" fill="#c8d4e4"/></g>
  <rect x="${X0 + LEN + 20}" y="40" width="5" height="50" rx="2" fill="#7e8da3"/>
  <g class="syr-marker" style="transform:translateX(${X0}px)">
    <line x1="0" x2="0" y1="34" y2="80" stroke="#ff2a44" stroke-width="2" filter="url(#gl)"/>
    <path d="M-6 28h12l-6 7z" fill="#ff2a44"/>
    <rect x="-26" y="4" width="52" height="22" rx="7" fill="rgba(6,12,24,.9)" stroke="#3fd0ff"/>
    <text class="syr-label" x="0" y="20" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="600" font-size="13" fill="#fff">0 U</text>
  </g>
</svg>`;
}
export function updateSyringe(root, units, cap) {
  const svg = root.querySelector("svg"); if (!svg) return;
  const u = isFinite(units) ? Math.max(0, units) : 0, f = Math.min(1, u / cap);
  svg.querySelector(".syr-fill").style.transform = "scaleX(" + f + ")";
  svg.querySelector(".syr-plunger").style.transform = "translateX(" + (f * LEN) + "px)";
  svg.querySelector(".syr-marker").style.transform = "translateX(" + (X0 + f * LEN) + "px)";
  const lbl = isFinite(units) ? (Math.round(u * 10) / 10) + " U" : "—";
  svg.querySelector(".syr-label").textContent = u > cap ? ">" + cap + " U" : lbl;
}
export function vialSVG({ label = "PEPTIDE", amount = "", fill = 0, powder = false, cap = "#c8102e", w = 92 }) {
  const lvl = Math.max(0, Math.min(1, fill)), top = 58, bottom = 150, y = bottom - (bottom - top) * lvl;
  return `<svg viewBox="0 0 100 160" width="${w}" role="img" aria-label="${label} vial">
   <defs><linearGradient id="vg${label.length}" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,.3)"/><stop offset=".5" stop-color="rgba(255,255,255,.04)"/><stop offset="1" stop-color="rgba(255,255,255,.2)"/></linearGradient>
   <linearGradient id="lq" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7fd6ff"/><stop offset="1" stop-color="#1557d6"/></linearGradient></defs>
   <rect x="30" y="4" width="40" height="18" rx="4" fill="${cap}"/><rect x="30" y="4" width="40" height="5" rx="2" fill="rgba(255,255,255,.35)"/>
   <rect x="35" y="22" width="30" height="10" fill="#a9b8cc"/>
   <path d="M28 32h44a8 8 0 0 1 8 8v106a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V40a8 8 0 0 1 8-8z" fill="rgba(160,200,255,.06)"/>
   ${powder ? '<path d="M22 138q28-10 56 0v8a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10z" fill="#f2f5fa"/>' : (lvl > 0 ? '<path d="M21 ' + y + 'h58v' + (146 - y) + 'a10 10 0 0 1-10 10H31a10 10 0 0 1-10-10z" fill="url(#lq)" opacity=".85"/>' : '')}
   <path d="M28 32h44a8 8 0 0 1 8 8v106a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V40a8 8 0 0 1 8-8z" fill="url(#vg${label.length})" stroke="rgba(190,225,255,.7)" stroke-width="1.5"/>
   <rect x="24" y="70" width="52" height="40" rx="3" fill="#f4f8ff"/><rect x="24" y="70" width="52" height="7" fill="${cap}"/>
   <text x="50" y="88" text-anchor="middle" font-family="Oswald,sans-serif" font-size="7" fill="#33435c" letter-spacing=".5">${label}</text>
   <text x="50" y="103" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="600" font-size="13" fill="#07204a">${amount}</text>
  </svg>`;
}
