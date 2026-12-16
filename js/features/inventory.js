// Sealed-vial inventory (boxes of 10). Mixing one moves it into the Vial Vault.
import { store, uid } from "../store.js";
import { vialDosesLeft } from "./doses.js";

// Spike's vials from the box photo, codes checked against his Peptide Encyclopedia. Unknown strengths are left blank.
export const MY_VIALS = [
  ["RT-10", "Retatrutide", 10, "mg", 20, ""],
  ["RT-20", "Retatrutide", 20, "mg", 20, ""],
  ["KPV", "KPV", 10, "mg", 10, ""],
  ["2S-10", "2S-10 (unconfirmed)", 10, "mg", 10, "Possibly SS-31. Confirm and rename."],
  ["MS10", "MS10 (unconfirmed)", 10, "mg", 10, "Possibly MOTS-c. Confirm and rename."],
  ["CU", "GHK-Cu", 50, "mg", 10, ""],
  ["TY10", "TY10 (unconfirmed)", 10, "mg", 10, "Possibly thymosin alpha-1. Confirm and rename."],
  ["TESA", "Tesamorelin", 5, "mg", 10, ""],
  ["IPA", "Ipamorelin", 5, "mg", 10, ""],
  ["MX10", "MX10 (unknown)", 10, "mg", 10, "Unknown code. Rename once identified."],
  ["5AM", "5-Amino-1MQ", "", "mg", 10, "Strength not on the photo. Add it."],
  ["BPC", "BPC-157", 10, "mg", 10, ""],
  ["TB", "TB-500", 10, "mg", 10, ""],
  ["CJC", "CJC-1295 no DAC", 5, "mg", 10, ""],
  ["SMO-5", "Sermorelin", 5, "mg", 10, ""],
  ["XA", "Semax", 10, "mg", 10, ""],
  ["SK", "Selank", 10, "mg", 10, ""],
  ["AU", "AHK-Cu", 50, "mg", 10, ""],
  ["HCG", "HCG", 5000, "IU", 10, ""],
  ["B12", "Vitamin B12", "", "mg", 10, "Strength not on the photo. Add it."],
  ["NJ1000", "NJ1000 (unconfirmed)", "", "mg", 10, "Probably NAD+ 1000 mg. Confirm, then set the strength."],
];
export const hasSeed = () => store.get().inventory.some(i => i.seeded);
export function loadMyVials() {
  const have = new Set(store.get().inventory.map(i => i.code + "|" + i.strength));
  const add = MY_VIALS.filter(([code, , mg]) => !have.has(code + "|" + mg)).map(([code, name, strength, unit, count, note]) => ({ id: uid(), code, name, strength, unit, count, note, seeded: true, added: Date.now() }));
  store.set(st => ({ inventory: [...st.inventory, ...add] }));
  return add.length;
}
// Seed automatically only when the inventory has never been used
export function autoSeed() { const s = store.get(); if (!s.inventory.length && !s.invSeeded) { loadMyVials(); store.set({ invSeeded: true }); } }
export const sealedTotal = () => store.get().inventory.reduce((a, i) => a + (+i.count || 0), 0);
export function invStats(item) {
  const mixed = store.get().vials.filter(v => v.inventoryId === item.id);
  const open = mixed.filter(v => v.remainingMl > 1e-6);
  const latest = mixed.slice().sort((a, b) => (b.created || 0) - (a.created || 0))[0];
  const perVial = latest && latest.doseMl > 0 ? latest.water / latest.doseMl : null;
  const mixedLeft = open.reduce((a, v) => a + vialDosesLeft(v), 0);
  return { open: open.length, perVial, mixedLeft, total: perVial != null ? mixedLeft + (+item.count || 0) * perVial : null };
}
export const invLabel = (i) => (i.strength !== "" && i.strength != null ? i.strength + " " + (i.unit || "mg") : "strength not set");
