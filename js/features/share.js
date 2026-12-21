// "Share with a friend": native share sheet (iPhone) or copy-link fallback with a toast
import { toast } from "../util.js";
export const SHARE_URL = "https://amcpep.com";
export const SHARE_DATA = { title: "American Peptides — Peptide Calculator & Planner", text: "Check out American Peptides — free peptide reconstitution calculator, syringe unit math, and weekly protocol planner:", url: SHARE_URL };

export const shareIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

function legacyCopy(text) {
  try {
    const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  } catch { return false; }
}
async function copyLink() {
  let ok = false;
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(SHARE_URL); ok = true; } } catch {}
  if (!ok) ok = legacyCopy(SHARE_URL);
  toast(ok ? "Link copied — ready to text a friend ✓" : "Copy this link: " + SHARE_URL);
}
export async function shareApp() {
  if (typeof navigator.share === "function") {
    try { await navigator.share(SHARE_DATA); return; }
    catch (e) { if (e && e.name === "AbortError") return; /* otherwise fall back to copying */ }
  }
  await copyLink();
}
let bound = false;
export function initShare() {
  if (bound) return; bound = true;
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-share]"); if (b) { e.preventDefault(); shareApp(); } });
}
// Small button markup
export const shareButton = (label = "Share with a friend", cls = "btn sm") => '<button type="button" class="' + cls + ' share-btn" data-share>' + shareIcon + " " + label + "</button>";
