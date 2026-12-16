// Pure reconstitution math (U-100 insulin syringes: 100 units = 1 mL)
export const UNITS_PER_ML = 100;
export function toMg(v, unit) { return unit === "mcg" ? v / 1000 : v; }
// mg mode: amountMg in vial, waterMl added, doseMg desired
export function solveMg({ amountMg, waterMl, doseMg }) {
  const conc = amountMg / waterMl;                 // mg per mL
  const doseMl = doseMg / conc;
  const units = doseMl * UNITS_PER_ML;
  const mcgPerUnit = (conc * 1000) / UNITS_PER_ML;
  const doses = amountMg / doseMg;
  return { conc, concMcg: conc * 1000, doseMl, units, mcgPerUnit, doses };
}
export function solveIU({ totalIU, waterMl, doseIU }) {
  const conc = totalIU / waterMl;                  // IU per mL
  const doseMl = doseIU / conc;
  const units = doseMl * UNITS_PER_ML;
  return { conc, doseMl, units, iuPerUnit: conc / UNITS_PER_ML, doses: totalIU / doseIU };
}
// amount delivered by drawing N units
export function amountForUnits({ total, waterMl, units }) { return (total / waterMl) * (units / UNITS_PER_ML); }
// water needed so that dose lands on target units
export function waterForUnits({ total, dose, units }) { return (units / UNITS_PER_ML) * (total / dose); }
// Suggest a water volume so the dose is readable (>= 10 units) and fits the syringe
export const WATER_CANDIDATES = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
export function suggestWater(total, dose, cap = 100) {
  if (!(total > 0 && dose > 0)) return null;
  const fits = WATER_CANDIDATES.filter(w => { const u = (dose / (total / w)) * UNITS_PER_ML; return u <= cap; });
  const good = fits.find(w => (dose / (total / w)) * UNITS_PER_ML >= 10);
  return good ?? fits[fits.length - 1] ?? null;
}
// Blend: compounds [{name,mg}], waterMl, units drawn
export function solveBlend({ compounds, waterMl, units }) {
  return compounds.map(c => ({ ...c, concMg: c.mg / waterMl, perUnitMcg: (c.mg * 1000 / waterMl) / UNITS_PER_ML, doseMcg: (c.mg * 1000 / waterMl) * (units / UNITS_PER_ML) }));
}
