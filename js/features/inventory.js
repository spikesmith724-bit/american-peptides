// Sealed-vial inventory (boxes of 10). Mixing one moves it into the Vial Vault.
import { store } from "../store.js";
import { vialDosesLeft } from "./doses.js";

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
